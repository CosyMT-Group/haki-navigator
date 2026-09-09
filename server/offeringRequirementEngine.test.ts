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
    user: { id: userId, role: "citizen", openId: `requirement-engine-test-${userId}`, name: "Requirement Engine Test User" } as any,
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

// Universal Organization Intelligence audit, Gate 13 fix: "the system
// cannot represent jurisdiction-specific requirements." This suite proves
// the checklist's own critical test — the SAME offering genuinely carrying
// different requirements in different jurisdictions and channels — via the
// real, owner-gated, publicly-queryable requirement engine.
describe("Offering requirement engine — authorization", () => {
  it("an unauthenticated caller cannot add a requirement", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await expect(
      caller.businesses.upsertOfferingRequirement({ offeringId: 1, requirementType: "document", title: "Test" })
    ).rejects.toThrow();
  });
});

describe("Offering requirement engine — the Gate 13 critical test", () => {
  it("the same offering carries genuinely different requirements in different jurisdictions, plus a nationwide baseline that always applies", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 900_100_200;
    const orgId = await createTestOrganization(db, "Requirement Engine Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Requirement Engine Test Org", slug: `requirement-engine-test-${Date.now()}`,
      area: "Test-only validation record", category: "Government-owned businesses",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();
    const [offering] = await db.insert(businessServiceOfferings).values({
      businessProfileId: org.id, offeringType: "service", offeringName: "Business Permit", isActive: true,
    } as any).returning();

    try {
      const ownerCaller = appRouter.createCaller(makeUserContext(ownerId));

      // Nationwide baseline requirement — applies everywhere.
      await ownerCaller.businesses.upsertOfferingRequirement({
        offeringId: offering.id, jurisdictionCode: "KE", requirementType: "identity", title: "National ID",
      });
      // Nairobi-County-specific requirement.
      await ownerCaller.businesses.upsertOfferingRequirement({
        offeringId: offering.id, jurisdictionCode: "KE-047", requirementType: "document", title: "Nairobi fire safety certificate",
      });
      // Mombasa-County-specific requirement (different from Nairobi's).
      await ownerCaller.businesses.upsertOfferingRequirement({
        offeringId: offering.id, jurisdictionCode: "KE-001", requirementType: "document", title: "Mombasa coastal zone clearance",
      });

      const publicCaller = appRouter.createCaller(makePublicContext());

      const nairobi = await publicCaller.businesses.getApplicableRequirements({ offeringId: offering.id, jurisdictionCode: "KE-047" });
      const nairobiTitles = nairobi.groups.flatMap((g: any) => g.requirements.map((r: any) => r.title));
      expect(nairobiTitles).toContain("National ID");
      expect(nairobiTitles).toContain("Nairobi fire safety certificate");
      expect(nairobiTitles).not.toContain("Mombasa coastal zone clearance");

      const mombasa = await publicCaller.businesses.getApplicableRequirements({ offeringId: offering.id, jurisdictionCode: "KE-001" });
      const mombasaTitles = mombasa.groups.flatMap((g: any) => g.requirements.map((r: any) => r.title));
      expect(mombasaTitles).toContain("National ID");
      expect(mombasaTitles).toContain("Mombasa coastal zone clearance");
      expect(mombasaTitles).not.toContain("Nairobi fire safety certificate");

      // A third jurisdiction with no county-specific rule still gets the
      // nationwide baseline, never nothing and never another county's rules.
      const kisumu = await publicCaller.businesses.getApplicableRequirements({ offeringId: offering.id, jurisdictionCode: "KE-042" });
      const kisumuTitles = kisumu.groups.flatMap((g: any) => g.requirements.map((r: any) => r.title));
      expect(kisumuTitles).toEqual(["National ID"]);
    } finally {
      await db.delete(businessOfferingRequirements).where(eq(businessOfferingRequirements.businessServiceOfferingId, offering.id));
      await db.delete(businessServiceOfferings).where(eq(businessServiceOfferings.id, offering.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });

  it("channel-specific requirements only apply on that channel, alongside 'all channel' requirements", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 900_300_400;
    const orgId = await createTestOrganization(db, "Requirement Channel Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Requirement Channel Test Org", slug: `requirement-channel-test-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();
    const [offering] = await db.insert(businessServiceOfferings).values({
      businessProfileId: org.id, offeringType: "service", offeringName: "Account Opening", isActive: true,
    } as any).returning();

    try {
      const ownerCaller = appRouter.createCaller(makeUserContext(ownerId));
      await ownerCaller.businesses.upsertOfferingRequirement({ offeringId: offering.id, channel: "all", requirementType: "identity", title: "Proof of identity" });
      await ownerCaller.businesses.upsertOfferingRequirement({ offeringId: offering.id, channel: "in_person", requirementType: "location", title: "Physical branch visit" });

      const publicCaller = appRouter.createCaller(makePublicContext());
      const online = await publicCaller.businesses.getApplicableRequirements({ offeringId: offering.id, channel: "online" });
      const onlineTitles = online.groups.flatMap((g: any) => g.requirements.map((r: any) => r.title));
      expect(onlineTitles).toEqual(["Proof of identity"]);

      const inPerson = await publicCaller.businesses.getApplicableRequirements({ offeringId: offering.id, channel: "in_person" });
      const inPersonTitles = inPerson.groups.flatMap((g: any) => g.requirements.map((r: any) => r.title)).sort();
      expect(inPersonTitles).toEqual(["Physical branch visit", "Proof of identity"].sort());
    } finally {
      await db.delete(businessOfferingRequirements).where(eq(businessOfferingRequirements.businessServiceOfferingId, offering.id));
      await db.delete(businessServiceOfferings).where(eq(businessServiceOfferings.id, offering.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });

  it("alternative (OR) requirements are grouped together, distinct from independent (AND) requirements", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 900_500_600;
    const orgId = await createTestOrganization(db, "Requirement Alternative Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Requirement Alternative Test Org", slug: `requirement-alt-test-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();
    const [offering] = await db.insert(businessServiceOfferings).values({
      businessProfileId: org.id, offeringType: "service", offeringName: "Membership Application", isActive: true,
    } as any).returning();

    try {
      const ownerCaller = appRouter.createCaller(makeUserContext(ownerId));
      await ownerCaller.businesses.upsertOfferingRequirement({ offeringId: offering.id, requirementType: "identity", title: "National ID", alternativeGroupId: "id-proof" });
      await ownerCaller.businesses.upsertOfferingRequirement({ offeringId: offering.id, requirementType: "identity", title: "Passport", alternativeGroupId: "id-proof" });
      await ownerCaller.businesses.upsertOfferingRequirement({ offeringId: offering.id, requirementType: "payment", title: "Application fee" });

      const publicCaller = appRouter.createCaller(makePublicContext());
      const result = await publicCaller.businesses.getApplicableRequirements({ offeringId: offering.id });

      const altGroup = result.groups.find((g: any) => g.alternativeGroupId === "id-proof");
      expect(altGroup).toBeDefined();
      expect(altGroup!.requirements.map((r: any) => r.title).sort()).toEqual(["National ID", "Passport"]);

      const singleton = result.groups.find((g: any) => g.alternativeGroupId === null);
      expect(singleton).toBeDefined();
      expect(singleton!.requirements[0].title).toBe("Application fee");
    } finally {
      await db.delete(businessOfferingRequirements).where(eq(businessOfferingRequirements.businessServiceOfferingId, offering.id));
      await db.delete(businessServiceOfferings).where(eq(businessServiceOfferings.id, offering.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });

  it("returns dataStatus unavailable, never a fabricated requirement, for an offering with none on file", async () => {
    const publicCaller = appRouter.createCaller(makePublicContext());
    const result = await publicCaller.businesses.getApplicableRequirements({ offeringId: 999_999_999 });
    expect(result.dataStatus).toBe("unavailable");
    expect(result.groups).toEqual([]);
  });
});

describe("Offering requirement engine — ownership and isolation", () => {
  it("organization B's owner cannot add a requirement to organization A's offering", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerA = 900_700_800;
    const ownerB = 900_900_100;
    const orgAId = await createTestOrganization(db, "Requirement Cross-Org Test A");
    const [orgA] = await db.insert(businessProfiles).values({
      organizationId: orgAId,
      name: "Requirement Cross-Org Test A", slug: `requirement-cross-a-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerA, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();
    const [offeringA] = await db.insert(businessServiceOfferings).values({
      businessProfileId: orgA.id, offeringType: "service", offeringName: "Org A's service", isActive: true,
    } as any).returning();

    try {
      const callerB = appRouter.createCaller(makeUserContext(ownerB));
      await expect(
        callerB.businesses.upsertOfferingRequirement({ offeringId: offeringA.id, requirementType: "document", title: "Attempted cross-org requirement" })
      ).rejects.toMatchObject({ code: "FORBIDDEN" });

      await expect(
        callerB.businesses.listMyOfferingRequirements({ offeringId: offeringA.id })
      ).rejects.toMatchObject({ code: "FORBIDDEN" });
    } finally {
      await db.delete(businessServiceOfferings).where(eq(businessServiceOfferings.id, offeringA.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, orgA.id));
      await deleteTestOrganization(db, orgAId);
    }
  });

  it("a prerequisite (dependsOnRequirementId) must genuinely belong to the same offering", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 901_100_200;
    const orgId = await createTestOrganization(db, "Requirement Dependency Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Requirement Dependency Test Org", slug: `requirement-dep-test-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();
    const [offeringOne] = await db.insert(businessServiceOfferings).values({
      businessProfileId: org.id, offeringType: "service", offeringName: "Offering One", isActive: true,
    } as any).returning();
    const [offeringTwo] = await db.insert(businessServiceOfferings).values({
      businessProfileId: org.id, offeringType: "service", offeringName: "Offering Two", isActive: true,
    } as any).returning();

    try {
      const ownerCaller = appRouter.createCaller(makeUserContext(ownerId));
      await ownerCaller.businesses.upsertOfferingRequirement({ offeringId: offeringOne.id, requirementType: "document", title: "Step one" });
      const stepOne = await ownerCaller.businesses.listMyOfferingRequirements({ offeringId: offeringOne.id });

      await expect(
        ownerCaller.businesses.upsertOfferingRequirement({
          offeringId: offeringTwo.id, requirementType: "document", title: "Step two",
          dependsOnRequirementId: stepOne[0]!.id, // belongs to offeringOne, not offeringTwo
        })
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    } finally {
      await db.delete(businessOfferingRequirements).where(eq(businessOfferingRequirements.businessServiceOfferingId, offeringOne.id));
      await db.delete(businessServiceOfferings).where(eq(businessServiceOfferings.id, offeringOne.id));
      await db.delete(businessServiceOfferings).where(eq(businessServiceOfferings.id, offeringTwo.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });
});

describe("Offering requirement engine — UI wiring and no-fabrication", () => {
  it("the public profile's offering catalogue renders real, authorization-free applicable requirements", () => {
    // Updated for Section 7.2 (requirements consolidation): the structured
    // engine and the legacy flat list are no longer shown side by side —
    // structured data takes priority, the flat list is a fallback only.
    // See jurisdictionArchitectureCases-adjacent requirementsConsolidation
    // tests for the consolidation behavior itself.
    const source = projectFile("client", "src", "components", "AdaptiveProductsServicesCatalogue.tsx");
    expect(source).toContain("trpc.businesses.getApplicableRequirements.useQuery");
    expect(source).toContain("General requirements");
  });

  it("the organization workspace lets the real owner manage requirements per offering via the real, ownership-gated mutations", () => {
    const source = projectFile("client", "src", "pages", "BusinessDashboard.tsx");
    expect(source).toContain("trpc.businesses.upsertOfferingRequirement.useMutation");
    expect(source).toContain("trpc.businesses.listMyOfferingRequirements.useQuery");
  });

  it("the migration is additive only — a new table, nothing altered or dropped", () => {
    const source = projectFile("drizzle", "migrations", "0016_business_offering_requirements.sql");
    expect(source).toContain("CREATE TABLE IF NOT EXISTS business_offering_requirements");
    expect(source).not.toMatch(/DROP|ALTER TABLE.*DROP|RENAME/i);
  });
});
