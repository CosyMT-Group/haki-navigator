import { getDb } from "../db";
import { humanIntents, humanIntentMappings } from "../../drizzle/schema";
import { CANONICAL_INTENT_CATALOG, humanIntentMappingBlueprints } from "../../shared/humanIntent";
import { eq } from "drizzle-orm";

export async function seedHumanIntents(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) {
    console.log("[SeedIntents] DB connection unavailable, skipping intent seeding.");
    return;
  }

  console.log(`[SeedIntents] Seeding ${CANONICAL_INTENT_CATALOG.length} canonical intents...`);

  for (const intent of CANONICAL_INTENT_CATALOG) {
    const [existing] = await db
      .select()
      .from(humanIntents)
      .where(eq(humanIntents.slug, intent.slug))
      .limit(1);

    if (!existing) {
      const [inserted] = await db
        .insert(humanIntents)
        .values({
          slug: intent.slug,
          canonicalSlug: intent.canonicalSlug,
          label: intent.label,
          category: intent.category,
          description: intent.description,
          intentType: intent.intentType,
          intentStatus: intent.intentStatus,
          priority: intent.priority,
          parentIntentSlug: intent.parentIntentSlug ?? null,
          primaryCategorySlug: intent.primaryCategorySlug ?? null,
          relatedCategorySlugs: intent.relatedCategorySlugs ?? [],
          keywords: intent.keywords,
          synonyms: intent.synonyms,
          aliases: intent.aliases,
          naturalLanguagePhrases: intent.naturalLanguagePhrases,
          contextHints: intent.contextHints ?? {},
          confidenceThreshold: intent.confidenceThreshold,
          disambiguationQuestions: intent.disambiguationQuestions ?? [],
          searchPriority: intent.searchPriority,
          boostScore: intent.boostScore,
          popularityScore: intent.popularityScore,
          candidateJourneySlugs: intent.candidateJourneySlugs ?? [],
          candidateUdreRuleCodes: intent.candidateUdreRuleCodes ?? [],
          candidateKnowledgeSlugs: intent.candidateKnowledgeSlugs ?? [],
          candidateInstitutionKeys: intent.candidateInstitutionKeys ?? [],
          candidateFacilityTypes: intent.candidateFacilityTypes ?? [],
          intentVersion: intent.intentVersion,
          schemaVersion: intent.schemaVersion,
          searchTerms: intent.searchTerms,
          taxonomyCategorySlug: intent.taxonomyCategorySlug ?? null,
          lifecycleStatus: intent.lifecycleStatus,
          coverageStatus: intent.coverageStatus,
          isActive: intent.isActive,
          metadata: intent.metadata ?? {},
        })
        .returning();

      if (inserted) {
        // Create mappings for the inserted intent
        const blueprints = humanIntentMappingBlueprints().filter((b) => b.intentSlug === intent.slug);
        for (const bp of blueprints) {
          await db.insert(humanIntentMappings).values({
            intentId: inserted.id,
            targetType: bp.targetType,
            selector: bp.selector,
            coverageStatus: "configured",
            isRequired: true,
            sortOrder: bp.sortOrder,
          });
        }
      }
    } else {
      // Update existing record to enrich with canonical fields
      await db
        .update(humanIntents)
        .set({
          canonicalSlug: intent.canonicalSlug,
          intentType: intent.intentType,
          intentStatus: intent.intentStatus,
          priority: intent.priority,
          primaryCategorySlug: intent.primaryCategorySlug ?? null,
          relatedCategorySlugs: intent.relatedCategorySlugs ?? [],
          keywords: intent.keywords,
          synonyms: intent.synonyms,
          aliases: intent.aliases,
          naturalLanguagePhrases: intent.naturalLanguagePhrases,
          confidenceThreshold: intent.confidenceThreshold,
          disambiguationQuestions: intent.disambiguationQuestions ?? [],
          searchPriority: intent.searchPriority,
          boostScore: intent.boostScore,
          popularityScore: intent.popularityScore,
          candidateJourneySlugs: intent.candidateJourneySlugs ?? [],
          candidateUdreRuleCodes: intent.candidateUdreRuleCodes ?? [],
          candidateKnowledgeSlugs: intent.candidateKnowledgeSlugs ?? [],
          candidateInstitutionKeys: intent.candidateInstitutionKeys ?? [],
          candidateFacilityTypes: intent.candidateFacilityTypes ?? [],
          intentVersion: intent.intentVersion,
          schemaVersion: intent.schemaVersion,
          updatedAt: new Date(),
        })
        .where(eq(humanIntents.id, existing.id));
    }
  }

  console.log("[SeedIntents] Canonical human intents seeded successfully.");
}
