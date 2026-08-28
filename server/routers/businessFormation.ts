import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { officialForms } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import {
  BUSINESS_ENTITY_TYPES,
  getBusinessEntityType,
  type BusinessEntityTypeKey,
} from "../../shared/businessEntityTypes";
import {
  BUSINESS_FORMATION_QUESTIONS,
  recommendEntityTypes,
} from "../../shared/businessFormationDecision";

const ENTITY_TYPE_KEYS = BUSINESS_ENTITY_TYPES.map((e) => e.key) as [BusinessEntityTypeKey, ...BusinessEntityTypeKey[]];

function withHasJourney<T extends { journeyTemplateSlug: string | null }>(entity: T) {
  return { ...entity, hasJourney: entity.journeyTemplateSlug !== null };
}

export const businessFormationRouter = router({
  // List all business entity types with comparison content, each flagged with whether a
  // real, working journey exists for it today.
  listEntityTypes: publicProcedure
    .query(() => {
      return BUSINESS_ENTITY_TYPES.map(withHasJourney);
    }),

  // Get a single entity type's full comparison detail.
  getEntityType: publicProcedure
    .input(z.object({ key: z.enum(ENTITY_TYPE_KEYS) }))
    .query(({ input }) => {
      const entity = getBusinessEntityType(input.key);
      return entity ? withHasJourney(entity) : null;
    }),

  // The decision questions used to recommend an entity type.
  getDecisionQuestions: publicProcedure
    .query(() => {
      return BUSINESS_FORMATION_QUESTIONS;
    }),

  // Evaluate a citizen's answers and return recommended entity types (joined with full detail).
  evaluateDecision: publicProcedure
    .input(z.object({ answers: z.record(z.string(), z.string()) }))
    .query(({ input }) => {
      const recommendedKeys = recommendEntityTypes(input.answers);
      const entityTypes = recommendedKeys
        .map((key) => getBusinessEntityType(key))
        .filter((e): e is NonNullable<typeof e> => Boolean(e))
        .map(withHasJourney);
      return { recommendedKeys, entityTypes };
    }),

  // Official forms (e.g. BN2, CR1, CR2, CR8) applicable to a given journey template slug.
  getFormsForJourney: publicProcedure
    .input(z.object({ journeySlug: z.string() }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const rows = await db
            .select()
            .from(officialForms)
            .where(eq(officialForms.isActive, true));
          return rows.filter((form) =>
            Array.isArray(form.applicableJourneySlugs) &&
            form.applicableJourneySlugs.includes(input.journeySlug)
          );
        }
      } catch (err) {
        console.warn("[businessFormation.getFormsForJourney] DB query failed:", (err as Error).message);
      }
      return [];
    }),
});
