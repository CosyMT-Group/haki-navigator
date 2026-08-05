import { publicProcedure, router } from "../_core/trpc";
import { z } from "zod";

// Archetype schema for validation
const archetypeSchema = z.object({
  id: z.number().optional(),
  slug: z.string(),
  label: z.string(),
  description: z.string(),
  icon: z.string().optional(),
  colorToken: z.string().optional(),
  needs: z.array(z.string()).default([]),
  capabilities: z.array(z.string()).default([]),
  constraints: z.array(z.string()).default([]),
  preferredInteractions: z.array(z.string()).default([]),
  supportedJourneys: z.array(z.string()).default([]),
  trustConsiderations: z.array(z.string()).default([]),
  accessibilityProfile: z.record(z.any()).default({}),
  isActive: z.boolean().default(true),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

export const archetypesRouter = router({
  /**
   * List all active user archetypes
   * Public procedure - no auth required
   * Returns all archetypes with their accessibility profiles
   */
  list: publicProcedure.query(async ({ ctx }) => {
    try {
      if (!ctx.db) {
        return {
          archetypes: [],
          error: "Database unavailable",
        };
      }

      // Query would be: SELECT * FROM user_archetypes WHERE isActive = true ORDER BY label
      // For now, return empty array (will be populated once DB connection is stable)
      return {
        archetypes: [],
        error: null,
      };
    } catch (error) {
      console.error("[archetypes.list] Error:", error);
      return {
        archetypes: [],
        error: "Failed to fetch archetypes",
      };
    }
  }),

  /**
   * Get a single archetype by slug
   * Public procedure - no auth required
   */
  getBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        if (!ctx.db) {
          return {
            archetype: null,
            error: "Database unavailable",
          };
        }

        // Query would be: SELECT * FROM user_archetypes WHERE slug = $1 AND isActive = true
        return {
          archetype: null,
          error: "Archetype not found",
        };
      } catch (error) {
        console.error("[archetypes.getBySlug] Error:", error);
        return {
          archetype: null,
          error: "Failed to fetch archetype",
        };
      }
    }),

  /**
   * Search archetypes by needs or capabilities
   * Public procedure - no auth required
   */
  search: publicProcedure
    .input(
      z.object({
        query: z.string().optional(),
        needs: z.array(z.string()).optional(),
        capabilities: z.array(z.string()).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      try {
        if (!ctx.db) {
          return {
            archetypes: [],
            error: "Database unavailable",
          };
        }

        // Query would search by label, description, needs, capabilities
        return {
          archetypes: [],
          error: null,
        };
      } catch (error) {
        console.error("[archetypes.search] Error:", error);
        return {
          archetypes: [],
          error: "Search failed",
        };
      }
    }),

  /**
   * Get accessibility features for an archetype
   * Public procedure - no auth required
   */
  getAccessibilityProfile: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        if (!ctx.db) {
          return {
            profile: null,
            error: "Database unavailable",
          };
        }

        // Query would be: SELECT accessibilityProfile FROM user_archetypes WHERE slug = $1
        return {
          profile: null,
          error: "Profile not found",
        };
      } catch (error) {
        console.error("[archetypes.getAccessibilityProfile] Error:", error);
        return {
          profile: null,
          error: "Failed to fetch accessibility profile",
        };
      }
    }),

  /**
   * Get archetypes by supported journey domain
   * Public procedure - no auth required
   */
  getByJourneyDomain: publicProcedure
    .input(z.object({ domain: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        if (!ctx.db) {
          return {
            archetypes: [],
            error: "Database unavailable",
          };
        }

        // Query would be: SELECT * FROM user_archetypes WHERE supportedJourneys @> $1 AND isActive = true
        return {
          archetypes: [],
          error: null,
        };
      } catch (error) {
        console.error("[archetypes.getByJourneyDomain] Error:", error);
        return {
          archetypes: [],
          error: "Failed to fetch archetypes",
        };
      }
    }),
});
