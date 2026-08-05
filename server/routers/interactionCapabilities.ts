/**
 * Volume I — Chapter 5: Interaction Capabilities Router
 *
 * Public procedures: list, detail, listCategories, statusSummary
 * All data served from the canonical in-memory matrix.
 */
import { z } from "zod";
import { router, publicProcedure } from "../_core/trpc";
import {
  INTERACTION_CAPABILITY_MATRIX,
  INTERACTION_CATEGORIES,
  INTERACTION_MODE_STATUSES,
  isInteractionCategory,
  isInteractionModeStatus,
  getCategoryStats,
} from "../../shared/interactionCapabilities";

export const interactionCapabilitiesRouter = router({
  list: publicProcedure
    .input(
      z.object({
        category: z.enum(INTERACTION_CATEGORIES).optional(),
        status: z.enum(INTERACTION_MODE_STATUSES).optional(),
        accessibilityFlag: z.string().optional(),
      })
    )
    .query(({ input }) => {
      let entries = [...INTERACTION_CAPABILITY_MATRIX];
      if (input.category) {
        entries = entries.filter((e) => e.category === input.category);
      }
      if (input.status) {
        entries = entries.filter((e) => e.status === input.status);
      }
      if (input.accessibilityFlag) {
        const flag = input.accessibilityFlag;
        entries = entries.filter((e) => e.accessibilityFlags.includes(flag));
      }
      return { total: entries.length, items: entries };
    }),

  detail: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .query(({ input }) => {
      const entry = INTERACTION_CAPABILITY_MATRIX.find((e) => e.id === input.id);
      if (!entry) throw new Error(`Interaction capability not found: ${input.id}`);
      return entry;
    }),

  listCategories: publicProcedure.query(() => {
    const stats = getCategoryStats();
    return INTERACTION_CATEGORIES.map((cat) => ({
      category: cat,
      counts: stats[cat],
      total: Object.values(stats[cat]).reduce((a, b) => a + b, 0),
    }));
  }),

  statusSummary: publicProcedure.query(() => {
    const summary: Record<string, number> = {
      available: 0,
      partial: 0,
      planned: 0,
      missing: 0,
    };
    for (const e of INTERACTION_CAPABILITY_MATRIX) {
      summary[e.status]++;
    }
    return {
      total: INTERACTION_CAPABILITY_MATRIX.length,
      ...summary,
    };
  }),

  matrixCount: publicProcedure.query(() => ({
    count: INTERACTION_CAPABILITY_MATRIX.length,
    categories: INTERACTION_CATEGORIES.length,
  })),
});
