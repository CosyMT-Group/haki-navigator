import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { organizations, businessProfiles, ckmOrganisations, institutions } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// 2026-08-27: UniversalSearch (global ⌘K search) previously could never
// return an organization result at all -- its entity-type filters only
// covered workflow/life_event/knowledge_article/taxonomy. organizations.search
// closes that gap by querying the same three domain tables the existing
// Business/Government/Institutions directories already query individually.
// This proves: correct per-type routing, resolution via the real canonical
// organizationId (not just a business_profiles/ckm/institutions row id in
// isolation), and zero cross-organization identity contamination.

function makeContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("organizations.search — cross-type organization discoverability", () => {
  it("finds a business, a government body, and an institution by name, each resolving its own canonical organizationId with no cross-contamination", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");
    const suffix = Date.now();
    const caller = appRouter.createCaller(makeContext());

    const [bizOrg] = await db.insert(organizations).values({ canonicalName: "Test Search Biz", orgType: "business" }).returning();
    const [govOrg] = await db.insert(organizations).values({ canonicalName: "Test Search Gov", orgType: "government" }).returning();
    const [instOrg] = await db.insert(organizations).values({ canonicalName: "Test Search Inst", orgType: "institution" }).returning();

    const uniqueToken = `Zzzqx${suffix}`;
    const [bizRow] = await db.insert(businessProfiles).values({
      organizationId: bizOrg.id, name: `${uniqueToken} Biz Co`, slug: `test-search-biz-${suffix}`, category: "Technology", area: "Nairobi",
    }).returning();
    const [ckmRow] = await db.insert(ckmOrganisations).values({
      organizationId: govOrg.id, slug: `test-search-gov-${suffix}`, name: `${uniqueToken} Gov Body`, orgType: "government", jurisdictionCode: "KE",
    }).returning();
    const [instRow] = await db.insert(institutions).values({
      organizationId: instOrg.id, name: `${uniqueToken} Institution`, slug: `test-search-inst-${suffix}`,
    }).returning();

    try {
      const results = await caller.organizations.search({ query: uniqueToken });
      expect(results.length).toBe(3);

      const biz = results.find(r => r.kind === "business");
      expect(biz?.organizationId).toBe(bizOrg.id);
      expect(biz?.href).toBe(`/directory/${bizRow.slug}`);

      const gov = results.find(r => r.kind === "government");
      expect(gov?.organizationId).toBe(govOrg.id);
      expect(gov?.href).toBe(`/knowledge/organisations/${ckmRow.slug}`);

      const inst = results.find(r => r.kind === "institution");
      expect(inst?.organizationId).toBe(instOrg.id);
      expect(inst?.href).toBe(`/institutions/${instRow.slug}`);

      // Cross-contamination check: no result's organizationId leaks onto a
      // different kind's result.
      const orgIds = results.map(r => r.organizationId);
      expect(new Set(orgIds).size).toBe(3);
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, bizRow.id));
      await db.delete(ckmOrganisations).where(eq(ckmOrganisations.id, ckmRow.id));
      await db.delete(institutions).where(eq(institutions.id, instRow.id));
      await db.delete(organizations).where(eq(organizations.id, bizOrg.id));
      await db.delete(organizations).where(eq(organizations.id, govOrg.id));
      await db.delete(organizations).where(eq(organizations.id, instOrg.id));
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("excludes an institution already merged onto an existing business from appearing as a second, phantom result", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");
    const suffix = Date.now();
    const caller = appRouter.createCaller(makeContext());

    const [org] = await db.insert(organizations).values({ canonicalName: "Test Merged Org", orgType: "business" }).returning();
    const uniqueToken = `Yyzqw${suffix}`;
    const [bizRow] = await db.insert(businessProfiles).values({
      organizationId: org.id, name: `${uniqueToken} Merged Co`, slug: `test-merged-biz-${suffix}`, category: "Technology", area: "Nairobi",
    }).returning();
    // Same organizationId as the business -- simulates the post-merge state
    // institutions.listPublic's exclusion logic (and this router's) must respect.
    const [instRow] = await db.insert(institutions).values({
      organizationId: org.id, name: `${uniqueToken} Merged Co`, slug: `test-merged-inst-${suffix}`,
    }).returning();

    try {
      const results = await caller.organizations.search({ query: uniqueToken });
      expect(results.length).toBe(1);
      expect(results[0]!.kind).toBe("business");
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, bizRow.id));
      await db.delete(institutions).where(eq(institutions.id, instRow.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("returns an empty array, not an error, for a query matching nothing", async () => {
    const caller = appRouter.createCaller(makeContext());
    const results = await caller.organizations.search({ query: "zzzznonexistentorgxyz12345" });
    expect(results).toEqual([]);
  });
});
