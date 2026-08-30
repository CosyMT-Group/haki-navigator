import { z } from "zod";
import { router, publicProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { advertisements } from "../../drizzle/schema";
import { eq, asc, sql } from "drizzle-orm";

export const advertisementsRouter = router({
  /**
   * Active advertiser-board slots, ordered for display. Real rows only --
   * no hardcoded fallback list. isDemo is returned as-is (not filtered out)
   * because the board's own page already discloses honestly that these are
   * example slots, not live paid placements; once real (isDemo=false) rows
   * exist they'll sort alongside these by the same displayOrder.
   */
  listActive: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db
      .select()
      .from(advertisements)
      .where(eq(advertisements.isActive, true))
      .orderBy(asc(advertisements.displayOrder));
  }),

  /**
   * Real, honest engagement tracking -- fires when a visitor actually clicks
   * a slot. Fire-and-forget from the client; never blocks navigation on it.
   */
  recordClick: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false as const };
      await db
        .update(advertisements)
        .set({ clickCount: sql`${advertisements.clickCount} + 1`, updatedAt: new Date() })
        .where(eq(advertisements.id, input.id));
      return { success: true as const };
    }),
});
