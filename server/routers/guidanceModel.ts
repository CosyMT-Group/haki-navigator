/**
 * Volume I — Chapter 10: Guidance Model Router
 *
 * Public procedures: list, detail, listModes, listTriggers, stats
 * All data served from the canonical in-memory catalog.
 */
import { z } from "zod";
import { router, publicProcedure } from "../_core/trpc";
import {
  GUIDANCE_CAPABILITY_CATALOG,
  GUIDANCE_MODES,
  GUIDANCE_TRIGGER_TYPES,
  GUIDANCE_IMPLEMENTATION_STATUSES,
  getGuidanceStats,
} from "../../shared/guidanceModel";

export const guidanceModelRouter = router({
  list: publicProcedure
    .input(
      z.object({
        mode: z.enum(GUIDANCE_MODES).optional(),
        implementationStatus: z.enum(GUIDANCE_IMPLEMENTATION_STATUSES).optional(),
        triggerType: z.enum(GUIDANCE_TRIGGER_TYPES).optional(),
        withDisclaimerOnly: z.boolean().optional(),
      })
    )
    .query(({ input }) => {
      let entries = [...GUIDANCE_CAPABILITY_CATALOG];
      if (input.mode) {
        entries = entries.filter((e) => e.mode === input.mode);
      }
      if (input.implementationStatus) {
        entries = entries.filter(
          (e) => e.implementationStatus === input.implementationStatus
        );
      }
      if (input.triggerType) {
        const tt = input.triggerType;
        entries = entries.filter((e) => e.triggerTypes.includes(tt));
      }
      if (input.withDisclaimerOnly) {
        entries = entries.filter((e) => e.professionalAdviceDisclaimer);
      }
      return { total: entries.length, items: entries };
    }),

  detail: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .query(({ input }) => {
      const entry = GUIDANCE_CAPABILITY_CATALOG.find((e) => e.id === input.id);
      if (!entry)
        throw new Error(`Guidance capability not found: ${input.id}`);
      return entry;
    }),

  listModes: publicProcedure.query(() => {
    return GUIDANCE_MODES.map((mode) => ({
      mode,
      count: GUIDANCE_CAPABILITY_CATALOG.filter((e) => e.mode === mode).length,
    }));
  }),

  listTriggers: publicProcedure.query(() => {
    return GUIDANCE_TRIGGER_TYPES.map((tt) => ({
      triggerType: tt,
      count: GUIDANCE_CAPABILITY_CATALOG.filter((e) =>
        e.triggerTypes.includes(tt)
      ).length,
    }));
  }),

  stats: publicProcedure.query(() => getGuidanceStats()),

  catalogCount: publicProcedure.query(() => ({
    count: GUIDANCE_CAPABILITY_CATALOG.length,
    modes: GUIDANCE_MODES.length,
    triggerTypes: GUIDANCE_TRIGGER_TYPES.length,
  })),
});
