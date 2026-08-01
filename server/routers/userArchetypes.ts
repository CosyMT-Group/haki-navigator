/**
 * Volume I — Chapter 4: User Archetype Router
 *
 * Public procedures: list, detail, listGroups, supportedJourneys
 * All data is served from the canonical in-memory catalog (shared/userArchetypes.ts)
 * with optional DB augmentation for journey mappings.
 *
 * This router NEVER classifies or infers a user's archetype from behaviour.
 * It provides a governed reference register for navigation and capability discovery.
 */
import { z } from "zod";
import { router, publicProcedure } from "../_core/trpc";
import {
  USER_ARCHETYPE_CATALOG,
  USER_ARCHETYPE_GROUPS,
  isUserArchetypeSlug,
  archetypeSupportedIntents,
} from "../../shared/userArchetypes";

// ── Helpers ───────────────────────────────────────────────────────────────────

function catalogEntry(row: (typeof USER_ARCHETYPE_CATALOG)[number]) {
  return {
    slug: row[0],
    label: row[1],
    group: row[2],
    description: row[3],
    primaryNeeds: [...row[4]],
    primaryCapabilities: [...row[5]],
    constraints: [...row[6]],
    preferredInteractions: [...row[7]],
    accessibilityFlags: [...row[8]],
    supportedIntentSlugs: [...row[9]],
  };
}

// ── Router ────────────────────────────────────────────────────────────────────

export const userArchetypesRouter = router({
  /**
   * List all archetypes, optionally filtered by group.
   * Returns the full catalog from the shared canonical register.
   */
  list: publicProcedure
    .input(
      z.object({
        group: z.enum(USER_ARCHETYPE_GROUPS).optional(),
        accessibilityFlag: z.string().optional(),
        limit: z.number().int().min(1).max(50).default(30),
        offset: z.number().int().min(0).default(0),
      })
    )
    .query(({ input }) => {
      let entries = [...USER_ARCHETYPE_CATALOG];

      if (input.group) {
        entries = entries.filter(([, , group]) => group === input.group);
      }

      if (input.accessibilityFlag) {
        const flag = input.accessibilityFlag;
        entries = entries.filter(([, , , , , , , , flags]) =>
          (flags as readonly string[]).includes(flag)
        );
      }

      const total = entries.length;
      const items = entries
        .slice(input.offset, input.offset + input.limit)
        .map(catalogEntry);

      return { total, items };
    }),

  /**
   * Get a single archetype by slug.
   */
  detail: publicProcedure
    .input(z.object({ slug: z.string().min(1) }))
    .query(({ input }) => {
      const entry = USER_ARCHETYPE_CATALOG.find(([slug]) => slug === input.slug);
      if (!entry) {
        throw new Error(`Archetype not found: ${input.slug}`);
      }
      return catalogEntry(entry);
    }),

  /**
   * List all archetype groups with archetype counts.
   */
  listGroups: publicProcedure.query(() => {
    const counts: Record<string, number> = {};
    for (const [, , group] of USER_ARCHETYPE_CATALOG) {
      counts[group] = (counts[group] ?? 0) + 1;
    }
    return USER_ARCHETYPE_GROUPS.map((g) => ({
      group: g,
      count: counts[g] ?? 0,
    }));
  }),

  /**
   * Return the supported intent slugs for a given archetype slug.
   * Used by the navigation engine to pre-filter intent resolution.
   */
  supportedIntents: publicProcedure
    .input(z.object({ slug: z.string().min(1) }))
    .query(({ input }) => {
      if (!isUserArchetypeSlug(input.slug)) {
        return { slug: input.slug, intents: [] };
      }
      return {
        slug: input.slug,
        intents: archetypeSupportedIntents(input.slug),
      };
    }),

  /**
   * Validate that the catalog contains exactly the expected 30 archetypes.
   * Used by the canonical test boundary.
   */
  catalogCount: publicProcedure.query(() => ({
    count: USER_ARCHETYPE_CATALOG.length,
    expected: 30,
    valid: USER_ARCHETYPE_CATALOG.length === 30,
  })),
});
