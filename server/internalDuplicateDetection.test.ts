import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { ckmOrganisations, businessProfiles, institutions } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

function makeAdminContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "admin", openId: `internal-dup-test-${userId}`, name: "Internal Duplicate Test Admin" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `internal-dup-test-${userId}`, name: "Internal Duplicate Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Deferred Work Audit remediation, Phase 5 — every reconciliation tool
// built in earlier phases compares two DIFFERENT tables (business_profiles
// vs ckm_organisations, institutions vs business_profiles, etc). None look
// for a table duplicating itself, which turned out to be the real cause of
// the "Kenya Revenue Authority appears twice" oddity the reconciliation
// report noted — it isn't a cross-table gap, ckm_organisations itself
// contains the same real authority as two separate rows. This suite
// proves the read-only detection tool, using isolated test-only fixtures
// (never assumes production-seeded duplicates will still be there).
describe("Internal (same-table) duplicate detection — authorization", () => {
  it("a non-admin cannot run any internal duplicate scan", async () => {
    const caller = appRouter.createCaller(makeUserContext(970_100_200));
    await expect(caller.businesses.adminFindDuplicateCkmOrganisations()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.businesses.adminFindDuplicateBusinessProfiles()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.institutions.adminFindDuplicateInstitutions()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("Internal (same-table) duplicate detection — real grouping behavior", () => {
  it("finds a real, isolated ckm_organisations self-duplicate by exact name match", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const uniqueName = `Test-only Internal Duplicate Authority ${Date.now()}`;
    const [rowA] = await db.insert(ckmOrganisations).values({
      slug: `internal-dup-a-${Date.now()}`, name: uniqueName, jurisdictionCode: "KE",
    } as any).returning();
    const [rowB] = await db.insert(ckmOrganisations).values({
      slug: `internal-dup-b-${Date.now()}`, name: uniqueName, jurisdictionCode: "KE",
    } as any).returning();

    try {
      const adminCaller = appRouter.createCaller(makeAdminContext(970_300_400));
      const groups = await adminCaller.businesses.adminFindDuplicateCkmOrganisations();
      const match = groups.find((g: any) => g.name === uniqueName);
      expect(match).toBeDefined();
      expect(match!.rows.length).toBe(2);
      expect(match!.rows.map((r: any) => r.id).sort()).toEqual([rowA!.id, rowB!.id].sort());
    } finally {
      await db.delete(ckmOrganisations).where(eq(ckmOrganisations.id, rowA!.id));
      await db.delete(ckmOrganisations).where(eq(ckmOrganisations.id, rowB!.id));
    }
  });

  it("does not surface a name that appears only once", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const uniqueName = `Test-only Unique Authority ${Date.now()}`;
    const [row] = await db.insert(ckmOrganisations).values({
      slug: `internal-unique-${Date.now()}`, name: uniqueName, jurisdictionCode: "KE",
    } as any).returning();

    try {
      const adminCaller = appRouter.createCaller(makeAdminContext(970_500_600));
      const groups = await adminCaller.businesses.adminFindDuplicateCkmOrganisations();
      expect(groups.some((g: any) => g.name === uniqueName)).toBe(false);
    } finally {
      await db.delete(ckmOrganisations).where(eq(ckmOrganisations.id, row!.id));
    }
  });

  it("finds a real, isolated business_profiles self-duplicate", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const uniqueName = `Test-only Internal Duplicate Business ${Date.now()}`;
    const orgAId = await createTestOrganization(db, uniqueName);
    const orgBId = await createTestOrganization(db, uniqueName);
    const [rowA] = await db.insert(businessProfiles).values({
      organizationId: orgAId, name: uniqueName, slug: `internal-dup-bp-a-${Date.now()}`, area: "Test-only validation record", category: "Technology",
    } as any).returning();
    const [rowB] = await db.insert(businessProfiles).values({
      organizationId: orgBId, name: uniqueName, slug: `internal-dup-bp-b-${Date.now()}`, area: "Test-only validation record", category: "Technology",
    } as any).returning();

    try {
      const adminCaller = appRouter.createCaller(makeAdminContext(970_700_800));
      const groups = await adminCaller.businesses.adminFindDuplicateBusinessProfiles();
      const match = groups.find((g: any) => g.name === uniqueName);
      expect(match).toBeDefined();
      expect(match!.rows.length).toBe(2);
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, rowA!.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, rowB!.id));
      await deleteTestOrganization(db, orgAId);
      await deleteTestOrganization(db, orgBId);
    }
  });

  it("finds a real, isolated institutions self-duplicate", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const uniqueName = `Test-only Internal Duplicate Institution ${Date.now()}`;
    const orgAId = await createTestOrganization(db, uniqueName, "institution");
    const orgBId = await createTestOrganization(db, uniqueName, "institution");
    const [rowA] = await db.insert(institutions).values({
      organizationId: orgAId, name: uniqueName, slug: `internal-dup-inst-a-${Date.now()}`, institutionType: "state_agency",
    } as any).returning();
    const [rowB] = await db.insert(institutions).values({
      organizationId: orgBId, name: uniqueName, slug: `internal-dup-inst-b-${Date.now()}`, institutionType: "state_agency",
    } as any).returning();

    try {
      const adminCaller = appRouter.createCaller(makeAdminContext(970_900_100));
      const groups = await adminCaller.institutions.adminFindDuplicateInstitutions();
      const match = groups.find((g: any) => g.name === uniqueName);
      expect(match).toBeDefined();
      expect(match!.rows.length).toBe(2);
    } finally {
      await db.delete(institutions).where(eq(institutions.id, rowA!.id));
      await db.delete(institutions).where(eq(institutions.id, rowB!.id));
      await deleteTestOrganization(db, orgAId);
      await deleteTestOrganization(db, orgBId);
    }
  });
});

describe("Internal (same-table) duplicate detection — UI wiring", () => {
  it("the admin business directory surfaces internal duplicates as a distinct, informational (non-bulk-action) section", () => {
    const source = projectFile("client", "src", "pages", "AdminBusinesses.tsx");
    expect(source).toContain("trpc.businesses.adminFindDuplicateCkmOrganisations.useQuery");
    expect(source).toContain("trpc.businesses.adminFindDuplicateBusinessProfiles.useQuery");
    expect(source).toContain("trpc.institutions.adminFindDuplicateInstitutions.useQuery");
    // Deliberately no bulk-merge mutation for these -- merging same-table
    // rows requires migrating child records, left for a human to do by hand.
    expect(source).not.toContain("adminMergeDuplicate");
  });
});
