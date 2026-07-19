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

export const taxonomyRouter = router({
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
      const db = await getDb();
      if (!db) return [];

      const conditions = [eq(taxonomyCategories.isActive, true)];

      if (input.jurisdiction) {
        conditions.push(eq(taxonomyCategories.jurisdiction, input.jurisdiction));
      }

      // If parentSlug is explicitly null, return only top-level
      if (input.parentSlug === null) {
        conditions.push(isNull(taxonomyCategories.parentSlug));
      } else if (input.parentSlug) {
        conditions.push(eq(taxonomyCategories.parentSlug, input.parentSlug));
      }
      // If parentSlug is undefined and includeChildren is true, return all

      const rows = await db
        .select()
        .from(taxonomyCategories)
        .where(and(...conditions))
        .orderBy(asc(taxonomyCategories.sortOrder), asc(taxonomyCategories.label));

      return rows;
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
      const db = await getDb();
      if (!db) return [];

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

      return rows;
    }),

  /**
   * Get a single category by slug.
   */
  getBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;

      const [row] = await db
        .select()
        .from(taxonomyCategories)
        .where(eq(taxonomyCategories.slug, input.slug))
        .limit(1);

      return row ?? null;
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

    const slugs = recents.map((r) => r.categorySlug);

    const categories = await db
      .select()
      .from(taxonomyCategories)
      .where(
        and(
          eq(taxonomyCategories.isActive, true),
          or(...slugs.map((s) => eq(taxonomyCategories.slug, s)))
        )
      );

    // Preserve access order
    return slugs
      .map((s) => categories.find((c) => c.slug === s))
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

    const slugs = pins.map((p) => p.categorySlug);

    const categories = await db
      .select()
      .from(taxonomyCategories)
      .where(
        and(
          eq(taxonomyCategories.isActive, true),
          or(...slugs.map((s) => eq(taxonomyCategories.slug, s)))
        )
      );

    return slugs
      .map((s) => categories.find((c) => c.slug === s))
      .filter(Boolean);
  }),
});
