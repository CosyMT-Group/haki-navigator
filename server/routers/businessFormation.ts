import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { ckmWorkflows, officialForms } from "../../drizzle/schema";
import { and, eq } from "drizzle-orm";
import type { BusinessEntityType, BusinessFormationQuestion } from "../../shared/businessFormation";

type BusinessFormationMetadata = Omit<BusinessEntityType, "hasJourney" | "sourceUrl" | "sourceName" | "lastVerifiedAt"> & {
  sourceName?: string;
};

function mapEntity(workflow: typeof ckmWorkflows.$inferSelect): BusinessEntityType | null {
  const metadata = workflow.metadata as { businessFormation?: BusinessFormationMetadata } | null;
  const entity = metadata?.businessFormation;
  if (!entity?.key || !entity.label || !entity.journeyTemplateSlug) return null;
  const sourceUrl = Array.isArray(workflow.sourceReferences)
    ? workflow.sourceReferences.find((source): source is string => typeof source === "string")
    : undefined;
  if (!sourceUrl) return null;
  return {
    ...entity,
    sourceName: entity.sourceName ?? "Verified source",
    sourceUrl,
    lastVerifiedAt: workflow.lastVerifiedAt,
    hasJourney: Boolean(entity.journeyTemplateSlug),
  };
}

export const businessFormationRouter = router({
  listEntityTypes: publicProcedure
    .query(async () => {
      const db = await getDb();
      if (!db) return [];
      const workflows = await db.select().from(ckmWorkflows).where(and(
        eq(ckmWorkflows.jurisdictionCode, "KE"),
        eq(ckmWorkflows.domainTag, "business"),
        eq(ckmWorkflows.isActive, true),
        eq(ckmWorkflows.verificationStatus, "verified"),
      ));
      return workflows.map(mapEntity).filter((entity): entity is BusinessEntityType => entity !== null);
    }),

  // Get a single entity type's full comparison detail.
  getEntityType: publicProcedure
    .input(z.object({ key: z.string().min(1).max(128) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const workflows = await db.select().from(ckmWorkflows).where(and(
        eq(ckmWorkflows.jurisdictionCode, "KE"),
        eq(ckmWorkflows.domainTag, "business"),
        eq(ckmWorkflows.isActive, true),
        eq(ckmWorkflows.verificationStatus, "verified"),
      ));
      return workflows.map(mapEntity).find((entity) => entity?.key === input.key) ?? null;
    }),

  // The decision questions used to recommend an entity type.
  getDecisionQuestions: publicProcedure
    .query(() => [] as BusinessFormationQuestion[]),

  // Evaluate a citizen's answers and return recommended entity types (joined with full detail).
  evaluateDecision: publicProcedure
    .input(z.object({ answers: z.record(z.string(), z.string()) }))
    .query(() => ({ recommendedKeys: [], entityTypes: [] })),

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
