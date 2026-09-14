import { and, asc, desc, eq, like, or } from "drizzle-orm";
import { z } from "zod";
import {
  ckmKnowledgeArticles,
  ckmLaws,
  ckmLocations,
  ckmOrganisations,
  ckmServices,
  ckmWorkflowSteps,
  humanIntentMappings,
  humanIntents,
  journeyTemplates,
} from "../../drizzle/schema";
import {
  CANONICAL_INTENT_CATALOG,
  HUMAN_INTENT_TARGET_TYPES,
  isHumanIntentTargetType,
  type CanonicalHumanIntent,
  type ContextProfile,
  type IntentMatchResult,
  type IntentResolutionResult,
} from "../../shared/humanIntent";
import { publicProcedure, adminProcedure, router } from "../_core/trpc";
import { getDb } from "../db";

const targetTypeInput = z.enum(HUMAN_INTENT_TARGET_TYPES);

const intentInput = z.object({
  jurisdiction: z.string().default("KE"),
  category: z.string().max(64).optional(),
  intentType: z.string().optional(),
  intentStatus: z.string().optional(),
  query: z.string().max(200).optional(),
  limit: z.number().min(1).max(60).default(30),
});

const contextProfileSchema = z.object({
  age: z.number().optional(),
  gender: z.string().optional(),
  county: z.string().optional(),
  subCounty: z.string().optional(),
  disability: z.boolean().optional(),
  incomeBand: z.string().optional(),
  language: z.string().optional(),
  emergencyLevel: z.enum(["none", "low", "moderate", "high", "critical"]).optional(),
  legalStatus: z.string().optional(),
  householdSize: z.number().optional(),
  hasDependents: z.boolean().optional(),
});

