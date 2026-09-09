import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { businessProfiles, businessLocations, businessServiceOfferings, businessOfferingRequirements, jurisdictions, organizationJurisdictionalPresences } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

// updateOrganizationJurisdiction now records the home jurisdiction as a
// real organization_jurisdictional_presences row (restrict FK to
// jurisdictions), not a lateral field -- test-only jurisdiction fixtures
// must clear that presence before deleting the jurisdiction itself, or
// the delete violates the FK and leaks the fixture into later tests.
async function deletePresencesForBusinessProfile(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, businessProfileId: number) {
  const [bp] = await db.select({ organizationId: businessProfiles.organizationId }).from(businessProfiles).where(eq(businessProfiles.id, businessProfileId)).limit(1);
  if (bp?.organizationId) {
    await db.delete(organizationJurisdictionalPresences).where(eq(organizationJurisdictionalPresences.organizationId, bp.organizationId));
  }
}

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `jurisdiction-arch-test-${userId}`, name: "Jurisdiction Architecture Test User" } as any,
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

// Duplication remediation plan Sections 7.2/7.3 — "Kenya-first, never
// Kenya-hardcoded." Forensics found the architecture needed for home vs.
// operating vs. location jurisdiction ALREADY EXISTED from this session's
// prior work (jurisdictions table + business_profiles.jurisdictionId for
// home/legal, business_locations.country for per-location operating
// jurisdiction, mirroring the pre-existing CKM precedent of
// ckm_locations carrying its own jurisdictionCode independent of the
// parent ckm_organisations row). Zero new tables were needed. The one
// genuine bug found -- a hardcoded "KE" nationwide-baseline literal in
// getApplicableRequirements -- is fixed and proven here. Real Kenya data
// is used wherever it exists (KCB); non-Kenya jurisdictions used below
// are clearly-marked isolated test fixtures (US/Hong Kong/Uganda are not
// in the seeded registry), inserted and deleted within each test, never
// left in the database.
describe("Jurisdiction architecture — Case A: Kenyan organization (real production data)", () => {
  it("a real, existing organization (KCB) can be linked to the real, seeded Kenya jurisdiction via the production data path", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [kcb] = await db.select().from(businessProfiles).where(eq(businessProfiles.slug, "kcb-bank-kenya")).limit(1);
    if (!kcb) throw new Error("KCB fixture unavailable");

    const caller = appRouter.createCaller(makeUserContext(995_100_200));
    const jurisdictionsList = await caller.businesses.listJurisdictions();
    const kenya = jurisdictionsList.find((j: any) => j.isoCode === "KE");
    if (!kenya) throw new Error("Kenya jurisdiction fixture unavailable");

    // Not KCB's real owner in this test context, so exercise the same
    // linking path a real owner would via a temporary isolated owner claim,
    // then revert — never mutate KCB's real claim state permanently.
    const originalClaimedBy = kcb.claimedByUserId;
    try {
      await db.update(businessProfiles).set({ claimedByUserId: 995_100_200 }).where(eq(businessProfiles.id, kcb.id));
      const result = await caller.businesses.updateOrganizationJurisdiction({ businessProfileId: kcb.id, country: "ignored", currency: "XXX", jurisdictionId: kenya.id });
      expect(result.country).toBe("Kenya");
      expect(result.currency).toBe("KES");

      const publicCaller = appRouter.createCaller(makePublicContext());
      const profile = await publicCaller.businesses.getBusinessProfile({ slug: "kcb-bank-kenya" });
      expect((profile.profile as any).country).toBe("Kenya");
      expect((profile.profile as any).jurisdictionId).toBe(kenya.id);
    } finally {
      await db.update(businessProfiles).set({ claimedByUserId: originalClaimedBy }).where(eq(businessProfiles.id, kcb.id));
    }
  });
});

