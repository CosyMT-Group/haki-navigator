import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import {
  emergencyContacts,
  taxonomyCategories,
  ckmWorkflows,
} from "../../drizzle/schema";
import { eq, and, or, like, asc } from "drizzle-orm";

// ── Display Helper Maps for Backward Compatibility ────────────────────────────

const LEGACY_ID_MAP: Record<string, string> = {
  "emergency-accident": "accident",
  "emergency-medical": "medical",
  "emergency-road-breakdown": "road_breakdown",
  "emergency-fire": "fire",
  "emergency-flood": "flood",
  "emergency-natural-disaster": "natural_disaster",
  "emergency-building-collapse": "building_collapse",
  "emergency-crime": "crime",
  "emergency-domestic-violence": "domestic_violence",
  "emergency-animal-attack": "animal_attack",
  "emergency-missing-child": "missing_child",
  "emergency-missing-person": "missing_person",
  "emergency-mental-health": "mental_health",
  "emergency-utility": "utility",
  "emergency-water": "water",
  "emergency-poisoning": "poisoning",
  "emergency-civil-unrest": "civil_unrest",
  "emergency-other": "other",
};

const DISPLAY_GROUP_MAP: Record<string, string> = {
  "accident": "Medical & Road",
  "medical": "Medical & Road",
  "road_breakdown": "Medical & Road",
  "poisoning": "Medical & Road",
  "fire": "Fire & Disaster",
  "flood": "Fire & Disaster",
  "natural_disaster": "Fire & Disaster",
  "building_collapse": "Fire & Disaster",
  "crime": "Violence & Crime",
  "domestic_violence": "Violence & Crime",
  "animal_attack": "Violence & Crime",
  "civil_unrest": "Violence & Crime",
  "missing_child": "Child & Family",
  "missing_person": "Child & Family",
  "mental_health": "Mental Health",
  "utility": "Utilities",
  "water": "Utilities",
  "other": "Other",
  "contacts": "Other",
  "first-aid": "Other",
};

const COLOR_CLASS_MAP: Record<string, string> = {
  red: "bg-red-100 text-red-700 border-red-200",
  rose: "bg-rose-100 text-rose-700 border-rose-200",
  orange: "bg-orange-100 text-orange-700 border-orange-200",
  blue: "bg-blue-100 text-blue-700 border-blue-200",
  purple: "bg-purple-100 text-purple-700 border-purple-200",
  pink: "bg-pink-100 text-pink-700 border-pink-200",
  teal: "bg-teal-100 text-teal-700 border-teal-200",
  cyan: "bg-cyan-100 text-cyan-700 border-cyan-200",
  violet: "bg-violet-100 text-violet-700 border-violet-200",
  amber: "bg-amber-100 text-amber-700 border-amber-200",
  sky: "bg-sky-100 text-sky-700 border-sky-200",
  slate: "bg-slate-100 text-slate-700 border-slate-200",
};

function formatCategory(row: typeof taxonomyCategories.$inferSelect) {
  const legacyId = LEGACY_ID_MAP[row.slug] || row.slug.replace(/^emergency-/, "");
  const group = DISPLAY_GROUP_MAP[legacyId] || "Other";
  const colorClass = COLOR_CLASS_MAP[row.colorToken] || "bg-muted text-muted-foreground border-border";

  return {
    // Canonical Taxonomy Properties
    id: legacyId, // Legacy compatibility ID
    slug: row.slug, // Canonical taxonomy slug
    parentSlug: row.parentSlug,
    label: row.label,
    description: row.description,
    icon: row.icon,
    colorToken: row.colorToken,
    color: colorClass, // Tailwind CSS classes for UI rendering
    group: group, // Category grouping for UI layout
    sortOrder: row.sortOrder,
    isPinned: row.isPinned,
    isActive: row.isActive,
    exampleQuery: row.exampleQuery,
    journeyDomain: row.journeyDomain,
    jurisdiction: row.jurisdiction,
    // Synonyms for search and UDRE resolution
    synonyms: [
      legacyId,
      row.slug,
      row.label.toLowerCase(),
      ...(legacyId === "domestic_violence" ? ["gbv", "gender_based_violence"] : []),
      ...(legacyId === "missing_child" ? ["lost_child"] : []),
      ...(legacyId === "accident" ? ["road_accident"] : []),
    ],
  };
}

