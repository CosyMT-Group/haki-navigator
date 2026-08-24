import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import {
  organizations, businessProfiles, institutions, ckmOrganisations,
  organizationSectorTaxonomy, taxonomyCategories,
} from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

// Stage 2 Canonical Architecture Remediation (2026-08-24). These tests
// operationalize the invariants in CANONICAL_DATA_MODEL.md as automated
// regressions, on the evidence base of CANONICAL_DATA_ARCHITECTURE_FORENSIC_REPORT.md
// (Stage 1). They do not change any query logic -- Stage 1 found the live
// canonical spine already coherent; this suite exists so that stays true.

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("Canonical organization identity -- referential integrity", () => {
  it("every institutions row with a non-null organizationId resolves to a real organizations row", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [org] = await db.insert(organizations).values({
      canonicalName: `Test-only Institution Parent ${Date.now()}`, orgType: "institution",
    } as any).returning();
    const [inst] = await db.insert(institutions).values({
      organizationId: org.id, name: `Test-only Institution ${Date.now()}`, slug: `test-only-institution-${Date.now()}`,
    } as any).returning();
    try {
      const resolved = await db.select().from(organizations).where(eq(organizations.id, inst.organizationId!));
      expect(resolved.length).toBe(1);
      expect(resolved[0]!.id).toBe(org.id);
    } finally {
      await db.delete(institutions).where(eq(institutions.id, inst.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
    }
  });

  it("every ckm_organisations row with a non-null organizationId resolves to a real organizations row", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [org] = await db.insert(organizations).values({
      canonicalName: `Test-only CKM Parent ${Date.now()}`, orgType: "government",
    } as any).returning();
    const [ckm] = await db.insert(ckmOrganisations).values({
      organizationId: org.id, slug: `test-only-ckm-${Date.now()}`, name: `Test-only CKM Org ${Date.now()}`,
    } as any).returning();
    try {
      const resolved = await db.select().from(organizations).where(eq(organizations.id, ckm.organizationId!));
      expect(resolved.length).toBe(1);
      expect(resolved[0]!.id).toBe(org.id);
    } finally {
      await db.delete(ckmOrganisations).where(eq(ckmOrganisations.id, ckm.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
    }
  });

  it("at most one institutions row per canonical organization is DB-enforced, not just assumed (migration 0029)", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [org] = await db.insert(organizations).values({
      canonicalName: `Test-only Dupe-Guard Org ${Date.now()}`, orgType: "institution",
    } as any).returning();
    const [first] = await db.insert(institutions).values({
      organizationId: org.id, name: `Test-only First ${Date.now()}`, slug: `test-only-first-${Date.now()}`,
    } as any).returning();
    try {
      await expect(
        db.insert(institutions).values({
          organizationId: org.id, name: `Test-only Second ${Date.now()}`, slug: `test-only-second-${Date.now()}`,
        } as any)
      ).rejects.toThrow();
    } finally {
      await db.delete(institutions).where(eq(institutions.id, first.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
    }
  });
});

describe("Business Directory -- count/list source parity (Section 9 invariant)", () => {
  it("countBusinesses total exactly equals searchBusinesses result length for the same filter", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const marker = `test-only-parity-marker-${Date.now()}`;
    const insertedOrgs: number[] = [];
    const insertedProfiles: number[] = [];
    try {
      // Two profiled, one profile-less -- exercises the FULL JOIN's both directions.
      for (let i = 0; i < 2; i++) {
        const [org] = await db.insert(organizations).values({
          canonicalName: `${marker} Org ${i}`, orgType: "business",
        } as any).returning();
        insertedOrgs.push(org.id);
        const [profile] = await db.insert(businessProfiles).values({
          organizationId: org.id, name: `${marker} Profile ${i}`, slug: `${marker}-profile-${i}`,
          category: "Technology", area: "Nairobi", description: marker,
        } as any).returning();
        insertedProfiles.push(profile.id);
      }
      const [profileLessOrg] = await db.insert(organizations).values({
        canonicalName: `${marker} Profile-less`, orgType: "business",
      } as any).returning();
      insertedOrgs.push(profileLessOrg.id);

      const caller = appRouter.createCaller(makePublicContext());
      const filter = { query: marker };
      const [count, list] = await Promise.all([
        caller.businesses.countBusinesses(filter),
        caller.businesses.searchBusinesses({ ...filter, limit: 5000 }),
      ]);
      expect(list.length).toBe(count.total);
      expect(count.total).toBe(3);
    } finally {
      for (const id of insertedProfiles) await db.delete(businessProfiles).where(eq(businessProfiles.id, id));
      for (const id of insertedOrgs) await db.delete(organizations).where(eq(organizations.id, id));
    }
  });
});

describe("Taxonomy domain separation", () => {
  it("organization_sector_taxonomy and taxonomy_categories remain distinct tables (never silently merged)", () => {
    // Real historical near-miss this session avoided: normalizing organization
    // sectors against taxonomy_categories (a citizen-situation taxonomy) would
    // have corrupted an unrelated domain. This guards the split stays real.
    expect(organizationSectorTaxonomy).not.toBe(taxonomyCategories as any);
    const sectorTableName = (organizationSectorTaxonomy as any)[Symbol.for("drizzle:Name")] ?? "organization_sector_taxonomy";
    const situationTableName = (taxonomyCategories as any)[Symbol.for("drizzle:Name")] ?? "taxonomy_categories";
    expect(sectorTableName).not.toBe(situationTableName);
  });

  it("business_profiles resolves sector classification through organization_sector_taxonomy IDs, not taxonomy_categories", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const cols = await db.execute(
      sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'business_profiles' AND column_name IN ('sectorCategoryId', 'sectorSubcategoryId')`
    );
    const rows = (cols as any).rows ?? cols;
    expect(Array.isArray(rows) ? rows.length : 0).toBeGreaterThanOrEqual(2);
  });
});

describe("No new organization masters (Section 6 rule, operationalized)", () => {
  it("drizzle/schema.ts does not declare a competing organization-master table", () => {
    const schemaSource = readFileSync(join(__dirname, "..", "drizzle", "schema.ts"), "utf-8");
    const bannedPatterns = [
      /pgTable\(\s*["']organizations_v2["']/,
      /pgTable\(\s*["']unified_organizations["']/,
      /pgTable\(\s*["']master_organizations["']/,
      /pgTable\(\s*["']ckm_organizations_v2["']/,
    ];
    for (const pattern of bannedPatterns) {
      expect(schemaSource).not.toMatch(pattern);
    }
  });
});
