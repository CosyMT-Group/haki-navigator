/**
 * taxonomy.router.ts
 * Data-driven hierarchical navigation taxonomy.
 * All category/domain data is served from the DB — no hardcoded arrays.
 */
import { z } from "zod";
import { eq, and, like, or, isNull, asc, desc } from "drizzle-orm";
import { publicProcedure, protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import {
  taxonomyCategories,
  taxonomyUserRecents,
  taxonomyUserPins,
} from "../../drizzle/schema";
import { CANONICAL_TAXONOMY_CATEGORIES } from "../../shared/taxonomyData";

function getCanonicalCategoriesFallback(input: {
  jurisdiction?: string;
  parentSlug?: string | null;
}) {
  return CANONICAL_TAXONOMY_CATEGORIES.map((cat: any, idx: number) => ({
    id: cat.id ?? idx + 1,
    slug: cat.slug,
    parentSlug: cat.parentSlug,
    jurisdiction: cat.jurisdiction,
    label: cat.label,
    description: cat.description,
    icon: cat.icon,
    colorToken: cat.colorToken,
    sortOrder: cat.sortOrder,
    isPinned: cat.isPinned,
    isActive: cat.isActive,
    exampleQuery: cat.exampleQuery,
    journeyDomain: cat.journeyDomain,
    synonyms: cat.synonyms ?? [],
    aliases: cat.aliases ?? [],
    searchKeywords: cat.searchKeywords ?? [],
    navigationMetadata: null,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
  })).filter((cat: any) => {
    if (!cat.isActive) return false;
    if (input.jurisdiction && cat.jurisdiction !== input.jurisdiction) return false;
    if (input.parentSlug === null && cat.parentSlug !== null) return false;
    if (input.parentSlug && cat.parentSlug !== input.parentSlug) return false;
    return true;
  });
}

function hasCompleteTaxonomyTree(rows: any[], jurisdiction: string) {
  const canonical = getCanonicalCategoriesFallback({ jurisdiction });
  const rowSlugs = new Set(rows.map((row) => row.slug));
  const canonicalSlugs = new Set(canonical.map((row) => row.slug));
  const hasRoot = rows.some((row) => row.parentSlug === null);
  const hasOrphan = rows.some((row) => row.parentSlug && !rowSlugs.has(row.parentSlug));
  const hasAllCanonicalRows = [...canonicalSlugs].every((slug) => rowSlugs.has(slug));
  return hasRoot && !hasOrphan && hasAllCanonicalRows;
}

function resolveTaxonomyRows(rows: any[], input: { jurisdiction: string; parentSlug?: string | null; includeChildren: boolean }) {
  if (input.parentSlug !== undefined) return rows;
  if (!input.includeChildren || hasCompleteTaxonomyTree(rows, input.jurisdiction)) return rows;
  console.warn("[taxonomy] Incomplete database taxonomy tree; using canonical taxonomy fallback");
  return getCanonicalCategoriesFallback({ jurisdiction: input.jurisdiction });
}

export const taxonomyRouter = router({
  listTaxonomy: publicProcedure
    .input(
      z.object({
        jurisdiction: z.string().default("KE"),
        parentSlug: z.string().nullable().optional(),
        includeChildren: z.boolean().default(true),
      })
    )
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const conditions = [eq(taxonomyCategories.isActive, true)];
          if (input.jurisdiction) conditions.push(eq(taxonomyCategories.jurisdiction, input.jurisdiction));
          if (input.parentSlug === null) conditions.push(isNull(taxonomyCategories.parentSlug));
          else if (input.parentSlug) conditions.push(eq(taxonomyCategories.parentSlug, input.parentSlug));

          const rows = await db
            .select()
            .from(taxonomyCategories)
            .where(and(...conditions))
            .orderBy(asc(taxonomyCategories.sortOrder), asc(taxonomyCategories.label));

          if (rows.length > 0) return resolveTaxonomyRows(rows, {
            jurisdiction: input.jurisdiction ?? "KE",
            parentSlug: input.parentSlug,
            includeChildren: input.includeChildren,
          });
        }
      } catch (err) {
        console.warn("[taxonomy.listTaxonomy] DB query failed, using canonical fallback:", (err as Error).message);
      }
      return getCanonicalCategoriesFallback(input);
    }),

  getTaxonomyNode: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const [row] = await db
            .select()
            .from(taxonomyCategories)
            .where(eq(taxonomyCategories.slug, input.slug))
            .limit(1);
          if (row) return row;
        }
      } catch (err) {
        console.warn("[taxonomy.getTaxonomyNode] DB query failed, using canonical fallback:", (err as Error).message);
      }
      const item = CANONICAL_TAXONOMY_CATEGORIES.find((c: any) => c.slug === input.slug);
      if (!item) return null;
      return {
        id: item.id ?? 1,
        slug: item.slug,
        parentSlug: item.parentSlug,
        jurisdiction: item.jurisdiction,
        label: item.label,
        description: item.description,
        icon: item.icon,
        colorToken: item.colorToken,
        sortOrder: item.sortOrder,
        isPinned: item.isPinned,
        isActive: item.isActive,
        exampleQuery: item.exampleQuery,
        journeyDomain: item.journeyDomain,
        synonyms: item.synonyms ?? [],
        aliases: item.aliases ?? [],
        searchKeywords: item.searchKeywords ?? [],
        navigationMetadata: null,
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      };
    }),

  /**
   * List all active categories for a jurisdiction.
   * Returns a flat list; the client builds the tree.
   * Optionally filter to a single parentSlug to get children only.
   */
  list: publicProcedure
    .input(
      z.object({
        jurisdiction: z.string().default("KE"),
        parentSlug: z.string().nullable().optional(), // null = top-level only
        includeChildren: z.boolean().default(true),
      })
    )
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const conditions = [eq(taxonomyCategories.isActive, true)];

          if (input.jurisdiction) {
            conditions.push(eq(taxonomyCategories.jurisdiction, input.jurisdiction));
          }

          if (input.parentSlug === null) {
            conditions.push(isNull(taxonomyCategories.parentSlug));
          } else if (input.parentSlug) {
            conditions.push(eq(taxonomyCategories.parentSlug, input.parentSlug));
          }

          const rows = await db
            .select()
            .from(taxonomyCategories)
            .where(and(...conditions))
            .orderBy(asc(taxonomyCategories.sortOrder), asc(taxonomyCategories.label));

          if (rows.length > 0) return resolveTaxonomyRows(rows, {
            jurisdiction: input.jurisdiction ?? "KE",
            parentSlug: input.parentSlug,
            includeChildren: input.includeChildren,
          });
        }
      } catch (err) {
        console.warn("[taxonomy.list] DB query failed, using canonical fallback:", (err as Error).message);
      }
      return getCanonicalCategoriesFallback(input);
    }),

  /**
   * Full-text search across taxonomy labels and example queries.
   * Used by the search box inside TaxonomyNav.
   */
  search: publicProcedure
    .input(
      z.object({
        query: z.string().min(1).max(200),
        jurisdiction: z.string().default("KE"),
        limit: z.number().default(12),
      })
    )
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const term = `%${input.query}%`;
          const rows = await db
            .select()
            .from(taxonomyCategories)
            .where(
              and(
                eq(taxonomyCategories.isActive, true),
                eq(taxonomyCategories.jurisdiction, input.jurisdiction),
                or(
                  like(taxonomyCategories.label, term),
                  like(taxonomyCategories.exampleQuery, term),
                  like(taxonomyCategories.description, term)
                )
              )
            )
            .orderBy(asc(taxonomyCategories.sortOrder))
            .limit(input.limit);

          if (rows.length > 0) return rows;
        }
      } catch (err) {
        console.warn("[taxonomy.search] DB query failed, using canonical fallback:", (err as Error).message);
      }
      const q = input.query.toLowerCase();
      return getCanonicalCategoriesFallback({ jurisdiction: input.jurisdiction })
        .filter(
          (c: any) =>
            c.label.toLowerCase().includes(q) ||
            c.description.toLowerCase().includes(q) ||
            (c.exampleQuery && c.exampleQuery.toLowerCase().includes(q))
        )
        .slice(0, input.limit);
    }),

  /**
   * Get a single category by slug.
   */
  getBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const [row] = await db
            .select()
            .from(taxonomyCategories)
            .where(eq(taxonomyCategories.slug, input.slug))
            .limit(1);

          if (row) return row;
        }
      } catch (err) {
        console.warn("[taxonomy.getBySlug] DB query failed, using canonical fallback:", (err as Error).message);
      }
      const item = CANONICAL_TAXONOMY_CATEGORIES.find((c: any) => c.slug === input.slug);
      if (!item) return null;
      return {
        id: item.id ?? 1,
        slug: item.slug,
        parentSlug: item.parentSlug,
        jurisdiction: item.jurisdiction,
        label: item.label,
        description: item.description,
        icon: item.icon,
        colorToken: item.colorToken,
        sortOrder: item.sortOrder,
        isPinned: item.isPinned,
        isActive: item.isActive,
        exampleQuery: item.exampleQuery,
        journeyDomain: item.journeyDomain,
        synonyms: item.synonyms ?? [],
        aliases: item.aliases ?? [],
        searchKeywords: item.searchKeywords ?? [],
        navigationMetadata: null,
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      };
    }),

  /**
   * Record that the current user accessed a category.
   * Used to build the "Recently accessed" section.
   */
  recordAccess: protectedProcedure
    .input(z.object({ categorySlug: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return;

      const [existingRecent] = await db
        .select({ id: taxonomyUserRecents.id })
        .from(taxonomyUserRecents)
        .where(and(eq(taxonomyUserRecents.userId, ctx.user.id), eq(taxonomyUserRecents.categorySlug, input.categorySlug)))
        .limit(1);
      if (existingRecent) {
        await db.update(taxonomyUserRecents).set({ accessedAt: new Date() }).where(eq(taxonomyUserRecents.id, existingRecent.id));
      } else {
        await db.insert(taxonomyUserRecents).values({ userId: ctx.user.id, categorySlug: input.categorySlug });
      }
    }),

  /**
   * Get the current user's recently accessed categories (last 6).
   */
  getRecents: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return [];

    const recents = await db
      .select()
      .from(taxonomyUserRecents)
      .where(eq(taxonomyUserRecents.userId, ctx.user.id))
      .orderBy(desc(taxonomyUserRecents.accessedAt))
      .limit(6);

    if (recents.length === 0) return [];

    const slugs = recents.map((r: any) => r.categorySlug);

    const categories = await db
      .select()
      .from(taxonomyCategories)
      .where(
        and(
          eq(taxonomyCategories.isActive, true),
          or(...slugs.map((s: any) => eq(taxonomyCategories.slug, s)))
        )
      );

    // Preserve access order
    return slugs
      .map((s: any) => categories.find((c: any) => c.slug === s))
      .filter(Boolean);
  }),

  /**
   * Pin a category for the current user.
   */
  pin: protectedProcedure
    .input(z.object({ categorySlug: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return;

      const [existingPin] = await db
        .select({ id: taxonomyUserPins.id })
        .from(taxonomyUserPins)
        .where(and(eq(taxonomyUserPins.userId, ctx.user.id), eq(taxonomyUserPins.categorySlug, input.categorySlug)))
        .limit(1);
      if (!existingPin) {
        await db.insert(taxonomyUserPins).values({ userId: ctx.user.id, categorySlug: input.categorySlug });
      }
    }),

  /**
   * Unpin a category for the current user.
   */
  unpin: protectedProcedure
    .input(z.object({ categorySlug: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return;

      await db
        .delete(taxonomyUserPins)
        .where(
          and(
            eq(taxonomyUserPins.userId, ctx.user.id),
            eq(taxonomyUserPins.categorySlug, input.categorySlug)
          )
        );
    }),

  /**
   * Get the current user's pinned categories.
   */
  getPins: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return [];

    const pins = await db
      .select()
      .from(taxonomyUserPins)
      .where(eq(taxonomyUserPins.userId, ctx.user.id))
      .orderBy(desc(taxonomyUserPins.pinnedAt));

    if (pins.length === 0) return [];

    const slugs = pins.map((p: any) => p.categorySlug);

    const categories = await db
      .select()
      .from(taxonomyCategories)
      .where(
        and(
          eq(taxonomyCategories.isActive, true),
          or(...slugs.map((s: any) => eq(taxonomyCategories.slug, s)))
        )
      );

    return slugs
      .map((s: any) => categories.find((c: any) => c.slug === s))
      .filter(Boolean);
  }),
});
