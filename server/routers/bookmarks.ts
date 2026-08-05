import { router, protectedProcedure } from "../_core/trpc";
import { z } from "zod";
import { getDb } from "../db";
import { eq, and } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const bookmarksRouter = router({
  /**
   * Add a business to user's bookmarks
   */
  addBookmark: protectedProcedure
    .input(
      z.object({
        businessId: z.number(),
        businessName: z.string(),
        businessCategory: z.string().optional(),
        businessImage: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        const db = await getDb();
        if (!db) throw new Error("Database unavailable");

        // Import here to avoid circular dependency
        const { userBookmarks } = await import("../../drizzle/bookmarks_schema");

        // Check if already bookmarked
        const existing = await db
          .select()
          .from(userBookmarks)
          .where(
            and(
              eq(userBookmarks.userId, ctx.user.id),
              eq(userBookmarks.businessId, input.businessId)
            )
          )
          .limit(1);

        if (existing.length > 0) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Business already bookmarked",
          });
        }

        const result = await db
          .insert(userBookmarks)
          .values({
            userId: ctx.user.id,
            businessId: input.businessId,
            businessName: input.businessName,
            businessCategory: input.businessCategory,
            businessImage: input.businessImage,
            notes: input.notes,
            isActive: true,
          })
          .returning();

        return result[0];
      } catch (error) {
        console.error("Error adding bookmark:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to add bookmark",
        });
      }
    }),

  /**
   * Remove a business from user's bookmarks
   */
  removeBookmark: protectedProcedure
    .input(z.object({ businessId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      try {
        const db = await getDb();
        if (!db) throw new Error("Database unavailable");

        const { userBookmarks } = await import("../../drizzle/bookmarks_schema");

        await db
          .delete(userBookmarks)
          .where(
            and(
              eq(userBookmarks.userId, ctx.user.id),
              eq(userBookmarks.businessId, input.businessId)
            )
          );

        return { success: true };
      } catch (error) {
        console.error("Error removing bookmark:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to remove bookmark",
        });
      }
    }),

  /**
   * Get all bookmarks for current user
   */
  getBookmarks: protectedProcedure
    .input(
      z.object({
        limit: z.number().default(50),
        offset: z.number().default(0),
      })
    )
    .query(async ({ input, ctx }) => {
      try {
        const db = await getDb();
        if (!db) throw new Error("Database unavailable");

        const { userBookmarks } = await import("../../drizzle/bookmarks_schema");

        const bookmarks = await db
          .select()
          .from(userBookmarks)
          .where(
            and(
              eq(userBookmarks.userId, ctx.user.id),
              eq(userBookmarks.isActive, true)
            )
          )
          .limit(input.limit)
          .offset(input.offset)
          .orderBy((t) => t.createdAt);

        return bookmarks;
      } catch (error) {
        console.error("Error fetching bookmarks:", error);
        return [];
      }
    }),

  /**
   * Check if a business is bookmarked by current user
   */
  isBookmarked: protectedProcedure
    .input(z.object({ businessId: z.number() }))
    .query(async ({ input, ctx }) => {
      try {
        const db = await getDb();
        if (!db) throw new Error("Database unavailable");

        const { userBookmarks } = await import("../../drizzle/bookmarks_schema");

        const result = await db
          .select()
          .from(userBookmarks)
          .where(
            and(
              eq(userBookmarks.userId, ctx.user.id),
              eq(userBookmarks.businessId, input.businessId),
              eq(userBookmarks.isActive, true)
            )
          )
          .limit(1);

        return result.length > 0;
      } catch (error) {
        console.error("Error checking bookmark:", error);
        return false;
      }
    }),

  /**
   * Get bookmark count for current user
   */
  getBookmarkCount: protectedProcedure.query(async ({ ctx }) => {
    try {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");

      const { userBookmarks } = await import("../../drizzle/bookmarks_schema");

      const result = await db
        .select()
        .from(userBookmarks)
        .where(
          and(
            eq(userBookmarks.userId, ctx.user.id),
            eq(userBookmarks.isActive, true)
          )
        );

      return result.length;
    } catch (error) {
      console.error("Error getting bookmark count:", error);
      return 0;
    }
  }),

  /**
   * Update bookmark notes
   */
  updateBookmarkNotes: protectedProcedure
    .input(
      z.object({
        businessId: z.number(),
        notes: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        const db = await getDb();
        if (!db) throw new Error("Database unavailable");

        const { userBookmarks } = await import("../../drizzle/bookmarks_schema");

        const result = await db
          .update(userBookmarks)
          .set({
            notes: input.notes,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(userBookmarks.userId, ctx.user.id),
              eq(userBookmarks.businessId, input.businessId)
            )
          )
          .returning();

        return result[0];
      } catch (error) {
        console.error("Error updating bookmark notes:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update bookmark notes",
        });
      }
    }),
});
