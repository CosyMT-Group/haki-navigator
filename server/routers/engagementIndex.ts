/**
 * Public Participation Engine redesign: the first-ever READ procedure
 * over civic_engagement_index (migration 0078). Until this file, the
 * table was write-only -- only polls.ts's upsertEngagementIndex wrote to
 * it, and nothing anywhere queried it, so the shared cross-domain
 * discovery layer the six-domain architecture was designed around never
 * actually existed on the frontend. This is that discovery layer's real
 * backend: a single query across all six domains' published/open
 * records, with real facets (not client-side keyword classification like
 * HomeCipePanel.tsx's retired classifyConsultation()).
 */
import { z } from "zod";
import { and, desc, eq, gte, ilike, or, lte, sql } from "drizzle-orm";
import { router, publicProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { civicEngagementIndex } from "../../drizzle/schema";

export const engagementIndexRouter = router({
  discover: publicProcedure
    .input(z.object({
      domainType: z.enum(["poll", "survey", "consultation", "hearing", "petition", "research"]).optional(),
      county: z.string().optional(),
      jurisdiction: z.string().optional(),
      status: z.string().optional(),
      category: z.string().optional(),
      search: z.string().optional(),
      sort: z.enum(["closing_soon", "recently_opened", "most_active"]).default("recently_opened"),
      limit: z.number().int().min(1).max(100).default(24),
      cursor: z.number().int().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { items: [], nextCursor: null };

      const conditions = [
        // Discovery only ever shows real, currently-relevant records --
        // never draft/archived rows, regardless of domain.
        or(eq(civicEngagementIndex.status, "active"), eq(civicEngagementIndex.status, "open"), eq(civicEngagementIndex.status, "collecting"), eq(civicEngagementIndex.status, "registration_open"), eq(civicEngagementIndex.status, "threshold_met"), eq(civicEngagementIndex.status, "scheduled"), eq(civicEngagementIndex.status, "published")),
      ];
      if (input.domainType) conditions.push(eq(civicEngagementIndex.domainType, input.domainType));
      if (input.county) conditions.push(eq(civicEngagementIndex.county, input.county));
      if (input.jurisdiction) conditions.push(eq(civicEngagementIndex.jurisdiction, input.jurisdiction));
      if (input.status) conditions.push(eq(civicEngagementIndex.status, input.status));
      if (input.category) conditions.push(eq(civicEngagementIndex.category, input.category));
      if (input.search) conditions.push(ilike(civicEngagementIndex.title, `%${input.search}%`));
      if (input.cursor) conditions.push(lte(civicEngagementIndex.id, input.cursor));

      const orderBy = input.sort === "closing_soon"
        ? sql`${civicEngagementIndex.participationClosesAt} ASC NULLS LAST`
        : input.sort === "most_active"
          ? desc(civicEngagementIndex.updatedAt)
          : desc(civicEngagementIndex.createdAt);

      const rows = await db.select().from(civicEngagementIndex)
        .where(and(...conditions))
        .orderBy(orderBy)
        .limit(input.limit + 1);

      const hasMore = rows.length > input.limit;
      const items = hasMore ? rows.slice(0, input.limit) : rows;
      return { items, nextCursor: hasMore ? items[items.length - 1].id : null };
    }),

  facetOptions: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { counties: [], jurisdictions: [], categories: [] };
    const rows = await db.select({ county: civicEngagementIndex.county, jurisdiction: civicEngagementIndex.jurisdiction, category: civicEngagementIndex.category }).from(civicEngagementIndex);
    return {
      counties: [...new Set(rows.map(r => r.county).filter((c): c is string => !!c))].sort(),
      jurisdictions: [...new Set(rows.map(r => r.jurisdiction).filter((j): j is string => !!j))].sort(),
      categories: [...new Set(rows.map(r => r.category).filter((c): c is string => !!c))].sort(),
    };
  }),
});
