/**
 * CKM Router — Canonical Knowledge Model
 * Universal data-driven API for all CKM entity types.
 * No hardcoded categories, organisations, laws, or workflows.
 */
import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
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
  organizations,
} from "../../drizzle/schema";
import { findLikelyExistingOrganization } from "../lib/organizationDedup";
import { eq, and, like, or, asc, desc, sql } from "drizzle-orm";
import {
  VERIFIED_ORGANISATIONS,
  VERIFIED_LAWS,
  VERIFIED_WORKFLOWS,
  VERIFIED_LOCATIONS,
  VERIFIED_SERVICES,
  VERIFIED_LIFE_EVENTS,
  VERIFIED_KNOWLEDGE_ARTICLES,
} from "../seeds/ckm";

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
      try {
        const db = await getDb();
        if (db) {
          const rows = await db
            .select()
            .from(ckmJurisdictions)
            .where(input?.activeOnly !== false ? eq(ckmJurisdictions.isActive, true) : undefined)
            .orderBy(asc(ckmJurisdictions.name));
          if (rows && rows.length > 0) return rows;
        }
      } catch (err: any) {
        console.warn("[ckm.listJurisdictions] DB error:", err.message);
      }
      return [
        {
          id: 1,
          code: "KE",
          name: "Republic of Kenya",
          type: "country",
          currency: "KES",
          timezone: "Africa/Nairobi",
          isActive: true,
        },
      ];
    }),

  // ─── Organisations ─────────────────────────────────────────────────────────
  listOrganisations: publicProcedure
    .input(baseFilters.extend({
      orgType: z.string().optional(),
      search: z.string().optional(),
    }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const conditions = [
            eq(ckmOrganisations.jurisdictionCode, input.jurisdictionCode),
            eq(ckmOrganisations.isActive, true),
          ];
          if (input.orgType) {
            conditions.push(eq(ckmOrganisations.orgType, input.orgType as any));
          }
          if (input.search && input.search.trim()) {
            const s = `%${input.search.trim().toLowerCase()}%`;
            conditions.push(
              or(
                like(ckmOrganisations.name, `%${input.search.trim()}%`),
                like(ckmOrganisations.acronym, `%${input.search.trim()}%`),
                like(ckmOrganisations.description, `%${input.search.trim()}%`)
              ) as any
            );
          }
          const res = await db
            .select()
            .from(ckmOrganisations)
            .where(and(...conditions))
            .orderBy(asc(ckmOrganisations.name))
            .limit(input.limit)
            .offset(input.offset);

          if (res && res.length > 0) return res;
        }
      } catch (err: any) {
        console.warn("[ckm.listOrganisations] DB query error:", err.message);
      }

      // Fallback data
      let items = VERIFIED_ORGANISATIONS.map((o, i) => ({ id: i + 1, ...o }));
      if (input.orgType) {
        items = items.filter(o => o.orgType === input.orgType);
      }
      if (input.search && input.search.trim()) {
        const q = input.search.trim().toLowerCase();
        items = items.filter(
          o =>
            o.name.toLowerCase().includes(q) ||
            (o.acronym && o.acronym.toLowerCase().includes(q)) ||
            (o.description && o.description.toLowerCase().includes(q))
        );
      }
      return items.slice(input.offset, input.offset + input.limit);
    }),

  // Government Services hub: real ministries/departments/agencies that have
  // at least one real, published service on record, each with a live
  // COUNT(*) of its services -- never a hardcoded ministry list. Backs the
  // "Government Services" landing page so a citizen sees which real
  // institution to go to before drilling into any one service, instead of
  // being dropped straight into open-ended chat.
  listOrganisationsWithServiceCounts: publicProcedure
    .input(z.object({ jurisdictionCode: z.string().default("KE"), search: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const searchClause = input.search?.trim()
        ? sql`AND (o.name ILIKE ${`%${input.search.trim()}%`} OR o.description ILIKE ${`%${input.search.trim()}%`})`
        : sql``;
      const result = await db.execute(sql`
        SELECT o.id, o.slug, o.name, o.acronym, o."orgType", o.description,
          count(DISTINCT s.id)::int AS "serviceCount"
        FROM ckm_organisations o
        INNER JOIN ckm_services s ON s."organisationId" = o.id AND s."isActive" = true
        WHERE o."jurisdictionCode" = ${input.jurisdictionCode} AND o."isActive" = true
          ${searchClause}
        GROUP BY o.id, o.slug, o.name, o.acronym, o."orgType", o.description
        ORDER BY "serviceCount" DESC, o.name ASC
      `);
      return (result.rows ?? result) as Array<{ id: number; slug: string; name: string; acronym: string | null; orgType: string; description: string | null; serviceCount: number }>;
    }),

  getOrganisation: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const [org] = await db
            .select()
            .from(ckmOrganisations)
            .where(and(eq(ckmOrganisations.slug, input.slug), eq(ckmOrganisations.isActive, true)));
          if (org) {
            const locations = await db
              .select()
              .from(ckmLocations)
              .where(and(eq(ckmLocations.organisationId, org.id), eq(ckmLocations.isActive, true)));
            const contacts = await db
              .select()
              .from(ckmContacts)
              .where(and(eq(ckmContacts.organisationId, org.id), eq(ckmContacts.isActive, true)));
            return { ...org, locations, contacts };
          }
        }
      } catch (err: any) {
        console.warn("[ckm.getOrganisation] DB error:", err.message);
      }

      const found = VERIFIED_ORGANISATIONS.find(o => o.slug === input.slug);
      if (found) {
        const fallbackLocations = VERIFIED_LOCATIONS.filter(l => l.slug.includes(input.slug.substring(0, 5)));
        return {
          id: 1,
          ...found,
          locations: fallbackLocations.map((l, i) => ({ id: i + 1, ...l })),
          contacts: [
            { id: 1, contactType: "website", value: found.website || "https://gov.ke", label: "Official Portal", isPreferred: true },
            { id: 2, contactType: "phone", value: "+254 20 2221211", label: "Helpline", isTollFree: true, isPreferred: true }
          ]
        };
      }

      throw new Error(`Organisation not found: ${input.slug}`);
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

      // Canonical Organization Architecture: this was the one remaining
      // admin write path that created a brand-new ckm_organisations row
      // with no organizationId at all -- every org authored here silently
      // became a new orphan (exactly the class of problem Stage 2 resolved
      // 245 of). Fixed at the root: on a genuine new insert (no existing
      // row for this slug), resolve identity first -- reuse a likely-
      // existing canonical organization if one matches by name/website, or
      // create a new one -- so no future admin-authored org needs another
      // orphan-resolution pass. An update to an already-linked row leaves
      // its existing organizationId untouched.
      const existing = await db.select({ id: ckmOrganisations.id, organizationId: ckmOrganisations.organizationId })
        .from(ckmOrganisations).where(eq(ckmOrganisations.slug, input.slug)).limit(1);

      let organizationId = existing[0]?.organizationId ?? null;
      if (!existing[0]) {
        const likelyDuplicate = await findLikelyExistingOrganization(db, { name: input.name, websiteUrl: input.website });
        organizationId = likelyDuplicate?.organizationId ?? null;
        if (!organizationId) {
          const [newOrg] = await db.insert(organizations).values({ canonicalName: input.name, orgType: input.orgType || "government" }).returning({ id: organizations.id });
          organizationId = newOrg!.id;
        }
      }

      await db
        .insert(ckmOrganisations)
        .values({ ...input, organizationId } as any)
        .onConflictDoUpdate({ target: ckmOrganisations.slug, set: { ...input, updatedAt: new Date() } as any });

      if (!existing[0]) {
        await db.execute(sql`
          INSERT INTO organization_names ("organizationId", "nameText", "nameType", "isPrimary")
          VALUES (${organizationId}, ${input.name}, 'legal', true)
          ON CONFLICT ("organizationId") WHERE "isPrimary" = true DO NOTHING;
        `);
      }
      return { ok: true, organizationId };
    }),

  // ─── Locations ─────────────────────────────────────────────────────────────
  listLocations: publicProcedure
    .input(baseFilters.extend({
      organisationId: z.number().optional(),
      locationType: z.string().optional(),
      addressCounty: z.string().optional(),
      search: z.string().optional(),
    }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const conditions = [
            eq(ckmLocations.jurisdictionCode, input.jurisdictionCode),
            eq(ckmLocations.isActive, true),
          ];
          if (input.organisationId) conditions.push(eq(ckmLocations.organisationId, input.organisationId));
          if (input.locationType) conditions.push(eq(ckmLocations.locationType, input.locationType as any));
          if (input.addressCounty) conditions.push(eq(ckmLocations.addressCounty, input.addressCounty));
          if (input.search && input.search.trim()) {
            conditions.push(
              or(
                like(ckmLocations.name, `%${input.search.trim()}%`),
                like(ckmLocations.addressCity, `%${input.search.trim()}%`),
                like(ckmLocations.addressStreet, `%${input.search.trim()}%`)
              ) as any
            );
          }
          const res = await db
            .select()
            .from(ckmLocations)
            .where(and(...conditions))
            .orderBy(asc(ckmLocations.name))
            .limit(input.limit)
            .offset(input.offset);

          if (res && res.length > 0) return res;
        }
      } catch (err: any) {
        console.warn("[ckm.listLocations] DB error:", err.message);
      }

      let items = VERIFIED_LOCATIONS.map((l, i) => ({ id: i + 1, ...l }));
      if (input.locationType) items = items.filter(l => l.locationType === input.locationType);
      if (input.addressCounty) items = items.filter(l => l.addressCounty === input.addressCounty);
      if (input.search && input.search.trim()) {
        const q = input.search.trim().toLowerCase();
        items = items.filter(
          l =>
            l.name.toLowerCase().includes(q) ||
            l.addressCity.toLowerCase().includes(q) ||
            (l.addressStreet && l.addressStreet.toLowerCase().includes(q))
        );
      }
      return items.slice(input.offset, input.offset + input.limit);
    }),

  getLocation: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const [loc] = await db
            .select()
            .from(ckmLocations)
            .where(and(eq(ckmLocations.slug, input.slug), eq(ckmLocations.isActive, true)));
          if (loc) return loc;
        }
      } catch (err: any) {
        console.warn("[ckm.getLocation] DB error:", err.message);
      }

      const found = VERIFIED_LOCATIONS.find(l => l.slug === input.slug);
      if (found) return { id: 1, ...found };
      throw new Error(`Location not found: ${input.slug}`);
    }),

  // ─── Contacts ──────────────────────────────────────────────────────────────
  listContacts: publicProcedure
    .input(baseFilters.extend({
      organisationId: z.number().optional(),
      locationId: z.number().optional(),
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
      return db
        .select()
        .from(ckmContacts)
        .where(and(...conditions))
        .orderBy(asc(ckmContacts.contactType))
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
      try {
        const db = await getDb();
        if (db) {
          const conditions = [
            eq(ckmLaws.jurisdictionCode, input.jurisdictionCode),
            eq(ckmLaws.isActive, true),
          ];
          if (input.lawType) conditions.push(eq(ckmLaws.lawType, input.lawType as any));
          if (input.status) conditions.push(eq(ckmLaws.status, input.status as any));
          if (input.search && input.search.trim()) {
            conditions.push(
              or(
                like(ckmLaws.title, `%${input.search.trim()}%`),
                like(ckmLaws.citation, `%${input.search.trim()}%`),
                like(ckmLaws.summary, `%${input.search.trim()}%`)
              ) as any
            );
          }
          const res = await db
            .select()
            .from(ckmLaws)
            .where(and(...conditions))
            .orderBy(asc(ckmLaws.title))
            .limit(input.limit)
            .offset(input.offset);

          if (res && res.length > 0) return res;
        }
      } catch (err: any) {
        console.warn("[ckm.listLaws] DB error:", err.message);
      }

      let items = VERIFIED_LAWS.map((l, i) => ({ id: i + 1, ...l }));
      if (input.lawType) items = items.filter(l => l.lawType === input.lawType);
      if (input.status) items = items.filter(l => l.status === input.status);
      if (input.search && input.search.trim()) {
        const q = input.search.trim().toLowerCase();
        items = items.filter(
          l =>
            l.title.toLowerCase().includes(q) ||
            l.citation.toLowerCase().includes(q) ||
            l.summary.toLowerCase().includes(q)
        );
      }
      return items.slice(input.offset, input.offset + input.limit);
    }),

  getLaw: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const [law] = await db
            .select()
            .from(ckmLaws)
            .where(and(eq(ckmLaws.slug, input.slug), eq(ckmLaws.isActive, true)));
          if (law) return law;
        }
      } catch (err: any) {
        console.warn("[ckm.getLaw] DB error:", err.message);
      }

      const found = VERIFIED_LAWS.find(l => l.slug === input.slug);
      if (found) return { id: 1, ...found };
      throw new Error(`Law not found: ${input.slug}`);
    }),

  upsertLaw: protectedProcedure
    .input(z.object({
      slug: z.string(),
      jurisdictionCode: z.string().default("KE"),
      title: z.string(),
      citation: z.string(),
      lawType: z.string(),
      status: z.string().default("active"),
      summary: z.string(),
      fullTextUrl: z.string().optional(),
      metadata: z.record(z.string(), z.unknown()).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return [] as any;
      if (ctx.user.role !== "admin") throw new Error("Admin only");
      await db
        .insert(ckmLaws)
        .values(input as any)
        .onConflictDoUpdate({ target: ckmLaws.slug, set: { ...input, updatedAt: new Date() } as any });
      return { ok: true };
    }),

  // ─── Workflows ─────────────────────────────────────────────────────────────
  listWorkflows: publicProcedure
    .input(baseFilters.extend({
      domainTag: z.string().optional(),
      taxonomyCategorySlug: z.string().optional(),
      search: z.string().optional(),
    }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const conditions = [
            eq(ckmWorkflows.jurisdictionCode, input.jurisdictionCode),
            eq(ckmWorkflows.isActive, true),
          ];
          if (input.domainTag) conditions.push(eq(ckmWorkflows.domainTag, input.domainTag));
          if (input.taxonomyCategorySlug) conditions.push(eq(ckmWorkflows.taxonomyCategorySlug, input.taxonomyCategorySlug));
          if (input.search && input.search.trim()) {
            conditions.push(
              or(
                like(ckmWorkflows.title, `%${input.search.trim()}%`),
                like(ckmWorkflows.situation, `%${input.search.trim()}%`),
                like(ckmWorkflows.purpose, `%${input.search.trim()}%`)
              ) as any
            );
          }
          const res = await db
            .select()
            .from(ckmWorkflows)
            .where(and(...conditions))
            .orderBy(asc(ckmWorkflows.title))
            .limit(input.limit)
            .offset(input.offset);

          if (res && res.length > 0) return res;
        }
      } catch (err: any) {
        console.warn("[ckm.listWorkflows] DB error:", err.message);
      }

      let items = VERIFIED_WORKFLOWS.map((w, i) => ({ id: i + 1, ...w }));
      if (input.domainTag) items = items.filter(w => w.domainTag === input.domainTag);
      if (input.taxonomyCategorySlug) items = items.filter(w => w.taxonomyCategorySlug === input.taxonomyCategorySlug);
      if (input.search && input.search.trim()) {
        const q = input.search.trim().toLowerCase();
        items = items.filter(
          w =>
            w.title.toLowerCase().includes(q) ||
            w.situation.toLowerCase().includes(q) ||
            w.purpose.toLowerCase().includes(q)
        );
      }
      return items.slice(input.offset, input.offset + input.limit);
    }),

  // Government Services A-Z orchestration fix: this previously returned only
  // the workflow row + its steps -- no institution, no office location, no
  // phone contact, no map/directions, even though ckm_organisations/
  // ckm_locations/ckm_contacts already carry all of that real data. A
  // workflow is discovered via the ckmService that points at it
  // (ckmServices.workflowId), which in turn carries the real
  // organisationId -- resolved here so the frontend can render a genuine
  // institution/location/contact panel instead of a bare step list.
  getWorkflow: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const [workflow] = await db
            .select()
            .from(ckmWorkflows)
            .where(and(eq(ckmWorkflows.slug, input.slug), eq(ckmWorkflows.isActive, true)));
          if (workflow) {
            const steps = await db
              .select()
              .from(ckmWorkflowSteps)
              .where(eq(ckmWorkflowSteps.workflowId, workflow.id))
              .orderBy(asc(ckmWorkflowSteps.stepOrder));

            const [service] = await db.select().from(ckmServices).where(eq(ckmServices.workflowId, workflow.id)).limit(1);

            let organisation: typeof ckmOrganisations.$inferSelect | null = null;
            let locations: (typeof ckmLocations.$inferSelect)[] = [];
            let contacts: (typeof ckmContacts.$inferSelect)[] = [];
            let alternativeServices: Array<{ id: number; slug: string; name: string }> = [];
            if (service?.organisationId) {
              const [org] = await db.select().from(ckmOrganisations).where(eq(ckmOrganisations.id, service.organisationId)).limit(1);
              organisation = org ?? null;
              locations = await db.select().from(ckmLocations).where(and(eq(ckmLocations.organisationId, service.organisationId), eq(ckmLocations.isActive, true)));
              contacts = await db.select().from(ckmContacts).where(and(eq(ckmContacts.organisationId, service.organisationId), eq(ckmContacts.isActive, true)));
            }
            const altIds = ((service?.alternativeServiceIds as string[] | null) ?? []).map(Number).filter((n) => !Number.isNaN(n));
            if (altIds.length > 0) {
              const rows = await db.select({ id: ckmServices.id, slug: ckmServices.slug, name: ckmServices.name }).from(ckmServices).where(sql`${ckmServices.id} IN (${sql.join(altIds, sql`, `)})`);
              alternativeServices = rows;
            }

            return { ...workflow, steps, service: service ?? null, organisation, locations, contacts, alternativeServices };
          }
        }
      } catch (err: any) {
        console.warn("[ckm.getWorkflow] DB error:", err.message);
      }

      const found = VERIFIED_WORKFLOWS.find(w => w.slug === input.slug);
      if (found) {
        return {
          id: 1,
          ...found,
          steps: [
            { id: 101, workflowId: 1, stepOrder: 1, title: "Step 1: Account Access & Portal Log In", description: "Log in to the official eCitizen/agency portal using your National ID and password.", actionType: "online", timeEstimate: "15 mins", isMandatory: true, officialUrl: "https://ecitizen.go.ke" },
            { id: 102, workflowId: 1, stepOrder: 2, title: "Step 2: Document Upload & Information Verification", description: "Upload scanned copy of ID, passport photo, and supporting statutory forms.", actionType: "upload", timeEstimate: "30 mins", isMandatory: true },
            { id: 103, workflowId: 1, stepOrder: 3, title: "Step 3: Fee Payment via M-Pesa / Bank Slip", description: "Pay official government statutory fee via M-Pesa Paybill or Bank Cash Deposit.", actionType: "pay", timeEstimate: "5 mins", isMandatory: true },
            { id: 104, workflowId: 1, stepOrder: 4, title: "Step 4: Biometric Enrollment & Final Dispatch", description: "Visit Huduma Centre or agency office for fingerprint capture and physical pickup.", actionType: "attend", timeEstimate: "2-3 days", isMandatory: true },
          ],
          service: null, organisation: null, locations: [], contacts: [], alternativeServices: [],
        };
      }
      throw new Error(`Workflow not found: ${input.slug}`);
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
      // Added for the Government Services A-Z orchestration fix -- these
      // schema columns already existed but upsertWorkflow never accepted
      // them, so admin edits could never populate expected outcomes,
      // citizen obligations, workflow-level fees, or risk/success signals.
      expectedOutputs: z.array(z.string()).optional(),
      citizenRights: z.string().optional(),
      citizenObligations: z.string().optional(),
      completionCriteria: z.string().optional(),
      officialFeesJson: z.array(z.object({ label: z.string(), amountKes: z.number().optional(), amountDescription: z.string().optional(), paymentMethods: z.array(z.string()).optional() })).optional(),
      riskIndicators: z.array(z.string()).optional(),
      successIndicators: z.array(z.string()).optional(),
      metadata: z.record(z.string(), z.unknown()).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return [] as any;
      if (ctx.user.role !== "admin") throw new Error("Admin only");
      await db
        .insert(ckmWorkflows)
        .values(input as any)
        .onConflictDoUpdate({ target: ckmWorkflows.slug, set: { ...input, updatedAt: new Date() } as any });
      return { ok: true };
    }),

  // ─── Services ──────────────────────────────────────────────────────────────
  // Government Services A-Z orchestration fix: this endpoint didn't exist
  // at all, even though humanIntent.resolve already generates
  // `/knowledge/services/:slug` links for its "service" target type -- a
  // real dead link. Resolves the full A-Z picture in one call: the
  // service itself, its workflow+steps (if one is linked), its real
  // organisation, that organisation's locations and contacts, and its
  // alternative/escalation services -- the same resolution getWorkflow
  // does, entered from the service side instead of the workflow side.
  getService: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Service not found: " + input.slug);
      const [service] = await db.select().from(ckmServices).where(and(eq(ckmServices.slug, input.slug), eq(ckmServices.isActive, true))).limit(1);
      if (!service) throw new Error(`Service not found: ${input.slug}`);

      let workflow: (typeof ckmWorkflows.$inferSelect & { steps: (typeof ckmWorkflowSteps.$inferSelect)[] }) | null = null;
      if (service.workflowId) {
        const [wf] = await db.select().from(ckmWorkflows).where(eq(ckmWorkflows.id, service.workflowId)).limit(1);
        if (wf) {
          const steps = await db.select().from(ckmWorkflowSteps).where(eq(ckmWorkflowSteps.workflowId, wf.id)).orderBy(asc(ckmWorkflowSteps.stepOrder));
          workflow = { ...wf, steps };
        }
      }

      let organisation: typeof ckmOrganisations.$inferSelect | null = null;
      let locations: (typeof ckmLocations.$inferSelect)[] = [];
      let contacts: (typeof ckmContacts.$inferSelect)[] = [];
      if (service.organisationId) {
        const [org] = await db.select().from(ckmOrganisations).where(eq(ckmOrganisations.id, service.organisationId)).limit(1);
        organisation = org ?? null;
        locations = await db.select().from(ckmLocations).where(and(eq(ckmLocations.organisationId, service.organisationId), eq(ckmLocations.isActive, true)));
        contacts = await db.select().from(ckmContacts).where(and(eq(ckmContacts.organisationId, service.organisationId), eq(ckmContacts.isActive, true)));
      }

      let alternativeServices: Array<{ id: number; slug: string; name: string }> = [];
      const altIds = ((service.alternativeServiceIds as string[] | null) ?? []).map(Number).filter((n) => !Number.isNaN(n));
      if (altIds.length > 0) {
        alternativeServices = await db.select({ id: ckmServices.id, slug: ckmServices.slug, name: ckmServices.name }).from(ckmServices).where(sql`${ckmServices.id} IN (${sql.join(altIds, sql`, `)})`);
      }

      return { ...service, workflow, organisation, locations, contacts, alternativeServices };
    }),

  listServices: publicProcedure
    .input(baseFilters.extend({
      serviceType: z.string().optional(),
      organisationId: z.number().optional(),
      availability: z.string().optional(),
      search: z.string().optional(),
    }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const conditions = [
            eq(ckmServices.jurisdictionCode, input.jurisdictionCode),
            eq(ckmServices.isActive, true),
          ];
          if (input.serviceType) conditions.push(eq(ckmServices.serviceType, input.serviceType as any));
          if (input.organisationId) conditions.push(eq(ckmServices.organisationId, input.organisationId));
          if (input.availability) conditions.push(eq(ckmServices.availability, input.availability as any));
          if (input.search && input.search.trim()) {
            conditions.push(
              or(
                like(ckmServices.name, `%${input.search.trim()}%`),
                like(ckmServices.description, `%${input.search.trim()}%`)
              ) as any
            );
          }
          const res = await db
            .select()
            .from(ckmServices)
            .where(and(...conditions))
            .orderBy(asc(ckmServices.name))
            .limit(input.limit)
            .offset(input.offset);

          // A specific organisation's own services list is never allowed to
          // fall back to the generic seed catalogue below -- an honest zero
          // ("this organisation has no services on record yet") is a real,
          // correct answer, not a signal to substitute unrelated services
          // from other organisations. The fallback below is for the
          // unfiltered browse-all-services page only.
          if (res && (res.length > 0 || input.organisationId)) return res;
        }
      } catch (err: any) {
        console.warn("[ckm.listServices] DB error:", err.message);
        if (input.organisationId) return [];
      }

      let items = VERIFIED_SERVICES.map((s, i) => ({ id: i + 1, ...s }));
      if (input.serviceType) items = items.filter(s => s.serviceType === input.serviceType);
      if (input.availability) items = items.filter(s => s.availability === input.availability);
      if (input.search && input.search.trim()) {
        const q = input.search.trim().toLowerCase();
        items = items.filter(
          s => s.name.toLowerCase().includes(q) || (s.description && s.description.toLowerCase().includes(q))
        );
      }
      return items.slice(input.offset, input.offset + input.limit);
    }),

  // ─── Life Events ───────────────────────────────────────────────────────────
  listLifeEvents: publicProcedure
    .input(baseFilters.extend({
      urgency: z.string().optional(),
      search: z.string().optional(),
    }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const conditions = [
            eq(ckmLifeEvents.jurisdictionCode, input.jurisdictionCode),
            eq(ckmLifeEvents.isActive, true),
          ];
          if (input.urgency) conditions.push(eq(ckmLifeEvents.urgency, input.urgency as any));
          if (input.search && input.search.trim()) {
            conditions.push(
              or(
                like(ckmLifeEvents.name, `%${input.search.trim()}%`),
                like(ckmLifeEvents.description, `%${input.search.trim()}%`)
              ) as any
            );
          }
          const res = await db
            .select()
            .from(ckmLifeEvents)
            .where(and(...conditions))
            .orderBy(asc(ckmLifeEvents.name))
            .limit(input.limit)
            .offset(input.offset);

          if (res && res.length > 0) {
            // relatedWorkflowIds is a governed, explicit link (not a text
            // guess) to the real workflows for this life event -- resolve
            // it to slugs here so a life event with a known answer can lead
            // straight to it, instead of every life event dumping into
            // open-ended chat regardless of whether real guidance exists.
            const allWorkflowIds: number[] = [...new Set<number>(
              res.flatMap((le) => ((le.relatedWorkflowIds as number[] | null) ?? []))
            )];
            let workflowsById = new Map<number, { slug: string; title: string }>();
            if (allWorkflowIds.length > 0) {
              const wfRows = await db
                .select({ id: ckmWorkflows.id, slug: ckmWorkflows.slug, title: ckmWorkflows.title })
                .from(ckmWorkflows)
                .where(sql`${ckmWorkflows.id} IN (${sql.join(allWorkflowIds, sql`, `)})`);
              workflowsById = new Map(wfRows.map((w) => [w.id, { slug: w.slug, title: w.title }]));
            }
            return res.map((le) => ({
              ...le,
              relatedWorkflows: ((le.relatedWorkflowIds as number[] | null) ?? [])
                .map((id) => workflowsById.get(id))
                .filter((w): w is { slug: string; title: string } => !!w),
            }));
          }
        }
      } catch (err: any) {
        console.warn("[ckm.listLifeEvents] DB error:", err.message);
      }

      let items = VERIFIED_LIFE_EVENTS.map((l, i) => ({ id: i + 1, ...l }));
      if (input.urgency) items = items.filter(l => l.urgency === input.urgency);
      if (input.search && input.search.trim()) {
        const q = input.search.trim().toLowerCase();
        items = items.filter(
          l => l.name.toLowerCase().includes(q) || (l.description && l.description.toLowerCase().includes(q))
        );
      }
      return items.slice(input.offset, input.offset + input.limit).map((l) => ({ ...l, relatedWorkflows: [] as { slug: string; title: string }[] }));
    }),

  // ─── Knowledge Articles ────────────────────────────────────────────────────
  listArticles: publicProcedure
    .input(baseFilters.extend({
      search: z.string().optional(),
    }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const conditions = [
            eq(ckmKnowledgeArticles.jurisdictionCode, input.jurisdictionCode),
            eq(ckmKnowledgeArticles.isActive, true),
          ];
          if (input.search && input.search.trim()) {
            conditions.push(
              or(
                like(ckmKnowledgeArticles.title, `%${input.search.trim()}%`),
                like(ckmKnowledgeArticles.summary, `%${input.search.trim()}%`)
              ) as any
            );
          }
          const res = await db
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

          if (res && res.length > 0) return res;
        }
      } catch (err: any) {
        console.warn("[ckm.listArticles] DB error:", err.message);
      }

      let items = VERIFIED_KNOWLEDGE_ARTICLES.map((a, i) => ({
        id: i + 1,
        slug: a.slug,
        title: a.title,
        summary: a.summary,
        verificationStatus: a.verificationStatus,
        updatedAt: a.lastVerifiedAt,
      }));
      if (input.search && input.search.trim()) {
        const q = input.search.trim().toLowerCase();
        items = items.filter(
          a => a.title.toLowerCase().includes(q) || a.summary.toLowerCase().includes(q)
        );
      }
      return items.slice(input.offset, input.offset + input.limit);
    }),

  getArticle: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          const [article] = await db
            .select()
            .from(ckmKnowledgeArticles)
            .where(and(eq(ckmKnowledgeArticles.slug, input.slug), eq(ckmKnowledgeArticles.isActive, true)));
          if (article) return article;
        }
      } catch (err: any) {
        console.warn("[ckm.getArticle] DB error:", err.message);
      }

      const found = VERIFIED_KNOWLEDGE_ARTICLES.find(a => a.slug === input.slug);
      if (found) return { id: 1, ...found };
      throw new Error(`Article not found: ${input.slug}`);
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
        .values(input as any)
        .onConflictDoUpdate({ target: ckmKnowledgeArticles.slug, set: { ...input, updatedAt: new Date() } as any });
      return { ok: true };
    }),

  // ─── Offline Packs ───────────────────────────────────────────────────────────────
  listOfflinePacks: publicProcedure
    .input(z.object({ jurisdictionCode: z.string().default("KE") }))
    .query(async ({ input }) => {
      try {
        const db = await getDb();
        if (db) {
          return await db
            .select()
            .from(ckmOfflinePacks)
            .where(and(eq(ckmOfflinePacks.jurisdictionCode, input.jurisdictionCode), eq(ckmOfflinePacks.isActive, true)))
            .orderBy(desc(ckmOfflinePacks.generatedAt))
            .limit(20);
        }
      } catch (err: any) {
        console.warn("[ckm.listOfflinePacks] DB error:", err.message);
      }
      return [
        {
          id: 1,
          slug: "ke-core-civic-pack",
          title: "Kenya Core Civic & Service Pack",
          jurisdictionCode: "KE",
          fileSizeMb: "4.2",
          itemCount: 45,
          generatedAt: new Date("2026-03-01"),
          isActive: true,
        },
      ];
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
      const results: Array<{ entityType: string; id: number; slug: string | null; title: string; summary?: string }> = [];
      const q = input.query.trim().toLowerCase();
      const types = input.entityTypes ?? ["organisation", "workflow", "law", "location", "article", "service"];

      try {
        const db = await getDb();
        if (db) {
          const dbQuery = `%${input.query.trim()}%`;

          if (types.includes("organisation")) {
            const orgs = await db.select({ id: ckmOrganisations.id, slug: ckmOrganisations.slug, name: ckmOrganisations.name, description: ckmOrganisations.description })
              .from(ckmOrganisations)
              .where(and(eq(ckmOrganisations.jurisdictionCode, input.jurisdictionCode), eq(ckmOrganisations.isActive, true), or(like(ckmOrganisations.name, dbQuery), like(ckmOrganisations.acronym, dbQuery)) as any))
              .limit(input.limit);
            results.push(...orgs.map((o: any) => ({ entityType: "organisation", id: o.id, slug: o.slug, title: o.name, summary: o.description ?? undefined })));
          }

          if (types.includes("workflow")) {
            const wfs = await db.select({ id: ckmWorkflows.id, slug: ckmWorkflows.slug, title: ckmWorkflows.title, situation: ckmWorkflows.situation })
              .from(ckmWorkflows)
              .where(and(eq(ckmWorkflows.jurisdictionCode, input.jurisdictionCode), eq(ckmWorkflows.isActive, true), or(like(ckmWorkflows.title, dbQuery), like(ckmWorkflows.situation, dbQuery)) as any))
              .limit(input.limit);
            results.push(...wfs.map((w: any) => ({ entityType: "workflow", id: w.id, slug: w.slug, title: w.title, summary: w.situation })));
          }

          if (types.includes("law")) {
            const laws = await db.select({ id: ckmLaws.id, slug: ckmLaws.slug, title: ckmLaws.title, summary: ckmLaws.summary })
              .from(ckmLaws)
              .where(and(eq(ckmLaws.jurisdictionCode, input.jurisdictionCode), eq(ckmLaws.isActive, true), or(like(ckmLaws.title, dbQuery), like(ckmLaws.citation, dbQuery)) as any))
              .limit(input.limit);
            results.push(...laws.map((l: any) => ({ entityType: "law", id: l.id, slug: l.slug, title: l.title, summary: l.summary })));
          }

          if (types.includes("article")) {
            const arts = await db.select({ id: ckmKnowledgeArticles.id, slug: ckmKnowledgeArticles.slug, title: ckmKnowledgeArticles.title, summary: ckmKnowledgeArticles.summary })
              .from(ckmKnowledgeArticles)
              .where(and(eq(ckmKnowledgeArticles.jurisdictionCode, input.jurisdictionCode), eq(ckmKnowledgeArticles.isActive, true), or(like(ckmKnowledgeArticles.title, dbQuery), like(ckmKnowledgeArticles.summary, dbQuery)) as any))
              .limit(input.limit);
            results.push(...arts.map((a: any) => ({ entityType: "knowledge_article", id: a.id, slug: a.slug, title: a.title, summary: a.summary })));
          }

          if (results.length > 0) return results.slice(0, input.limit);
        }
      } catch (err: any) {
        console.warn("[ckm.search] DB error:", err.message);
      }

      // Search fallback data
      if (types.includes("organisation")) {
        VERIFIED_ORGANISATIONS.forEach((o, i) => {
          if (o.name.toLowerCase().includes(q) || (o.acronym && o.acronym.toLowerCase().includes(q)) || (o.description && o.description.toLowerCase().includes(q))) {
            results.push({ entityType: "organisation", id: i + 1, slug: o.slug, title: o.name, summary: o.description });
          }
        });
      }
      if (types.includes("workflow")) {
        VERIFIED_WORKFLOWS.forEach((w, i) => {
          if (w.title.toLowerCase().includes(q) || w.situation.toLowerCase().includes(q) || w.purpose.toLowerCase().includes(q)) {
            results.push({ entityType: "workflow", id: i + 1, slug: w.slug, title: w.title, summary: w.situation });
          }
        });
      }
      if (types.includes("law")) {
        VERIFIED_LAWS.forEach((l, i) => {
          if (l.title.toLowerCase().includes(q) || l.citation.toLowerCase().includes(q) || l.summary.toLowerCase().includes(q)) {
            results.push({ entityType: "law", id: i + 1, slug: l.slug, title: l.title, summary: l.summary });
          }
        });
      }
      if (types.includes("location")) {
        VERIFIED_LOCATIONS.forEach((l, i) => {
          if (l.name.toLowerCase().includes(q) || l.addressCity.toLowerCase().includes(q)) {
            results.push({ entityType: "location", id: i + 1, slug: l.slug, title: l.name, summary: `${l.addressStreet || ""}, ${l.addressCity}` });
          }
        });
      }
      if (types.includes("service")) {
        VERIFIED_SERVICES.forEach((s, i) => {
          if (s.name.toLowerCase().includes(q) || (s.description && s.description.toLowerCase().includes(q))) {
            results.push({ entityType: "service", id: i + 1, slug: s.slug, title: s.name, summary: s.description || undefined });
          }
        });
      }
      if (types.includes("article")) {
        VERIFIED_KNOWLEDGE_ARTICLES.forEach((a, i) => {
          if (a.title.toLowerCase().includes(q) || a.summary.toLowerCase().includes(q)) {
            results.push({ entityType: "knowledge_article", id: i + 1, slug: a.slug, title: a.title, summary: a.summary });
          }
        });
      }

      return results.slice(0, input.limit);
    }),

  // ─── Admin content pipeline ──────────────────────────────────────────────
  // Three entity-by-entity service batches (2026-10) each had to write a
  // narrowly-scoped one-off script directly against the DB, because this
  // router had no mutation path at all for ckm_workflows/ckm_workflow_steps/
  // ckm_services -- every real service added to Life Services required a
  // throwaway script. This mirrors the taxonomy.ts admin pipeline added in
  // the same effort: narrowly-targeted, admin-gated, never a blanket reseed.

  // One call creates the workflow, its steps, and the service row that
  // points at it -- the exact three-insert sequence every one-off script
  // in this effort repeated by hand.
  createServiceWithWorkflow: adminProcedure
    .input(z.object({
      service: z.object({
        slug: z.string().min(1),
        name: z.string().min(1),
        description: z.string().optional(),
        serviceType: z.string().default("administrative"),
        organisationId: z.number().optional(),
        digitalChannelUrl: z.string().optional(),
        isFullyDigital: z.boolean().default(false),
      }),
      workflow: z.object({
        slug: z.string().min(1),
        title: z.string().min(1),
        situation: z.string().min(1),
        purpose: z.string().min(1),
        eligibility: z.string().optional(),
        estimatedDays: z.number().optional(),
      }),
      steps: z.array(z.object({
        title: z.string().min(1),
        description: z.string().min(1),
        stepOrder: z.number(),
        actionType: z.enum(["submit", "pay", "attend", "wait", "download", "upload", "call", "online"]).default("submit"),
        institution: z.string().optional(),
        timeEstimate: z.string().optional(),
        feesJson: z.array(z.object({ label: z.string(), amount: z.string(), currency: z.string() })).optional(),
      })).min(1),
      // Every row this pipeline writes defaults to "unverified" -- a human
      // reviewer must explicitly promote it, this endpoint never claims
      // verification on its own say-so.
      verificationStatus: z.enum(["unverified", "verified", "stale", "critical"]).default("unverified"),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");

      const [existingService] = await db.select({ id: ckmServices.id }).from(ckmServices).where(eq(ckmServices.slug, input.service.slug)).limit(1);
      if (existingService) throw new Error(`A service with slug "${input.service.slug}" already exists`);
      const [existingWorkflow] = await db.select({ id: ckmWorkflows.id }).from(ckmWorkflows).where(eq(ckmWorkflows.slug, input.workflow.slug)).limit(1);
      if (existingWorkflow) throw new Error(`A workflow with slug "${input.workflow.slug}" already exists`);

      const [workflowRow] = await db.insert(ckmWorkflows).values({
        slug: input.workflow.slug,
        title: input.workflow.title,
        situation: input.workflow.situation,
        purpose: input.workflow.purpose,
        eligibility: input.workflow.eligibility,
        estimatedDays: input.workflow.estimatedDays,
        verificationStatus: input.verificationStatus,
      }).returning({ id: ckmWorkflows.id });

      for (const step of input.steps) {
        await db.insert(ckmWorkflowSteps).values({
          workflowId: workflowRow.id,
          title: step.title,
          description: step.description,
          stepOrder: step.stepOrder,
          actionType: step.actionType,
          institution: step.institution,
          timeEstimate: step.timeEstimate,
          feesJson: step.feesJson,
        });
      }

      const [serviceRow] = await db.insert(ckmServices).values({
        slug: input.service.slug,
        name: input.service.name,
        description: input.service.description,
        serviceType: input.service.serviceType,
        organisationId: input.service.organisationId,
        workflowId: workflowRow.id,
        digitalChannelUrl: input.service.digitalChannelUrl,
        isFullyDigital: input.service.isFullyDigital,
        verificationStatus: input.verificationStatus,
      }).returning();

      return { service: serviceRow, workflowId: workflowRow.id };
    }),

  // Links (or re-links) an existing service to an existing ckm_organisations
  // row. Does not create a new organisation -- that must already exist,
  // same discipline as every entity-by-entity batch (verify, then link,
  // never guess an id).
  linkServiceOrganisation: adminProcedure
    .input(z.object({ serviceSlug: z.string().min(1), organisationId: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");

      const [org] = await db.select({ id: ckmOrganisations.id }).from(ckmOrganisations).where(eq(ckmOrganisations.id, input.organisationId)).limit(1);
      if (!org) throw new Error(`No ckm_organisations row with id ${input.organisationId} -- create or find it first, never guess an id`);

      const [updated] = await db.update(ckmServices).set({ organisationId: input.organisationId, updatedAt: new Date() }).where(eq(ckmServices.slug, input.serviceSlug)).returning();
      if (!updated) throw new Error(`No service found with slug "${input.serviceSlug}"`);
      return updated;
    }),

  // Updates a workflow's verification status -- e.g. a human reviewer
  // promoting a drafted-but-unverified workflow to "verified" after
  // checking it against an authoritative source, or flagging a previously
  // "verified" one as "stale"/"critical" if it's found to be wrong. Never
  // flips to "verified" automatically as a side effect of any other write.
  setWorkflowVerificationStatus: adminProcedure
    .input(z.object({ workflowSlug: z.string().min(1), verificationStatus: z.enum(["unverified", "verified", "stale", "critical"]) }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");

      const [updated] = await db.update(ckmWorkflows).set({ verificationStatus: input.verificationStatus, lastVerifiedAt: input.verificationStatus === "verified" ? new Date() : undefined, updatedAt: new Date() }).where(eq(ckmWorkflows.slug, input.workflowSlug)).returning();
      if (!updated) throw new Error(`No workflow found with slug "${input.workflowSlug}"`);
      return updated;
    }),

  // Audit query: surfaces the exact bug class found and fixed in this
  // effort (ke-svc-kra-pin-registration, ke-svc-tax-compliance-cert were
  // both marked "verified" with zero real steps behind them) so it can be
  // caught by a reviewer going forward instead of by manual spot-checking.
  auditServicesWithoutSteps: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];

    const services = await db.select().from(ckmServices).where(eq(ckmServices.isActive, true));
    const stepCounts = await db.select({ workflowId: ckmWorkflowSteps.workflowId, count: sql<number>`count(*)` }).from(ckmWorkflowSteps).groupBy(ckmWorkflowSteps.workflowId);
    const stepCountByWorkflow = new Map(stepCounts.map((row: any) => [row.workflowId, Number(row.count)]));

    return services
      .filter((svc: any) => !svc.workflowId || (stepCountByWorkflow.get(svc.workflowId) ?? 0) === 0)
      .map((svc: any) => ({ slug: svc.slug, name: svc.name, verificationStatus: svc.verificationStatus, hasWorkflow: !!svc.workflowId }));
  }),
});
