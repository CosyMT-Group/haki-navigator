/**
 * Volume I — Chapter 6: Journey Architecture Router
 *
 * Public procedures: list, detail, listCategories, coverageStats
 * All data served from the canonical in-memory matrix.
 */
import { z } from "zod";
import { router, publicProcedure } from "../_core/trpc";
import {
  JOURNEY_COMPONENT_MATRIX,
  JOURNEY_COMPONENT_CATEGORIES,
  JOURNEY_COMPONENT_STATUSES,
  getJourneyCoverageStats,
  getOverallCoverageScore,
} from "../../shared/journeyArchitecture";

export const journeyArchitectureRouter = router({
  list: publicProcedure
    .input(
      z.object({
        category: z.enum(JOURNEY_COMPONENT_CATEGORIES).optional(),
        status: z.enum(JOURNEY_COMPONENT_STATUSES).optional(),
      })
    )
    .query(({ input }) => {
      let entries = [...JOURNEY_COMPONENT_MATRIX];
      if (input.category) {
        entries = entries.filter((e) => e.category === input.category);
      }
      if (input.status) {
        entries = entries.filter((e) => e.status === input.status);
      }
      return { total: entries.length, items: entries };
    }),

  detail: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .query(({ input }) => {
      const entry = JOURNEY_COMPONENT_MATRIX.find((e) => e.id === input.id);
      if (!entry) throw new Error(`Journey component not found: ${input.id}`);
      return entry;
    }),

  listCategories: publicProcedure.query(() => {
    const stats = getJourneyCoverageStats();
    return JOURNEY_COMPONENT_CATEGORIES.map((cat) => ({
      category: cat,
      counts: stats[cat],
      total: Object.values(stats[cat]).reduce((a, b) => a + b, 0),
    }));
  }),

  coverageStats: publicProcedure.query(() => {
    return getOverallCoverageScore();
  }),

  matrixCount: publicProcedure.query(() => ({
    count: JOURNEY_COMPONENT_MATRIX.length,
    categories: JOURNEY_COMPONENT_CATEGORIES.length,
  })),
});
