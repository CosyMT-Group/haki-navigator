/** Canonical Knowledge Model router: Supabase/PostgreSQL is the sole content source. */
import { z } from "zod";
import { router, publicProcedure, protectedProcedure } from "../_core/trpc";
import { getDb } from "../db";
import {
  ckmJurisdictions, ckmOrganisations, ckmLocations, ckmContacts, ckmLaws,
  ckmWorkflows, ckmWorkflowSteps, ckmServices, ckmLifeEvents, ckmKnowledgeArticles, ckmOfflinePacks,
} from "../../drizzle/schema";
import { eq, and, like, or, asc, desc } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

const baseFilters = z.object({
  jurisdictionCode: z.string().default("KE"),
  isActive: z.boolean().optional(),
  limit: z.number().min(1).max(200).default(50),
  offset: z.number().min(0).default(0),
});

async function requireDb() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" });
  return db;
}

function notFound(entity: string): never {
  throw new TRPCError({ code: "NOT_FOUND", message: `${entity} not found` });
}

function requireAdmin(user: { role?: string }) {
  if (user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: "Administrator access is required" });
}

export const ckmRouter = router({
  listJurisdictions: publicProcedure.input(z.object({ activeOnly: z.boolean().default(true) }).optional()).query(async ({ input }) => {
    const db = await requireDb();
    try {
      return await db.select().from(ckmJurisdictions).where(input?.activeOnly !== false ? eq(ckmJurisdictions.isActive, true) : undefined).orderBy(asc(ckmJurisdictions.name));
    } catch (error) {
      console.warn("[ckm.listJurisdictions] canonical DB error:", (error as Error).message);
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" });
    }
  }),

  listOrganisations: publicProcedure.input(baseFilters.extend({ orgType: z.string().optional(), search: z.string().optional() })).query(async ({ input }) => {
    const db = await requireDb();
    const conditions: any[] = [eq(ckmOrganisations.jurisdictionCode, input.jurisdictionCode), eq(ckmOrganisations.isActive, input.isActive ?? true)];
    if (input.orgType) conditions.push(eq(ckmOrganisations.orgType, input.orgType as any));
    if (input.search?.trim()) conditions.push(or(like(ckmOrganisations.name, `%${input.search.trim()}%`), like(ckmOrganisations.acronym, `%${input.search.trim()}%`), like(ckmOrganisations.description, `%${input.search.trim()}%`)) as any);
    try { return await db.select().from(ckmOrganisations).where(and(...conditions)).orderBy(asc(ckmOrganisations.name)).limit(input.limit).offset(input.offset); }
    catch (error) { console.warn("[ckm.listOrganisations] canonical DB error:", (error as Error).message); throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" }); }
  }),

  getOrganisation: publicProcedure.input(z.object({ slug: z.string() })).query(async ({ input }) => {
    const db = await requireDb();
    try {
      const [organisation] = await db.select().from(ckmOrganisations).where(and(eq(ckmOrganisations.slug, input.slug), eq(ckmOrganisations.isActive, true))).limit(1);
      if (!organisation) notFound("Organisation");
      const [locations, contacts] = await Promise.all([
        db.select().from(ckmLocations).where(and(eq(ckmLocations.organisationId, organisation.id), eq(ckmLocations.isActive, true))),
        db.select().from(ckmContacts).where(and(eq(ckmContacts.organisationId, organisation.id), eq(ckmContacts.isActive, true))),
      ]);
      return { ...organisation, locations, contacts };
    } catch (error) { if (error instanceof TRPCError) throw error; console.warn("[ckm.getOrganisation] canonical DB error:", (error as Error).message); throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" }); }
  }),

  upsertOrganisation: protectedProcedure.input(z.object({ slug: z.string(), jurisdictionCode: z.string().default("KE"), name: z.string(), acronym: z.string().optional(), orgType: z.string(), description: z.string().optional(), website: z.string().optional(), logoUrl: z.string().optional(), status: z.string().default("active"), metadata: z.record(z.string(), z.unknown()).optional() })).mutation(async ({ input, ctx }) => {
    requireAdmin(ctx.user); const db = await requireDb();
    await db.insert(ckmOrganisations).values(input as any).onConflictDoUpdate({ target: ckmOrganisations.slug, set: { ...input, updatedAt: new Date() } as any });
    return { ok: true };
  }),

  listLocations: publicProcedure.input(baseFilters.extend({ organisationId: z.number().optional(), locationType: z.string().optional(), addressCounty: z.string().optional(), search: z.string().optional() })).query(async ({ input }) => {
    const db = await requireDb(); const conditions: any[] = [eq(ckmLocations.jurisdictionCode, input.jurisdictionCode), eq(ckmLocations.isActive, input.isActive ?? true)];
    if (input.organisationId) conditions.push(eq(ckmLocations.organisationId, input.organisationId)); if (input.locationType) conditions.push(eq(ckmLocations.locationType, input.locationType as any)); if (input.addressCounty) conditions.push(eq(ckmLocations.addressCounty, input.addressCounty));
    if (input.search?.trim()) conditions.push(or(like(ckmLocations.name, `%${input.search.trim()}%`), like(ckmLocations.addressCity, `%${input.search.trim()}%`), like(ckmLocations.addressStreet, `%${input.search.trim()}%`)) as any);
    try { return await db.select().from(ckmLocations).where(and(...conditions)).orderBy(asc(ckmLocations.name)).limit(input.limit).offset(input.offset); }
    catch (error) { console.warn("[ckm.listLocations] canonical DB error:", (error as Error).message); throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" }); }
  }),

  getLocation: publicProcedure.input(z.object({ slug: z.string() })).query(async ({ input }) => {
    const db = await requireDb();
    try { const [location] = await db.select().from(ckmLocations).where(and(eq(ckmLocations.slug, input.slug), eq(ckmLocations.isActive, true))).limit(1); if (!location) notFound("Location"); return location; }
    catch (error) { if (error instanceof TRPCError) throw error; console.warn("[ckm.getLocation] canonical DB error:", (error as Error).message); throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" }); }
  }),

  listContacts: publicProcedure.input(baseFilters.extend({ organisationId: z.number().optional(), locationId: z.number().optional() })).query(async ({ input }) => {
    const db = await requireDb(); const conditions: any[] = [eq(ckmContacts.jurisdictionCode, input.jurisdictionCode), eq(ckmContacts.isActive, input.isActive ?? true)]; if (input.organisationId) conditions.push(eq(ckmContacts.organisationId, input.organisationId)); if (input.locationId) conditions.push(eq(ckmContacts.locationId, input.locationId));
    try { return await db.select().from(ckmContacts).where(and(...conditions)).orderBy(asc(ckmContacts.contactType)).limit(input.limit).offset(input.offset); }
    catch (error) { console.warn("[ckm.listContacts] canonical DB error:", (error as Error).message); throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" }); }
  }),

  listLaws: publicProcedure.input(baseFilters.extend({ lawType: z.string().optional(), status: z.string().optional(), search: z.string().optional() })).query(async ({ input }) => {
    const db = await requireDb(); const conditions: any[] = [eq(ckmLaws.jurisdictionCode, input.jurisdictionCode), eq(ckmLaws.isActive, input.isActive ?? true)]; if (input.lawType) conditions.push(eq(ckmLaws.lawType, input.lawType as any)); if (input.status) conditions.push(eq(ckmLaws.status, input.status as any)); if (input.search?.trim()) conditions.push(or(like(ckmLaws.title, `%${input.search.trim()}%`), like(ckmLaws.citation, `%${input.search.trim()}%`), like(ckmLaws.summary, `%${input.search.trim()}%`)) as any);
    try { return await db.select().from(ckmLaws).where(and(...conditions)).orderBy(asc(ckmLaws.title)).limit(input.limit).offset(input.offset); }
    catch (error) { console.warn("[ckm.listLaws] canonical DB error:", (error as Error).message); throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" }); }
  }),

  getLaw: publicProcedure.input(z.object({ slug: z.string() })).query(async ({ input }) => {
    const db = await requireDb(); try { const [law] = await db.select().from(ckmLaws).where(and(eq(ckmLaws.slug, input.slug), eq(ckmLaws.isActive, true))).limit(1); if (!law) notFound("Law"); return law; }
    catch (error) { if (error instanceof TRPCError) throw error; console.warn("[ckm.getLaw] canonical DB error:", (error as Error).message); throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" }); }
  }),

  upsertLaw: protectedProcedure.input(z.object({ slug: z.string(), jurisdictionCode: z.string().default("KE"), title: z.string(), citation: z.string(), lawType: z.string(), status: z.string().default("active"), summary: z.string(), fullTextUrl: z.string().optional(), metadata: z.record(z.string(), z.unknown()).optional() })).mutation(async ({ input, ctx }) => {
    requireAdmin(ctx.user); const db = await requireDb(); await db.insert(ckmLaws).values(input as any).onConflictDoUpdate({ target: ckmLaws.slug, set: { ...input, updatedAt: new Date() } as any }); return { ok: true };
  }),

  listWorkflows: publicProcedure.input(baseFilters.extend({ domainTag: z.string().optional(), taxonomyCategorySlug: z.string().optional(), search: z.string().optional() })).query(async ({ input }) => {
    const db = await requireDb(); const conditions: any[] = [eq(ckmWorkflows.jurisdictionCode, input.jurisdictionCode), eq(ckmWorkflows.isActive, input.isActive ?? true)]; if (input.domainTag) conditions.push(eq(ckmWorkflows.domainTag, input.domainTag)); if (input.taxonomyCategorySlug) conditions.push(eq(ckmWorkflows.taxonomyCategorySlug, input.taxonomyCategorySlug)); if (input.search?.trim()) conditions.push(or(like(ckmWorkflows.title, `%${input.search.trim()}%`), like(ckmWorkflows.situation, `%${input.search.trim()}%`), like(ckmWorkflows.purpose, `%${input.search.trim()}%`)) as any);
    try { return await db.select().from(ckmWorkflows).where(and(...conditions)).orderBy(asc(ckmWorkflows.title)).limit(input.limit).offset(input.offset); }
    catch (error) { console.warn("[ckm.listWorkflows] canonical DB error:", (error as Error).message); throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" }); }
  }),

  getWorkflow: publicProcedure.input(z.object({ slug: z.string() })).query(async ({ input }) => {
    const db = await requireDb();
    try { const [workflow] = await db.select().from(ckmWorkflows).where(and(eq(ckmWorkflows.slug, input.slug), eq(ckmWorkflows.isActive, true))).limit(1); if (!workflow) notFound("Workflow"); const steps = await db.select().from(ckmWorkflowSteps).where(eq(ckmWorkflowSteps.workflowId, workflow.id)).orderBy(asc(ckmWorkflowSteps.stepOrder)); return { ...workflow, steps }; }
    catch (error) { if (error instanceof TRPCError) throw error; console.warn("[ckm.getWorkflow] canonical DB error:", (error as Error).message); throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" }); }
  }),

  upsertWorkflow: protectedProcedure.input(z.object({ slug: z.string(), jurisdictionCode: z.string().default("KE"), title: z.string(), situation: z.string(), purpose: z.string(), eligibility: z.string().optional(), estimatedDays: z.number().optional(), domainTag: z.string().optional(), taxonomyCategorySlug: z.string().optional(), offlineAvailable: z.boolean().default(false), trackingSupported: z.boolean().default(true), notificationSupported: z.boolean().default(true), warnings: z.array(z.string()).optional(), dos: z.array(z.string()).optional(), donts: z.array(z.string()).optional(), faqs: z.array(z.object({ question: z.string(), answer: z.string() })).optional(), sourceReferences: z.array(z.string()).optional(), metadata: z.record(z.string(), z.unknown()).optional() })).mutation(async ({ input, ctx }) => {
    requireAdmin(ctx.user); const db = await requireDb(); await db.insert(ckmWorkflows).values(input as any).onConflictDoUpdate({ target: ckmWorkflows.slug, set: { ...input, updatedAt: new Date() } as any }); return { ok: true };
  }),

  listServices: publicProcedure.input(baseFilters.extend({ serviceType: z.string().optional(), organisationId: z.number().optional(), availability: z.string().optional(), search: z.string().optional() })).query(async ({ input }) => {
    const db = await requireDb(); const conditions: any[] = [eq(ckmServices.jurisdictionCode, input.jurisdictionCode), eq(ckmServices.isActive, input.isActive ?? true)]; if (input.serviceType) conditions.push(eq(ckmServices.serviceType, input.serviceType as any)); if (input.organisationId) conditions.push(eq(ckmServices.organisationId, input.organisationId)); if (input.availability) conditions.push(eq(ckmServices.availability, input.availability as any)); if (input.search?.trim()) conditions.push(or(like(ckmServices.name, `%${input.search.trim()}%`), like(ckmServices.description, `%${input.search.trim()}%`)) as any);
    try { return await db.select().from(ckmServices).where(and(...conditions)).orderBy(asc(ckmServices.name)).limit(input.limit).offset(input.offset); }
    catch (error) { console.warn("[ckm.listServices] canonical DB error:", (error as Error).message); throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" }); }
  }),

  listLifeEvents: publicProcedure.input(baseFilters.extend({ urgency: z.string().optional(), search: z.string().optional() })).query(async ({ input }) => {
    const db = await requireDb(); const conditions: any[] = [eq(ckmLifeEvents.jurisdictionCode, input.jurisdictionCode), eq(ckmLifeEvents.isActive, input.isActive ?? true)]; if (input.urgency) conditions.push(eq(ckmLifeEvents.urgency, input.urgency as any)); if (input.search?.trim()) conditions.push(or(like(ckmLifeEvents.name, `%${input.search.trim()}%`), like(ckmLifeEvents.description, `%${input.search.trim()}%`)) as any);
    try { return await db.select().from(ckmLifeEvents).where(and(...conditions)).orderBy(asc(ckmLifeEvents.name)).limit(input.limit).offset(input.offset); }
    catch (error) { console.warn("[ckm.listLifeEvents] canonical DB error:", (error as Error).message); throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" }); }
  }),

  listArticles: publicProcedure.input(baseFilters.extend({ search: z.string().optional() })).query(async ({ input }) => {
    const db = await requireDb(); const conditions: any[] = [eq(ckmKnowledgeArticles.jurisdictionCode, input.jurisdictionCode), eq(ckmKnowledgeArticles.isActive, input.isActive ?? true)]; if (input.search?.trim()) conditions.push(or(like(ckmKnowledgeArticles.title, `%${input.search.trim()}%`), like(ckmKnowledgeArticles.summary, `%${input.search.trim()}%`)) as any);
    try { return await db.select({ id: ckmKnowledgeArticles.id, slug: ckmKnowledgeArticles.slug, title: ckmKnowledgeArticles.title, summary: ckmKnowledgeArticles.summary, verificationStatus: ckmKnowledgeArticles.verificationStatus, updatedAt: ckmKnowledgeArticles.updatedAt }).from(ckmKnowledgeArticles).where(and(...conditions)).orderBy(desc(ckmKnowledgeArticles.updatedAt)).limit(input.limit).offset(input.offset); }
    catch (error) { console.warn("[ckm.listArticles] canonical DB error:", (error as Error).message); throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" }); }
  }),

  getArticle: publicProcedure.input(z.object({ slug: z.string() })).query(async ({ input }) => {
    const db = await requireDb(); try { const [article] = await db.select().from(ckmKnowledgeArticles).where(and(eq(ckmKnowledgeArticles.slug, input.slug), eq(ckmKnowledgeArticles.isActive, true))).limit(1); if (!article) notFound("Article"); return article; }
    catch (error) { if (error instanceof TRPCError) throw error; console.warn("[ckm.getArticle] canonical DB error:", (error as Error).message); throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" }); }
  }),

  upsertArticle: protectedProcedure.input(z.object({ slug: z.string(), jurisdictionCode: z.string().default("KE"), title: z.string(), summary: z.string(), body: z.string(), plainLanguageVersion: z.string().optional(), faqs: z.array(z.object({ question: z.string(), answer: z.string() })).optional(), relatedLawIds: z.array(z.number()).optional(), relatedWorkflowIds: z.array(z.number()).optional(), relatedOrganisationIds: z.array(z.number()).optional(), metadata: z.record(z.string(), z.unknown()).optional() })).mutation(async ({ input, ctx }) => {
    requireAdmin(ctx.user); const db = await requireDb(); await db.insert(ckmKnowledgeArticles).values(input as any).onConflictDoUpdate({ target: ckmKnowledgeArticles.slug, set: { ...input, updatedAt: new Date() } as any }); return { ok: true };
  }),

  listOfflinePacks: publicProcedure.input(z.object({ jurisdictionCode: z.string().default("KE") })).query(async ({ input }) => {
    const db = await requireDb(); try { return await db.select().from(ckmOfflinePacks).where(and(eq(ckmOfflinePacks.jurisdictionCode, input.jurisdictionCode), eq(ckmOfflinePacks.isActive, true))).orderBy(desc(ckmOfflinePacks.generatedAt)).limit(20); }
    catch (error) { console.warn("[ckm.listOfflinePacks] canonical DB error:", (error as Error).message); throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" }); }
  }),

  search: publicProcedure.input(z.object({ query: z.string().min(2), jurisdictionCode: z.string().default("KE"), entityTypes: z.array(z.string()).optional(), limit: z.number().default(20) })).query(async ({ input }) => {
    const db = await requireDb(); const results: Array<{ entityType: string; id: number; slug: string | null; title: string; summary?: string }> = []; const term = `%${input.query.trim()}%`; const types = input.entityTypes ?? ["organisation", "workflow", "law", "location", "article", "service"];
    try {
      if (types.includes("organisation")) { const rows = await db.select({ id: ckmOrganisations.id, slug: ckmOrganisations.slug, title: ckmOrganisations.name, summary: ckmOrganisations.description }).from(ckmOrganisations).where(and(eq(ckmOrganisations.jurisdictionCode, input.jurisdictionCode), eq(ckmOrganisations.isActive, true), or(like(ckmOrganisations.name, term), like(ckmOrganisations.acronym, term)) as any)).limit(input.limit); results.push(...rows.map((row: any) => ({ entityType: "organisation", ...row, summary: row.summary ?? undefined }))); }
      if (types.includes("workflow")) { const rows = await db.select({ id: ckmWorkflows.id, slug: ckmWorkflows.slug, title: ckmWorkflows.title, summary: ckmWorkflows.situation }).from(ckmWorkflows).where(and(eq(ckmWorkflows.jurisdictionCode, input.jurisdictionCode), eq(ckmWorkflows.isActive, true), or(like(ckmWorkflows.title, term), like(ckmWorkflows.situation, term)) as any)).limit(input.limit); results.push(...rows.map((row: any) => ({ entityType: "workflow", ...row }))); }
      if (types.includes("law")) { const rows = await db.select({ id: ckmLaws.id, slug: ckmLaws.slug, title: ckmLaws.title, summary: ckmLaws.summary }).from(ckmLaws).where(and(eq(ckmLaws.jurisdictionCode, input.jurisdictionCode), eq(ckmLaws.isActive, true), or(like(ckmLaws.title, term), like(ckmLaws.citation, term)) as any)).limit(input.limit); results.push(...rows.map((row: any) => ({ entityType: "law", ...row }))); }
      if (types.includes("location")) { const rows = await db.select({ id: ckmLocations.id, slug: ckmLocations.slug, title: ckmLocations.name, summary: ckmLocations.addressCity }).from(ckmLocations).where(and(eq(ckmLocations.jurisdictionCode, input.jurisdictionCode), eq(ckmLocations.isActive, true), or(like(ckmLocations.name, term), like(ckmLocations.addressCity, term)) as any)).limit(input.limit); results.push(...rows.map((row: any) => ({ entityType: "location", ...row }))); }
      if (types.includes("service")) { const rows = await db.select({ id: ckmServices.id, slug: ckmServices.slug, title: ckmServices.name, summary: ckmServices.description }).from(ckmServices).where(and(eq(ckmServices.jurisdictionCode, input.jurisdictionCode), eq(ckmServices.isActive, true), or(like(ckmServices.name, term), like(ckmServices.description, term)) as any)).limit(input.limit); results.push(...rows.map((row: any) => ({ entityType: "service", ...row, summary: row.summary ?? undefined }))); }
      if (types.includes("article")) { const rows = await db.select({ id: ckmKnowledgeArticles.id, slug: ckmKnowledgeArticles.slug, title: ckmKnowledgeArticles.title, summary: ckmKnowledgeArticles.summary }).from(ckmKnowledgeArticles).where(and(eq(ckmKnowledgeArticles.jurisdictionCode, input.jurisdictionCode), eq(ckmKnowledgeArticles.isActive, true), or(like(ckmKnowledgeArticles.title, term), like(ckmKnowledgeArticles.summary, term)) as any)).limit(input.limit); results.push(...rows.map((row: any) => ({ entityType: "knowledge_article", ...row }))); }
      return results.slice(0, input.limit);
    } catch (error) { console.warn("[ckm.search] canonical DB error:", (error as Error).message); throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Knowledge services are temporarily unavailable" }); }
  }),
});