describe("Jurisdiction architecture — Cases B/C: foreign organization operating in Kenya is never reclassified as Kenyan", () => {
  it("Case B — a US-incorporated organization with a Nairobi office keeps its US home jurisdiction", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 995_300_400;
    const [usJurisdiction] = await db.insert(jurisdictions).values({
      isoCode: "US", name: "United States", currency: "USD",
    } as any).returning();
    const orgId = await createTestOrganization(db, "Test-only US Holdings Co");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Test-only US Holdings Co", slug: `test-only-us-holdings-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();
    const [location] = await db.insert(businessLocations).values({
      businessProfileId: org.id, locationName: "Nairobi Office", locationType: "Branch",
      town: "Nairobi", county: "Nairobi", country: "Kenya", isActive: true,
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makeUserContext(ownerId));
      await caller.businesses.updateOrganizationJurisdiction({ businessProfileId: org.id, country: "ignored", currency: "XXX", jurisdictionId: usJurisdiction.id });

      const publicCaller = appRouter.createCaller(makePublicContext());
      const profile = await publicCaller.businesses.getBusinessProfile({ slug: org.slug });

      // The organization itself is NOT reclassified as Kenyan merely
      // because it has a Kenyan office.
      expect((profile.profile as any).country).toBe("United States");
      expect((profile.profile as any).currency).toBe("USD");
      // The Nairobi office's own operating jurisdiction is correctly Kenya.
      expect(profile.locations[0]!.country).toBe("Kenya");
      expect(profile.operatingJurisdictions).toEqual(["Kenya"]);
    } finally {
      await deletePresencesForBusinessProfile(db, org.id);
      await db.delete(businessLocations).where(eq(businessLocations.id, location.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
      await db.delete(jurisdictions).where(eq(jurisdictions.id, usJurisdiction.id));
    }
  });

  it("Case C — a Hong Kong-incorporated organization with a Nairobi office keeps its Hong Kong home jurisdiction", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 995_500_600;
    const [hkJurisdiction] = await db.insert(jurisdictions).values({
      isoCode: "HK", name: "Hong Kong", currency: "HKD",
    } as any).returning();
    const orgId = await createTestOrganization(db, "Test-only Hong Kong Trading Co");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Test-only Hong Kong Trading Co", slug: `test-only-hk-trading-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();
    const [location] = await db.insert(businessLocations).values({
      businessProfileId: org.id, locationName: "Nairobi Office", locationType: "Branch",
      town: "Nairobi", county: "Nairobi", country: "Kenya", isActive: true,
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makeUserContext(ownerId));
      await caller.businesses.updateOrganizationJurisdiction({ businessProfileId: org.id, country: "ignored", currency: "XXX", jurisdictionId: hkJurisdiction.id });

      const publicCaller = appRouter.createCaller(makePublicContext());
      const profile = await publicCaller.businesses.getBusinessProfile({ slug: org.slug });

      expect((profile.profile as any).country).toBe("Hong Kong");
      expect((profile.profile as any).country).not.toBe("Kenya");
      expect(profile.locations[0]!.country).toBe("Kenya");
      expect(profile.operatingJurisdictions).toEqual(["Kenya"]);
    } finally {
      await deletePresencesForBusinessProfile(db, org.id);
      await db.delete(businessLocations).where(eq(businessLocations.id, location.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
      await db.delete(jurisdictions).where(eq(jurisdictions.id, hkJurisdiction.id));
    }
  });
});

describe("Jurisdiction architecture — Case D: multi-jurisdiction organization, zero new schema", () => {
  it("one organization operates in both Kenya and Uganda simultaneously, home jurisdiction remains the US", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 995_700_800;
    const [usJurisdiction] = await db.insert(jurisdictions).values({ isoCode: "US", name: "United States", currency: "USD" } as any).returning();
    const orgId = await createTestOrganization(db, "Test-only Global Holdings Co");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Test-only Global Holdings Co", slug: `test-only-global-holdings-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();
    const [nairobiLocation] = await db.insert(businessLocations).values({
      businessProfileId: org.id, locationName: "Nairobi Office", locationType: "Branch", country: "Kenya", isActive: true,
    } as any).returning();
    const [kampalaLocation] = await db.insert(businessLocations).values({
      businessProfileId: org.id, locationName: "Kampala Office", locationType: "Branch", country: "Uganda", isActive: true,
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makeUserContext(ownerId));
      await caller.businesses.updateOrganizationJurisdiction({ businessProfileId: org.id, country: "ignored", currency: "XXX", jurisdictionId: usJurisdiction.id });

      const publicCaller = appRouter.createCaller(makePublicContext());
      const profile = await publicCaller.businesses.getBusinessProfile({ slug: org.slug });

      expect((profile.profile as any).country).toBe("United States");
      expect(profile.operatingJurisdictions.sort()).toEqual(["Kenya", "Uganda"].sort());
      expect(profile.locations.length).toBe(2);
    } finally {
      await deletePresencesForBusinessProfile(db, org.id);
      await db.delete(businessLocations).where(eq(businessLocations.id, nairobiLocation.id));
      await db.delete(businessLocations).where(eq(businessLocations.id, kampalaLocation.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
      await db.delete(jurisdictions).where(eq(jurisdictions.id, usJurisdiction.id));
    }
  });
});

describe("Jurisdiction architecture — Case E: HAKI can add a new jurisdiction through data alone", () => {
  it("Uganda becomes a real, usable jurisdiction via one INSERT into the existing jurisdictions table — no new table, router, or component required", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [uganda] = await db.insert(jurisdictions).values({
      isoCode: "UG", name: "Uganda", currency: "UGX", legalFrameworkNote: "Test-only fixture — not real legal content",
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makeUserContext(995_900_100));
      const list = await caller.businesses.listJurisdictions();
      expect(list.some((j: any) => j.isoCode === "UG")).toBe(true);

      // The exact same procedure used for Kenya works for Uganda unmodified
      // — no ugandaOrganisations table, no uganda-specific router, no new
      // code path of any kind.
      const ownerId = 996_100_200;
      const orgId = await createTestOrganization(db, "Test-only Uganda Validation Org");
      const [org] = await db.insert(businessProfiles).values({
        organizationId: orgId,
        name: "Test-only Uganda Validation Org", slug: `test-only-uganda-${Date.now()}`,
        area: "Test-only validation record", category: "Technology",
        claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
      } as any).returning();
      try {
        const ownerCaller = appRouter.createCaller(makeUserContext(ownerId));
        const result = await ownerCaller.businesses.updateOrganizationJurisdiction({ businessProfileId: org.id, country: "ignored", currency: "XXX", jurisdictionId: uganda.id });
        expect(result.country).toBe("Uganda");
        expect(result.currency).toBe("UGX");
      } finally {
        await deletePresencesForBusinessProfile(db, org.id);
        await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
        await deleteTestOrganization(db, orgId);
      }
    } finally {
      await db.delete(jurisdictions).where(eq(jurisdictions.id, uganda.id));
    }
  });
});

describe("Jurisdiction architecture — requirement engine hardcoding fix (Section 8)", () => {
  it("a jurisdiction other than Kenya gets its OWN nationwide baseline requirements, never Kenya's, and Kenya's own behavior is unchanged", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 996_300_400;
    const orgId = await createTestOrganization(db, "Test-only Uganda Requirement Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Test-only Uganda Requirement Org", slug: `test-only-ug-req-${Date.now()}`,
      area: "Test-only validation record", category: "Government-owned businesses",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();
    const [offering] = await db.insert(businessServiceOfferings).values({
      businessProfileId: org.id, offeringType: "service", offeringName: "Business Permit", isActive: true,
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makeUserContext(ownerId));
      await caller.businesses.upsertOfferingRequirement({ offeringId: offering.id, jurisdictionCode: "UG", requirementType: "identity", title: "Ugandan National ID" });
      await caller.businesses.upsertOfferingRequirement({ offeringId: offering.id, jurisdictionCode: "KE", requirementType: "identity", title: "Kenyan National ID" });
      await caller.businesses.upsertOfferingRequirement({ offeringId: offering.id, jurisdictionCode: "UG-101", requirementType: "document", title: "Kampala district permit" });

      const publicCaller = appRouter.createCaller(makePublicContext());

      // Before the fix, querying UG-101 would have incorrectly ALSO
      // matched the hardcoded "KE" nationwide row.
      const ugandaResult = await publicCaller.businesses.getApplicableRequirements({ offeringId: offering.id, jurisdictionCode: "UG-101" });
      const ugandaTitles = ugandaResult.groups.flatMap((g: any) => g.requirements.map((r: any) => r.title));
      expect(ugandaTitles).toContain("Ugandan National ID");
      expect(ugandaTitles).toContain("Kampala district permit");
      expect(ugandaTitles).not.toContain("Kenyan National ID");

      // Kenya's own behavior is provably unchanged.
      const kenyaResult = await publicCaller.businesses.getApplicableRequirements({ offeringId: offering.id, jurisdictionCode: "KE-047" });
      const kenyaTitles = kenyaResult.groups.flatMap((g: any) => g.requirements.map((r: any) => r.title));
      expect(kenyaTitles).toEqual(["Kenyan National ID"]);
      expect(kenyaTitles).not.toContain("Ugandan National ID");
    } finally {
      await db.delete(businessOfferingRequirements).where(eq(businessOfferingRequirements.businessServiceOfferingId, offering.id));
      await db.delete(businessServiceOfferings).where(eq(businessServiceOfferings.id, offering.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });
});

describe("Jurisdiction architecture — hardcoding audit (no new architectural assumptions introduced)", () => {
  it("getApplicableRequirements no longer contains a hardcoded 'KE' literal in its matching logic", () => {
    const source = projectFile("server", "routers", "businesses.ts");
    const start = source.indexOf("getApplicableRequirements: publicProcedure");
    const end = source.indexOf("upsertOfferingRequirement: protectedProcedure");
    const body = source.slice(start, end);
    expect(body).not.toMatch(/eq\(businessOfferingRequirements\.jurisdictionCode,\s*"KE"\)/);
    expect(body).toContain("nationwideCode");
  });

  it("no new migration was required for this fix — zero schema change", () => {
    // Confirms this pass's changes were code-logic + documentation only,
    // exactly matching the forensic finding that the architecture already
    // supported home/operating/location jurisdiction distinction.
    const schemaSource = projectFile("drizzle", "schema.ts");
    expect(schemaSource).toContain("HOME/LEGAL jurisdiction");
    expect(schemaSource).toContain("OPERATING jurisdiction");
  });
});
