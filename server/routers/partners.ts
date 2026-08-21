import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { servicePartners, partnerLocations, partnerServices, partnerReviews, businessProfiles, ckmOrganisations, organizations } from "../../drizzle/schema";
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

      // Partners bridge, adapted to the canonical organizations layer
      // (Foundational Remediation reconciliation): when this partner
      // shares a canonical organizationId with a business_profiles/
      // ckm_organisations row, surface that identity and reuse its real
      // currency instead of a hardcoded string. Supersedes the former
      // direct businessProfileId/ckmOrganisationId lateral bridge
      // (migration 0032, formerly 0020, never applied).
      let linkedBusinessProfile: { slug: string; name: string; currency: string | null } | null = null;
      let linkedCkmOrganisation: { slug: string; name: string; orgType: string; verificationStatus: string } | null = null;
      if (partner.organizationId) {
        const [linkedBp] = await db.select({ slug: businessProfiles.slug, name: businessProfiles.name, currency: businessProfiles.currency })
          .from(businessProfiles).where(eq(businessProfiles.organizationId, partner.organizationId)).limit(1);
        linkedBusinessProfile = linkedBp ?? null;

        const [linkedCkm] = await db.select({ slug: ckmOrganisations.slug, name: ckmOrganisations.name, orgType: ckmOrganisations.orgType, verificationStatus: ckmOrganisations.verificationStatus })
          .from(ckmOrganisations).where(eq(ckmOrganisations.organizationId, partner.organizationId)).limit(1);
        linkedCkmOrganisation = linkedCkm ?? null;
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

  // ── Organization identity bridge (Section 7.1 of the duplication plan,
  // canonical reconciliation) ───────────────────────────────────────────────────
  // Admin-gated only, same reasoning as businesses.adminLinkCkmOrganisation:
  // falsely claiming a partner IS a specific business or government entity
  // is an impersonation/misattribution risk no self-service flow should
  // grant. Supersedes the former direct businessProfileId/ckmOrganisationId
  // lateral bridge (migration 0032, formerly 0020, never applied) with a
  // merge onto the canonical organizations layer: linking sets the
  // partner's organizationId to the target's existing canonical identity.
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

      let targetOrgId: number | null = null;

      // Every domain row is expected to have a canonical organizationId
      // (Phase 6's 1:1 backfill), but this cannot be assumed unconditionally
      // -- a freshly self-registered organization does not create one at
      // insert time. Rather than erroring on that legitimate state, lazily
      // create one here, mirroring businesses.adminLinkCkmOrganisation.
      if (input.businessProfileId !== undefined) {
        const [target] = await db.select({
          id: businessProfiles.id, organizationId: businessProfiles.organizationId,
          name: businessProfiles.name, verificationStatus: businessProfiles.verificationStatus,
        }).from(businessProfiles).where(eq(businessProfiles.id, input.businessProfileId)).limit(1);
        if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "business_profiles record not found" });
        targetOrgId = target.organizationId;
        if (!targetOrgId) {
          const [newOrg] = await db.insert(organizations).values({
            canonicalName: target.name, orgType: "business", verificationStatus: target.verificationStatus,
          }).returning({ id: organizations.id });
          targetOrgId = newOrg!.id;
          await db.update(businessProfiles).set({ organizationId: targetOrgId, updatedAt: new Date() }).where(eq(businessProfiles.id, target.id));
        }
      }

      if (input.ckmOrganisationId !== undefined) {
        const [target] = await db.select({
          id: ckmOrganisations.id, organizationId: ckmOrganisations.organizationId,
          name: ckmOrganisations.name, orgType: ckmOrganisations.orgType, verificationStatus: ckmOrganisations.verificationStatus,
        }).from(ckmOrganisations).where(eq(ckmOrganisations.id, input.ckmOrganisationId)).limit(1);
        if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "ckm_organisations record not found" });
        if (targetOrgId !== null && target.organizationId !== null && target.organizationId !== targetOrgId) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "The given business_profiles and ckm_organisations records are not the same canonical organization — link them to each other first via businesses.adminLinkCkmOrganisation" });
        }
        if (target.organizationId) {
          targetOrgId = target.organizationId;
        } else if (targetOrgId !== null) {
          await db.update(ckmOrganisations).set({ organizationId: targetOrgId, updatedAt: new Date() }).where(eq(ckmOrganisations.id, target.id));
        } else {
          const [newOrg] = await db.insert(organizations).values({
            canonicalName: target.name, orgType: target.orgType, verificationStatus: target.verificationStatus,
          }).returning({ id: organizations.id });
          targetOrgId = newOrg!.id;
          await db.update(ckmOrganisations).set({ organizationId: targetOrgId, updatedAt: new Date() }).where(eq(ckmOrganisations.id, target.id));
        }
      }

      if (!targetOrgId) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Target organization has no canonical identity yet" });

      const [conflict] = await db.select({ id: servicePartners.id }).from(servicePartners)
        .where(eq(servicePartners.organizationId, targetOrgId)).limit(1);
      if (conflict && conflict.id !== input.partnerId) {
        throw new TRPCError({ code: "CONFLICT", message: "This organization is already linked to a different partner record" });
      }

      await db.update(servicePartners).set({ organizationId: targetOrgId, updatedAt: new Date() }).where(eq(servicePartners.id, input.partnerId));
      return { success: true };
    }),

  // No frontend caller depends on the old two-target (business_profile vs.
  // ckm_organisation) distinction — under the canonical layer there is only
  // one organizationId to clear.
  adminUnlinkPartnerOrganization: adminProcedure
    .input(z.object({ partnerId: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.update(servicePartners)
        .set({ organizationId: null, updatedAt: new Date() })
        .where(eq(servicePartners.id, input.partnerId));

      return { success: true };
    }),

  // Same reconciliation pattern proven for businesses.adminFindUnlinkedCkmOverlaps
  // — a re-runnable scan, not a one-time backfill. Adapted to the canonical
  // layer: surfaces same-name pairs whose organizationId still differs.
  // Read-only, never writes.
  adminFindUnlinkedPartnerOverlaps: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];

    const normalize = (s: string) => s.trim().toLowerCase();

    const allPartners = await db.select({ id: servicePartners.id, slug: servicePartners.slug, name: servicePartners.name, organizationId: servicePartners.organizationId }).from(servicePartners);
    const allBusinessProfiles = await db.select({ id: businessProfiles.id, slug: businessProfiles.slug, name: businessProfiles.name, organizationId: businessProfiles.organizationId }).from(businessProfiles);
    const allCkmOrgs = await db.select({ id: ckmOrganisations.id, slug: ckmOrganisations.slug, name: ckmOrganisations.name, organizationId: ckmOrganisations.organizationId }).from(ckmOrganisations);

    const businessByName = new Map<string, typeof allBusinessProfiles>();
    for (const b of allBusinessProfiles) businessByName.set(normalize(b.name), [...(businessByName.get(normalize(b.name)) ?? []), b]);
    const ckmByName = new Map<string, typeof allCkmOrgs>();
    for (const c of allCkmOrgs) ckmByName.set(normalize(c.name), [...(ckmByName.get(normalize(c.name)) ?? []), c]);

    // Two rows share one canonical identity only when both carry the SAME
    // NON-NULL organizationId -- "both still null" is not sameness, it is
    // "neither has been reconciled yet" and must still surface as a
    // candidate (the common PGlite/self-registration starting state).
    const sameCanonicalIdentity = (a: number | null, b: number | null) => a !== null && a === b;

    const candidates: Array<{ partnerId: number; partnerSlug: string; name: string; linkType: "business_profile" | "ckm_organisation"; targetId: number; targetSlug: string }> = [];

    for (const p of allPartners) {
      const bMatches = businessByName.get(normalize(p.name));
      if (bMatches?.length === 1 && !sameCanonicalIdentity(bMatches[0]!.organizationId, p.organizationId)) {
        candidates.push({ partnerId: p.id, partnerSlug: p.slug, name: p.name, linkType: "business_profile", targetId: bMatches[0]!.id, targetSlug: bMatches[0]!.slug });
      }
      const cMatches = ckmByName.get(normalize(p.name));
      if (cMatches?.length === 1 && !sameCanonicalIdentity(cMatches[0]!.organizationId, p.organizationId)) {
        candidates.push({ partnerId: p.id, partnerSlug: p.slug, name: p.name, linkType: "ckm_organisation", targetId: cMatches[0]!.id, targetSlug: cMatches[0]!.slug });
      }
    }
    return candidates;
  }),

  // Preserved for the same reason as businesses.adminAutoLinkUnambiguousCkmOverlaps
  // — AdminBusinesses.tsx renders the candidate list on screen before this
  // button bulk-applies it. Adapted to write the canonical organizationId.
  adminAutoLinkUnambiguousPartnerOverlaps: adminProcedure.mutation(async () => {
    const db = await getDb();
    if (!db) return { linked: 0, pairs: [] as any[] };

    const normalize = (s: string) => s.trim().toLowerCase();

    const allPartners = await db.select({ id: servicePartners.id, slug: servicePartners.slug, name: servicePartners.name, organizationId: servicePartners.organizationId }).from(servicePartners);
    const allBusinessProfiles = await db.select({ id: businessProfiles.id, slug: businessProfiles.slug, name: businessProfiles.name, organizationId: businessProfiles.organizationId, verificationStatus: businessProfiles.verificationStatus }).from(businessProfiles);
    const allCkmOrgs = await db.select({ id: ckmOrganisations.id, slug: ckmOrganisations.slug, name: ckmOrganisations.name, organizationId: ckmOrganisations.organizationId, orgType: ckmOrganisations.orgType, verificationStatus: ckmOrganisations.verificationStatus }).from(ckmOrganisations);

    const businessByName = new Map<string, typeof allBusinessProfiles>();
    for (const b of allBusinessProfiles) businessByName.set(normalize(b.name), [...(businessByName.get(normalize(b.name)) ?? []), b]);
    const ckmByName = new Map<string, typeof allCkmOrgs>();
    for (const c of allCkmOrgs) ckmByName.set(normalize(c.name), [...(ckmByName.get(normalize(c.name)) ?? []), c]);

    const pairs: Array<{ partnerId: number; partnerSlug: string; name: string; linkType: "business_profile" | "ckm_organisation"; targetId: number; targetSlug: string }> = [];
    for (const p of allPartners) {
      if (p.organizationId) continue; // already linked to something; do not silently overwrite
      const bMatches = businessByName.get(normalize(p.name));
      if (bMatches?.length === 1) {
        pairs.push({ partnerId: p.id, partnerSlug: p.slug, name: p.name, linkType: "business_profile", targetId: bMatches[0]!.id, targetSlug: bMatches[0]!.slug });
        continue;
      }
      const cMatches = ckmByName.get(normalize(p.name));
      if (cMatches?.length === 1) {
        pairs.push({ partnerId: p.id, partnerSlug: p.slug, name: p.name, linkType: "ckm_organisation", targetId: cMatches[0]!.id, targetSlug: cMatches[0]!.slug });
      }
    }

    for (const pair of pairs) {
      // Same lazy-create as businesses.adminAutoLinkUnambiguousCkmOverlaps:
      // not every matched row is guaranteed to already have a canonical
      // organizationId.
      let orgId: number | null;
      if (pair.linkType === "business_profile") {
        const target = allBusinessProfiles.find(b => b.id === pair.targetId)!;
        orgId = target.organizationId;
        if (!orgId) {
          const [newOrg] = await db.insert(organizations).values({
            canonicalName: target.name, orgType: "business", verificationStatus: target.verificationStatus,
          }).returning({ id: organizations.id });
          orgId = newOrg!.id;
          await db.update(businessProfiles).set({ organizationId: orgId, updatedAt: new Date() }).where(eq(businessProfiles.id, target.id));
        }
      } else {
        const target = allCkmOrgs.find(c => c.id === pair.targetId)!;
        orgId = target.organizationId;
        if (!orgId) {
          const [newOrg] = await db.insert(organizations).values({
            canonicalName: target.name, orgType: target.orgType, verificationStatus: target.verificationStatus,
          }).returning({ id: organizations.id });
          orgId = newOrg!.id;
          await db.update(ckmOrganisations).set({ organizationId: orgId, updatedAt: new Date() }).where(eq(ckmOrganisations.id, target.id));
        }
      }
      await db.update(servicePartners).set({ organizationId: orgId, updatedAt: new Date() }).where(eq(servicePartners.id, pair.partnerId));
    }

    return { linked: pairs.length, pairs };
  }),
});
