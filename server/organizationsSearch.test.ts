import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { organizations, organizationNames, businessProfiles, ckmOrganisations, institutions } from "../drizzle/schema";
import { eq } from "drizzle-orm";

/**
 * Cross-type organization discoverability, now asserted against
 * `searchOrganizations` -- the procedure the frontend actually calls.
 *
 * History (scale mission, HAKI_SCALE_ARCHITECTURE.md §11 item 5): these
 * properties were originally written against a legacy `organizations.search`
 * procedure that did unanchored `ILIKE '%term%'` across business_profiles,
 * ckm_organisations and institutions. `UniversalSearch.tsx` was later
 * upgraded to `searchOrganizations` (exact/prefix/full-text/trigram over the
 * canonical `organization_names` table), leaving the legacy procedure with
 * ZERO callers outside its own tests -- a second, unindexed search path kept
 * alive only by the tests covering it.
 *
 * Rather than deleting those tests along with the dead procedure, the
 * behaviour they protected was ported here first, so retiring the legacy path
 * could be shown not to lose coverage. Two preconditions were verified
 * directly against production before retiring it:
 *   1. Zero callers outside this file.
 *   2. All 3,433 active organizations have at least one `organization_names`
 *      row -- i.e. the canonical-names table the live path searches genuinely
 *      covers the whole active set, with no organization invisible to it.
 */

function makeContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

/**
 * Register a canonical name, mirroring what `organizationOrchestration.ts`
 * does on real organization creation -- the live search path resolves through
 * `organization_names`, so a fixture that skipped this would be testing a
 * state the application never actually produces.
 */
async function nameOrg(db: any, organizationId: number, nameText: string) {
  await db.insert(organizationNames).values({ organizationId, nameText, nameType: "legal", isPrimary: true });
}

describe("searchOrganizations — cross-type organization discoverability", () => {
  it("finds a business, a government body, and an institution, each resolving its own canonical organizationId with no cross-contamination", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");
    const suffix = Date.now();
    const caller = appRouter.createCaller(makeContext());
    const uniqueToken = `Zzzqx${suffix}`;

    const [bizOrg] = await db.insert(organizations).values({ canonicalName: `${uniqueToken} Biz Co`, orgType: "business" }).returning();
    const [govOrg] = await db.insert(organizations).values({ canonicalName: `${uniqueToken} Gov Body`, orgType: "government" }).returning();
    const [instOrg] = await db.insert(organizations).values({ canonicalName: `${uniqueToken} Institution`, orgType: "institution" }).returning();

    const [bizRow] = await db.insert(businessProfiles).values({
      organizationId: bizOrg.id, name: `${uniqueToken} Biz Co`, slug: `test-search-biz-${suffix}`, category: "Technology", area: "Nairobi",
    }).returning();
    const [ckmRow] = await db.insert(ckmOrganisations).values({
      organizationId: govOrg.id, slug: `test-search-gov-${suffix}`, name: `${uniqueToken} Gov Body`, orgType: "government", jurisdictionCode: "KE",
    }).returning();
    const [instRow] = await db.insert(institutions).values({
      organizationId: instOrg.id, name: `${uniqueToken} Institution`, slug: `test-search-inst-${suffix}`,
    }).returning();

    await nameOrg(db, bizOrg.id, `${uniqueToken} Biz Co`);
    await nameOrg(db, govOrg.id, `${uniqueToken} Gov Body`);
    await nameOrg(db, instOrg.id, `${uniqueToken} Institution`);

    try {
      const results = await caller.organizations.searchOrganizations({ query: uniqueToken });
      expect(results.length).toBe(3);

      const biz = results.find((r) => r.kind === "business");
      expect(biz?.organizationId).toBe(bizOrg.id);
      expect(biz?.href).toBe(`/directory/${bizRow.slug}`);

      const gov = results.find((r) => r.kind === "government");
      expect(gov?.organizationId).toBe(govOrg.id);
      expect(gov?.href).toBe(`/knowledge/organisations/${ckmRow.slug}`);

      const inst = results.find((r) => r.kind === "institution");
      expect(inst?.organizationId).toBe(instOrg.id);
      expect(inst?.href).toBe(`/institutions/${instRow.slug}`);

      // No result's organizationId may leak onto a different kind's result.
      expect(new Set(results.map((r) => r.organizationId)).size).toBe(3);
    } finally {
      await db.delete(organizationNames).where(eq(organizationNames.organizationId, bizOrg.id));
      await db.delete(organizationNames).where(eq(organizationNames.organizationId, govOrg.id));
      await db.delete(organizationNames).where(eq(organizationNames.organizationId, instOrg.id));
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
    const uniqueToken = `Yyzqw${suffix}`;

    const [org] = await db.insert(organizations).values({ canonicalName: `${uniqueToken} Merged Co`, orgType: "business" }).returning();
    const [bizRow] = await db.insert(businessProfiles).values({
      organizationId: org.id, name: `${uniqueToken} Merged Co`, slug: `test-merged-biz-${suffix}`, category: "Technology", area: "Nairobi",
    }).returning();
    // Same organizationId as the business -- the post-merge state. The live
    // path excludes the phantom structurally, by grouping on organizationId
    // (DISTINCT ON) rather than by a hand-maintained exclusion clause, and
    // resolves `kind` with business taking precedence.
    const [instRow] = await db.insert(institutions).values({
      organizationId: org.id, name: `${uniqueToken} Merged Co`, slug: `test-merged-inst-${suffix}`,
    }).returning();
    await nameOrg(db, org.id, `${uniqueToken} Merged Co`);

    try {
      const results = await caller.organizations.searchOrganizations({ query: uniqueToken });
      expect(results.length).toBe(1);
      expect(results[0]!.kind).toBe("business");
      expect(results[0]!.organizationId).toBe(org.id);
    } finally {
      await db.delete(organizationNames).where(eq(organizationNames.organizationId, org.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, bizRow.id));
      await db.delete(institutions).where(eq(institutions.id, instRow.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("returns an empty array, not an error, for a query matching nothing", async () => {
    const caller = appRouter.createCaller(makeContext());
    const results = await caller.organizations.searchOrganizations({ query: "zzzznonexistentorgxyz12345" });
    expect(results).toEqual([]);
  }, 60000);

  it("only returns active organizations", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");
    const suffix = Date.now();
    const caller = appRouter.createCaller(makeContext());
    const uniqueToken = `Wwarc${suffix}`;

    const [archived] = await db.insert(organizations).values({
      canonicalName: `${uniqueToken} Archived Co`, orgType: "business", status: "archived",
    }).returning();
    await nameOrg(db, archived.id, `${uniqueToken} Archived Co`);

    try {
      const results = await caller.organizations.searchOrganizations({ query: uniqueToken });
      expect(results).toEqual([]);
    } finally {
      await db.delete(organizationNames).where(eq(organizationNames.organizationId, archived.id));
      await db.delete(organizations).where(eq(organizations.id, archived.id));
    }
  }, 60000);
});
