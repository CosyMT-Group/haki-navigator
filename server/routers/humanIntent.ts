import { and, asc, eq, like, or } from "drizzle-orm";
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
import { HUMAN_INTENT_TARGET_TYPES, isHumanIntentTargetType } from "../../shared/humanIntent";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";

const targetTypeInput = z.enum(HUMAN_INTENT_TARGET_TYPES);
const intentInput = z.object({ jurisdiction: z.string().default("KE"), category: z.string().max(64).optional(), query: z.string().max(200).optional(), limit: z.number().min(1).max(60).default(30) });

export const humanIntentRouter = router({
  list: publicProcedure.input(intentInput).query(async ({ input }) => {
    const db = await getDb();
    if (!db) return [];
    const filters = [eq(humanIntents.isActive, true)];
    if (input.category) filters.push(eq(humanIntents.category, input.category));
    if (input.query) {
      const term = `%${input.query}%`;
      filters.push(or(like(humanIntents.label, term), like(humanIntents.description, term), like(humanIntents.slug, term))!);
    }
    return db.select().from(humanIntents).where(and(...filters)).orderBy(asc(humanIntents.category), asc(humanIntents.label)).limit(input.limit);
  }),

  getBySlug: publicProcedure.input(z.object({ slug: z.string().min(1) })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) return null;
    const [intent] = await db.select().from(humanIntents).where(and(eq(humanIntents.slug, input.slug), eq(humanIntents.isActive, true))).limit(1);
    if (!intent) return null;
    const mappings = await db.select().from(humanIntentMappings).where(eq(humanIntentMappings.intentId, intent.id)).orderBy(asc(humanIntentMappings.sortOrder));
    return { intent, mappings };
  }),

  resolve: publicProcedure.input(z.object({ slug: z.string().min(1), jurisdiction: z.string().default("KE"), targetTypes: z.array(targetTypeInput).optional(), limitPerType: z.number().min(1).max(12).default(4) })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) return { intent: null, targets: [], unavailable: true };
    const [intent] = await db.select().from(humanIntents).where(and(eq(humanIntents.slug, input.slug), eq(humanIntents.isActive, true))).limit(1);
    if (!intent) return { intent: null, targets: [], unavailable: false };
    const mappings = await db.select().from(humanIntentMappings).where(eq(humanIntentMappings.intentId, intent.id)).orderBy(asc(humanIntentMappings.sortOrder));
    const requested = input.targetTypes ? mappings.filter(mapping => input.targetTypes!.includes(mapping.targetType as any)) : mappings;
    const targets = await Promise.all(requested.map(mapping => resolveMapping(db, mapping, input.jurisdiction, input.limitPerType)));
    return { intent, targets, unavailable: false };
  }),
});

async function resolveMapping(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, mapping: typeof humanIntentMappings.$inferSelect, jurisdiction: string, limit: number) {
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
