import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { institutions, businessProfiles } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

function makeAdminContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "admin", openId: `institution-bridge-test-${userId}`, name: "Institution Bridge Test Admin" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `institution-bridge-test-${userId}`, name: "Institution Bridge Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Foundational Remediation reconciliation follow-up: a direct query of the
// live database (run while writing the reconciliation's closing report)
// found 43 institutions rows exact-name-matching a business_profiles row
// under a different organizationId -- seeded independently, with no
// tooling to find or resolve the overlap. This suite proves the real,
// re-runnable reconciliation capability, mirroring the pattern already
// proven for businesses.adminFindUnlinkedCkmOverlaps and
// partners.adminFindUnlinkedPartnerOverlaps. institutions carries no seed
// data in this test environment, so this suite creates its own isolated,
// clearly-marked test-only overlap rather than assuming one exists.
describe("Institution organization bridge — reconciling institutions with the business directory", () => {
  // institutions.organizationId / business_profiles.organizationId are NOT
  // NULL (migration 0071) -- this fixture predates that migration and used
  // to leave both null to simulate "neither side reconciled yet". The
  // router's own sameCanonicalIdentity check (institutions.ts) treats any
  // two DIFFERENT non-null organizationIds the same as "not yet
  // reconciled" (its comment: "both still null is not sameness"), so two
  // distinct disposable organizations rows reproduce the identical
  // unreconciled-overlap scenario without violating the constraint.
  async function makeOverlapFixture(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, name: string) {
    const institutionOrgId = await createTestOrganization(db, name, "institution");
    const businessOrgId = await createTestOrganization(db, name, "business");
    const [institution] = await db.insert(institutions).values({
      organizationId: institutionOrgId,
      name, slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-inst-${Date.now()}`,
      institutionType: "state_agency",
    } as any).returning();
    const [business] = await db.insert(businessProfiles).values({
      organizationId: businessOrgId,
      name, slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-bp-${Date.now()}`,
      area: "Test-only validation record", category: "Government-owned businesses",
    } as any).returning();
    return { institution: institution!, business: business!, institutionOrgId, businessOrgId };
  }

  async function cleanupFixture(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, institutionId: number, businessProfileId: number) {
    await db.delete(institutions).where(eq(institutions.id, institutionId));
    await db.delete(businessProfiles).where(eq(businessProfiles.id, businessProfileId));
  }

  it("a non-admin cannot run the reconciliation scan or auto-link", async () => {
    const caller = appRouter.createCaller(makeUserContext(992_100_200));
    await expect(caller.institutions.adminFindUnlinkedInstitutionOverlaps()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.institutions.adminAutoLinkUnambiguousInstitutionOverlaps()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("finds a real institution/business_profiles overlap, since neither side has a canonical identity yet", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const { institution, business, institutionOrgId, businessOrgId } = await makeOverlapFixture(db, `Reconciliation Scan Test Authority ${Date.now()}`);

    try {
      const adminCaller = appRouter.createCaller(makeAdminContext(992_300_400));
      const candidates = await adminCaller.institutions.adminFindUnlinkedInstitutionOverlaps();
      const match = candidates.find((c: any) => c.institutionId === institution.id);
      expect(match).toBeDefined();
      expect(match!.businessProfileId).toBe(business.id);
    } finally {
      await cleanupFixture(db, institution.id, business.id);
      await deleteTestOrganization(db, institutionOrgId);
      await deleteTestOrganization(db, businessOrgId);
    }
  });

  it("auto-link resolves the overlap onto one canonical identity, and is idempotent", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const { institution, business, institutionOrgId, businessOrgId } = await makeOverlapFixture(db, `Reconciliation Auto-Link Test Authority ${Date.now()}`);

    try {
      const adminCaller = appRouter.createCaller(makeAdminContext(992_500_600));

      const firstRun = await adminCaller.institutions.adminAutoLinkUnambiguousInstitutionOverlaps();
      expect(firstRun.pairs.some((p: any) => p.institutionId === institution.id)).toBe(true);

      const [refreshedInstitution] = await db.select().from(institutions).where(eq(institutions.id, institution.id)).limit(1);
      const [refreshedBusiness] = await db.select().from(businessProfiles).where(eq(businessProfiles.id, business.id)).limit(1);
      expect(refreshedInstitution!.organizationId).not.toBeNull();
      expect(refreshedInstitution!.organizationId).toBe(refreshedBusiness!.organizationId);

      // Re-running finds nothing left to link for this pair -- already
      // sharing one canonical identity is never re-linked or double-linked.
      const secondRun = await adminCaller.institutions.adminAutoLinkUnambiguousInstitutionOverlaps();
      expect(secondRun.pairs.some((p: any) => p.institutionId === institution.id)).toBe(false);
    } finally {
      await cleanupFixture(db, institution.id, business.id);
      await deleteTestOrganization(db, institutionOrgId);
      await deleteTestOrganization(db, businessOrgId);
    }
  });

  it("does not surface a pair that already shares one canonical identity", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const { institution, business, institutionOrgId, businessOrgId } = await makeOverlapFixture(db, `Reconciliation Already-Linked Test Authority ${Date.now()}`);
    const adminCaller = appRouter.createCaller(makeAdminContext(992_700_800));

    try {
      await adminCaller.institutions.adminAutoLinkUnambiguousInstitutionOverlaps();
      const candidates = await adminCaller.institutions.adminFindUnlinkedInstitutionOverlaps();
      expect(candidates.some((c: any) => c.institutionId === institution.id)).toBe(false);
    } finally {
      await cleanupFixture(db, institution.id, business.id);
      await deleteTestOrganization(db, institutionOrgId);
      await deleteTestOrganization(db, businessOrgId);
    }
  });
});

describe("Institution organization bridge — UI wiring", () => {
  it("the admin business directory surfaces institution duplicate identities with a real, callable resolution action", () => {
    const source = projectFile("client", "src", "pages", "AdminBusinesses.tsx");
    expect(source).toContain("trpc.institutions.adminFindUnlinkedInstitutionOverlaps.useQuery");
    expect(source).toContain("trpc.institutions.adminAutoLinkUnambiguousInstitutionOverlaps.useMutation");
  });
});
