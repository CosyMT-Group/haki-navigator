/**
 * Volume I — Chapter 4: User Archetype Router
 *
 * Public procedures: list, detail, listGroups, supportedIntents, catalogCount
 *
 * MASTER/10 Track 4.4: reconciled to read from the canonical user_archetypes
 * table (database-first), which is seeded from the same governed register
 * previously served exclusively in-memory (shared/userArchetypes.ts — see
 * server/seeds/userArchetypes.ts). The in-memory catalog is retained only as
 * the seed source and as a type/validation contract (USER_ARCHETYPE_GROUPS,
 * USER_ARCHETYPE_ACCESSIBILITY_FLAGS, isUserArchetypeSlug, etc., still used
 * elsewhere for input validation) — it is no longer this router's data source.
 * If the database is unavailable, the router falls back to the in-memory
 * register rather than failing outright, matching the established pattern
 * used elsewhere in this codebase (e.g. ckm.listOrganisations).
 *
 * This router NEVER classifies or infers a user's archetype from behaviour.
 * It provides a governed reference register for navigation and capability discovery.
 */
import { z } from "zod";
import { router, publicProcedure } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import { userArchetypes } from "../../drizzle/schema";
import { eq, type SQL } from "drizzle-orm";
import {
  USER_ARCHETYPE_CATALOG,
  USER_ARCHETYPE_GROUPS,
  isUserArchetypeSlug,
  archetypeSupportedIntents,
} from "../../shared/userArchetypes";

// ── Helpers ───────────────────────────────────────────────────────────────────

function fallbackCatalogEntry(row: (typeof USER_ARCHETYPE_CATALOG)[number]) {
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

function dbRowEntry(row: typeof userArchetypes.$inferSelect) {
  return {
    slug: row.slug,
    label: row.label,
    group: row.group,
    description: row.description,
    primaryNeeds: row.primaryNeeds,
    primaryCapabilities: row.primaryCapabilities,
    constraints: row.constraints,
    preferredInteractions: row.preferredInteractions,
    accessibilityFlags: row.accessibilityFlags,
    supportedIntentSlugs: row.supportedIntentSlugs,
  };
}

function fallbackList() {
  return USER_ARCHETYPE_CATALOG.map(fallbackCatalogEntry);
}

// ── Router ────────────────────────────────────────────────────────────────────

export const userArchetypesRouter = router({
  /**
   * List all archetypes, optionally filtered by group.
   * Reads from the database; falls back to the in-memory register only if
   * the database is unavailable.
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
    .query(async ({ input }) => {
      const db = await getDb();
      let entries: ReturnType<typeof dbRowEntry>[];

      if (db) {
        const conditions: SQL[] = [];
        if (input.group) conditions.push(eq(userArchetypes.group, input.group));
        const rows = await db.select().from(userArchetypes)
          .where(conditions.length ? conditions[0] : undefined)
          .orderBy(userArchetypes.id);
        entries = rows.map(dbRowEntry);
      } else {
        entries = fallbackList();
        if (input.group) entries = entries.filter(e => e.group === input.group);
      }

      if (input.accessibilityFlag) {
        entries = entries.filter(e => (e.accessibilityFlags as string[]).includes(input.accessibilityFlag!));
      }

      const total = entries.length;
      const items = entries.slice(input.offset, input.offset + input.limit);

      return { total, items };
    }),

  /**
   * Get a single archetype by slug.
   */
  detail: publicProcedure
    .input(z.object({ slug: z.string().min(1) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (db) {
        const [row] = await db.select().from(userArchetypes).where(eq(userArchetypes.slug, input.slug)).limit(1);
        if (row) return dbRowEntry(row);
      }
      const entry = USER_ARCHETYPE_CATALOG.find(([slug]) => slug === input.slug);
      if (!entry) {
        throw new TRPCError({ code: "NOT_FOUND", message: `Archetype not found: ${input.slug}` });
      }
      return fallbackCatalogEntry(entry);
    }),

  /**
   * List all archetype groups with archetype counts.
   */
  listGroups: publicProcedure.query(async () => {
    const db = await getDb();
    const groupSource = db
      ? (await db.select({ group: userArchetypes.group }).from(userArchetypes)).map(r => r.group)
      : USER_ARCHETYPE_CATALOG.map(([, , group]) => group);

    const counts: Record<string, number> = {};
    for (const group of groupSource) counts[group] = (counts[group] ?? 0) + 1;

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
    .query(async ({ input }) => {
      const db = await getDb();
      if (db) {
        const [row] = await db.select({ supportedIntentSlugs: userArchetypes.supportedIntentSlugs })
          .from(userArchetypes).where(eq(userArchetypes.slug, input.slug)).limit(1);
        if (row) return { slug: input.slug, intents: row.supportedIntentSlugs };
      }
      if (!isUserArchetypeSlug(input.slug)) {
        return { slug: input.slug, intents: [] };
      }
      return {
        slug: input.slug,
        intents: archetypeSupportedIntents(input.slug),
      };
    }),

  /**
   * Reports the live database row count against the known shipped-catalog
   * size. `valid: false` in production would mean the deployed database has
   * drifted from the source-controlled register (fewer OR more rows than
   * shipped) — worth surfacing, not something this procedure should paper
   * over by always reporting the hardcoded seed count.
   */
  catalogCount: publicProcedure.query(async () => {
    const db = await getDb();
    const expected = USER_ARCHETYPE_CATALOG.length;
    if (db) {
      const rows = await db.select({ id: userArchetypes.id }).from(userArchetypes);
      return { count: rows.length, expected, valid: rows.length === expected };
    }
    return { count: expected, expected, valid: true };
  }),
});
