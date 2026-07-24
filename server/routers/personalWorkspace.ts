/**
 * Volume I — Chapter 9: Personal Workspace Router
 *
 * Public procedures: list, detail, listCategories, stats
 * All data served from the canonical in-memory contract.
 */
import { z } from "zod";
import { router, publicProcedure } from "../_core/trpc";
import {
  WORKSPACE_DATA_CATALOG,
  WORKSPACE_DATA_CATEGORIES,
  WORKSPACE_IMPLEMENTATION_STATUSES,
  CONSENT_BASIS_TYPES,
  getWorkspaceStats,
} from "../../shared/personalWorkspace";

export const personalWorkspaceRouter = router({
  list: publicProcedure
    .input(
      z.object({
        category: z.enum(WORKSPACE_DATA_CATEGORIES).optional(),
        implementationStatus: z.enum(WORKSPACE_IMPLEMENTATION_STATUSES).optional(),
        consentBasis: z.enum(CONSENT_BASIS_TYPES).optional(),
        exportableOnly: z.boolean().optional(),
        deletableOnly: z.boolean().optional(),
      })
    )
    .query(({ input }) => {
      let entries = [...WORKSPACE_DATA_CATALOG];
      if (input.category) {
        entries = entries.filter((e) => e.category === input.category);
      }
      if (input.implementationStatus) {
        entries = entries.filter(
          (e) => e.implementationStatus === input.implementationStatus
        );
      }
      if (input.consentBasis) {
        entries = entries.filter((e) => e.consentBasis === input.consentBasis);
      }
      if (input.exportableOnly) {
        entries = entries.filter((e) => e.exportable);
      }
      if (input.deletableOnly) {
        entries = entries.filter((e) => e.deletable);
      }
      return { total: entries.length, items: entries };
    }),

  detail: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .query(({ input }) => {
      const entry = WORKSPACE_DATA_CATALOG.find((e) => e.id === input.id);
      if (!entry)
        throw new Error(`Personal workspace data entry not found: ${input.id}`);
      return entry;
    }),

  listCategories: publicProcedure.query(() => {
    return WORKSPACE_DATA_CATEGORIES.map((cat) => ({
      category: cat,
      count: WORKSPACE_DATA_CATALOG.filter((e) => e.category === cat).length,
    }));
  }),

  stats: publicProcedure.query(() => getWorkspaceStats()),

  catalogCount: publicProcedure.query(() => ({
    count: WORKSPACE_DATA_CATALOG.length,
    categories: WORKSPACE_DATA_CATEGORIES.length,
  })),
});
