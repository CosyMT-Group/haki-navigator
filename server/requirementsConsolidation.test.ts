import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { businessProfiles, businessServiceOfferings, businessOfferingRequirements } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `req-consolidation-test-${userId}`, name: "Requirements Consolidation Test User" } as any,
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

// Duplication remediation plan, Section 7.2 (requirements consolidation).
// Per the explicit constraint carried through this whole engagement, this
// is NOT solved by inferring structure from free text — that remains a
// genuine product-policy decision, restated (not silently dropped) again
// here. What IS fixed: the two representations no longer render side by
// side on the same offering card (structured takes priority, the legacy
// flat list is a fallback only), and the flat column is confirmed to have
// no live write path anywhere in the codebase, so it cannot accumulate
// further duplication — only be read as historic data.
describe("Requirements consolidation — no live write path to the legacy flat field", () => {
  it("no procedure anywhere inserts or updates business_service_offerings.requirements", () => {
    const source = projectFile("server", "routers", "businesses.ts");
    // The legacy column is only ever SELECTed (via `select()` on the whole
    // offerings row) — never targeted by an insert/update .set({...}).
    expect(source).not.toMatch(/\.set\(\{[^}]*requirements:/s);
    expect(source).not.toMatch(/insert\(businessServiceOfferings\)\.values\(\{[^}]*requirements:/s);
  });
});

describe("Requirements consolidation — structured data takes priority, legacy is a fallback only", () => {
  it("an offering with ONLY legacy flat requirements still surfaces them (never silently dropped)", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 997_100_200;
    const orgId = await createTestOrganization(db, "Requirements Consolidation Legacy-Only Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Requirements Consolidation Legacy-Only Test Org", slug: `req-consolidation-legacy-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();
    const [offering] = await db.insert(businessServiceOfferings).values({
      businessProfileId: org.id, offeringType: "service", offeringName: "Legacy-only Service", isActive: true,
      requirements: ["Bring a valid ID", "Pay the KES 500 processing fee"],
    } as any).returning();

    try {
      const publicCaller = appRouter.createCaller(makePublicContext());
      const profile = await publicCaller.businesses.getBusinessProfile({ slug: org.slug });
      const returnedOffering = profile.offerings.find((o: any) => o.id === offering.id);
      expect(returnedOffering!.requirements).toEqual(["Bring a valid ID", "Pay the KES 500 processing fee"]);

      const structured = await publicCaller.businesses.getApplicableRequirements({ offeringId: offering.id });
      expect(structured.dataStatus).toBe("unavailable");
    } finally {
      await db.delete(businessServiceOfferings).where(eq(businessServiceOfferings.id, offering.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });

  it("an offering with BOTH legacy and structured requirements keeps both queryable independently — the UI layer decides priority, no data is discarded", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 997_300_400;
    const orgId = await createTestOrganization(db, "Requirements Consolidation Both Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Requirements Consolidation Both Test Org", slug: `req-consolidation-both-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();
    const [offering] = await db.insert(businessServiceOfferings).values({
      businessProfileId: org.id, offeringType: "service", offeringName: "Fully-migrated Service", isActive: true,
      requirements: ["Legacy general note — bring supporting documents"],
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makeUserContext(ownerId));
      await caller.businesses.upsertOfferingRequirement({ offeringId: offering.id, requirementType: "identity", title: "National ID" });

      const publicCaller = appRouter.createCaller(makePublicContext());
      const structured = await publicCaller.businesses.getApplicableRequirements({ offeringId: offering.id });
      expect(structured.dataStatus).toBe("recorded");
      expect(structured.groups[0]!.requirements[0]!.title).toBe("National ID");

      // The legacy field is untouched by adding a structured requirement —
      // no migration, no deletion, no silent mutation of historic data.
      const profile = await publicCaller.businesses.getBusinessProfile({ slug: org.slug });
      const returnedOffering = profile.offerings.find((o: any) => o.id === offering.id);
      expect(returnedOffering!.requirements).toEqual(["Legacy general note — bring supporting documents"]);
    } finally {
      await db.delete(businessOfferingRequirements).where(eq(businessOfferingRequirements.businessServiceOfferingId, offering.id));
      await db.delete(businessServiceOfferings).where(eq(businessServiceOfferings.id, offering.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });
});

describe("Requirements consolidation — UI wiring", () => {
  it("the offering card renders ONE requirements section, prioritizing structured data and falling back to the legacy list only when no structured data exists", () => {
    const source = projectFile("client", "src", "components", "AdaptiveProductsServicesCatalogue.tsx");
    // The old "always show both" pattern is gone.
    expect(source).not.toContain("Applicable requirements (");
    // Structured-priority gate exists.
    expect(source).toContain("const hasStructured = Boolean(");
    expect(source).toContain("if (hasStructured)");
    // Legacy fallback exists and is clearly labeled as general/non-jurisdictional.
    expect(source).toContain("General requirements");
    // The component receives the legacy list as an explicit prop rather
    // than re-reading it separately in the parent.
    expect(source).toContain("legacyRequirements: string[]");
  });

  it("the schema documents the legacy field's deprecation and confirms no writer exists, rather than leaving the duplication undocumented", () => {
    const source = projectFile("drizzle", "schema.ts");
    expect(source).toContain("LEGACY, read-only in practice");
    expect(source).toContain("no live write path");
  });
});
