import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { servicePartners, partnerLocations, partnerServices, partnerReviews, businessProfiles, ckmOrganisations } from "../../drizzle/schema";
import { eq, and, desc, sql, avg, isNull } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const partnersRouter = router({
  listPartners: publicProcedure
    .input(z.object({
      partnerType: z.string().optional(),
      county: z.string().optional(),
      search: z.string().optional()
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      let query = db
        .select({
          partner: servicePartners,
          primaryLocation: partnerLocations,
          avgRating: avg(partnerReviews.rating)
        })
        .from(servicePartners)
        .leftJoin(partnerLocations, and(eq(partnerLocations.partnerId, servicePartners.id), eq(partnerLocations.isPrimary, true)))
        .leftJoin(partnerReviews, and(eq(partnerReviews.partnerId, servicePartners.id), eq(partnerReviews.status, "published")))
        .groupBy(servicePartners.id, partnerLocations.id);

      const conditions: any[] = [];
      if (input.partnerType) conditions.push(eq(servicePartners.partnerType, input.partnerType as any));
      if (input.county) conditions.push(eq(partnerLocations.county, input.county));
      if (input.search) conditions.push(sql`${servicePartners.name} LIKE ${`%${input.search}%`}`);

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }

      return query.orderBy(desc(servicePartners.isVerified), servicePartners.name);
    }),

  getPartnerDetail: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [partner] = await db.select().from(servicePartners).where(eq(servicePartners.slug, input.slug)).limit(1);
      if (!partner) throw new TRPCError({ code: "NOT_FOUND" });

      const locations = await db.select().from(partnerLocations).where(eq(partnerLocations.partnerId, partner.id));
      const services = await db.select().from(partnerServices).where(eq(partnerServices.partnerId, partner.id));
      const reviews = await db
        .select()
        .from(partnerReviews)
        .where(and(eq(partnerReviews.partnerId, partner.id), eq(partnerReviews.status, "published")))
        .orderBy(desc(partnerReviews.createdAt));

      // Partners bridge — when this partner is linked to a real
      // business_profiles/ckm_organisations row, surface that identity and
      // reuse its real currency instead of a hardcoded string.
      let linkedBusinessProfile: { slug: string; name: string; currency: string | null } | null = null;
      if (partner.businessProfileId) {
        const [linked] = await db.select({ slug: businessProfiles.slug, name: businessProfiles.name, currency: businessProfiles.currency })
          .from(businessProfiles).where(eq(businessProfiles.id, partner.businessProfileId)).limit(1);
        linkedBusinessProfile = linked ?? null;
      }
      let linkedCkmOrganisation: { slug: string; name: string; orgType: string; verificationStatus: string } | null = null;
      if (partner.ckmOrganisationId) {
        const [linked] = await db.select({ slug: ckmOrganisations.slug, name: ckmOrganisations.name, orgType: ckmOrganisations.orgType, verificationStatus: ckmOrganisations.verificationStatus })
          .from(ckmOrganisations).where(eq(ckmOrganisations.id, partner.ckmOrganisationId)).limit(1);
        linkedCkmOrganisation = linked ?? null;
      }

      return { partner, locations, services, reviews, linkedBusinessProfile, linkedCkmOrganisation };
    }),

  submitReview: protectedProcedure
    .input(z.object({
      partnerId: z.number(),
      rating: z.number().min(1).max(5),
      comment: z.string().optional()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.insert(partnerReviews).values({
        partnerId: input.partnerId,
        userId: ctx.user.id,
        rating: input.rating,
        comment: input.comment,
        status: "pending"
      });

      return { success: true };
    }),

  adminCreatePartner: adminProcedure
    .input(z.object({
      name: z.string(),
      slug: z.string(),
      partnerType: z.string(),
      description: z.string().optional(),
      websiteUrl: z.string().optional(),
      isVerified: z.boolean().default(false)
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [result] = await db.insert(servicePartners).values({
        ...input,
        partnerType: input.partnerType as any,
        verificationDate: input.isVerified ? new Date() : null
      }).returning();

      return { id: result.id };
    }),

  adminAddLocation: adminProcedure
    .input(z.object({
      partnerId: z.number(),
      address: z.string(),
      county: z.string(),
      phone: z.string().optional(),
      email: z.string().optional(),
      isPrimary: z.boolean().default(false)
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.insert(partnerLocations).values(input);
      return { success: true };
    }),

  adminAddService: adminProcedure
    .input(z.object({
      partnerId: z.number(),
      serviceName: z.string(),
      costType: z.string(),
      costAmount: z.number().optional(),
      timelineEstimate: z.string().optional()
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.insert(partnerServices).values({
        ...input,
        costType: input.costType as any,
        costAmount: input.costAmount?.toString()
      });
      return { success: true };
    }),

  // ── Organization identity bridge (Section 7.1 of the duplication plan) ───────
  // Admin-gated only, same reasoning as businesses.adminLinkCkmOrganisation:
  // falsely claiming a partner IS a specific business or government entity
  // is an impersonation/misattribution risk no self-service flow should grant.
  adminLinkPartnerOrganization: adminProcedure
    .input(z.object({
      partnerId: z.number(),
      businessProfileId: z.number().optional(),
      ckmOrganisationId: z.number().optional(),
    }).refine(v => v.businessProfileId !== undefined || v.ckmOrganisationId !== undefined, { message: "Provide businessProfileId and/or ckmOrganisationId" }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [partner] = await db.select({ id: servicePartners.id }).from(servicePartners).where(eq(servicePartners.id, input.partnerId)).limit(1);
      if (!partner) throw new TRPCError({ code: "NOT_FOUND", message: "Partner not found" });

      const updates: Record<string, unknown> = { updatedAt: new Date() };

      if (input.businessProfileId !== undefined) {
        const [target] = await db.select({ id: businessProfiles.id }).from(businessProfiles).where(eq(businessProfiles.id, input.businessProfileId)).limit(1);
        if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "business_profiles record not found" });
        const [alreadyLinked] = await db.select({ id: servicePartners.id }).from(servicePartners).where(eq(servicePartners.businessProfileId, input.businessProfileId)).limit(1);
        if (alreadyLinked && alreadyLinked.id !== input.partnerId) throw new TRPCError({ code: "CONFLICT", message: "This organization is already linked to a different partner record" });
        updates.businessProfileId = input.businessProfileId;
      }

      if (input.ckmOrganisationId !== undefined) {
        const [target] = await db.select({ id: ckmOrganisations.id }).from(ckmOrganisations).where(eq(ckmOrganisations.id, input.ckmOrganisationId)).limit(1);
        if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "ckm_organisations record not found" });
        const [alreadyLinked] = await db.select({ id: servicePartners.id }).from(servicePartners).where(eq(servicePartners.ckmOrganisationId, input.ckmOrganisationId)).limit(1);
        if (alreadyLinked && alreadyLinked.id !== input.partnerId) throw new TRPCError({ code: "CONFLICT", message: "This government/regulatory record is already linked to a different partner record" });
        updates.ckmOrganisationId = input.ckmOrganisationId;
      }

      await db.update(servicePartners).set(updates).where(eq(servicePartners.id, input.partnerId));
      return { success: true };
    }),

  adminUnlinkPartnerOrganization: adminProcedure
    .input(z.object({ partnerId: z.number(), target: z.enum(["business_profile", "ckm_organisation"]) }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.update(servicePartners)
        .set(input.target === "business_profile" ? { businessProfileId: null, updatedAt: new Date() } : { ckmOrganisationId: null, updatedAt: new Date() })
        .where(eq(servicePartners.id, input.partnerId));

      return { success: true };
    }),

  // Same reconciliation pattern proven for businesses.adminFindUnlinkedCkmOverlaps
  // — a re-runnable scan, not a one-time backfill, so it catches any overlap
  // introduced by future seeding, not just the ones spotted today.
  adminFindUnlinkedPartnerOverlaps: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];

    const normalize = (s: string) => s.trim().toLowerCase();

    const unlinkedToBusiness = await db.select({ id: servicePartners.id, slug: servicePartners.slug, name: servicePartners.name })
      .from(servicePartners).where(isNull(servicePartners.businessProfileId));
    const unlinkedToCkm = await db.select({ id: servicePartners.id, slug: servicePartners.slug, name: servicePartners.name })
      .from(servicePartners).where(isNull(servicePartners.ckmOrganisationId));

    const allBusinessProfiles = await db.select({ id: businessProfiles.id, slug: businessProfiles.slug, name: businessProfiles.name }).from(businessProfiles);
    const allCkmOrgs = await db.select({ id: ckmOrganisations.id, slug: ckmOrganisations.slug, name: ckmOrganisations.name }).from(ckmOrganisations);
    const linkedBusinessIds = new Set((await db.select({ businessProfileId: servicePartners.businessProfileId }).from(servicePartners)).map(r => r.businessProfileId).filter((id): id is number => id !== null));
    const linkedCkmIds = new Set((await db.select({ ckmOrganisationId: servicePartners.ckmOrganisationId }).from(servicePartners)).map(r => r.ckmOrganisationId).filter((id): id is number => id !== null));

    const businessByName = new Map<string, typeof allBusinessProfiles>();
    for (const b of allBusinessProfiles) businessByName.set(normalize(b.name), [...(businessByName.get(normalize(b.name)) ?? []), b]);
    const ckmByName = new Map<string, typeof allCkmOrgs>();
    for (const c of allCkmOrgs) ckmByName.set(normalize(c.name), [...(ckmByName.get(normalize(c.name)) ?? []), c]);

    const candidates: Array<{ partnerId: number; partnerSlug: string; name: string; linkType: "business_profile" | "ckm_organisation"; targetId: number; targetSlug: string }> = [];

    for (const p of unlinkedToBusiness) {
      const matches = businessByName.get(normalize(p.name));
      if (matches?.length === 1 && !linkedBusinessIds.has(matches[0]!.id)) {
        candidates.push({ partnerId: p.id, partnerSlug: p.slug, name: p.name, linkType: "business_profile", targetId: matches[0]!.id, targetSlug: matches[0]!.slug });
      }
    }
    for (const p of unlinkedToCkm) {
      const matches = ckmByName.get(normalize(p.name));
      if (matches?.length === 1 && !linkedCkmIds.has(matches[0]!.id)) {
        candidates.push({ partnerId: p.id, partnerSlug: p.slug, name: p.name, linkType: "ckm_organisation", targetId: matches[0]!.id, targetSlug: matches[0]!.slug });
      }
    }
    return candidates;
  }),

  adminAutoLinkUnambiguousPartnerOverlaps: adminProcedure.mutation(async () => {
    const db = await getDb();
    if (!db) return { linked: 0, pairs: [] as any[] };

    const normalize = (s: string) => s.trim().toLowerCase();

    const unlinkedToBusiness = await db.select({ id: servicePartners.id, slug: servicePartners.slug, name: servicePartners.name })
      .from(servicePartners).where(isNull(servicePartners.businessProfileId));
    const unlinkedToCkm = await db.select({ id: servicePartners.id, slug: servicePartners.slug, name: servicePartners.name })
      .from(servicePartners).where(isNull(servicePartners.ckmOrganisationId));
    const allBusinessProfiles = await db.select({ id: businessProfiles.id, slug: businessProfiles.slug, name: businessProfiles.name }).from(businessProfiles);
    const allCkmOrgs = await db.select({ id: ckmOrganisations.id, slug: ckmOrganisations.slug, name: ckmOrganisations.name }).from(ckmOrganisations);
    const linkedBusinessIds = new Set((await db.select({ businessProfileId: servicePartners.businessProfileId }).from(servicePartners)).map(r => r.businessProfileId).filter((id): id is number => id !== null));
    const linkedCkmIds = new Set((await db.select({ ckmOrganisationId: servicePartners.ckmOrganisationId }).from(servicePartners)).map(r => r.ckmOrganisationId).filter((id): id is number => id !== null));

    const businessByName = new Map<string, typeof allBusinessProfiles>();
    for (const b of allBusinessProfiles) businessByName.set(normalize(b.name), [...(businessByName.get(normalize(b.name)) ?? []), b]);
    const ckmByName = new Map<string, typeof allCkmOrgs>();
    for (const c of allCkmOrgs) ckmByName.set(normalize(c.name), [...(ckmByName.get(normalize(c.name)) ?? []), c]);

    const pairs: Array<{ partnerId: number; partnerSlug: string; name: string; linkType: "business_profile" | "ckm_organisation"; targetId: number; targetSlug: string }> = [];
    for (const p of unlinkedToBusiness) {
      const matches = businessByName.get(normalize(p.name));
      if (matches?.length === 1 && !linkedBusinessIds.has(matches[0]!.id)) {
        pairs.push({ partnerId: p.id, partnerSlug: p.slug, name: p.name, linkType: "business_profile", targetId: matches[0]!.id, targetSlug: matches[0]!.slug });
      }
    }
    for (const p of unlinkedToCkm) {
      const matches = ckmByName.get(normalize(p.name));
      if (matches?.length === 1 && !linkedCkmIds.has(matches[0]!.id)) {
        pairs.push({ partnerId: p.id, partnerSlug: p.slug, name: p.name, linkType: "ckm_organisation", targetId: matches[0]!.id, targetSlug: matches[0]!.slug });
      }
    }

    for (const pair of pairs) {
      await db.update(servicePartners)
        .set(pair.linkType === "business_profile" ? { businessProfileId: pair.targetId, updatedAt: new Date() } : { ckmOrganisationId: pair.targetId, updatedAt: new Date() })
        .where(eq(servicePartners.id, pair.partnerId));
    }

    return { linked: pairs.length, pairs };
  }),
});
