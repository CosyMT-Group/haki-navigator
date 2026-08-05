/**
 * Volume I — Chapter 7: Navigation Engine Router
 *
 * Public procedures: list, detail, listModes, stats
 * All data served from the canonical in-memory contract.
 */
import { z } from "zod";
import { router, publicProcedure } from "../_core/trpc";
import {
  NAVIGATION_ENGINE_CONTRACT,
  RESOLUTION_STRATEGIES,
  ROUTING_MODES,
  getContractsByMode,
  getNavigationEngineStats,
} from "../../shared/navigationEngine";

export const navigationEngineRouter = router({
  list: publicProcedure
    .input(
      z.object({
        routingMode: z.enum(ROUTING_MODES).optional(),
        implementationStatus: z
          .enum(["implemented", "partial", "planned", "missing"])
          .optional(),
      })
    )
    .query(({ input }) => {
      let entries = [...NAVIGATION_ENGINE_CONTRACT];
      if (input.routingMode) {
        entries = entries.filter((e) => e.routingMode === input.routingMode);
      }
      if (input.implementationStatus) {
        entries = entries.filter(
          (e) => e.implementationStatus === input.implementationStatus
        );
      }
      return { total: entries.length, items: entries };
    }),

  detail: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .query(({ input }) => {
      const entry = NAVIGATION_ENGINE_CONTRACT.find((e) => e.id === input.id);
      if (!entry)
        throw new Error(`Navigation engine contract entry not found: ${input.id}`);
      return entry;
    }),

  listModes: publicProcedure.query(() => {
    return ROUTING_MODES.map((mode) => ({
      mode,
      entries: getContractsByMode(mode).length,
    }));
  }),

  stats: publicProcedure.query(() => getNavigationEngineStats()),

  contractCount: publicProcedure.query(() => ({
    count: NAVIGATION_ENGINE_CONTRACT.length,
    strategies: RESOLUTION_STRATEGIES.length,
  })),
});
