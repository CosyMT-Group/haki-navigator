/**
 * Volume I — Chapter 8: Search Experience Router
 *
 * Public procedures: list, detail, listModalities, corpusCoverage, stats
 * All data served from the canonical in-memory catalog.
 */
import { z } from "zod";
import { router, publicProcedure } from "../_core/trpc";
import {
  SEARCH_CAPABILITY_CATALOG,
  SEARCH_MODALITIES,
  SEARCH_CORPUS_TYPES,
  SEARCH_IMPLEMENTATION_STATUSES,
  getCorpusCoverageStats,
  getSearchStats,
} from "../../shared/searchExperience";

export const searchExperienceRouter = router({
  list: publicProcedure
    .input(
      z.object({
        modality: z.enum(SEARCH_MODALITIES).optional(),
        implementationStatus: z.enum(SEARCH_IMPLEMENTATION_STATUSES).optional(),
        corpusType: z.enum(SEARCH_CORPUS_TYPES).optional(),
      })
    )
    .query(({ input }) => {
      let entries = [...SEARCH_CAPABILITY_CATALOG];
      if (input.modality) {
        entries = entries.filter((e) => e.modality === input.modality);
      }
      if (input.implementationStatus) {
        entries = entries.filter(
          (e) => e.implementationStatus === input.implementationStatus
        );
      }
      if (input.corpusType) {
        const ct = input.corpusType;
        entries = entries.filter((e) => e.corpusCoverage.includes(ct));
      }
      return { total: entries.length, items: entries };
    }),

  detail: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .query(({ input }) => {
      const entry = SEARCH_CAPABILITY_CATALOG.find((e) => e.id === input.id);
      if (!entry)
        throw new Error(`Search capability not found: ${input.id}`);
      return entry;
    }),

  listModalities: publicProcedure.query(() => {
    return SEARCH_MODALITIES.map((m) => ({
      modality: m,
      count: SEARCH_CAPABILITY_CATALOG.filter((e) => e.modality === m).length,
    }));
  }),

  corpusCoverage: publicProcedure.query(() => {
    const stats = getCorpusCoverageStats();
    return SEARCH_CORPUS_TYPES.map((ct) => ({
      corpusType: ct,
      ...stats[ct],
    }));
  }),

  stats: publicProcedure.query(() => getSearchStats()),

  catalogCount: publicProcedure.query(() => ({
    count: SEARCH_CAPABILITY_CATALOG.length,
    modalities: SEARCH_MODALITIES.length,
    corpusTypes: SEARCH_CORPUS_TYPES.length,
  })),
});
