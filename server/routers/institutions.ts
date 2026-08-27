import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { institutions, serviceCatalogue, serviceMetricDefinitions, metricObservations, businessProfiles, organizations } from "../../drizzle/schema";
import { eq, and, desc, ilike, isNull } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

// Deferred Work Audit remediation, Phase 5 -- groups exact-name-match rows
// WITHIN a single table (as opposed to adminFindUnlinkedInstitutionOverlaps
// below, which compares institutions against business_profiles). Same
// helper as businesses.ts's groupInternalDuplicates, kept local rather
// than shared across routers for a function this small and self-contained.
function groupInternalDuplicates<T extends { id: number; slug: string; name: string; organizationId: number | null }>(rows: T[]) {
  const byName = new Map<string, T[]>();
  for (const r of rows) {
    const key = r.name.trim().toLowerCase();
    byName.set(key, [...(byName.get(key) ?? []), r]);
  }
  return [...byName.values()]
    .filter(group => group.length > 1)
    .map(group => ({
      name: group[0]!.name,
      rows: group.map(r => ({ id: r.id, slug: r.slug, organizationId: r.organizationId })),
    }));
}

export const institutionsRouter = router({
  // Public reachability, added 2026-08-27: `institutions` previously had zero
  // public-facing procedures -- every one below this point requires the
  // org's own logged-in admin. A live audit found 39 of 46 rows were actually
  // unreconciled duplicates of an existing business_profiles organization
  // (now merged, see migration-equivalent one-off run logged in project
  // memory), leaving a small residual of genuinely unique institutions
  // (e.g. Davis & Shirtliff Kenya) with no public presence anywhere. Rather
  // than force them into business_profiles' schema (which requires a
  // non-null category/area this table has no honest data for), these expose
  // the institution's own real fields directly -- self-reported service
  // catalogue and metrics, honestly labeled with their real dataQualityState
  // rather than presented as verified.
  listPublic: publicProcedure
    .input(z.object({ search: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions = [isNull(businessProfiles.id)];
      if (input?.search) conditions.push(ilike(institutions.name, `%${input.search}%`));
      const rows = await db.select({
        id: institutions.id, slug: institutions.slug, name: institutions.name,
        institutionType: institutions.institutionType, description: institutions.description,
        logoUrl: institutions.logoUrl, isVerified: institutions.isVerified,
      }).from(institutions)
        .leftJoin(businessProfiles, eq(businessProfiles.organizationId, institutions.organizationId))
        .where(and(...conditions))
        .orderBy(institutions.name);
      return rows;
    }),

  getPublicBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const [row] = await db.select({
        id: institutions.id, slug: institutions.slug, name: institutions.name,
        institutionType: institutions.institutionType, description: institutions.description,
        websiteUrl: institutions.websiteUrl, logoUrl: institutions.logoUrl,
        isVerified: institutions.isVerified, verifiedAt: institutions.verifiedAt,
        linkedBusinessSlug: businessProfiles.slug,
      }).from(institutions)
        .leftJoin(businessProfiles, eq(businessProfiles.organizationId, institutions.organizationId))
        .where(eq(institutions.slug, input.slug)).limit(1);
      if (!row) return null;
      // Now that duplicates are merged (2026-08-27), a linked business profile
      // means this is the SAME organization as an existing Business Directory
      // listing -- send the caller there instead of rendering a second page
      // for the same entity.
      if (row.linkedBusinessSlug) {
        return { redirectToBusinessSlug: row.linkedBusinessSlug } as const;
      }
      const { linkedBusinessSlug, ...institution } = row;

      const catalogue = await db.select({
        id: serviceCatalogue.id, serviceName: serviceCatalogue.serviceName,
        serviceDescription: serviceCatalogue.serviceDescription, serviceCategory: serviceCatalogue.serviceCategory,
        statedDeliveryTimeLabel: serviceCatalogue.statedDeliveryTimeLabel, operatingHours: serviceCatalogue.operatingHours,
        serviceChannel: serviceCatalogue.serviceChannel, officialSourceUrl: serviceCatalogue.officialSourceUrl,
        lastVerifiedAt: serviceCatalogue.lastVerifiedAt,
      }).from(serviceCatalogue)
        .where(and(eq(serviceCatalogue.institutionId, institution.id), eq(serviceCatalogue.isActive, true)))
        .orderBy(serviceCatalogue.serviceName);

      const observations = await db.select({
        metricName: serviceMetricDefinitions.metricName, unit: serviceMetricDefinitions.unit,
        collectionMethod: serviceMetricDefinitions.collectionMethod, methodology: serviceMetricDefinitions.methodology,
        observedValue: metricObservations.observedValue, observationDate: metricObservations.observationDate,
        sampleSize: metricObservations.sampleSize, dataQualityState: metricObservations.dataQualityState,
      }).from(metricObservations)
        .innerJoin(serviceMetricDefinitions, eq(metricObservations.metricDefinitionId, serviceMetricDefinitions.id))
        .where(eq(serviceMetricDefinitions.institutionId, institution.id))
        .orderBy(desc(metricObservations.observationDate))
        .limit(20);

      return { institution, catalogue, observations };
    }),

  getMyInstitution: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return null;
    const [institution] = await db
      .select()
      .from(institutions)
      .where(eq(institutions.adminUserId, ctx.user.id))
      .limit(1);
    return institution || null;
  }),

  updateServiceCatalogue: protectedProcedure
    .input(z.object({
      id: z.number().optional(),
      serviceName: z.string(),
      serviceDescription: z.string().optional(),
      serviceCategory: z.string().optional(),
      statedDeliveryTimeLabel: z.string().optional(),
      operatingHours: z.string().optional(),
      serviceChannel: z.enum(['in_person', 'online', 'phone', 'hybrid', 'other']),
      officialSourceUrl: z.string().optional(),
      isActive: z.boolean().default(true)
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [institution] = await db
        .select()
        .from(institutions)
        .where(eq(institutions.adminUserId, ctx.user.id))
        .limit(1);

      if (!institution) throw new TRPCError({ code: "FORBIDDEN", message: "User is not an institution admin" });

      if (input.id) {
        await db.update(serviceCatalogue).set({
          ...input,
          lastVerifiedAt: new Date()
        }).where(and(eq(serviceCatalogue.id, input.id), eq(serviceCatalogue.institutionId, institution.id)));
      } else {
        await db.insert(serviceCatalogue).values({
          ...input,
          institutionId: institution.id,
          lastVerifiedAt: new Date()
        } as any);
      }

      return { success: true };
    }),

  addMetricDefinition: protectedProcedure
    .input(z.object({
      metricName: z.string(),
      metricDescription: z.string().optional(),
      unit: z.string().optional(),
      collectionMethod: z.enum(['self_reported', 'citizen_reported', 'operational_data', 'survey', 'other']),
      methodology: z.string().optional()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [institution] = await db
        .select()
        .from(institutions)
        .where(eq(institutions.adminUserId, ctx.user.id))
        .limit(1);

      if (!institution) throw new TRPCError({ code: "FORBIDDEN", message: "User is not an institution admin" });

      await db.insert(serviceMetricDefinitions).values({
        ...input,
        institutionId: institution.id
      } as any);

      return { success: true };
    }),

  recordObservation: protectedProcedure
    .input(z.object({
      metricDefinitionId: z.number(),
      observedValue: z.number(),
      observationDate: z.string(),
      sampleSize: z.number().optional(),
      sourceNote: z.string().optional()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [definition] = await db
        .select()
        .from(serviceMetricDefinitions)
        .where(eq(serviceMetricDefinitions.id, input.metricDefinitionId))
        .limit(1);

      if (!definition) throw new TRPCError({ code: "NOT_FOUND" });

      const [institution] = await db
        .select()
        .from(institutions)
        .where(and(eq(institutions.id, definition.institutionId), eq(institutions.adminUserId, ctx.user.id)))
        .limit(1);

      if (!institution) throw new TRPCError({ code: "FORBIDDEN" });

      await db.insert(metricObservations).values({
        ...input,
        observedValue: input.observedValue.toString(),
        observationDate: new Date(input.observationDate),
        recordedBy: ctx.user.id,
        dataQualityState: "raw"
      } as any);

      return { success: true };
    }),

  getDashboard: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const [institution] = await db
      .select()
      .from(institutions)
      .where(eq(institutions.adminUserId, ctx.user.id))
      .limit(1);

    if (!institution) return null;

    const catalogue = await db
      .select()
      .from(serviceCatalogue)
      .where(eq(serviceCatalogue.institutionId, institution.id))
      .orderBy(serviceCatalogue.serviceName);

    const metrics = await db
      .select()
      .from(serviceMetricDefinitions)
      .where(eq(serviceMetricDefinitions.institutionId, institution.id));

    const observations = await db
      .select()
      .from(metricObservations)
      .innerJoin(serviceMetricDefinitions, eq(metricObservations.metricDefinitionId, serviceMetricDefinitions.id))
      .where(eq(serviceMetricDefinitions.institutionId, institution.id))
      .orderBy(desc(metricObservations.observationDate))
      .limit(20);

    return { institution, catalogue, metrics, observations };
  }),

  adminListInstitutions: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(institutions).orderBy(institutions.name);
  }),

  adminVerifyInstitution: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(institutions).set({
        isVerified: true,
        verifiedAt: new Date(),
        verifiedBy: ctx.user.id
      }).where(eq(institutions.id, input.id));
      return { success: true };
    }),

  adminAssignAdmin: adminProcedure
    .input(z.object({ id: z.number(), adminUserId: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(institutions).set({ adminUserId: input.adminUserId }).where(eq(institutions.id, input.id));
      return { success: true };
    }),

  adminUpdateMetric: adminProcedure
    .input(z.object({
      id: z.number(),
      data: z.any()
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(serviceMetricDefinitions).set(input.data).where(eq(serviceMetricDefinitions.id, input.id));
      return { success: true };
    }),

  adminModerateMetric: adminProcedure
    .input(z.object({ id: z.number(), action: z.enum(['reviewed', 'verified', 'disputed']) }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(metricObservations).set({ dataQualityState: input.action }).where(eq(metricObservations.id, input.id));
      return { success: true };
    }),

  // Institutions was seeded independently of business_profiles, with no
  // cross-reference between them -- a real, live-verified gap found while
  // closing out the Foundational Remediation reconciliation: 43 institutions
  // rows exact-name-match a business_profiles row under a different
  // organizationId. Same reconciliation pattern already proven for
  // businesses.adminFindUnlinkedCkmOverlaps / partners.adminFindUnlinkedPartnerOverlaps
  // -- a re-runnable scan, not a one-time backfill. Read-only, never writes.
  adminFindUnlinkedInstitutionOverlaps: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];

    const allInstitutions = await db.select({ id: institutions.id, slug: institutions.slug, name: institutions.name, organizationId: institutions.organizationId })
      .from(institutions);
    const allBusinesses = await db.select({ id: businessProfiles.id, slug: businessProfiles.slug, name: businessProfiles.name, organizationId: businessProfiles.organizationId })
      .from(businessProfiles);

    const normalize = (s: string) => s.trim().toLowerCase();
    const businessByName = new Map<string, typeof allBusinesses>();
    for (const b of allBusinesses) {
      const key = normalize(b.name);
      businessByName.set(key, [...(businessByName.get(key) ?? []), b]);
    }

    // Two rows share one canonical identity only when both carry the SAME
    // NON-NULL organizationId -- "both still null" is not sameness, it is
    // "neither has been reconciled yet" and must still surface as a
    // candidate (the state every one of these 43 pairs is in today).
    const sameCanonicalIdentity = (a: number | null, b: number | null) => a !== null && a === b;

    const candidates: Array<{ institutionId: number; institutionSlug: string; businessProfileId: number; businessSlug: string; name: string }> = [];
    for (const inst of allInstitutions) {
      const matches = businessByName.get(normalize(inst.name));
      if (matches?.length === 1 && !sameCanonicalIdentity(inst.organizationId, matches[0]!.organizationId)) {
        candidates.push({ institutionId: inst.id, institutionSlug: inst.slug, businessProfileId: matches[0]!.id, businessSlug: matches[0]!.slug, name: inst.name });
      }
    }
    return candidates;
  }),

  // Preserved-pattern equivalent of businesses.adminAutoLinkUnambiguousCkmOverlaps
  // -- a human reviews adminFindUnlinkedInstitutionOverlaps' candidate list on
  // screen first, then this button bulk-applies it. Merges onto whichever
  // side already has a canonical organizationId; if neither side has one
  // yet, lazily creates one (the same self-healing behaviour as every other
  // link procedure in this codebase), rather than skipping the pair.
  adminAutoLinkUnambiguousInstitutionOverlaps: adminProcedure.mutation(async () => {
    const db = await getDb();
    if (!db) return { linked: 0, pairs: [] as any[] };

    const allInstitutions = await db.select({ id: institutions.id, slug: institutions.slug, name: institutions.name, organizationId: institutions.organizationId })
      .from(institutions);
    const allBusinesses = await db.select({ id: businessProfiles.id, slug: businessProfiles.slug, name: businessProfiles.name, organizationId: businessProfiles.organizationId, verificationStatus: businessProfiles.verificationStatus })
      .from(businessProfiles);

    const normalize = (s: string) => s.trim().toLowerCase();
    const businessByName = new Map<string, typeof allBusinesses>();
    for (const b of allBusinesses) {
      const key = normalize(b.name);
      businessByName.set(key, [...(businessByName.get(key) ?? []), b]);
    }
    const sameCanonicalIdentity = (a: number | null, b: number | null) => a !== null && a === b;

    const candidates: Array<{ institution: (typeof allInstitutions)[number]; business: (typeof allBusinesses)[number] }> = [];
    for (const inst of allInstitutions) {
      const matches = businessByName.get(normalize(inst.name));
      if (matches?.length === 1 && !sameCanonicalIdentity(inst.organizationId, matches[0]!.organizationId)) {
        candidates.push({ institution: inst, business: matches[0]! });
      }
    }

    const pairs: Array<{ institutionId: number; institutionSlug: string; businessProfileId: number; businessSlug: string; name: string }> = [];
    for (const c of candidates) {
      let organizationId = c.business.organizationId ?? c.institution.organizationId;
      if (!organizationId) {
        const [newOrg] = await db.insert(organizations).values({
          canonicalName: c.business.name, orgType: "business", verificationStatus: c.business.verificationStatus,
        }).returning({ id: organizations.id });
        organizationId = newOrg!.id;
      }
      await db.update(businessProfiles).set({ organizationId, updatedAt: new Date() }).where(eq(businessProfiles.id, c.business.id));
      await db.update(institutions).set({ organizationId, updatedAt: new Date() }).where(eq(institutions.id, c.institution.id));
      pairs.push({ institutionId: c.institution.id, institutionSlug: c.institution.slug, businessProfileId: c.business.id, businessSlug: c.business.slug, name: c.institution.name });
    }

    return { linked: pairs.length, pairs };
  }),

  // Deferred Work Audit remediation, Phase 5 -- read-only, mirrors
  // businesses.adminFindDuplicateCkmOrganisations/BusinessProfiles.
  adminFindDuplicateInstitutions: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const rows = await db.select({ id: institutions.id, slug: institutions.slug, name: institutions.name, organizationId: institutions.organizationId })
      .from(institutions);
    return groupInternalDuplicates(rows);
  }),
});
