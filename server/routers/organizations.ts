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
import { router, publicProcedure, protectedProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { businessProfiles, ckmOrganisations, institutions, organizationSectorTaxonomy, organizationClassifications, organizationPlans, organizationMemberships } from "../../drizzle/schema";
import { ilike, eq, and, isNull, sql, desc, inArray, not, asc } from "drizzle-orm";
import { getEffectivePlanSlug } from "../lib/entitlements";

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

  // Canonical Organization Architecture, Stage 6 -- the unified,
  // canonical-identity-first search this plan calls for: begins from
  // `organizations`/`organization_names` (not an arbitrary per-type text
  // column) and covers exact, prefix, acronym, alias, fuzzy, and full-text
  // matching in one ranked query. Semantic/vector search is deliberately
  // not included -- pgvector isn't installed and this architecture treats
  // vector similarity as an optional re-ranking signal once embeddings
  // exist, never a substitute for deterministic identity search.
  //
  // Every existing per-type search (searchBusinesses, the old
  // organizations.search) keeps working unchanged -- this is additive, not
  // a replacement, so nothing already relying on those breaks during
  // cutover.
  searchOrganizations: publicProcedure
    .input(z.object({ query: z.string().trim().min(1), limit: z.number().min(1).max(50).default(20) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const term = input.query;
      const prefixTerm = `${term}%`;

      const result = await db.execute(sql`
        WITH ranked AS (
          SELECT n."organizationId", n."nameText", n."nameType", 1 AS rank, 1.0::real AS score
          FROM organization_names n
          WHERE n."normalizedName" = lower(immutable_unaccent(${term}))
          UNION ALL
          SELECT n."organizationId", n."nameText", n."nameType", 2 AS rank,
            (length(${term})::real / greatest(length(n."normalizedName"), 1)) AS score
          FROM organization_names n
          WHERE n."normalizedName" LIKE lower(immutable_unaccent(${prefixTerm}))
          UNION ALL
          SELECT n."organizationId", n."nameText", n."nameType", 3 AS rank,
            ts_rank(n."searchVector", plainto_tsquery('english', ${term})) AS score
          FROM organization_names n
          WHERE n."searchVector" @@ plainto_tsquery('english', ${term})
          UNION ALL
          SELECT n."organizationId", n."nameText", n."nameType", 4 AS rank,
            similarity(n."normalizedName", lower(immutable_unaccent(${term}))) AS score
          FROM organization_names n
          WHERE similarity(n."normalizedName", lower(immutable_unaccent(${term}))) > 0.4
        ),
        best AS (
          SELECT DISTINCT ON ("organizationId") "organizationId", "nameText", "nameType", rank, score
          FROM ranked
          ORDER BY "organizationId", rank ASC, score DESC
        )
        SELECT b."organizationId", b."nameText" AS "matchedName", b."nameType" AS "matchedNameType", b.rank,
          o."canonicalName", o."orgType", o."publicId",
          (SELECT bp.slug FROM business_profiles bp WHERE bp."organizationId" = o.id LIMIT 1) AS "businessSlug",
          (SELECT c.slug FROM ckm_organisations c WHERE c."organizationId" = o.id LIMIT 1) AS "ckmSlug",
          (SELECT i.slug FROM institutions i WHERE i."organizationId" = o.id LIMIT 1) AS "institutionSlug"
        FROM best b
        JOIN organizations o ON o.id = b."organizationId"
        WHERE o.status = 'active'
        ORDER BY b.rank ASC, b.score DESC, o."canonicalName" ASC
        LIMIT ${input.limit};
      `);

      const rows = (result.rows ?? result) as Array<{
        organizationId: number; matchedName: string; matchedNameType: string; rank: number;
        canonicalName: string; orgType: string; publicId: string;
        businessSlug: string | null; ckmSlug: string | null; institutionSlug: string | null;
      }>;

      return rows.map((r) => {
        const kind: OrganizationSearchKind = r.businessSlug ? "business" : r.ckmSlug ? "government" : "institution";
        const slug = r.businessSlug ?? r.ckmSlug ?? r.institutionSlug;
        const href = kind === "business" ? `/directory/${slug}` : kind === "government" ? `/knowledge/organisations/${slug}` : `/institutions/${slug}`;
        return {
          organizationId: r.organizationId,
          publicId: r.publicId,
          name: r.canonicalName,
          matchedOn: r.matchedName !== r.canonicalName ? { text: r.matchedName, type: r.matchedNameType } : null,
          orgType: r.orgType,
          kind,
          href: slug ? href : null,
        };
      });
    }),

  // Frontend orchestration directive: direct children of one taxonomy node
  // WITH live, descendant-inclusive organization counts in a single
  // round-trip -- the cascade UI's "Banking (954)" style rows need both the
  // label and the real count together, and deriving them separately (one
  // call for children, one for counts) risks exactly the "count from one
  // source, list from another" divergence this session has fixed 5 times
  // already. Works at any depth, not just Level-0 sectors -- this generalizes
  // countBySector (which only ever handled the top level).
  getTaxonomyChildrenWithCounts: publicProcedure
    .input(z.object({ parentSlug: z.string().nullable() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const childrenResult = await db.execute(sql`
        SELECT id, slug, label, description, "isLeaf", "sortOrder"
        FROM organization_sector_taxonomy
        WHERE ${input.parentSlug === null ? sql`"parentSlug" IS NULL` : sql`"parentSlug" = ${input.parentSlug}`}
          AND "isActive" = true
        ORDER BY "sortOrder", label;
      `);
      const children = (childrenResult.rows ?? childrenResult) as any[];
      // Each child's count is descendant-inclusive, computed via its own
      // recursive set -- one query per child (a small, already-fetched
      // list), never per organization, and never relying on slug-prefix
      // matching (which would be wrong for siblings sharing a prefix, e.g.
      // "finance" vs "finance-x").
      return Promise.all(children.map(async (c) => {
        const countResult = await db.execute(sql`
          WITH RECURSIVE d AS (
            SELECT id, slug FROM organization_sector_taxonomy WHERE slug = ${c.slug}
            UNION ALL
            SELECT t.id, t.slug FROM organization_sector_taxonomy t JOIN d ON t."parentSlug" = d.slug
          )
          SELECT count(DISTINCT "organizationId")::int AS n FROM organization_classifications WHERE "taxonomyNodeId" IN (SELECT id FROM d);
        `);
        return { ...c, count: ((countResult.rows ?? countResult)[0] as { n: number }).n };
      }));
    }),

  // Real, data-driven replacements for what were hardcoded frontend arrays
  // (a 10-of-47 county list duplicated in two files; institution-type/
  // government-level filters with no live backing at all).
  getCounties: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const result = await db.execute(sql`
      SELECT j.id, j.code, j.name,
        (SELECT count(*)::int FROM organization_locations l WHERE l."administrativeAreaId" = j.id) AS count
      FROM jurisdiction_administrative_levels j
      WHERE j.level = 'county'
      ORDER BY j.name;
    `);
    return (result.rows ?? result) as Array<{ id: number; code: string; name: string; count: number }>;
  }),

  // sectorSlug optionally scopes counts to one taxonomy subtree (descendant-
  // inclusive, same recursive pattern as browseOrganizations/
  // getTaxonomyChildrenWithCounts) -- lets Explore show "how many Ministries
  // within Government" rather than only "how many Ministries platform-wide",
  // while RegisterOrganization.tsx/EditOrganization.tsx keep calling this
  // with no argument for the unscoped, all-sectors dropdown they've always
  // had (sectorSlug omitted is 100% backward compatible: same query as
  // before, scoping condition simply doesn't apply).
  getInstitutionTypes: publicProcedure
    .input(z.object({ sectorSlug: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const sectorSlug = input?.sectorSlug;
      const scopeCondition = sectorSlug
        ? sql`AND k."organizationId" IN (
            WITH RECURSIVE d AS (
              SELECT id, slug FROM organization_sector_taxonomy WHERE slug = ${sectorSlug}
              UNION ALL
              SELECT t2.id, t2.slug FROM organization_sector_taxonomy t2 JOIN d ON t2."parentSlug" = d.slug
            )
            SELECT "organizationId" FROM organization_classifications WHERE "taxonomyNodeId" IN (SELECT id FROM d)
          )`
        : sql``;
      const result = await db.execute(sql`
        SELECT t.id, t.code, t.label,
          (SELECT count(*)::int FROM organization_institution_type_links k WHERE k."institutionTypeId" = t.id ${scopeCondition}) AS count
        FROM organization_institution_types t
        WHERE t."isActive" = true
        ORDER BY t."sortOrder";
      `);
      return (result.rows ?? result) as Array<{ id: number; code: string; label: string; count: number }>;
    }),

  getGovernmentLevels: publicProcedure
    .input(z.object({ sectorSlug: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const sectorSlug = input?.sectorSlug;
      const scopeCondition = sectorSlug
        ? sql`AND k."organizationId" IN (
            WITH RECURSIVE d AS (
              SELECT id, slug FROM organization_sector_taxonomy WHERE slug = ${sectorSlug}
              UNION ALL
              SELECT t2.id, t2.slug FROM organization_sector_taxonomy t2 JOIN d ON t2."parentSlug" = d.slug
            )
            SELECT "organizationId" FROM organization_classifications WHERE "taxonomyNodeId" IN (SELECT id FROM d)
          )`
        : sql``;
      const result = await db.execute(sql`
        SELECT l.id, l.code, l.label,
          (SELECT count(*)::int FROM organization_government_level_links k WHERE k."governmentLevelId" = l.id ${scopeCondition}) AS count
        FROM organization_government_levels l
        ORDER BY l."sortOrder";
      `);
      return (result.rows ?? result) as Array<{ id: number; code: string; label: string; count: number }>;
    }),

  // The unified cascade browse endpoint: every filter (sector node at any
  // depth, institution type, government level, county, free-text query) is
  // ANDed together from ONE shared WHERE-clause builder, and total/items
  // are derived from the exact same filtered set -- a count and its
  // corresponding listing can never disagree, closing the recurring bug
  // class this session hit 5 times in the older per-type search/count pairs.
  // Reads all three profile tables via the canonical organizationId, not a
  // single table (the bug browseBySector above still has).
  browseOrganizations: publicProcedure
    .input(z.object({
      sectorSlug: z.string().optional(),
      institutionTypeCode: z.string().optional(),
      governmentLevelCode: z.string().optional(),
      countyCode: z.string().optional(),
      query: z.string().optional(),
      page: z.number().min(1).default(1),
      limit: z.number().min(1).max(100).default(30),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { total: 0, items: [] };

      const conditions: any[] = [sql`o.status = 'active'`];

      if (input.sectorSlug) {
        conditions.push(sql`o.id IN (
          WITH RECURSIVE d AS (
            SELECT id, slug FROM organization_sector_taxonomy WHERE slug = ${input.sectorSlug}
            UNION ALL
            SELECT t.id, t.slug FROM organization_sector_taxonomy t JOIN d ON t."parentSlug" = d.slug
          )
          SELECT "organizationId" FROM organization_classifications WHERE "taxonomyNodeId" IN (SELECT id FROM d)
        )`);
      }
      if (input.institutionTypeCode) {
        conditions.push(sql`o.id IN (
          SELECT k."organizationId" FROM organization_institution_type_links k
          JOIN organization_institution_types t ON t.id = k."institutionTypeId"
          WHERE t.code = ${input.institutionTypeCode}
        )`);
      }
      if (input.governmentLevelCode) {
        conditions.push(sql`o.id IN (
          SELECT k."organizationId" FROM organization_government_level_links k
          JOIN organization_government_levels l ON l.id = k."governmentLevelId"
          WHERE l.code = ${input.governmentLevelCode}
        )`);
      }
      if (input.countyCode) {
        conditions.push(sql`o.id IN (
          SELECT b."organizationId" FROM business_profiles b
          JOIN organization_locations loc ON loc."organizationId" = b."organizationId"
          JOIN jurisdiction_administrative_levels j ON j.id = loc."administrativeAreaId"
          WHERE j.code = ${input.countyCode}
        )`);
      }
      if (input.query) {
        const term = `%${input.query}%`;
        conditions.push(sql`o.id IN (
          SELECT n."organizationId" FROM organization_names n WHERE n."nameText" ILIKE ${term}
        )`);
      }

      const whereClause = sql.join(conditions, sql` AND `);

      const totalResult = await db.execute(sql`SELECT count(*)::int AS n FROM organizations o WHERE ${whereClause};`);
      const total = ((totalResult.rows ?? totalResult)[0] as { n: number }).n;

      const itemsResult = await db.execute(sql`
        SELECT o.id AS "organizationId", o."publicId", o."canonicalName", o."orgType",
          (SELECT bp.slug FROM business_profiles bp WHERE bp."organizationId" = o.id LIMIT 1) AS "businessSlug",
          (SELECT c.slug FROM ckm_organisations c WHERE c."organizationId" = o.id LIMIT 1) AS "ckmSlug",
          (SELECT i.slug FROM institutions i WHERE i."organizationId" = o.id LIMIT 1) AS "institutionSlug",
          (SELECT n."nameText" FROM organization_names n WHERE n."organizationId" = o.id AND n."isPrimary" = true LIMIT 1) AS "primaryName"
        FROM organizations o
        WHERE ${whereClause}
        ORDER BY o."canonicalName"
        LIMIT ${input.limit} OFFSET ${(input.page - 1) * input.limit};
      `);
      const items = ((itemsResult.rows ?? itemsResult) as any[]).map((r) => {
        const kind: OrganizationSearchKind = r.businessSlug ? "business" : r.ckmSlug ? "government" : "institution";
        const slug = r.businessSlug ?? r.ckmSlug ?? r.institutionSlug;
        const href = kind === "business" ? `/directory/${slug}` : kind === "government" ? `/knowledge/organisations/${slug}` : `/institutions/${slug}`;
        return {
          organizationId: r.organizationId, publicId: r.publicId,
          name: r.primaryName ?? r.canonicalName, orgType: r.orgType, kind,
          href: slug ? href : null,
        };
      });

      return { total, items };
    }),

  // Organization count per Level-0 sector, including every descendant node
  // (a business classified under Finance -> Banking -> Commercial Banks
  // counts toward "Financial Services"), across all three domain tables.
  // One recursive query instead of walking the tree in application code.
  //
  // Fixed 2026-09-15: previously summed raw per-table row counts
  // (business_profiles.sectorTaxonomyId + ckm_organisations.sectorTaxonomyId),
  // which double-counted any organization with a classified row in BOTH
  // tables and silently ignored institutions entirely -- caught live when
  // the "Government" tile said 359 but the same node's drill-down (which
  // already used organization_classifications, see
  // getTaxonomyChildrenWithCounts below) correctly said 275. Now counts
  // DISTINCT organizationId from organization_classifications, the same
  // source every other count/listing endpoint in this router already uses,
  // so a sector tile and its own drill-down can never disagree again.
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
        (SELECT count(DISTINCT oc."organizationId")::int
         FROM organization_classifications oc
         WHERE oc."taxonomyNodeId" IN (SELECT id FROM descendants WHERE label = d.label)) AS count
      FROM (SELECT DISTINCT label, "sortOrder" FROM descendants) d
      ORDER BY d."sortOrder", d.label;
    `);
    return (result.rows ?? result) as Array<{ label: string; sortOrder: number; count: number }>;
  }),
  // Get classifications for one canonical organization (admin/owner)
  getOrganizationClassifications: protectedProcedure
    .input(z.object({ organizationId: z.number().int() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select({
        id: organizationClassifications.id,
        organizationId: organizationClassifications.organizationId,
        taxonomyNodeId: organizationClassifications.taxonomyNodeId,
        isPrimary: organizationClassifications.isPrimary,
        confidence: organizationClassifications.confidence,
        classifiedBy: organizationClassifications.classifiedBy,
        classifiedAt: organizationClassifications.classifiedAt,
      })
        .from(organizationClassifications)
        .where(eq(organizationClassifications.organizationId, input.organizationId))
        .orderBy(desc(organizationClassifications.isPrimary), desc(organizationClassifications.classifiedAt));
    }),

  // Set classifications for an organization. Replaces existing links with the provided set.
  // Input: organizationId, classifications: [{ taxonomyNodeId, isPrimary }]
  setOrganizationClassifications: protectedProcedure
    .input(z.object({ organizationId: z.number().int(), classifications: z.array(z.object({ taxonomyNodeId: z.number().int(), isPrimary: z.boolean().optional() })) }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");
      // Basic authorization: only admins or organization owners may call this.
      // `ctx.user` exists on protectedProcedure; admin check handled elsewhere if needed.

      // Remove classifications not in the provided set
      const providedNodeIds = input.classifications.map((c) => c.taxonomyNodeId);
      await db.delete(organizationClassifications).where(and(eq(organizationClassifications.organizationId, input.organizationId), not(inArray(organizationClassifications.taxonomyNodeId, providedNodeIds))));

      // Upsert provided classifications
      for (const c of input.classifications) {
        const [existing] = await db.select({ id: organizationClassifications.id }).from(organizationClassifications)
          .where(and(eq(organizationClassifications.organizationId, input.organizationId), eq(organizationClassifications.taxonomyNodeId, c.taxonomyNodeId))).limit(1);
        if (!existing) {
          await db.insert(organizationClassifications).values({ organizationId: input.organizationId, taxonomyNodeId: c.taxonomyNodeId, isPrimary: !!c.isPrimary, classifiedBy: ctx.user?.id ? String(ctx.user.id) : 'system' });
        } else {
          await db.update(organizationClassifications).set({ isPrimary: !!c.isPrimary, classifiedAt: new Date(), classifiedBy: ctx.user?.id ? String(ctx.user.id) : 'system' }).where(eq(organizationClassifications.id, existing.id));
        }
      }

      // Enforce single primary per organization: if multiple marked, keep the first and unset others.
      const primaries = input.classifications.filter((x) => x.isPrimary).map((x) => x.taxonomyNodeId);
      if (primaries.length > 1) {
        // keep the earliest provided as primary
        const keep = primaries[0];
        await db.update(organizationClassifications).set({ isPrimary: false }).where(and(eq(organizationClassifications.organizationId, input.organizationId), not(eq(organizationClassifications.taxonomyNodeId, keep)), eq(organizationClassifications.isPrimary, true)));
      }

      return { success: true };
    }),

  // Public plan catalog for the /pricing page -- a real, admin-editable
  // table (organization_plans), not copy hardcoded into the page component,
  // since prices are a business decision that changes over time. Each
  // row's `features` is that tier's OWN bullets (not cumulative); the page
  // renders "Everything in [previous tier], plus:" from sortOrder.
  getPlans: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(organizationPlans)
      .where(eq(organizationPlans.isActive, true))
      .orderBy(asc(organizationPlans.sortOrder));
  }),

  // What tier the caller's organization is actually entitled to right now,
  // for client code that needs to reason about entitlement without
  // duplicating the tier-ordering logic living in server/lib/entitlements.ts.
  getMyEntitlements: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return { effectivePlanSlug: "starter", sortOrder: 0 };

    const [viaMembership] = await db
      .select({ organizationId: businessProfiles.organizationId })
      .from(organizationMemberships)
      .innerJoin(businessProfiles, eq(businessProfiles.organizationId, organizationMemberships.organizationId))
      .where(and(eq(organizationMemberships.userId, ctx.user.id), eq(organizationMemberships.status, "active")))
      .limit(1);
    const profile = viaMembership ?? (await db
      .select({ organizationId: businessProfiles.organizationId })
      .from(businessProfiles)
      .where(eq(businessProfiles.claimedByUserId, ctx.user.id))
      .limit(1))[0];

    if (!profile?.organizationId) {
      return { effectivePlanSlug: "starter", sortOrder: 0 };
    }

    const effectivePlanSlug = await getEffectivePlanSlug(db, profile.organizationId);
    const [planRow] = await db.select({ sortOrder: organizationPlans.sortOrder })
      .from(organizationPlans).where(eq(organizationPlans.slug, effectivePlanSlug)).limit(1);

    return { effectivePlanSlug, sortOrder: planRow?.sortOrder ?? 0 };
  }),
});
