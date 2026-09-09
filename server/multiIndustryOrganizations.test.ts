import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { businessProfiles } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `multi-industry-test-${userId}`, name: "Multi Industry Test User" } as any,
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

// Universal Organization Intelligence audit, Gate 12 fix: "the system cannot
// represent a multi-industry organization." secondaryIndustries is additive
// (business_profiles.category/subcategory/industry remain the single
// primary classification), owner-gated, validated against the real
// ecosystem-key vocabulary, and reconnected into search — a "Financial
// Group" whose primary industry is Technology but that also offers
// insurance is genuinely discoverable under Finance too, without a second
// organization row.
describe("Multi-industry organizations (Gate 12)", () => {
  it("an unauthenticated caller cannot set secondary industries", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await expect(
      caller.businesses.updateSecondaryIndustries({ businessProfileId: 1, secondaryIndustries: ["finance"] })
    ).rejects.toThrow();
  });

  it("the real owner can attach real secondary industries, and they appear on the public profile read", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 800_100_200;
    const orgId = await createTestOrganization(db, "Multi Industry Test Group");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Multi Industry Test Group", slug: `multi-industry-test-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();

    try {
      const ownerCaller = appRouter.createCaller(makeUserContext(ownerId));
      const result = await ownerCaller.businesses.updateSecondaryIndustries({
        businessProfileId: org.id,
        secondaryIndustries: ["finance", "healthcare"],
      });
      expect(result.success).toBe(true);
      expect(result.secondaryIndustries.sort()).toEqual(["finance", "healthcare"]);

      const publicCaller = appRouter.createCaller(makePublicContext());
      const profileResult = await publicCaller.businesses.getBusinessProfile({ slug: org.slug });
      expect((profileResult.profile as any).secondaryIndustries.sort()).toEqual(["finance", "healthcare"]);
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });

  it("rejects an unrecognized industry key rather than storing free text", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 800_300_400;
    const orgId = await createTestOrganization(db, "Multi Industry Validation Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Multi Industry Validation Test Org", slug: `multi-industry-validation-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();

    try {
      const ownerCaller = appRouter.createCaller(makeUserContext(ownerId));
      await expect(
        ownerCaller.businesses.updateSecondaryIndustries({ businessProfileId: org.id, secondaryIndustries: ["not-a-real-industry"] })
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });

  it("rejects a secondary industry that duplicates the organization's own primary industry", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 800_500_600;
    const orgId = await createTestOrganization(db, "Multi Industry Primary-Duplicate Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Multi Industry Primary-Duplicate Test Org", slug: `multi-industry-dup-${Date.now()}`,
      area: "Test-only validation record", category: "Financial Services",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();

    try {
      const ownerCaller = appRouter.createCaller(makeUserContext(ownerId));
      await expect(
        ownerCaller.businesses.updateSecondaryIndustries({ businessProfileId: org.id, secondaryIndustries: ["finance"] })
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });

  it("organization B's owner cannot set organization A's secondary industries", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerA = 800_700_800;
    const ownerB = 800_900_100;
    const orgAId = await createTestOrganization(db, "Multi Industry Cross-Org Test A");
    const [orgA] = await db.insert(businessProfiles).values({
      organizationId: orgAId,
      name: "Multi Industry Cross-Org Test A", slug: `multi-industry-cross-a-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerA, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();

    try {
      const callerB = appRouter.createCaller(makeUserContext(ownerB));
      await expect(
        callerB.businesses.updateSecondaryIndustries({ businessProfileId: orgA.id, secondaryIndustries: ["finance"] })
      ).rejects.toMatchObject({ code: "FORBIDDEN" });
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, orgA.id));
      await deleteTestOrganization(db, orgAId);
    }
  });

  it("a multi-industry organization is genuinely discoverable under a secondary industry — not just its primary one — with zero duplicate rows", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 801_100_200;
    const orgId = await createTestOrganization(db, "Multi Industry Search Test Group");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Multi Industry Search Test Group", slug: `multi-industry-search-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();

    try {
      const ownerCaller = appRouter.createCaller(makeUserContext(ownerId));
      await ownerCaller.businesses.updateSecondaryIndustries({ businessProfileId: org.id, secondaryIndustries: ["mining"] });

      const publicCaller = appRouter.createCaller(makePublicContext());

      // Findable via its PRIMARY ecosystem (technology).
      const techResults = await publicCaller.businesses.searchBusinesses({ ecosystemKey: "technology", limit: 200 });
      expect(techResults.some((b: any) => b.id === org.id)).toBe(true);

      // ALSO findable via its SECONDARY ecosystem (mining) — the actual
      // Gate 12 proof: one row, discoverable under multiple industries.
      const miningResults = await publicCaller.businesses.searchBusinesses({ ecosystemKey: "mining", limit: 200 });
      expect(miningResults.some((b: any) => b.id === org.id)).toBe(true);

      // Never findable under an ecosystem it has no relationship to.
      const healthcareResults = await publicCaller.businesses.searchBusinesses({ ecosystemKey: "healthcare", limit: 200 });
      expect(healthcareResults.some((b: any) => b.id === org.id)).toBe(false);

      // Exactly one row represents this organization — no duplicate created.
      const allRows = await db.select().from(businessProfiles).where(eq(businessProfiles.slug, org.slug));
      expect(allRows.length).toBe(1);
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });
});

describe("Multi-industry organizations — UI wiring and no-fabrication", () => {
  it("the public profile resolves and links each secondary industry through the same real ecosystem lookup used for the primary one", () => {
    const source = projectFile("client", "src", "pages", "BusinessProfile.tsx");
    expect(source).toContain("secondaryEcosystems");
    expect(source).toContain("getEcosystem(key)");
    expect(source).toContain("Also operates in");
  });

  it("the organization workspace lets the real owner manage secondary industries via the real, validated mutation — never free text", () => {
    const source = projectFile("client", "src", "pages", "BusinessDashboard.tsx");
    expect(source).toContain("trpc.businesses.updateSecondaryIndustries.useMutation");
    expect(source).toContain("ECOSYSTEMS.filter");
  });

  it("the migration is additive only — ADD COLUMN IF NOT EXISTS, no data touched", () => {
    const source = projectFile("drizzle", "migrations", "0015_business_profiles_secondary_industries.sql");
    expect(source).toContain('ADD COLUMN IF NOT EXISTS "secondaryIndustries"');
    expect(source).not.toMatch(/DROP|ALTER COLUMN|RENAME/i);
  });
});
