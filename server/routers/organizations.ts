/**
 * Organizations — cross-type concerns for the canonical organization
 * identity, added 2026-08-27 alongside the /organizations umbrella page.
 *
 * Not a second organization identity system and not a new search engine:
 * this queries the same three domain tables (business_profiles,
 * ckm_organisations, institutions) the existing Business Directory,
 * Government Directory, and Institutions pages already query individually,
 * just merged into one result set for the global search experience, which
 * previously had no way to return an organization result at all.
 */
import { z } from "zod";
import { router, publicProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { businessProfiles, ckmOrganisations, institutions, organizationSectorTaxonomy } from "../../drizzle/schema";
import { ilike, eq, and, isNull, sql } from "drizzle-orm";

export type OrganizationSearchKind = "business" | "government" | "institution";

export interface OrganizationSearchResult {
  organizationId: number;
  kind: OrganizationSearchKind;
  name: string;
  description: string | null;
  href: string;
}

export const organizationsRouter = router({
  // Real per-type limit, not a single fixed total -- so a query matching
  // one business and one ministry doesn't let the business crowd out the
  // government result (or vice versa) before the citizen ever sees it.
  search: publicProcedure
    .input(z.object({ query: z.string().trim().min(1), limitPerType: z.number().min(1).max(10).default(5) }))
    .query(async ({ input }): Promise<OrganizationSearchResult[]> => {
      const db = await getDb();
      if (!db) return [];
      const term = `%${input.query}%`;

      const [bizRows, govRows, instRows] = await Promise.all([
        db.select({
          organizationId: businessProfiles.organizationId,
          name: businessProfiles.name,
          description: businessProfiles.description,
          slug: businessProfiles.slug,
        }).from(businessProfiles)
          .where(ilike(businessProfiles.name, term))
          .limit(input.limitPerType),

        db.select({
          organizationId: ckmOrganisations.organizationId,
          name: ckmOrganisations.name,
          description: ckmOrganisations.description,
          slug: ckmOrganisations.slug,
        }).from(ckmOrganisations)
          .where(and(ilike(ckmOrganisations.name, term), eq(ckmOrganisations.isActive, true)))
          .limit(input.limitPerType),

        // Excludes institutions already merged onto an existing business
        // (see project_institutions_duplicate memory) -- same left-join
        // exclusion institutions.listPublic already uses, so a merged
        // duplicate never appears as a second, phantom search result for
        // the same real organization.
        db.select({
          organizationId: institutions.organizationId,
          name: institutions.name,
          description: institutions.description,
          slug: institutions.slug,
        }).from(institutions)
          .leftJoin(businessProfiles, eq(businessProfiles.organizationId, institutions.organizationId))
          .where(and(ilike(institutions.name, term), isNull(businessProfiles.id)))
          .limit(input.limitPerType),
      ]);

      const results: OrganizationSearchResult[] = [];
      for (const r of bizRows) {
        if (r.organizationId == null) continue;
        results.push({ organizationId: r.organizationId, kind: "business", name: r.name, description: r.description, href: `/directory/${r.slug}` });
      }
      for (const r of govRows) {
        if (r.organizationId == null) continue;
        results.push({ organizationId: r.organizationId, kind: "government", name: r.name, description: r.description, href: `/knowledge/organisations/${r.slug}` });
      }
      for (const r of instRows) {
        if (r.organizationId == null) continue;
        results.push({ organizationId: r.organizationId, kind: "institution", name: r.name, description: r.description, href: `/institutions/${r.slug}` });
      }
      return results;
    }),

  // The full flat taxonomy (Sector -> Industry -> Sub-industry ->
  // Specialization), shaped for client-side tree-building the same way
  // TaxonomyNav.tsx's buildBrowseHierarchy already consumes a flat
  // slug/parentSlug/label list for the (unrelated) citizen-intent taxonomy.
  getTaxonomyTree: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select({
      id: organizationSectorTaxonomy.id,
      slug: organizationSectorTaxonomy.slug,
      parentSlug: organizationSectorTaxonomy.parentSlug,
      label: organizationSectorTaxonomy.label,
      description: organizationSectorTaxonomy.description,
      level: organizationSectorTaxonomy.level,
      isLeaf: organizationSectorTaxonomy.isLeaf,
      sortOrder: organizationSectorTaxonomy.sortOrder,
    })
      .from(organizationSectorTaxonomy)
      .where(eq(organizationSectorTaxonomy.isActive, true))
      .orderBy(organizationSectorTaxonomy.sortOrder, organizationSectorTaxonomy.label);
  }),

  // Direct children of one node, for lazy-loading a cascading picker without
  // fetching the whole tree.
  getTaxonomyChildren: publicProcedure
    .input(z.object({ parentSlug: z.string().nullable() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select({
        id: organizationSectorTaxonomy.id,
        slug: organizationSectorTaxonomy.slug,
        label: organizationSectorTaxonomy.label,
        description: organizationSectorTaxonomy.description,
        level: organizationSectorTaxonomy.level,
        isLeaf: organizationSectorTaxonomy.isLeaf,
      })
        .from(organizationSectorTaxonomy)
        .where(input.parentSlug === null
          ? and(isNull(organizationSectorTaxonomy.parentSlug), eq(organizationSectorTaxonomy.isActive, true))
          : and(eq(organizationSectorTaxonomy.parentSlug, input.parentSlug), eq(organizationSectorTaxonomy.isActive, true)))
        .orderBy(organizationSectorTaxonomy.sortOrder, organizationSectorTaxonomy.label);
    }),

  // Actual, listable organization records for a Level-0 sector (and every
  // descendant node) -- countBySector answers "how many," this answers
  // "which ones." Without this, the landing page's sector tiles showed a
  // real, correct count while every deeper page that's supposed to list
  // those same organizations (business_profiles-only queries) returned zero
  // results for anything classified under ckm_organisations -- the count
  // was real, but nothing behind it was ever visible.
  browseBySector: publicProcedure
    .input(z.object({ sectorLabel: z.string(), limit: z.number().min(1).max(100).default(50) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const result = await db.execute(sql`
        WITH RECURSIVE d AS (
          SELECT id, slug FROM organization_sector_taxonomy WHERE label = ${input.sectorLabel} AND "parentSlug" IS NULL
          UNION ALL
          SELECT t2.id, t2.slug FROM organization_sector_taxonomy t2 JOIN d ON t2."parentSlug" = d.slug
        )
        SELECT c.id, c.name, c.slug, c.acronym, c."orgType", c.description, c.website,
               c."verificationStatus", c."lastVerifiedAt"
        FROM ckm_organisations c
        WHERE c."sectorTaxonomyId" IN (SELECT id FROM d)
          AND c."isActive" = true
        ORDER BY c.name
        LIMIT ${input.limit};
      `);
      return (result.rows ?? result) as Array<{
        id: number; name: string; slug: string; acronym: string | null; orgType: string;
        description: string | null; website: string | null; verificationStatus: string;
        lastVerifiedAt: string | null;
      }>;
    }),

  // Organization count per Level-0 sector, including every descendant node
  // (a business classified under Finance -> Banking -> Commercial Banks
  // counts toward "Financial Services"), across all three domain tables.
  // One recursive query instead of walking the tree in application code.
  countBySector: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const result = await db.execute(sql`
      WITH RECURSIVE descendants AS (
        SELECT id, slug, label, "sortOrder" FROM organization_sector_taxonomy WHERE "parentSlug" IS NULL AND "isActive" = true
        UNION ALL
        SELECT t.id, t.slug, d.label, d."sortOrder" FROM organization_sector_taxonomy t
        JOIN descendants d ON t."parentSlug" = d.slug
      )
      SELECT d.label, d."sortOrder",
        (SELECT count(*)::int FROM business_profiles b WHERE b."sectorTaxonomyId" IN (SELECT id FROM descendants WHERE label = d.label))
        + (SELECT count(*)::int FROM ckm_organisations c WHERE c."sectorTaxonomyId" IN (SELECT id FROM descendants WHERE label = d.label))
        AS count
      FROM (SELECT DISTINCT label, "sortOrder" FROM descendants) d
      ORDER BY d."sortOrder", d.label;
    `);
    return (result.rows ?? result) as Array<{ label: string; sortOrder: number; count: number }>;
  }),
});
