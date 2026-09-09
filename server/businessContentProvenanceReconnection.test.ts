import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { businessProfiles, businessServiceOfferings, businessContentProvenance } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `provenance-test-${userId}`, name: "Provenance Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makeAdminContext(): TrpcContext {
  return {
    user: { id: 900_000_000, role: "admin", openId: "provenance-admin-test", name: "Provenance Admin" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Gate 6 fix — business_content_provenance existed in schema.ts with zero
// callers anywhere in the codebase. This suite proves the reconnection: a
// real owner can attach a source citation (self-declared, ownership-gated),
// it is publicly readable (evidence should be visible, not hidden), an
// admin can upgrade its verification status, and none of this crosses
// organization boundaries.
describe("business_content_provenance — reconnection", () => {
  it("an unauthenticated caller cannot attach provenance", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await expect(
      caller.businesses.attachContentProvenance({
        businessProfileId: 1,
        contentType: "profile",
        sourceName: "Test",
        sourceUrl: "https://example.com",
      })
    ).rejects.toThrow();
  });

  it("owner attaches a profile-level source, it is publicly readable, and an admin can verify it", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 700_100_200;
    const orgOrgId = await createTestOrganization(db, "Provenance Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgOrgId,
      name: "Provenance Test Org", slug: `provenance-test-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();

    try {
      const ownerCaller = appRouter.createCaller(makeUserContext(ownerId));
      const attachResult = await ownerCaller.businesses.attachContentProvenance({
        businessProfileId: org.id,
        contentType: "profile",
        sourceName: "Official registration filing",
        sourceUrl: "https://example.com/filing",
        notes: "Test-only citation",
      });
      expect(attachResult.success).toBe(true);

      // Public read — evidence must be visible without authentication.
      const publicCaller = appRouter.createCaller(makePublicContext());
      const rows = await publicCaller.businesses.getContentProvenance({ businessProfileId: org.id });
      expect(rows.length).toBe(1);
      expect(rows[0]!.sourceName).toBe("Official registration filing");
      expect(rows[0]!.verificationStatus).toBe("unverified");

      // Admin verification upgrade.
      const adminCaller = appRouter.createCaller(makeAdminContext());
      await adminCaller.businesses.adminVerifyContentProvenance({ id: rows[0]!.id, verificationStatus: "verified" });

      const rowsAfter = await publicCaller.businesses.getContentProvenance({ businessProfileId: org.id });
      expect(rowsAfter[0]!.verificationStatus).toBe("verified");
      expect(rowsAfter[0]!.verifiedAt).not.toBeNull();
    } finally {
      await db.delete(businessContentProvenance).where(eq(businessContentProvenance.businessProfileId, org.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgOrgId);
    }
  });

  it("a non-admin cannot verify provenance, and organization B's owner cannot attach provenance to organization A", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerA = 700_300_400;
    const ownerB = 700_500_600;
    const orgAOrgId = await createTestOrganization(db, "Provenance Test Org A");
    const [orgA] = await db.insert(businessProfiles).values({
      organizationId: orgAOrgId,
      name: "Provenance Test Org A", slug: `provenance-test-a-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerA, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();

    try {
      const callerB = appRouter.createCaller(makeUserContext(ownerB));
      await expect(
        callerB.businesses.attachContentProvenance({
          businessProfileId: orgA.id,
          contentType: "profile",
          sourceName: "Attempted cross-org citation",
          sourceUrl: "https://example.com/attack",
        })
      ).rejects.toMatchObject({ code: "FORBIDDEN" });

      const callerA = appRouter.createCaller(makeUserContext(ownerA));
      await expect(
        callerA.businesses.adminVerifyContentProvenance({ id: 1, verificationStatus: "verified" })
      ).rejects.toMatchObject({ code: "FORBIDDEN" });
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, orgA.id));
      await deleteTestOrganization(db, orgAOrgId);
    }
  });

  it("an owner cannot attach provenance to an offering that does not belong to their own organization", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerA = 700_700_800;
    const ownerB = 700_900_100;
    const orgAOrgId = await createTestOrganization(db, "Provenance Cross-Org Test A");
    const orgBOrgId = await createTestOrganization(db, "Provenance Cross-Org Test B");
    const [orgA] = await db.insert(businessProfiles).values({
      organizationId: orgAOrgId,
      name: "Provenance Cross-Org Test A", slug: `provenance-cross-a-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerA, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();
    const [orgB] = await db.insert(businessProfiles).values({
      organizationId: orgBOrgId,
      name: "Provenance Cross-Org Test B", slug: `provenance-cross-b-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerB, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();
    const [offeringB] = await db.insert(businessServiceOfferings).values({
      businessProfileId: orgB.id, offeringType: "service", offeringName: "Org B's offering", isActive: true,
    } as any).returning();

    try {
      const callerA = appRouter.createCaller(makeUserContext(ownerA));
      // Owner A claims offeringB's id under their OWN businessProfileId — the
      // procedure must check the offering's real businessProfileId, not just
      // trust ctx.user's org ownership in isolation.
      await expect(
        callerA.businesses.attachContentProvenance({
          businessProfileId: orgA.id,
          contentType: "offering",
          contentId: offeringB.id,
          sourceName: "Mislabeled citation",
          sourceUrl: "https://example.com/mislabel",
        })
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    } finally {
      await db.delete(businessServiceOfferings).where(eq(businessServiceOfferings.id, offeringB.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, orgA.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, orgB.id));
      await deleteTestOrganization(db, orgAOrgId);
      await deleteTestOrganization(db, orgBOrgId);
    }
  });
});

describe("business_content_provenance — UI wiring", () => {
  it("the public profile renders a real Evidence & sources section backed by the live query, not a static list", () => {
    const source = projectFile("client", "src", "pages", "BusinessProfile.tsx");
    expect(source).toContain("trpc.businesses.getContentProvenance.useQuery");
    expect(source).toContain("Evidence & sources");
    expect(source).toContain("No cited sources have been added for this organization yet.");
  });

  it("the organization workspace lets the real owner attach a source via the real mutation", () => {
    const source = projectFile("client", "src", "pages", "BusinessDashboard.tsx");
    expect(source).toContain("trpc.businesses.attachContentProvenance.useMutation");
    expect(source).toContain("businessProfileId: profile.id");
  });

  it("getMyBusinessDashboard now returns provenance, locations, and documents alongside the pre-existing fields", () => {
    const source = projectFile("server", "routers", "businesses.ts");
    const start = source.indexOf("getMyBusinessDashboard: protectedProcedure");
    const end = source.indexOf("getMyOicAuthorization: protectedProcedure");
    const body = source.slice(start, end);
    expect(body).toContain("businessContentProvenance");
    // Widened since this test was written -- getMyBusinessDashboard now
    // also resolves taxonomyNodeSlug/countyCode (Edit Organization feature)
    // -- the meaningful assertion is that provenance is still one of the
    // returned fields, not the exact full field list.
    expect(body).toMatch(/return \{ profile, offerings, locations, documents, feedback, inquiries, provenance[,}]/);
  });
});