async function listIntentsHandler(input: z.infer<typeof intentInput>) {
  const db = await getDb();
  if (!db) {
    return CANONICAL_INTENT_CATALOG.filter((item) => {
      if (input.category && item.category !== input.category) return false;
      if (input.intentType && item.intentType !== input.intentType) return false;
      if (input.query) {
        const q = input.query.toLowerCase();
        return (
          item.label.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.keywords.some((k) => k.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }

  const filters = [eq(humanIntents.isActive, true)];
  if (input.category) filters.push(eq(humanIntents.category, input.category));
  if (input.intentType) filters.push(eq(humanIntents.intentType, input.intentType));
  if (input.intentStatus) filters.push(eq(humanIntents.intentStatus, input.intentStatus));
  if (input.query) {
    const term = `%${input.query}%`;
    filters.push(
      or(
        like(humanIntents.label, term),
        like(humanIntents.description, term),
        like(humanIntents.slug, term),
        like(humanIntents.canonicalSlug, term)
      )!
    );
  }

  const rows = await db
    .select()
    .from(humanIntents)
    .where(and(...filters))
    .orderBy(desc(humanIntents.searchPriority), desc(humanIntents.popularityScore), asc(humanIntents.label))
    .limit(input.limit);

  if (rows.length === 0) {
    return CANONICAL_INTENT_CATALOG;
  }
  return rows;
}

async function getBySlugHandler(slug: string) {
  const db = await getDb();
  if (!db) {
    const fallback = CANONICAL_INTENT_CATALOG.find((i) => i.slug === slug || i.canonicalSlug === slug);
    return fallback ? { intent: fallback, mappings: [] } : null;
  }

  const [intent] = await db
    .select()
    .from(humanIntents)
    .where(and(or(eq(humanIntents.slug, slug), eq(humanIntents.canonicalSlug, slug)), eq(humanIntents.isActive, true)))
    .limit(1);

  if (!intent) {
    const fallback = CANONICAL_INTENT_CATALOG.find((i) => i.slug === slug || i.canonicalSlug === slug);
    return fallback ? { intent: fallback, mappings: [] } : null;
  }

  const mappings = await db
    .select()
    .from(humanIntentMappings)
    .where(eq(humanIntentMappings.intentId, intent.id))
    .orderBy(asc(humanIntentMappings.sortOrder));

  return { intent, mappings };
}

async function resolveTextCore(
  query: string,
  context?: ContextProfile,
  jurisdiction: string = "KE"
): Promise<IntentResolutionResult> {
  const db = await getDb();
  let allIntents: CanonicalHumanIntent[] = CANONICAL_INTENT_CATALOG as any[];

  if (db) {
    const rows = await db.select().from(humanIntents).where(eq(humanIntents.isActive, true));
    if (rows.length > 0) {
      allIntents = rows as any[];
    }
  }

  const queryLower = query.trim().toLowerCase();
  const matchResults: IntentMatchResult[] = [];

  for (const intent of allIntents) {
    let maxScore = 0;
    let matchType: IntentMatchResult["matchType"] = "fuzzy";
    const matchedTerms: string[] = [];

    // 1. Exact label or slug match (1.0)
    if (intent.label.toLowerCase() === queryLower || intent.slug.toLowerCase() === queryLower) {
      maxScore = 1.0;
      matchType = "exact_label";
      matchedTerms.push(intent.label);
    }

    // 2. Natural language phrases (0.95)
    if (maxScore < 0.95 && intent.naturalLanguagePhrases) {
      for (const phrase of intent.naturalLanguagePhrases) {
        if (phrase.toLowerCase().includes(queryLower) || queryLower.includes(phrase.toLowerCase())) {
          maxScore = Math.max(maxScore, 0.92);
          matchType = "natural_language";
          matchedTerms.push(phrase);
        }
      }
    }

    // 3. Keywords & Aliases (0.85)
    const keywords = intent.keywords || [];
    const aliases = intent.aliases || [];
    const synonyms = intent.synonyms || [];

    for (const kw of [...keywords, ...aliases]) {
      if (queryLower.includes(kw.toLowerCase()) || kw.toLowerCase().includes(queryLower)) {
        maxScore = Math.max(maxScore, 0.85);
        if (matchType === "fuzzy") matchType = aliases.includes(kw) ? "alias" : "keyword";
        matchedTerms.push(kw);
      }
    }

    // 4. Synonyms (0.75)
    for (const syn of synonyms) {
      if (queryLower.includes(syn.toLowerCase())) {
        maxScore = Math.max(maxScore, 0.75);
        if (matchType === "fuzzy") matchType = "synonym";
        matchedTerms.push(syn);
      }
    }

    // Apply boost score
    const boost = intent.boostScore || 1.0;
    const adjustedScore = Math.min(1.0, maxScore * boost);

    if (adjustedScore >= 0.4) {
      matchResults.push({
        intent,
        confidenceScore: Number(adjustedScore.toFixed(2)),
        matchedTerms,
        matchType,
      });
    }
  }

  // Sort candidate match results descending by confidence score
  matchResults.sort((a, b) => b.confidenceScore - a.confidenceScore);

  if (matchResults.length === 0) {
    return {
      status: "no_match",
      topCandidates: [],
      confidenceScore: 0,
    };
  }

  const primary = matchResults[0];
  const threshold = primary.intent.confidenceThreshold || 0.8;

  if (primary.confidenceScore < threshold) {
    const disambigQuestion = primary.intent.disambiguationQuestions?.[0] || {
      question: `Did you mean to find information about "${primary.intent.label}"?`,
      options: matchResults.slice(0, 3).map((m: any) => ({
        label: m.intent.label,
        value: m.intent.slug,
        targetSlug: m.intent.candidateJourneySlugs?.[0] || m.intent.slug,
      })),
    };

    return {
      status: "disambiguation_required",
      primaryMatch: primary,
      topCandidates: matchResults.slice(0, 5),
      confidenceScore: primary.confidenceScore,
      disambiguationQuestion: disambigQuestion as any,
      contextApplied: context,
    };
  }

  const recJourney = primary.intent.candidateJourneySlugs?.[0];
  return {
    status: "resolved",
    primaryMatch: primary,
    topCandidates: matchResults.slice(0, 5),
    confidenceScore: primary.confidenceScore,
    contextApplied: context,
    recommendedRoute: recJourney
      ? {
          type: primary.intent.intentType === "emergency" ? "emergency" : "journey",
          targetSlug: recJourney,
          label: primary.intent.label,
        }
      : {
          type: "search",
          targetSlug: `/search?q=${encodeURIComponent(primary.intent.label)}`,
          label: primary.intent.label,
        },
  };
}

export const humanIntentRouter = router({
  list: publicProcedure.input(intentInput).query(async ({ input }) => listIntentsHandler(input)),
  listIntents: publicProcedure.input(intentInput).query(async ({ input }) => listIntentsHandler(input)),

  getBySlug: publicProcedure.input(z.object({ slug: z.string().min(1) })).query(async ({ input }) => getBySlugHandler(input.slug)),
  getIntent: publicProcedure.input(z.object({ slug: z.string().min(1) })).query(async ({ input }) => getBySlugHandler(input.slug)),

  searchIntents: publicProcedure
    .input(
      z.object({
        query: z.string().min(1),
        category: z.string().optional(),
        limit: z.number().min(1).max(50).default(20),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        const q = input.query.toLowerCase();
        return CANONICAL_INTENT_CATALOG.filter((item) => {
          if (input.category && item.category !== input.category) return false;
          return (
            item.label.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.keywords.some((k) => k.toLowerCase().includes(q)) ||
            item.synonyms.some((s) => s.toLowerCase().includes(q))
          );
        }).slice(0, input.limit);
      }

      const term = `%${input.query}%`;
      const filters = [eq(humanIntents.isActive, true)];
      if (input.category) filters.push(eq(humanIntents.category, input.category));
      filters.push(
        or(
          like(humanIntents.label, term),
          like(humanIntents.description, term),
          like(humanIntents.slug, term),
          like(humanIntents.canonicalSlug, term)
        )!
      );

      return db
        .select()
        .from(humanIntents)
        .where(and(...filters))
        .orderBy(desc(humanIntents.searchPriority), desc(humanIntents.popularityScore))
        .limit(input.limit);
    }),

  suggestIntents: publicProcedure
    .input(
      z.object({
        query: z.string().min(1),
        limit: z.number().min(1).max(10).default(5),
      })
    )
    .query(async ({ input }) => {
      const q = input.query.trim().toLowerCase();
      const catalog = CANONICAL_INTENT_CATALOG;
      const filtered = catalog.filter((item) => {
        return (
          item.label.toLowerCase().includes(q) ||
          item.slug.toLowerCase().includes(q) ||
          item.keywords.some((k) => k.toLowerCase().includes(q)) ||
          item.aliases.some((a) => a.toLowerCase().includes(q))
        );
      });
      return filtered.slice(0, input.limit).map((i) => ({
        slug: i.slug,
        label: i.label,
        category: i.category,
        description: i.description,
      }));
    }),

  resolveText: publicProcedure
    .input(
      z.object({
        query: z.string().min(1),
        context: contextProfileSchema.optional(),
        jurisdiction: z.string().default("KE"),
      })
    )
    .query(async ({ input }) => resolveTextCore(input.query, input.context, input.jurisdiction)),

  resolveIntent: publicProcedure
    .input(
      z.object({
        query: z.string().min(1),
        context: contextProfileSchema.optional(),
        jurisdiction: z.string().default("KE"),
      })
    )
    .query(async ({ input }) => resolveTextCore(input.query, input.context, input.jurisdiction)),

  resolve: publicProcedure
    .input(
      z.object({
        slug: z.string().min(1),
        jurisdiction: z.string().default("KE"),
        targetTypes: z.array(targetTypeInput).optional(),
        limitPerType: z.number().min(1).max(12).default(4),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { intent: null, targets: [], unavailable: true };

      const [intent] = await db
        .select()
        .from(humanIntents)
        .where(and(or(eq(humanIntents.slug, input.slug), eq(humanIntents.canonicalSlug, input.slug)), eq(humanIntents.isActive, true)))
        .limit(1);

      if (!intent) return { intent: null, targets: [], unavailable: false };

      const mappings = await db
        .select()
        .from(humanIntentMappings)
        .where(eq(humanIntentMappings.intentId, intent.id))
        .orderBy(asc(humanIntentMappings.sortOrder));

      const requested = input.targetTypes
        ? mappings.filter((mapping) => input.targetTypes!.includes(mapping.targetType as any))
        : mappings;

      const targets = await Promise.all(
        requested.map((mapping: any) => resolveMapping(db, mapping, input.jurisdiction, input.limitPerType))
      );

      return { intent, targets, unavailable: false };
    }),

  // adminProcedure -- these 4 mutations write directly into the intent
  // catalogue that drives HAKI's core search/situation-matching. Found
  // during a production-readiness audit as publicProcedure with zero
  // auth check at all -- an unauthenticated write hole into the
  // platform's primary discovery mechanism. Never trust frontend
  // authorization; this is real content-management, admin-only by nature.
  createIntent: adminProcedure
    .input(
      z.object({
        slug: z.string().min(1),
        canonicalSlug: z.string().optional(),
        label: z.string().min(1),
        category: z.string().min(1),
        description: z.string().min(1),
        intentType: z.string().default("transactional"),
        intentStatus: z.string().default("active"),
        priority: z.number().default(0),
        primaryCategorySlug: z.string().optional(),
        relatedCategorySlugs: z.array(z.string()).optional(),
        keywords: z.array(z.string()).default([]),
        synonyms: z.array(z.string()).default([]),
        aliases: z.array(z.string()).default([]),
        naturalLanguagePhrases: z.array(z.string()).default([]),
        contextHints: z.record(z.string(), z.unknown()).optional(),
        confidenceThreshold: z.number().default(0.85),
        disambiguationQuestions: z.array(z.any()).optional(),
        searchPriority: z.number().default(0),
        boostScore: z.number().default(1.0),
        popularityScore: z.number().default(0),
        candidateJourneySlugs: z.array(z.string()).optional(),
        candidateUdreRuleCodes: z.array(z.string()).optional(),
        candidateKnowledgeSlugs: z.array(z.string()).optional(),
        candidateInstitutionKeys: z.array(z.string()).optional(),
        candidateFacilityTypes: z.array(z.string()).optional(),
        intentVersion: z.string().default("1.0.0"),
        schemaVersion: z.string().default("2.0.0"),
        searchTerms: z.array(z.string()).default([]),
        taxonomyCategorySlug: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");

      const [inserted] = await db
        .insert(humanIntents)
        .values({
          slug: input.slug,
          canonicalSlug: input.canonicalSlug ?? `intent-${input.slug}`,
          label: input.label,
          category: input.category,
          description: input.description,
          intentType: input.intentType,
          intentStatus: input.intentStatus,
          priority: input.priority,
          primaryCategorySlug: input.primaryCategorySlug ?? null,
          relatedCategorySlugs: input.relatedCategorySlugs ?? [],
          keywords: input.keywords,
          synonyms: input.synonyms,
          aliases: input.aliases,
          naturalLanguagePhrases: input.naturalLanguagePhrases,
          contextHints: input.contextHints ?? {},
          confidenceThreshold: input.confidenceThreshold,
          disambiguationQuestions: input.disambiguationQuestions ?? [],
          searchPriority: input.searchPriority,
          boostScore: input.boostScore,
          popularityScore: input.popularityScore,
          candidateJourneySlugs: input.candidateJourneySlugs ?? [],
          candidateUdreRuleCodes: input.candidateUdreRuleCodes ?? [],
          candidateKnowledgeSlugs: input.candidateKnowledgeSlugs ?? [],
          candidateInstitutionKeys: input.candidateInstitutionKeys ?? [],
          candidateFacilityTypes: input.candidateFacilityTypes ?? [],
          intentVersion: input.intentVersion,
          schemaVersion: input.schemaVersion,
          searchTerms: input.searchTerms.length > 0 ? input.searchTerms : input.keywords,
          taxonomyCategorySlug: input.taxonomyCategorySlug ?? null,
          lifecycleStatus: "active",
          coverageStatus: "configured",
          isActive: true,
        })
        .returning();

      return inserted;
    }),

  updateIntent: adminProcedure
    .input(
      z.object({
        id: z.number(),
        label: z.string().optional(),
        description: z.string().optional(),
        intentType: z.string().optional(),
        priority: z.number().optional(),
        keywords: z.array(z.string()).optional(),
        synonyms: z.array(z.string()).optional(),
        aliases: z.array(z.string()).optional(),
        naturalLanguagePhrases: z.array(z.string()).optional(),
        confidenceThreshold: z.number().optional(),
        boostScore: z.number().optional(),
        popularityScore: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");

      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (input.label !== undefined) updates.label = input.label;
      if (input.description !== undefined) updates.description = input.description;
      if (input.intentType !== undefined) updates.intentType = input.intentType;
      if (input.priority !== undefined) updates.priority = input.priority;
      if (input.keywords !== undefined) updates.keywords = input.keywords;
      if (input.synonyms !== undefined) updates.synonyms = input.synonyms;
      if (input.aliases !== undefined) updates.aliases = input.aliases;
      if (input.naturalLanguagePhrases !== undefined) updates.naturalLanguagePhrases = input.naturalLanguagePhrases;
      if (input.confidenceThreshold !== undefined) updates.confidenceThreshold = input.confidenceThreshold;
      if (input.boostScore !== undefined) updates.boostScore = input.boostScore;
      if (input.popularityScore !== undefined) updates.popularityScore = input.popularityScore;

      const [updated] = await db
        .update(humanIntents)
        .set(updates)
        .where(eq(humanIntents.id, input.id))
        .returning();

      return updated;
    }),

  archiveIntent: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");

      const [updated] = await db
        .update(humanIntents)
        .set({ isActive: false, lifecycleStatus: "archived", updatedAt: new Date() })
        .where(eq(humanIntents.id, input.id))
        .returning();

      return { success: true, archived: updated };
    }),

  bulkImportIntents: adminProcedure
    .input(
      z.object({
        intents: z.array(
          z.object({
            slug: z.string(),
            label: z.string(),
            category: z.string(),
            description: z.string(),
            keywords: z.array(z.string()).default([]),
            synonyms: z.array(z.string()).default([]),
            aliases: z.array(z.string()).default([]),
            naturalLanguagePhrases: z.array(z.string()).default([]),
          })
        ),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");

      let count = 0;
      for (const item of input.intents) {
        const [existing] = await db
          .select()
          .from(humanIntents)
          .where(eq(humanIntents.slug, item.slug))
          .limit(1);

        if (!existing) {
          await db.insert(humanIntents).values({
            slug: item.slug,
            canonicalSlug: `intent-${item.slug}`,
            label: item.label,
            category: item.category,
            description: item.description,
            keywords: item.keywords,
            synonyms: item.synonyms,
            aliases: item.aliases,
            naturalLanguagePhrases: item.naturalLanguagePhrases,
            searchTerms: item.keywords,
            lifecycleStatus: "active",
            coverageStatus: "configured",
            isActive: true,
          });
          count++;
        }
      }
      return { success: true, importedCount: count };
    }),
});

async function resolveMapping(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  mapping: typeof humanIntentMappings.$inferSelect,
  jurisdiction: string,
  limit: number
) {
  const terms = readTerms(mapping.selector);
  const term = `%${terms[0] ?? ""}%`;
  const base = { targetType: mapping.targetType, mappingId: mapping.id, coverageStatus: mapping.coverageStatus, required: mapping.isRequired };
  if (!isHumanIntentTargetType(mapping.targetType)) return { ...base, state: "unsupported" as const, results: [], message: "The mapping target type is not recognized by the canonical resolver." };
  if (!terms.length) return { ...base, state: "configured_gap" as const, results: [], message: "The intent is configured, but its resolver selector needs curation." };
  switch (mapping.targetType) {
    case "journey": {
      const rows = await db.select({ id: journeyTemplates.id, slug: journeyTemplates.slug, title: journeyTemplates.title, summary: journeyTemplates.description }).from(journeyTemplates).where(and(eq(journeyTemplates.isActive, true), eq(journeyTemplates.jurisdiction, jurisdiction), or(like(journeyTemplates.title, term), like(journeyTemplates.description, term), like(journeyTemplates.domain, term)))).limit(limit);
      return resourceResult(base, rows.map(row => ({ ...row, href: `/journey/template/${row.id}` })));
    }
    case "organization": {
      const rows = await db.select({ id: ckmOrganisations.id, slug: ckmOrganisations.slug, title: ckmOrganisations.name, summary: ckmOrganisations.description, verificationStatus: ckmOrganisations.verificationStatus }).from(ckmOrganisations).where(and(eq(ckmOrganisations.isActive, true), eq(ckmOrganisations.jurisdictionCode, jurisdiction), or(like(ckmOrganisations.name, term), like(ckmOrganisations.description, term), like(ckmOrganisations.orgType, term)))).limit(limit);
      return resourceResult(base, rows.map(row => ({ ...row, href: `/knowledge/organisations/${row.slug}` })));
    }
    case "knowledge": {
      const rows = await db.select({ id: ckmKnowledgeArticles.id, slug: ckmKnowledgeArticles.slug, title: ckmKnowledgeArticles.title, summary: ckmKnowledgeArticles.summary, verificationStatus: ckmKnowledgeArticles.verificationStatus }).from(ckmKnowledgeArticles).where(and(eq(ckmKnowledgeArticles.isActive, true), eq(ckmKnowledgeArticles.jurisdictionCode, jurisdiction), or(like(ckmKnowledgeArticles.title, term), like(ckmKnowledgeArticles.summary, term), like(ckmKnowledgeArticles.body, term)))).limit(limit);
      return resourceResult(base, rows.map(row => ({ ...row, href: `/knowledge/articles/${row.slug}` })));
    }
    case "document": {
      const rows = await db.select({ id: ckmWorkflowSteps.id, title: ckmWorkflowSteps.title, summary: ckmWorkflowSteps.description, requirements: ckmWorkflowSteps.requiredDocumentsJson }).from(ckmWorkflowSteps).where(or(like(ckmWorkflowSteps.title, term), like(ckmWorkflowSteps.description, term))).limit(limit);
      return resourceResult(base, rows.map(row => ({ ...row, slug: String(row.id), href: `/search?q=${encodeURIComponent(row.title)}`, summary: row.requirements ? `${row.summary} Document requirements available.` : row.summary })));
    }
    case "location": {
      const rows = await db.select({ id: ckmLocations.id, slug: ckmLocations.slug, title: ckmLocations.name, city: ckmLocations.addressCity, summary: ckmLocations.addressStreet, verificationStatus: ckmLocations.verificationStatus }).from(ckmLocations).where(and(eq(ckmLocations.isActive, true), eq(ckmLocations.jurisdictionCode, jurisdiction), or(like(ckmLocations.name, term), like(ckmLocations.locationType, term), like(ckmLocations.addressCity, term)))).limit(limit);
      return resourceResult(base, rows.map(row => ({ ...row, summary: row.summary ?? row.city, href: `/location/${row.slug}` })));
    }
    case "service": {
      const rows = await db.select({ id: ckmServices.id, slug: ckmServices.slug, title: ckmServices.name, summary: ckmServices.description, verificationStatus: ckmServices.verificationStatus }).from(ckmServices).where(and(eq(ckmServices.isActive, true), eq(ckmServices.jurisdictionCode, jurisdiction), or(like(ckmServices.name, term), like(ckmServices.description, term), like(ckmServices.serviceType, term)))).limit(limit);
      return resourceResult(base, rows.map(row => ({ ...row, href: `/knowledge/services/${row.slug}` })));
    }
    case "regulation": {
      const rows = await db.select({ id: ckmLaws.id, slug: ckmLaws.slug, title: ckmLaws.title, summary: ckmLaws.summary, citation: ckmLaws.citation, verificationStatus: ckmLaws.verificationStatus }).from(ckmLaws).where(and(eq(ckmLaws.isActive, true), eq(ckmLaws.jurisdictionCode, jurisdiction), or(like(ckmLaws.title, term), like(ckmLaws.summary, term), like(ckmLaws.citation, term), like(ckmLaws.lawType, term)))).limit(limit);
      return resourceResult(base, rows.map(row => ({ ...row, href: `/knowledge/laws/${row.slug}` })));
    }
  }
}

function resourceResult(base: { targetType: string; mappingId: number; coverageStatus: string; required: boolean }, results: Array<Record<string, unknown>>) {
  return results.length
    ? { ...base, state: "resolved" as const, results, message: null }
    : { ...base, state: "configured_gap" as const, results: [], message: "This intent is mapped to this resource type, but no verified canonical records currently match its selector." };
}

function readTerms(selector: unknown) {
  if (!selector || typeof selector !== "object") return [];
  const candidate = (selector as { terms?: unknown }).terms;
  return Array.isArray(candidate) ? candidate.filter((value): value is string => typeof value === "string" && value.length > 0) : [];
}
