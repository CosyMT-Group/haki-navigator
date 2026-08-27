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
import { businessProfiles, ckmOrganisations, institutions } from "../../drizzle/schema";
import { ilike, eq, and, isNull } from "drizzle-orm";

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
});
