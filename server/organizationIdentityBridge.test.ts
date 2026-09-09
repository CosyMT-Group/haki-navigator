import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { businessProfiles, ckmOrganisations } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

function makeUserContext(userId: number, role: "citizen" | "admin" = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `identity-bridge-test-${userId}`, name: "Identity Bridge Test User" } as any,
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

// Universal Organization Intelligence audit, Gate 1 fix: "there is more
// than one canonical organization source of truth." The audit found a
// concrete, real case — National Transport and Safety Authority exists as
// an independently-authored row in BOTH business_profiles (slug
// ntsa-kenya) and ckm_organisations (slug national-transport-safety-
// authority) — genuinely duplicated, with no relationship between them.
// This suite proves the real fix: an enforced, admin-gated identity bridge
// that resolves them as one canonical organization, not a physical table
// merge (which would require rewriting governance.ts/institutions.ts/
// ckm.ts and every dependent trust dashboard — a separate, larger,
// deliberately out-of-scope undertaking).
describe("Organization identity bridge — the real NTSA duplicate", () => {
  it("confirms the concrete duplicate this fix targets actually exists in seed data", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [businessRow] = await db.select().from(businessProfiles).where(eq(businessProfiles.slug, "ntsa-kenya")).limit(1);
    const [ckmRow] = await db.select().from(ckmOrganisations).where(eq(ckmOrganisations.slug, "national-transport-safety-authority")).limit(1);

    expect(businessRow).toBeDefined();
    expect(ckmRow).toBeDefined();
    expect(businessRow!.name).toContain("National Transport and Safety Authority");
    expect(ckmRow!.name).toContain("National Transport and Safety Authority");
  });

  it("an unauthenticated caller cannot link organization identities", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await expect(
      caller.businesses.adminLinkCkmOrganisation({ businessProfileId: 1, ckmOrganisationId: 1 })
    ).rejects.toThrow();
  });

  it("a real organization owner (not an admin) cannot link their own organization to a ckm_organisations record — impersonation risk", async () => {
    const caller = appRouter.createCaller(makeUserContext(960_100_200, "citizen"));
    await expect(
      caller.businesses.adminLinkCkmOrganisation({ businessProfileId: 1, ckmOrganisationId: 1 })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("an admin can link the real NTSA rows, and getBusinessProfile then resolves them as one canonical identity", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [businessRow] = await db.select().from(businessProfiles).where(eq(businessProfiles.slug, "ntsa-kenya")).limit(1);
    const [ckmRow] = await db.select().from(ckmOrganisations).where(eq(ckmOrganisations.slug, "national-transport-safety-authority")).limit(1);
    if (!businessRow || !ckmRow) throw new Error("NTSA fixtures unavailable");

    const adminCaller = appRouter.createCaller(makeUserContext(960_300_400, "admin"));

    try {
      const linkResult = await adminCaller.businesses.adminLinkCkmOrganisation({
        businessProfileId: businessRow.id, ckmOrganisationId: ckmRow.id,
      });
      expect(linkResult.success).toBe(true);

      const publicCaller = appRouter.createCaller(makePublicContext());
      const profileResult = await publicCaller.businesses.getBusinessProfile({ slug: "ntsa-kenya" });
      expect(profileResult.governmentRecord).not.toBeNull();
      expect(profileResult.governmentRecord.slug).toBe("national-transport-safety-authority");
      expect(profileResult.governmentRecord.orgType).toBe("government");
    } finally {
      await adminCaller.businesses.adminUnlinkCkmOrganisation({ businessProfileId: businessRow.id });
    }
  });

  it("a ckm_organisations record can be linked to at most one business_profiles row — no duplicate claims", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [ntsaBusiness] = await db.select().from(businessProfiles).where(eq(businessProfiles.slug, "ntsa-kenya")).limit(1);
    const [ntsaCkm] = await db.select().from(ckmOrganisations).where(eq(ckmOrganisations.slug, "national-transport-safety-authority")).limit(1);
    if (!ntsaBusiness || !ntsaCkm) throw new Error("NTSA fixtures unavailable");

    const otherOrgOrgId = await createTestOrganization(db, "Identity Bridge Conflict Test Org");
    const [otherOrg] = await db.insert(businessProfiles).values({
      organizationId: otherOrgOrgId,
      name: "Identity Bridge Conflict Test Org", slug: `identity-bridge-conflict-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
    } as any).returning();

    const adminCaller = appRouter.createCaller(makeUserContext(960_500_600, "admin"));

    try {
      await adminCaller.businesses.adminLinkCkmOrganisation({ businessProfileId: ntsaBusiness.id, ckmOrganisationId: ntsaCkm.id });

      await expect(
        adminCaller.businesses.adminLinkCkmOrganisation({ businessProfileId: otherOrg.id, ckmOrganisationId: ntsaCkm.id })
      ).rejects.toMatchObject({ code: "CONFLICT" });
    } finally {
      await adminCaller.businesses.adminUnlinkCkmOrganisation({ businessProfileId: ntsaBusiness.id });
      await db.delete(businessProfiles).where(eq(businessProfiles.id, otherOrg.id));
      await deleteTestOrganization(db, otherOrgOrgId);
    }
  });

  it("linking a nonexistent ckm_organisations record is rejected, not silently accepted", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [org] = await db.select().from(businessProfiles).limit(1);
    if (!org) throw new Error("No business_profiles fixture available");

    const adminCaller = appRouter.createCaller(makeUserContext(960_700_800, "admin"));
    await expect(
      adminCaller.businesses.adminLinkCkmOrganisation({ businessProfileId: org.id, ckmOrganisationId: 999_999_999 })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("Organization identity bridge — UI wiring and honesty", () => {
  it("an organization without a linked government record shows no fabricated badge", async () => {
    const publicCaller = appRouter.createCaller(makePublicContext());
    const result = await publicCaller.businesses.getBusinessProfile({ slug: "kcb-bank-kenya" });
    expect(result.governmentRecord).toBeNull();
  });

  it("the public profile renders the government-registry badge only from the real linked record, not a static claim", () => {
    const source = projectFile("client", "src", "pages", "BusinessProfile.tsx");
    expect(source).toContain("profileData.governmentRecord");
    expect(source).toContain("government &amp; regulatory registry");
  });

  it("the migration establishes a real uniqueness constraint, not just a bare column", () => {
    const source = projectFile("drizzle", "migrations", "0018_business_profiles_ckm_bridge.sql");
    expect(source).toContain("CREATE UNIQUE INDEX IF NOT EXISTS business_profiles_ckm_organisation_unique");
    expect(source).not.toMatch(/DROP TABLE|ALTER TABLE ckm_organisations DROP/i);
  });
});