export const emergencyRouter = router({
  /**
   * List all taxonomy-managed Emergency Categories.
   * Driven from taxonomyCategories table where parentSlug = 'emergencies'.
   */
  listCategories: publicProcedure
    .input(z.object({ jurisdiction: z.string().default("KE") }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      const rows = await db
        .select()
        .from(taxonomyCategories)
        .where(
          and(
            eq(taxonomyCategories.parentSlug, "emergencies"),
            eq(taxonomyCategories.isActive, true),
            eq(taxonomyCategories.jurisdiction, input?.jurisdiction ?? "KE")
          )
        )
        .orderBy(asc(taxonomyCategories.sortOrder), asc(taxonomyCategories.label));

      return rows.map(formatCategory);
    }),

  /**
   * Get a single emergency category by slug or legacy ID.
   */
  getCategoryBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;

      const canonicalSlug = input.slug.startsWith("emergency-")
        ? input.slug
        : `emergency-${input.slug.replace(/_/g, "-")}`;

      const [row] = await db
        .select()
        .from(taxonomyCategories)
        .where(
          and(
            eq(taxonomyCategories.isActive, true),
            or(
              eq(taxonomyCategories.slug, input.slug),
              eq(taxonomyCategories.slug, canonicalSlug)
            )
          )
        )
        .limit(1);

      return row ? formatCategory(row) : null;
    }),

  /**
   * List active Emergency Contacts / Hotlines.
   * Can be filtered by category (supports canonical slug, legacy category name, or all).
   */
  listContacts: publicProcedure
    .input(z.object({ category: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      const rows = await db
        .select()
        .from(emergencyContacts)
        .where(eq(emergencyContacts.isActive, true));

      if (input?.category && input.category !== "all") {
        const catKey = input.category.toLowerCase().replace(/^emergency-/, "").replace(/-/g, "_");
        return rows.filter((c) => {
          if (!c.category) return true;
          const contactCat = c.category.toLowerCase();
          return (
            contactCat === catKey ||
            contactCat.includes(catKey) ||
            catKey.includes(contactCat)
          );
        });
      }

      return rows;
    }),

  /**
   * Get guidance and workflows for an emergency category.
   */
  getGuidance: publicProcedure
    .input(z.object({ categorySlug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { workflows: [], contacts: [] };

      const categoryKey = input.categorySlug.replace(/^emergency-/, "").replace(/-/g, "_");

      const workflows = await db
        .select()
        .from(ckmWorkflows)
        .where(eq(ckmWorkflows.isActive, true));

      const filteredWorkflows = workflows.filter((w) => {
        const wfSlug = w.slug.toLowerCase();
        const wfTag = (w.domainTag || "").toLowerCase();
        return wfSlug.includes(categoryKey) || wfTag.includes(categoryKey);
      });

      const contacts = await db
        .select()
        .from(emergencyContacts)
        .where(eq(emergencyContacts.isActive, true));

      return {
        categoryKey,
        workflows: filteredWorkflows,
        contacts,
      };
    }),

  /**
   * Search across emergency categories and hotlines.
   */
  searchEmergencyData: publicProcedure
    .input(z.object({ query: z.string().min(1) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { categories: [], contacts: [] };

      const term = `%${input.query}%`;

      const categories = await db
        .select()
        .from(taxonomyCategories)
        .where(
          and(
            eq(taxonomyCategories.parentSlug, "emergencies"),
            eq(taxonomyCategories.isActive, true),
            or(
              like(taxonomyCategories.label, term),
              like(taxonomyCategories.description, term),
              like(taxonomyCategories.exampleQuery, term)
            )
          )
        )
        .limit(10);

      const contacts = await db
        .select()
        .from(emergencyContacts)
        .where(
          and(
            eq(emergencyContacts.isActive, true),
            or(
              like(emergencyContacts.name, term),
              like(emergencyContacts.description, term)
            )
          )
        )
        .limit(10);

      return {
        categories: categories.map(formatCategory),
        contacts,
      };
    }),
});
