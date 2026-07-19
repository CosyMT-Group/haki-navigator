/**
 * CKM Router — Canonical Knowledge Model
 * Universal data-driven API for all CKM entity types.
 * No hardcoded categories, organisations, laws, or workflows.
 */
import { z } from "zod";
import { router, publicProcedure, protectedProcedure } from "../_core/trpc";
import { getDb } from "../db";
import {
  ckmJurisdictions,
  ckmOrganisations,
  ckmLocations,
  ckmContacts,
  ckmLaws,
  ckmWorkflows,
  ckmWorkflowSteps,
  ckmServices,
  ckmLifeEvents,
  ckmKnowledgeArticles,
  ckmOfflinePacks,
} from "../../drizzle/schema";
import { eq, and, like, or, asc, desc } from "drizzle-orm";

// ─── Shared Filters ───────────────────────────────────────────────────────────
const baseFilters = z.object({
  jurisdictionCode: z.string().default("KE"),
  isActive: z.boolean().optional(),
  limit: z.number().min(1).max(200).default(50),
  offset: z.number().min(0).default(0),
});

export const ckmRouter = router({

  // ─── Jurisdictions ─────────────────────────────────────────────────────────
  listJurisdictions: publicProcedure
    .input(z.object({ activeOnly: z.boolean().default(true) }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const rows = await db
        .select()
        .from(ckmJurisdictions)
        .where(input?.activeOnly !== false ? eq(ckmJurisdictions.isActive, true) : undefined)
        .orderBy(asc(ckmJurisdictions.name));
      return rows;
    }),

  // ─── Organisations ─────────────────────────────────────────────────────────
  listOrganisations: publicProcedure
    .input(baseFilters.extend({
      orgType: z.string().optional(),
      search: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const conditions = [
        eq(ckmOrganisations.jurisdictionCode, input.jurisdictionCode),
        eq(ckmOrganisations.isActive, true),
      ];
      if (input.orgType) {
        conditions.push(eq(ckmOrganisations.orgType, input.orgType as any));
      }
      if (input.search) {
        conditions.push(
          or(
            like(ckmOrganisations.name, `%${input.search}%`),
            like(ckmOrganisations.acronym, `%${input.search}%`),
            like(ckmOrganisations.description, `%${input.search}%`)
          ) as any
        );
      }
      return db
        .select()
        .from(ckmOrganisations)
        .where(and(...conditions))
        .orderBy(asc(ckmOrganisations.name))
        .limit(input.limit)
        .offset(input.offset);
    }),

  getOrganisation: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const [org] = await db
        .select()
        .from(ckmOrganisations)
        .where(and(eq(ckmOrganisations.slug, input.slug), eq(ckmOrganisations.isActive, true)));
      if (!org) throw new Error(`Organisation not found: ${input.slug}`);
      // Fetch related locations and contacts
      const locations = await db
        .select()
        .from(ckmLocations)
        .where(and(eq(ckmLocations.organisationId, org.id), eq(ckmLocations.isActive, true)));
      const contacts = await db
        .select()
        .from(ckmContacts)
        .where(and(eq(ckmContacts.organisationId, org.id), eq(ckmContacts.isActive, true)));
      return { ...org, locations, contacts };
    }),

  upsertOrganisation: protectedProcedure
    .input(z.object({
      slug: z.string(),
      jurisdictionCode: z.string().default("KE"),
      name: z.string(),
      acronym: z.string().optional(),
      orgType: z.string(),
      description: z.string().optional(),
      website: z.string().optional(),
      logoUrl: z.string().optional(),
      status: z.string().default("active"),
      metadata: z.record(z.string(), z.unknown()).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return [] as any;
      if (ctx.user.role !== "admin") throw new Error("Admin only");
      await db
        .insert(ckmOrganisations)
        .values({ ...input, orgType: input.orgType as any, status: input.status as any })
        .onConflictDoUpdate({ target: ckmOrganisations.slug, set: { ...input, updatedAt: new Date() } as any });
      return { ok: true };
    }),

  // ─── Locations ─────────────────────────────────────────────────────────────
  listLocations: publicProcedure
    .input(baseFilters.extend({
      locationType: z.string().optional(),
      county: z.string().optional(),
      organisationId: z.number().optional(),
      emergencyOnly: z.boolean().optional(),
      search: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const conditions = [
        eq(ckmLocations.jurisdictionCode, input.jurisdictionCode),
        eq(ckmLocations.isActive, true),
      ];
      if (input.locationType) conditions.push(eq(ckmLocations.locationType, input.locationType as any));
      if (input.county) conditions.push(like(ckmLocations.addressCounty, `%${input.county}%`));
      if (input.organisationId) conditions.push(eq(ckmLocations.organisationId, input.organisationId));
      if (input.emergencyOnly) conditions.push(eq(ckmLocations.isEmergencyAccessible, true));
      if (input.search) {
        conditions.push(
          or(
            like(ckmLocations.name, `%${input.search}%`),
            like(ckmLocations.addressCity, `%${input.search}%`),
            like(ckmLocations.addressCounty, `%${input.search}%`)
          ) as any
        );
      }
      return db
        .select()
        .from(ckmLocations)
        .where(and(...conditions))
        .orderBy(asc(ckmLocations.name))
        .limit(input.limit)
        .offset(input.offset);
    }),

  getLocation: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const [loc] = await db
        .select()
        .from(ckmLocations)
        .where(and(eq(ckmLocations.slug, input.slug), eq(ckmLocations.isActive, true)));
      if (!loc) throw new Error(`Location not found: ${input.slug}`);
      const contacts = await db
        .select()
        .from(ckmContacts)
        .where(and(eq(ckmContacts.locationId, loc.id), eq(ckmContacts.isActive, true)));
      return { ...loc, contacts };
    }),

  upsertLocation: protectedProcedure
    .input(z.object({
      slug: z.string(),
      jurisdictionCode: z.string().default("KE"),
      name: z.string(),
      locationType: z.string(),
      addressCity: z.string(),
      addressCounty: z.string().optional(),
      addressStreet: z.string().optional(),
      lat: z.string().optional(),
      lng: z.string().optional(),
      organisationId: z.number().optional(),
      googleMapsUrl: z.string().optional(),
      offlineDirections: z.string().optional(),
      openingHoursJson: z.record(z.string(), z.unknown()).optional(),
      accessibilityJson: z.record(z.string(), z.unknown()).optional(),
      operationalInsightsJson: z.record(z.string(), z.unknown()).optional(),
      isEmergencyAccessible: z.boolean().default(false),
      metadata: z.record(z.string(), z.unknown()).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return [] as any;
      if (ctx.user.role !== "admin") throw new Error("Admin only");
      await db
        .insert(ckmLocations)
        .values({ ...input, locationType: input.locationType as any })
        .onConflictDoUpdate({ target: ckmLocations.slug, set: { ...input, updatedAt: new Date() } as any });
      return { ok: true };
    }),

  // ─── Contacts ──────────────────────────────────────────────────────────────
  listContacts: publicProcedure
    .input(baseFilters.extend({
      organisationId: z.number().optional(),
      locationId: z.number().optional(),
      emergencyOnly: z.boolean().optional(),
      contactType: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const conditions = [
        eq(ckmContacts.jurisdictionCode, input.jurisdictionCode),
        eq(ckmContacts.isActive, true),
      ];
      if (input.organisationId) conditions.push(eq(ckmContacts.organisationId, input.organisationId));
      if (input.locationId) conditions.push(eq(ckmContacts.locationId, input.locationId));
      if (input.emergencyOnly) conditions.push(eq(ckmContacts.isEmergency, true));
      if (input.contactType) conditions.push(eq(ckmContacts.contactType, input.contactType as any));
      return db
        .select()
        .from(ckmContacts)
        .where(and(...conditions))
        .orderBy(desc(ckmContacts.isPreferred), asc(ckmContacts.contactType))
        .limit(input.limit)
        .offset(input.offset);
    }),

  // ─── Laws ──────────────────────────────────────────────────────────────────
  listLaws: publicProcedure
    .input(baseFilters.extend({
      lawType: z.string().optional(),
      status: z.string().optional(),
      search: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const conditions = [
        eq(ckmLaws.jurisdictionCode, input.jurisdictionCode),
        eq(ckmLaws.isActive, true),
      ];
      if (input.lawType) conditions.push(eq(ckmLaws.lawType, input.lawType as any));
      if (input.status) conditions.push(eq(ckmLaws.status, input.status as any));
      if (input.search) {
        conditions.push(
          or(
            like(ckmLaws.title, `%${input.search}%`),
            like(ckmLaws.citation, `%${input.search}%`),
            like(ckmLaws.summary, `%${input.search}%`)
          ) as any
        );
      }
      return db
        .select()
        .from(ckmLaws)
        .where(and(...conditions))
        .orderBy(asc(ckmLaws.title))
        .limit(input.limit)
        .offset(input.offset);
    }),

  getLaw: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const [law] = await db
        .select()
        .from(ckmLaws)
        .where(and(eq(ckmLaws.slug, input.slug), eq(ckmLaws.isActive, true)));
      if (!law) throw new Error(`Law not found: ${input.slug}`);
      return law;
    }),

  upsertLaw: protectedProcedure
    .input(z.object({
      slug: z.string(),
      jurisdictionCode: z.string().default("KE"),
      title: z.string(),
      citation: z.string(),
      lawType: z.string(),
      summary: z.string(),
      status: z.string().default("active"),
      fullTextUrl: z.string().optional(),
      effectiveDate: z.string().optional(),
      metadata: z.record(z.string(), z.unknown()).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return [] as any;
      if (ctx.user.role !== "admin") throw new Error("Admin only");
      await db
        .insert(ckmLaws)
        .values({ ...input, lawType: input.lawType as any, status: input.status as any } as any)
        .onConflictDoUpdate({ target: ckmLaws.slug, set: { ...input, updatedAt: new Date() } as any });
      return { ok: true };
    }),

  // ─── CKM Workflows ─────────────────────────────────────────────────────────
  listWorkflows: publicProcedure
    .input(baseFilters.extend({
      domainTag: z.string().optional(),
      taxonomyCategorySlug: z.string().optional(),
      search: z.string().optional(),
      offlineOnly: z.boolean().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const conditions = [
        eq(ckmWorkflows.jurisdictionCode, input.jurisdictionCode),
        eq(ckmWorkflows.isActive, true),
      ];
      if (input.domainTag) conditions.push(eq(ckmWorkflows.domainTag, input.domainTag));
      if (input.taxonomyCategorySlug) conditions.push(eq(ckmWorkflows.taxonomyCategorySlug, input.taxonomyCategorySlug));
      if (input.offlineOnly) conditions.push(eq(ckmWorkflows.offlineAvailable, true));
      if (input.search) {
        conditions.push(
          or(
            like(ckmWorkflows.title, `%${input.search}%`),
            like(ckmWorkflows.situation, `%${input.search}%`),
            like(ckmWorkflows.purpose, `%${input.search}%`)
          ) as any
        );
      }
      return db
        .select()
        .from(ckmWorkflows)
        .where(and(...conditions))
        .orderBy(asc(ckmWorkflows.title))
        .limit(input.limit)
        .offset(input.offset);
    }),

  getWorkflow: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const [workflow] = await db
        .select()
        .from(ckmWorkflows)
        .where(and(eq(ckmWorkflows.slug, input.slug), eq(ckmWorkflows.isActive, true)));
      if (!workflow) throw new Error(`Workflow not found: ${input.slug}`);
      const steps = await db
        .select()
        .from(ckmWorkflowSteps)
        .where(eq(ckmWorkflowSteps.workflowId, workflow.id))
        .orderBy(asc(ckmWorkflowSteps.stepOrder));
      return { ...workflow, steps };
    }),

  upsertWorkflow: protectedProcedure
    .input(z.object({
      slug: z.string(),
      jurisdictionCode: z.string().default("KE"),
      title: z.string(),
      situation: z.string(),
      purpose: z.string(),
      eligibility: z.string().optional(),
      estimatedDays: z.number().optional(),
      domainTag: z.string().optional(),
      taxonomyCategorySlug: z.string().optional(),
      offlineAvailable: z.boolean().default(false),
      trackingSupported: z.boolean().default(true),
      notificationSupported: z.boolean().default(true),
      warnings: z.array(z.string()).optional(),
      dos: z.array(z.string()).optional(),
      donts: z.array(z.string()).optional(),
      faqs: z.array(z.object({ question: z.string(), answer: z.string() })).optional(),
      sourceReferences: z.array(z.string()).optional(),
      metadata: z.record(z.string(), z.unknown()).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return [] as any;
      if (ctx.user.role !== "admin") throw new Error("Admin only");
      await db
        .insert(ckmWorkflows)
        .values(input)
        .onConflictDoUpdate({ target: ckmWorkflows.slug, set: { ...input, updatedAt: new Date() } as any });
      return { ok: true };
    }),

  // ─── Services ──────────────────────────────────────────────────────────────
  listServices: publicProcedure
    .input(baseFilters.extend({
      serviceType: z.string().optional(),
      organisationId: z.number().optional(),
      availability: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const conditions = [
        eq(ckmServices.jurisdictionCode, input.jurisdictionCode),
        eq(ckmServices.isActive, true),
      ];
      if (input.serviceType) conditions.push(eq(ckmServices.serviceType, input.serviceType as any));
      if (input.organisationId) conditions.push(eq(ckmServices.organisationId, input.organisationId));
      if (input.availability) conditions.push(eq(ckmServices.availability, input.availability as any));
      return db
        .select()
        .from(ckmServices)
        .where(and(...conditions))
        .orderBy(asc(ckmServices.name))
        .limit(input.limit)
        .offset(input.offset);
    }),

  // ─── Life Events ───────────────────────────────────────────────────────────
  listLifeEvents: publicProcedure
    .input(baseFilters.extend({
      urgency: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const conditions = [
        eq(ckmLifeEvents.jurisdictionCode, input.jurisdictionCode),
        eq(ckmLifeEvents.isActive, true),
      ];
      if (input.urgency) conditions.push(eq(ckmLifeEvents.urgency, input.urgency as any));
      return db
        .select()
        .from(ckmLifeEvents)
        .where(and(...conditions))
        .orderBy(asc(ckmLifeEvents.name))
        .limit(input.limit)
        .offset(input.offset);
    }),

  // ─── Knowledge Articles ────────────────────────────────────────────────────
  listArticles: publicProcedure
    .input(baseFilters.extend({
      search: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const conditions = [
        eq(ckmKnowledgeArticles.jurisdictionCode, input.jurisdictionCode),
        eq(ckmKnowledgeArticles.isActive, true),
      ];
      if (input.search) {
        conditions.push(
          or(
            like(ckmKnowledgeArticles.title, `%${input.search}%`),
            like(ckmKnowledgeArticles.summary, `%${input.search}%`)
          ) as any
        );
      }
      return db
        .select({
          id: ckmKnowledgeArticles.id,
          slug: ckmKnowledgeArticles.slug,
          title: ckmKnowledgeArticles.title,
          summary: ckmKnowledgeArticles.summary,
          verificationStatus: ckmKnowledgeArticles.verificationStatus,
          updatedAt: ckmKnowledgeArticles.updatedAt,
        })
        .from(ckmKnowledgeArticles)
        .where(and(...conditions))
        .orderBy(desc(ckmKnowledgeArticles.updatedAt))
        .limit(input.limit)
        .offset(input.offset);
    }),

  getArticle: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const [article] = await db
        .select()
        .from(ckmKnowledgeArticles)
        .where(and(eq(ckmKnowledgeArticles.slug, input.slug), eq(ckmKnowledgeArticles.isActive, true)));
      if (!article) throw new Error(`Article not found: ${input.slug}`);
      return article;
    }),

  upsertArticle: protectedProcedure
    .input(z.object({
      slug: z.string(),
      jurisdictionCode: z.string().default("KE"),
      title: z.string(),
      summary: z.string(),
      body: z.string(),
      plainLanguageVersion: z.string().optional(),
      faqs: z.array(z.object({ question: z.string(), answer: z.string() })).optional(),
      relatedLawIds: z.array(z.number()).optional(),
      relatedWorkflowIds: z.array(z.number()).optional(),
      relatedOrganisationIds: z.array(z.number()).optional(),
      metadata: z.record(z.string(), z.unknown()).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return [] as any;
      if (ctx.user.role !== "admin") throw new Error("Admin only");
      await db
        .insert(ckmKnowledgeArticles)
        .values(input)
        .onConflictDoUpdate({ target: ckmKnowledgeArticles.slug, set: { ...input, updatedAt: new Date() } as any });
      return { ok: true };
    }),

  // ─── Offline Packs ───────────────────────────────────────────────────────────────
  listOfflinePacks: publicProcedure
    .input(z.object({ jurisdictionCode: z.string().default("KE") }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      return db
        .select()
        .from(ckmOfflinePacks)
        .where(and(eq(ckmOfflinePacks.jurisdictionCode, input.jurisdictionCode), eq(ckmOfflinePacks.isActive, true)))
        .orderBy(desc(ckmOfflinePacks.generatedAt))
        .limit(20);
    }),

  // ─── Universal Entity Search ────────────────────────────────────────────────
  search: publicProcedure
    .input(z.object({
      query: z.string().min(2),
      jurisdictionCode: z.string().default("KE"),
      entityTypes: z.array(z.string()).optional(),
      limit: z.number().default(20),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const q = `%${input.query}%`;
      const results: Array<{ entityType: string; id: number; slug: string | null; title: string; summary?: string }> = [];

      const types = input.entityTypes ?? ["organisation", "workflow", "law", "location", "article", "service"];

      if (types.includes("organisation")) {
        const orgs = await db.select({ id: ckmOrganisations.id, slug: ckmOrganisations.slug, name: ckmOrganisations.name, description: ckmOrganisations.description })
          .from(ckmOrganisations)
          .where(and(eq(ckmOrganisations.jurisdictionCode, input.jurisdictionCode), eq(ckmOrganisations.isActive, true), or(like(ckmOrganisations.name, q), like(ckmOrganisations.acronym, q)) as any))
          .limit(input.limit);
        results.push(...orgs.map(o => ({ entityType: "organisation", id: o.id, slug: o.slug, title: o.name, summary: o.description ?? undefined })));
      }

      if (types.includes("workflow")) {
        const wfs = await db.select({ id: ckmWorkflows.id, slug: ckmWorkflows.slug, title: ckmWorkflows.title, situation: ckmWorkflows.situation })
          .from(ckmWorkflows)
          .where(and(eq(ckmWorkflows.jurisdictionCode, input.jurisdictionCode), eq(ckmWorkflows.isActive, true), or(like(ckmWorkflows.title, q), like(ckmWorkflows.situation, q)) as any))
          .limit(input.limit);
        results.push(...wfs.map(w => ({ entityType: "workflow", id: w.id, slug: w.slug, title: w.title, summary: w.situation })));
      }

      if (types.includes("law")) {
        const laws = await db.select({ id: ckmLaws.id, slug: ckmLaws.slug, title: ckmLaws.title, summary: ckmLaws.summary })
          .from(ckmLaws)
          .where(and(eq(ckmLaws.jurisdictionCode, input.jurisdictionCode), eq(ckmLaws.isActive, true), or(like(ckmLaws.title, q), like(ckmLaws.citation, q)) as any))
          .limit(input.limit);
        results.push(...laws.map(l => ({ entityType: "law", id: l.id, slug: l.slug, title: l.title, summary: l.summary })));
      }

      if (types.includes("article")) {
        const arts = await db.select({ id: ckmKnowledgeArticles.id, slug: ckmKnowledgeArticles.slug, title: ckmKnowledgeArticles.title, summary: ckmKnowledgeArticles.summary })
          .from(ckmKnowledgeArticles)
          .where(and(eq(ckmKnowledgeArticles.jurisdictionCode, input.jurisdictionCode), eq(ckmKnowledgeArticles.isActive, true), or(like(ckmKnowledgeArticles.title, q), like(ckmKnowledgeArticles.summary, q)) as any))
          .limit(input.limit);
        results.push(...arts.map(a => ({ entityType: "knowledge_article", id: a.id, slug: a.slug, title: a.title, summary: a.summary })));
      }

      return results.slice(0, input.limit);
    }),
});
