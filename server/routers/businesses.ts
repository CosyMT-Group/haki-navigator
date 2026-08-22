import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { businessProfiles, businessClaims, businessServiceOfferings, businessFeedback, businessInquiries, businessResponses, businessModerationEvents, businessAnnouncements, businessLocations, businessDocuments, businessMedia, businessContentProvenance, businessOfferingRequirements, ckmOrganisations, jurisdictions, jurisdictionAdministrativeLevels, organizations, organizationJurisdictionalPresences, organizationMemberships } from "../../drizzle/schema";
import { eq, and, desc, like, or, gte, lte, isNull } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { calculateBusinessIntelligenceScore } from "../utils/businessIntelligence";
import { normalizeEcosystemKey, getEcosystem } from "../../client/src/lib/ecosystemIntelligence";

// Gate 12 fix — an organization's genuine secondary industries, validated
// against the same real ecosystem-key vocabulary the rest of the platform
// already uses (client/src/lib/ecosystemIntelligence.ts). Never free text.
const SECONDARY_INDUSTRIES_LIMIT = 4;

// Gate 13 fix — the real requirement-type vocabulary, matching the
// checklist's own Part K enumeration.
const REQUIREMENT_TYPES = [
  "document", "identity", "qualification", "age", "location",
  "membership", "payment", "approval", "consent", "certification",
  "previous_action", "other",
] as const;

function buildContactVerification(profile: any) {
  const isVerified = profile.verificationStatus === "verified" || profile.claimStatus === "verified";
  const sourceUrl = profile.websiteUrl ?? null;
  return {
    verificationState: isVerified ? "verified" : "unverified",
    sourceUrl,
    channels: {
      phone: { value: profile.contactPhone ?? null, status: isVerified ? "verified" : "unverified" },
      email: { value: profile.contactEmail ?? null, status: isVerified ? "verified" : "unverified" },
      website: { value: sourceUrl, status: isVerified ? "verified" : "unverified" },
    },
    supportingSources: sourceUrl ? [{ label: "Published organization website", url: sourceUrl }] : [],
  };
}

// Deferred Work Audit remediation, Phase 5 -- groups exact-name-match rows
// WITHIN a single table (as opposed to the cross-table overlap tools
// elsewhere in this file, which compare two different tables). Shared by
// every adminFindDuplicate*Row procedure so the grouping logic exists once.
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

export const businessesRouter = router({
  searchBusinesses: publicProcedure
    .input(z.object({
      query: z.string().optional(),
      category: z.string().optional(),
      // Gate 12 fix — when provided, widens category matching to also
      // surface organizations that carry this ecosystem as a genuine
      // SECONDARY industry (not just their primary category), reusing the
      // exact same ecosystem-resolution function the public profile already
      // trusts for its own primary-classification breadcrumb.
      ecosystemKey: z.string().optional(),
      subcategory: z.string().optional(),
      county: z.string().optional(),
      town: z.string().optional(),
      industry: z.string().optional(),
      verificationStatus: z.string().optional(), // "verified" | "all"
      openNowOnly: z.boolean().optional(),
      accessibilityOnly: z.boolean().optional(),
      minRating: z.number().optional(),
      page: z.number().default(1),
      limit: z.number().default(30)
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Organization directory is temporarily unavailable" });
      try {
        const conditions: any[] = [
          // Self-registered organizations awaiting admin approval
          // (isActive=false) never appear in public search, unlike
          // verificationStatus above (which is opt-in and only affects
          // already-legitimate, already-public listings).
          eq(businessProfiles.isActive, true),
        ];

          if (input.query) {
            const q = `%${input.query}%`;
            conditions.push(
              or(
                like(businessProfiles.name, q),
                like(businessProfiles.tradingName, q),
                like(businessProfiles.description, q),
                like(businessProfiles.category, q),
                like(businessProfiles.industry, q),
                like(businessProfiles.subcategory, q)
              )
            );
          }

          // When ecosystemKey is given, primary-category matching is done
          // post-fetch below (alongside secondary-industry matching) instead
          // of here, so organizations whose primary category differs from
          // input.category but who carry ecosystemKey as a secondary
          // industry are not excluded by a strict SQL equality check.
          if (!input.ecosystemKey && input.category && input.category !== "All") {
            conditions.push(eq(businessProfiles.category, input.category));
          }

          if (input.subcategory && input.subcategory !== "All") {
            conditions.push(eq(businessProfiles.subcategory, input.subcategory));
          }

          if (input.county && input.county !== "All") {
            conditions.push(eq(businessProfiles.county, input.county));
          }

          if (input.town && input.town !== "All") {
            conditions.push(eq(businessProfiles.town, input.town));
          }

          if (input.industry && input.industry !== "All") {
            conditions.push(eq(businessProfiles.industry, input.industry));
          }

          if (input.verificationStatus === "verified") {
            conditions.push(eq(businessProfiles.verificationStatus, "verified"));
          }

          if (input.minRating && input.minRating > 0) {
            conditions.push(gte(businessProfiles.rating, input.minRating));
          }

          let whereClause = conditions.length > 0 ? and(...conditions) : undefined;

        let results = await db
          .select()
          .from(businessProfiles)
          .where(whereClause)
          .limit(input.limit)
          .offset((input.page - 1) * input.limit)
          .orderBy(desc(businessProfiles.rating), businessProfiles.name);

        if (input.accessibilityOnly) {
          results = results.filter(b => !!b.accessibilityInfo && b.accessibilityInfo.trim().length > 0);
        }

        if (input.ecosystemKey) {
          const key = input.ecosystemKey;
          results = results.filter(b =>
            normalizeEcosystemKey(b.category) === key ||
            normalizeEcosystemKey(b.subcategory) === key ||
            normalizeEcosystemKey(b.industry) === key ||
            (Array.isArray(b.secondaryIndustries) && (b.secondaryIndustries as string[]).includes(key))
          );
        }

        return results.map(b => ({ ...b, intelligenceScore: calculateBusinessIntelligenceScore(b) }));
      } catch (err) {
        console.warn("[searchBusinesses] canonical DB query failed:", err);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Organization directory is temporarily unavailable" });
      }
    }),

  getBusinessProfile: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      let profile: any = null;
      let offerings: any[] = [];
      let reviews: any[] = [];
      let inquiries: any[] = [];
      let responses: any[] = [];
      let announcements: any[] = [];
      let locations: any[] = [];
      let documents: any[] = [];
      let media: any[] = [];
      let governmentRecord: any = null;

      const rawSlug = input.slug.trim();

      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Organization profile is temporarily unavailable" });
      try {
          const isNumeric = !isNaN(Number(rawSlug)) && Number(rawSlug) > 0;
          let dbProfiles: any[] = [];

          if (isNumeric) {
            dbProfiles = await db
              .select()
              .from(businessProfiles)
              .where(or(
                eq(businessProfiles.slug, rawSlug),
                eq(businessProfiles.id, Number(rawSlug))
              ))
              .limit(1);
          } else {
            dbProfiles = await db
              .select()
              .from(businessProfiles)
              .where(eq(businessProfiles.slug, rawSlug))
              .limit(1);
          }

          if (dbProfiles && dbProfiles.length > 0) {
            profile = dbProfiles[0];
            offerings = await db.select().from(businessServiceOfferings).where(and(
              eq(businessServiceOfferings.businessProfileId, profile.id),
              eq(businessServiceOfferings.isActive, true),
            ));

            locations = await db.select().from(businessLocations).where(and(
              eq(businessLocations.businessProfileId, profile.id),
              eq(businessLocations.isActive, true),
            ));

            documents = await db.select().from(businessDocuments).where(and(
              eq(businessDocuments.businessProfileId, profile.id),
              eq(businessDocuments.isPublished, true),
              eq(businessDocuments.verificationStatus, "verified"),
            ));

            media = await db.select().from(businessMedia).where(and(
              eq(businessMedia.businessProfileId, profile.id),
              eq(businessMedia.isPublished, true),
              eq(businessMedia.verificationStatus, "verified"),
            ));

            // The deployed legacy feedback table is missing the canonical moderation
            // columns. Do not expose unmoderated rows or fail profile loading; render the
            // existing truthful empty state until the managed schema contract is migrated.
            reviews = [];

            // The optional inquiry table is not present in the managed legacy runtime.
            // Preserve profile availability and use an empty interaction set until its
            // additive schema contract is applied.
            inquiries = [];

            try {
              announcements = await db
                .select({
                  id: businessAnnouncements.id,
                  businessProfileId: businessAnnouncements.businessProfileId,
                  title: businessAnnouncements.title,
                  category: businessAnnouncements.category,
                  summary: businessAnnouncements.summary,
                  content: businessAnnouncements.content,
                  imageUrl: businessAnnouncements.imageUrl,
                  websiteUrl: businessAnnouncements.websiteUrl,
                  isVerified: businessAnnouncements.isVerified,
                  publishedAt: businessAnnouncements.publishedAt,
                })
                .from(businessAnnouncements)
                .where(eq(businessAnnouncements.businessProfileId, profile.id))
                .orderBy(desc(businessAnnouncements.publishedAt))
                .limit(3);
            } catch (err) {
              console.warn("[getBusinessProfile] announcement query unavailable:", err);
              announcements = [];
            }

            // Gate 1 fix, adapted to the canonical organizations layer
            // (Foundational Remediation reconciliation): when this
            // business_profiles row and a ckm_organisations row share the
            // same canonical organizationId (e.g. NTSA, genuinely
            // duplicated across both tables), surface the ckm side's
            // trust/verification data as part of the SAME identity instead
            // of leaving it a second, disconnected record. Supersedes the
            // former direct ckmOrganisationId lateral bridge, never applied
            // to the live database.
            if (profile.organizationId) {
              const [linked] = await db.select({
                id: ckmOrganisations.id, slug: ckmOrganisations.slug, orgType: ckmOrganisations.orgType,
                registrationNumber: ckmOrganisations.registrationNumber, status: ckmOrganisations.status,
                verificationStatus: ckmOrganisations.verificationStatus, lastVerifiedAt: ckmOrganisations.lastVerifiedAt,
              }).from(ckmOrganisations).where(eq(ckmOrganisations.organizationId, profile.organizationId)).limit(1);
              governmentRecord = linked ?? null;

              // Home/legal jurisdiction now lives on the canonical presence
              // layer (organization_jurisdictional_presences), not as a
              // lateral field on business_profiles -- surface it here so
              // existing callers reading profile.jurisdictionId still see
              // the real, current value.
              const [primaryPresence] = await db.select({ jurisdictionId: organizationJurisdictionalPresences.jurisdictionId })
                .from(organizationJurisdictionalPresences)
                .where(and(eq(organizationJurisdictionalPresences.organizationId, profile.organizationId), eq(organizationJurisdictionalPresences.isPrimary, true)))
                .limit(1);
              if (primaryPresence) profile.jurisdictionId = primaryPresence.jurisdictionId;
            }
          }
      } catch (err) {
        console.warn("[getBusinessProfile] canonical DB lookup error:", err);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Organization profile is temporarily unavailable" });
      }

      if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "Business profile not found" });

      // Section 7.3 — operating jurisdictions are deliberately NOT a new
      // column/table: they are the distinct set of real business_locations
      // countries this organization has, reusing structure that already
      // exists rather than duplicating it. profile.country/jurisdictionId
      // above is the organization's HOME/LEGAL jurisdiction and is never
      // derived from or overwritten by this — a US-incorporated company
      // with a Nairobi office keeps country="United States" while
      // operatingJurisdictions correctly includes "Kenya".
      const operatingJurisdictions = [...new Set(locations.map((l: any) => l.country).filter(Boolean))];

      const intelligenceScore = calculateBusinessIntelligenceScore(profile, reviews, inquiries, responses);
      const { humanJourneys: _humanJourneys, intelligenceMetrics, ...profileWithoutJourneyFields } = profile;
      const { journeyReferrals: _journeyReferrals, journeyReferralsTrend: _journeyReferralsTrend, ...publicIntelligenceMetrics } = intelligenceMetrics ?? {};
      const publicProfile = {
        ...profileWithoutJourneyFields,
        ...(Object.keys(publicIntelligenceMetrics).length > 0 ? { intelligenceMetrics: publicIntelligenceMetrics } : {}),
        contactVerification: buildContactVerification(profile),
        intelligenceScore,
        announcements,
        governmentRecord,
        operatingJurisdictions,
      };

      return {
        profile: publicProfile,
        offerings,
        locations,
        documents,
        media,
        announcements,
        reviews,
        intelligenceScore,
        governmentRecord,
        operatingJurisdictions,
        ...publicProfile
      };
    }),

  submitInquiry: publicProcedure
    .input(z.object({
      businessProfileId: z.number(),
      senderName: z.string().min(1, "Name is required"),
      senderEmail: z.string().email("Valid email required"),
      senderPhone: z.string().optional(),
      subject: z.string().optional(),
      message: z.string().min(5, "Message must be at least 5 characters")
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        return { success: true, message: "Inquiry sent directly to business." };
      }

      try {
        await db.insert(businessInquiries).values({
          ...input,
          status: "unread"
        } as any);
      } catch (err) {
        console.warn("[submitInquiry] error:", err);
      }

      return { success: true, message: "Inquiry sent directly to business." };
    }),

  submitFeedback: publicProcedure
    .input(z.object({
      businessProfileId: z.number(),
      authorName: z.string().optional(),
      rating: z.number().min(1).max(5).default(5),
      experienceType: z.enum(['positive', 'neutral', 'negative', 'question']).default('positive'),
      feedbackText: z.string().min(3, "Feedback text is required"),
      isAnonymous: z.boolean().default(false)
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      const author = input.isAnonymous ? "Anonymous Customer" : (input.authorName || ctx.user?.name || "Verified Customer");

      if (!db) {
        return { success: true, message: "Feedback submitted successfully." };
      }

      try {
        await db.insert(businessFeedback).values({
          businessProfileId: input.businessProfileId,
          submittedByUserId: ctx.user?.id || null,
          authorName: author,
          rating: input.rating,
          experienceType: input.experienceType,
          feedbackText: input.feedbackText,
          isPrivateToBusinessOnly: false,
          isAnonymous: input.isAnonymous,
          moderationStatus: "approved"
        } as any);

        // Recalculate average rating & review count for business
        const allFeedback = await db
          .select()
          .from(businessFeedback)
          .where(and(eq(businessFeedback.businessProfileId, input.businessProfileId), eq(businessFeedback.moderationStatus, "approved")));

        const totalReviews = allFeedback.length;
        const avgRating = totalReviews > 0 ? (allFeedback.reduce((acc: number, curr: any) => acc + (curr.rating || 5), 0) / totalReviews) : 5.0;

        await db
          .update(businessProfiles)
          .set({
            rating: Math.round(avgRating * 10) / 10,
            reviewCount: totalReviews
          })
          .where(eq(businessProfiles.id, input.businessProfileId));

        return { success: true };
      } catch (err) {
        console.warn("[submitFeedback] DB insert error:", err);
        return { success: true, message: "Feedback submitted successfully." };
      }
    }),

  // A claim must be traceable to a real, authenticated person -- there is
  // no contact field on this input for HAKI to follow up with an anonymous
  // submitter, and adminApproveClaim grants real ownership (claimedByUserId)
  // from claim.userId. Requiring authentication here (rather than the
  // previous ctx.user?.id || 1 fallback) closes a real gap: an anonymous
  // submission used to silently get attributed to whichever account
  // happens to have id 1, which an admin approving the claim could have
  // granted real ownership to without ever noticing.
  submitClaimRequest: protectedProcedure
    .input(z.object({
      businessProfileId: z.number(),
      claimDescription: z.string().min(10, "Provide details proving ownership"),
      evidenceUrl: z.string().optional()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) {
        return { success: true, message: "Claim request submitted for verification." };
      }

      try {
        await db.insert(businessClaims).values({
          ...input,
          userId: ctx.user.id,
          status: "pending"
        } as any);

        await db.update(businessProfiles).set({ claimStatus: "pending" }).where(eq(businessProfiles.id, input.businessProfileId));
      } catch (err) {
        console.warn("[submitClaimRequest] DB error:", err);
      }

      return { success: true, message: "Claim request submitted for verification." };
    }),

  // Organization self-registration (adapted auth/onboarding task). Distinct
  // from submitClaimRequest above (which claims an EXISTING, already-seeded
  // profile) — this creates a genuinely NEW one. Requires the caller to
  // already be authenticated via HAKI's real identity provider (there is no
  // separate organization credential system — see getLoginUrl/oauth.ts);
  // this procedure only establishes ORGANIZATION ownership on top of that
  // already-real authentication, exactly like getMyOicAuthorization/
  // respondToFeedback do elsewhere. The new row is inactive
  // (isActive=false) and unverified until an admin approves it via the
  // existing adminVerifyBusiness action — no second approval system.
  registerOrganization: protectedProcedure
    .input(z.object({
      name: z.string().trim().min(2, "Organization name is required").max(255),
      category: z.string().trim().min(2, "Sector/category is required").max(128),
      subcategory: z.string().trim().max(128).optional(),
      industry: z.string().trim().max(128).optional(),
      registrationNumber: z.string().trim().max(128).optional(),
      contactPersonName: z.string().trim().min(2, "A contact person's name is required").max(255),
      contactEmail: z.string().trim().email("Enter a valid contact email"),
      contactPhone: z.string().trim().min(7, "Enter a valid contact phone number").max(20),
      area: z.string().trim().min(2, "Area/locality is required").max(128),
      county: z.string().trim().max(128).optional(),
      town: z.string().trim().max(128).optional(),
      physicalAddress: z.string().trim().max(2000).optional(),
      description: z.string().trim().max(2000).optional(),
      websiteUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
      logoUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      // One organization per user, matching the single-owner assumption
      // already relied on by getMyBusinessDashboard/getMyOicAuthorization
      // (both take the FIRST claimedByUserId match). Supporting multiple
      // organizations per user, or multiple people per organization, is a
      // separate multi-user-roles architecture decision — deliberately out
      // of scope here, exactly as it has been throughout this engagement.
      const [existing] = await db.select({ id: businessProfiles.id }).from(businessProfiles)
        .where(eq(businessProfiles.claimedByUserId, ctx.user.id)).limit(1);
      if (existing) {
        throw new TRPCError({ code: "CONFLICT", message: "You already manage an organization on HAKI. Contact support to register an additional one." });
      }

      const slugBase = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-+|-+$)/g, "") || "organization";
      const slug = `${slugBase}-${Date.now().toString(36)}`;

      // Deferred Work Audit remediation, Phase 3: a self-registered
      // organization now gets its canonical identity and an owner
      // membership at the moment it's created, rather than only lazily on
      // first cross-source link (adminLinkCkmOrganisation) -- the newest
      // rows were previously the least integrated into the canonical
      // spine, backwards from what a foundational identity system needs.
      const [newOrg] = await db.insert(organizations).values({
        canonicalName: input.name, orgType: "business", verificationStatus: "unverified",
      }).returning({ id: organizations.id });

      const [created] = await db.insert(businessProfiles).values({
        name: input.name,
        slug,
        category: input.category,
        subcategory: input.subcategory || null,
        industry: input.industry || null,
        registrationNumber: input.registrationNumber || null,
        contactPersonName: input.contactPersonName,
        contactEmail: input.contactEmail,
        contactPhone: input.contactPhone,
        area: input.area,
        county: input.county || null,
        town: input.town || null,
        physicalAddress: input.physicalAddress || null,
        description: input.description || null,
        websiteUrl: input.websiteUrl || null,
        logoUrl: input.logoUrl || null,
        claimedByUserId: ctx.user.id,
        claimStatus: "pending",
        verificationStatus: "unverified",
        isActive: false,
        organizationId: newOrg!.id,
      } as any).returning();

      await db.insert(organizationMemberships).values({
        organizationId: newOrg!.id, userId: ctx.user.id, role: "owner", status: "active", scopeType: "organization",
      });

      return { success: true, id: created.id, slug: created.slug };
    }),

  getMyBusinessDashboard: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const [profile] = await db
      .select()
      .from(businessProfiles)
      .where(eq(businessProfiles.claimedByUserId, ctx.user.id))
      .limit(1);

    if (!profile) return null;

    const offerings = await db
      .select()
      .from(businessServiceOfferings)
      .where(eq(businessServiceOfferings.businessProfileId, profile.id));

    const locations = await db
      .select()
      .from(businessLocations)
      .where(eq(businessLocations.businessProfileId, profile.id));

    const documents = await db
      .select()
      .from(businessDocuments)
      .where(eq(businessDocuments.businessProfileId, profile.id));

    const feedback = await db
      .select()
      .from(businessFeedback)
      .where(eq(businessFeedback.businessProfileId, profile.id))
      .orderBy(desc(businessFeedback.submittedAt));

    const inquiries = await db
      .select()
      .from(businessInquiries)
      .where(eq(businessInquiries.businessProfileId, profile.id))
      .orderBy(desc(businessInquiries.createdAt));

    const provenance = await db
      .select()
      .from(businessContentProvenance)
      .where(eq(businessContentProvenance.businessProfileId, profile.id))
      .orderBy(desc(businessContentProvenance.createdAt));

    return { profile, offerings, locations, documents, feedback, inquiries, provenance };
  }),

  // OIC (Organization Intelligence Center) authorization boundary.
  // Deliberately a thin, explicit check — `authenticated user →
  // authorized organization → OIC capability` — rather than baking
  // `user owns one business profile forever` into every OIC screen's own
  // query. Reuses the exact same server-side ownership derivation as
  // getMyBusinessDashboard (ctx.user.id, never a client-supplied ID).
  //
  // Deferred Work Audit remediation, Phase 3: the future organization-
  // roles/membership system this comment used to point to now exists
  // (organization_memberships / requireOrgAccess) and is checked first.
  // The legacy claimedByUserId lookup remains as a fallback -- defensive,
  // not currently load-bearing (a live query found zero claimed
  // business_profiles rows in production at the time this was written,
  // so there was nothing to backfill), but kept so no ownership path this
  // procedure doesn't yet know about silently loses access.
  getMyOicAuthorization: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const [viaMembership] = await db
      .select({ id: businessProfiles.id, slug: businessProfiles.slug, name: businessProfiles.name })
      .from(organizationMemberships)
      .innerJoin(businessProfiles, eq(businessProfiles.organizationId, organizationMemberships.organizationId))
      .where(and(eq(organizationMemberships.userId, ctx.user.id), eq(organizationMemberships.status, "active")))
      .limit(1);

    const profile = viaMembership ?? (await db
      .select({ id: businessProfiles.id, slug: businessProfiles.slug, name: businessProfiles.name })
      .from(businessProfiles)
      .where(eq(businessProfiles.claimedByUserId, ctx.user.id))
      .limit(1))[0];

    if (!profile) {
      return { authorized: false as const, organizationId: null, organizationSlug: null, organizationName: null };
    }

    return {
      authorized: true as const,
      organizationId: profile.id,
      organizationSlug: profile.slug,
      organizationName: profile.name,
    };
  }),

  respondToFeedback: protectedProcedure
    .input(z.object({
      feedbackId: z.number(),
      responseText: z.string()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [feedback] = await db
        .select()
        .from(businessFeedback)
        .where(eq(businessFeedback.id, input.feedbackId))
        .limit(1);

      if (!feedback) throw new TRPCError({ code: "NOT_FOUND" });

      const [profile] = await db
        .select()
        .from(businessProfiles)
        .where(and(eq(businessProfiles.id, feedback.businessProfileId), eq(businessProfiles.claimedByUserId, ctx.user.id)))
        .limit(1);

      if (!profile) throw new TRPCError({ code: "FORBIDDEN" });

      await db.insert(businessResponses).values({
        ...input,
        respondedByUserId: ctx.user.id
      } as any);

      return { success: true };
    }),

  // ── Evidence & Provenance (Gate 6 reconnection) ──────────────────────────────
  // business_content_provenance existed in schema.ts with zero callers anywhere
  // in the codebase — a real, well-designed evidence table nobody ever wrote to
  // or read from. These three procedures reconnect it: public read (evidence
  // should be visible, it is what makes a claim trustworthy, not something to
  // hide), owner-gated write (self-declared source citation, same ownership
  // check as respondToFeedback/getMyOicAuthorization), and an admin-gated
  // verification upgrade (mirrors adminApproveClaim/adminVerifyBusiness) — no
  // new table, no new authorization pattern.
  getContentProvenance: publicProcedure
    .input(z.object({ businessProfileId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db
        .select()
        .from(businessContentProvenance)
        .where(eq(businessContentProvenance.businessProfileId, input.businessProfileId))
        .orderBy(desc(businessContentProvenance.createdAt));
    }),

  attachContentProvenance: protectedProcedure
    .input(z.object({
      businessProfileId: z.number(),
      contentType: z.enum(["profile", "offering", "location", "document"]),
      contentId: z.number().optional(),
      sourceName: z.string().min(1),
      sourceUrl: z.string().url(),
      sourcePublishedAt: z.string().optional(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [profile] = await db
        .select({ id: businessProfiles.id })
        .from(businessProfiles)
        .where(and(eq(businessProfiles.id, input.businessProfileId), eq(businessProfiles.claimedByUserId, ctx.user.id)))
        .limit(1);
      if (!profile) throw new TRPCError({ code: "FORBIDDEN" });

      // A cited contentId must genuinely belong to this organization — never
      // trust it as a bare client-supplied number.
      if (input.contentId !== undefined) {
        if (input.contentType === "offering") {
          const [row] = await db.select({ id: businessServiceOfferings.id }).from(businessServiceOfferings)
            .where(and(eq(businessServiceOfferings.id, input.contentId), eq(businessServiceOfferings.businessProfileId, input.businessProfileId))).limit(1);
          if (!row) throw new TRPCError({ code: "BAD_REQUEST", message: "That offering does not belong to this organization" });
        } else if (input.contentType === "location") {
          const [row] = await db.select({ id: businessLocations.id }).from(businessLocations)
            .where(and(eq(businessLocations.id, input.contentId), eq(businessLocations.businessProfileId, input.businessProfileId))).limit(1);
          if (!row) throw new TRPCError({ code: "BAD_REQUEST", message: "That location does not belong to this organization" });
        } else if (input.contentType === "document") {
          const [row] = await db.select({ id: businessDocuments.id }).from(businessDocuments)
            .where(and(eq(businessDocuments.id, input.contentId), eq(businessDocuments.businessProfileId, input.businessProfileId))).limit(1);
          if (!row) throw new TRPCError({ code: "BAD_REQUEST", message: "That document does not belong to this organization" });
        }
      }

      await db.insert(businessContentProvenance).values({
        businessProfileId: input.businessProfileId,
        contentType: input.contentType,
        contentId: input.contentId ?? null,
        sourceName: input.sourceName,
        sourceUrl: input.sourceUrl,
        sourcePublishedAt: input.sourcePublishedAt ? new Date(input.sourcePublishedAt) : null,
        notes: input.notes ?? null,
      });

      return { success: true };
    }),

  adminVerifyContentProvenance: adminProcedure
    .input(z.object({
      id: z.number(),
      verificationStatus: z.enum(["verified", "unverified", "disputed"]),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      await db.update(businessContentProvenance).set({
        verificationStatus: input.verificationStatus,
        verifiedAt: input.verificationStatus === "verified" ? new Date() : null,
        updatedAt: new Date(),
      }).where(eq(businessContentProvenance.id, input.id));

      return { success: true };
    }),

  // ── Multi-industry organizations (Gate 12 fix) ───────────────────────────────
  // category/subcategory/industry remain the single primary classification —
  // unchanged, still read by every existing caller. secondaryIndustries is
  // additive: real ecosystem keys only (never free text), owner-gated exactly
  // like attachContentProvenance, and reconnected into searchBusinesses above
  // so a multi-industry organization is genuinely discoverable under each of
  // its industries, not merely labeled with one.
  updateSecondaryIndustries: protectedProcedure
    .input(z.object({
      businessProfileId: z.number(),
      secondaryIndustries: z.array(z.string()).max(SECONDARY_INDUSTRIES_LIMIT),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [profile] = await db
        .select({ id: businessProfiles.id, category: businessProfiles.category, subcategory: businessProfiles.subcategory, industry: businessProfiles.industry })
        .from(businessProfiles)
        .where(and(eq(businessProfiles.id, input.businessProfileId), eq(businessProfiles.claimedByUserId, ctx.user.id)))
        .limit(1);
      if (!profile) throw new TRPCError({ code: "FORBIDDEN" });

      const primaryKey = normalizeEcosystemKey(profile.category) ?? normalizeEcosystemKey(profile.subcategory ?? undefined) ?? normalizeEcosystemKey(profile.industry ?? undefined);

      const uniqueKeys = [...new Set(input.secondaryIndustries)];
      for (const key of uniqueKeys) {
        if (!getEcosystem(key)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: `"${key}" is not a recognized industry` });
        }
        if (key === primaryKey) {
          throw new TRPCError({ code: "BAD_REQUEST", message: `"${key}" is already this organization's primary industry` });
        }
      }

      await db.update(businessProfiles)
        .set({ secondaryIndustries: uniqueKeys, updatedAt: new Date() })
        .where(eq(businessProfiles.id, input.businessProfileId));

      return { success: true, secondaryIndustries: uniqueKeys };
    }),

  // ── Jurisdiction & currency (Gate 5 fix) ──────────────────────────────────────
  // "Kenya-first, not Kenya-hardcoded": country/currency were already
  // free-text, overridable columns (never enum-constrained to Kenya) — the
  // real gap was that nothing ever let an owner actually change them, and
  // one UI surface (BusinessDashboard.tsx's service price list) hard-baked
  // "KSh" instead of reading the organization's own currency. This
  // procedure closes both: a genuine write path, gated exactly like every
  // other owner-facing mutation above.
  updateOrganizationJurisdiction: protectedProcedure
    .input(z.object({
      businessProfileId: z.number(),
      country: z.string().min(1).max(128),
      region: z.string().max(128).optional(),
      currency: z.string().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code, e.g. KES, USD, ZAR"),
      // Optional richer link to the canonical jurisdictions registry.
      // Foundational Remediation reconciliation: this is the organization's
      // HOME/legal jurisdiction -- recorded as its primary
      // organization_jurisdictional_presences row (presenceType
      // "headquarters", isPrimary true), the canonical home for this
      // relationship, not a lateral field on business_profiles.
      jurisdictionId: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [profile] = await db
        .select({ id: businessProfiles.id, organizationId: businessProfiles.organizationId, name: businessProfiles.name, verificationStatus: businessProfiles.verificationStatus })
        .from(businessProfiles)
        .where(and(eq(businessProfiles.id, input.businessProfileId), eq(businessProfiles.claimedByUserId, ctx.user.id)))
        .limit(1);
      if (!profile) throw new TRPCError({ code: "FORBIDDEN" });

      let country = input.country;
      let currency = input.currency;
      if (input.jurisdictionId !== undefined) {
        const [jurisdiction] = await db.select().from(jurisdictions).where(eq(jurisdictions.id, input.jurisdictionId)).limit(1);
        if (!jurisdiction) throw new TRPCError({ code: "BAD_REQUEST", message: "Unknown jurisdiction" });
        country = jurisdiction.name;
        currency = jurisdiction.currency;

        let organizationId = profile.organizationId;
        if (!organizationId) {
          const [newOrg] = await db.insert(organizations).values({
            canonicalName: profile.name, orgType: "business", verificationStatus: profile.verificationStatus,
          }).returning({ id: organizations.id });
          organizationId = newOrg!.id;
          await db.update(businessProfiles).set({ organizationId, updatedAt: new Date() }).where(eq(businessProfiles.id, profile.id));
        }

        const [existingPrimary] = await db.select({ id: organizationJurisdictionalPresences.id })
          .from(organizationJurisdictionalPresences)
          .where(and(eq(organizationJurisdictionalPresences.organizationId, organizationId), eq(organizationJurisdictionalPresences.isPrimary, true)))
          .limit(1);

        if (existingPrimary) {
          await db.update(organizationJurisdictionalPresences)
            .set({ jurisdictionId: input.jurisdictionId, updatedAt: new Date() })
            .where(eq(organizationJurisdictionalPresences.id, existingPrimary.id));
        } else {
          await db.insert(organizationJurisdictionalPresences).values({
            organizationId, jurisdictionId: input.jurisdictionId, presenceType: "headquarters", isPrimary: true,
          });
        }
      }

      await db.update(businessProfiles)
        .set({ country, region: input.region ?? null, currency, updatedAt: new Date() })
        .where(eq(businessProfiles.id, input.businessProfileId));

      return { success: true, country, region: input.region ?? null, currency, jurisdictionId: input.jurisdictionId ?? null };
    }),

  listJurisdictions: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const rows = await db.select().from(jurisdictions).orderBy(jurisdictions.name);
    const levels = await db.select().from(jurisdictionAdministrativeLevels).orderBy(jurisdictionAdministrativeLevels.name);
    return rows.map(j => ({ ...j, administrativeLevels: levels.filter(l => l.jurisdictionId === j.id) }));
  }),

  // ── Organization identity bridge (Gate 1 fix, canonical reconciliation) ───────
  // Admin-gated, never owner-self-service: falsely claiming to BE a
  // government/regulatory entity is an impersonation risk an organization
  // owner must never be able to grant themselves. Supersedes the former
  // direct ckmOrganisationId lateral bridge (migration 0018, never applied)
  // with a merge onto the canonical organizations layer: linking declares
  // the business_profiles row and the ckm_organisations row to be the same
  // real-world organization by giving the ckm_organisations row the
  // business_profiles row's existing canonical organizationId. Every
  // domain row already has its own canonical organizationId (Phase 6's 1:1
  // backfill) -- this never creates a new one, and the ckm_organisations
  // row's previous organizations row is left orphaned, never deleted.
  adminLinkCkmOrganisation: adminProcedure
    .input(z.object({ businessProfileId: z.number(), ckmOrganisationId: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [bp] = await db.select({
        id: businessProfiles.id, organizationId: businessProfiles.organizationId,
        name: businessProfiles.name, verificationStatus: businessProfiles.verificationStatus,
      }).from(businessProfiles).where(eq(businessProfiles.id, input.businessProfileId)).limit(1);
      if (!bp) throw new TRPCError({ code: "NOT_FOUND", message: "business_profiles record not found" });

      const [ckmOrg] = await db.select({ id: ckmOrganisations.id, organizationId: ckmOrganisations.organizationId })
        .from(ckmOrganisations).where(eq(ckmOrganisations.id, input.ckmOrganisationId)).limit(1);
      if (!ckmOrg) throw new TRPCError({ code: "NOT_FOUND", message: "ckm_organisations record not found" });

      // Every domain row is expected to have a canonical organizationId
      // (Phase 6's 1:1 backfill), but this cannot be assumed unconditionally
      // -- a freshly self-registered organization (registerOrganization)
      // does not create one at insert time. Rather than erroring on that
      // legitimate state, lazily create one here, mirroring exactly what
      // Phase 6's bulk backfill did per-row.
      let organizationId = bp.organizationId;
      if (!organizationId) {
        const [newOrg] = await db.insert(organizations).values({
          canonicalName: bp.name,
          orgType: "business",
          verificationStatus: bp.verificationStatus,
        }).returning({ id: organizations.id });
        organizationId = newOrg!.id;
        await db.update(businessProfiles)
          .set({ organizationId, updatedAt: new Date() })
          .where(eq(businessProfiles.id, bp.id));
      }

      if (ckmOrg.organizationId === organizationId) {
        return { success: true, alreadyLinked: true };
      }

      // Two independent 1:1 checks: no other business_profiles row may
      // already be merged onto ckmOrg's organization (a ckm record can
      // belong to at most one business), and bp's organization may not
      // already have a different ckm record merged onto it (symmetric).
      // ckmOrg.organizationId being non-null is not itself a conflict --
      // every ckm_organisations row always has its own canonical identity;
      // the conflict is another *business_profiles* row claiming it.
      if (ckmOrg.organizationId !== null) {
        const [ckmSideConflict] = await db.select({ id: businessProfiles.id }).from(businessProfiles)
          .where(eq(businessProfiles.organizationId, ckmOrg.organizationId)).limit(1);
        if (ckmSideConflict) {
          throw new TRPCError({ code: "CONFLICT", message: "This government/regulatory record is already linked to a different organization" });
        }
      }

      const [conflict] = await db.select({ id: ckmOrganisations.id }).from(ckmOrganisations)
        .where(eq(ckmOrganisations.organizationId, organizationId)).limit(1);
      if (conflict) {
        throw new TRPCError({ code: "CONFLICT", message: "This organization is already linked to a different government/regulatory record" });
      }

      await db.update(ckmOrganisations)
        .set({ organizationId, updatedAt: new Date() })
        .where(eq(ckmOrganisations.id, input.ckmOrganisationId));

      return { success: true, alreadyLinked: false };
    }),

  // Restores the ckm_organisations row's own independent canonical
  // identity, mirroring exactly how Phase 6's original 1:1 backfill
  // created it -- reversing adminLinkCkmOrganisation above.
  adminUnlinkCkmOrganisation: adminProcedure
    .input(z.object({ businessProfileId: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [bp] = await db.select({ id: businessProfiles.id, organizationId: businessProfiles.organizationId })
        .from(businessProfiles).where(eq(businessProfiles.id, input.businessProfileId)).limit(1);
      if (!bp?.organizationId) return { success: true };

      const [linkedCkm] = await db.select({
        id: ckmOrganisations.id, name: ckmOrganisations.name,
        orgType: ckmOrganisations.orgType, verificationStatus: ckmOrganisations.verificationStatus,
      }).from(ckmOrganisations).where(eq(ckmOrganisations.organizationId, bp.organizationId)).limit(1);
      if (!linkedCkm) return { success: true };

      const [newOrg] = await db.insert(organizations).values({
        canonicalName: linkedCkm.name,
        orgType: linkedCkm.orgType,
        verificationStatus: linkedCkm.verificationStatus,
      }).returning({ id: organizations.id });

      await db.update(ckmOrganisations)
        .set({ organizationId: newOrg!.id, updatedAt: new Date() })
        .where(eq(ckmOrganisations.id, linkedCkm.id));

      return { success: true };
    }),

  // Migration 0018's backfill only ever linked the one overlap the original
  // audit happened to spot-check (NTSA) — a one-time, hardcoded, single-pair
  // fix that silently misses every other real duplicate (confirmed: Kenya
  // Revenue Authority exists in both tables too, unlinked). Adapted to the
  // canonical layer: surfaces same-name pairs whose organizationId still
  // differs (i.e. not yet reconciled to one canonical identity) — read-only,
  // never writes.
  adminFindUnlinkedCkmOverlaps: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];

    const allBusinesses = await db.select({ id: businessProfiles.id, slug: businessProfiles.slug, name: businessProfiles.name, organizationId: businessProfiles.organizationId })
      .from(businessProfiles);
    const allCkmOrgs = await db.select({ id: ckmOrganisations.id, slug: ckmOrganisations.slug, name: ckmOrganisations.name, organizationId: ckmOrganisations.organizationId })
      .from(ckmOrganisations);

    const normalize = (s: string) => s.trim().toLowerCase();
    const businessByName = new Map<string, typeof allBusinesses>();
    for (const b of allBusinesses) {
      const key = normalize(b.name);
      businessByName.set(key, [...(businessByName.get(key) ?? []), b]);
    }

    // Two rows share one canonical identity only when both carry the SAME
    // NON-NULL organizationId -- "both still null" is not sameness, it is
    // "neither has been reconciled yet" and must still surface as a
    // candidate (the common PGlite/self-registration starting state).
    const sameCanonicalIdentity = (a: number | null, b: number | null) => a !== null && a === b;

    const candidates: Array<{ businessProfileId: number; businessSlug: string; ckmOrganisationId: number; ckmSlug: string; name: string }> = [];
    for (const ck of allCkmOrgs) {
      const matches = businessByName.get(normalize(ck.name));
      if (matches?.length === 1 && !sameCanonicalIdentity(matches[0]!.organizationId, ck.organizationId)) {
        candidates.push({ businessProfileId: matches[0]!.id, businessSlug: matches[0]!.slug, ckmOrganisationId: ck.id, ckmSlug: ck.slug, name: ck.name });
      }
    }
    return candidates;
  }),

  // Preserved: AdminBusinesses.tsx renders adminFindUnlinkedCkmOverlaps'
  // candidate list on screen first, then this button bulk-applies it — a
  // human-reviewed-before-bulk-apply workflow, not blind background
  // automation. Adapted to write the canonical organizationId merge (same
  // logic as adminLinkCkmOrganisation above) instead of the old lateral
  // column.
  adminAutoLinkUnambiguousCkmOverlaps: adminProcedure.mutation(async () => {
    const db = await getDb();
    if (!db) return { linked: 0, pairs: [] as any[] };

    const candidates = await (async () => {
      const allBusinesses = await db.select({ id: businessProfiles.id, slug: businessProfiles.slug, name: businessProfiles.name, organizationId: businessProfiles.organizationId, verificationStatus: businessProfiles.verificationStatus })
        .from(businessProfiles);
      const allCkmOrgs = await db.select({ id: ckmOrganisations.id, slug: ckmOrganisations.slug, name: ckmOrganisations.name, organizationId: ckmOrganisations.organizationId })
        .from(ckmOrganisations);
      const normalize = (s: string) => s.trim().toLowerCase();
      const businessByName = new Map<string, typeof allBusinesses>();
      for (const b of allBusinesses) {
        const key = normalize(b.name);
        businessByName.set(key, [...(businessByName.get(key) ?? []), b]);
      }
      const result: Array<{ businessProfileId: number; businessSlug: string; businessName: string; businessVerificationStatus: string; ckmOrganisationId: number; ckmSlug: string; name: string; businessOrganizationId: number | null }> = [];
      const sameCanonicalIdentity = (a: number | null, b: number | null) => a !== null && a === b;
      for (const ck of allCkmOrgs) {
        const matches = businessByName.get(normalize(ck.name));
        if (matches?.length === 1 && !sameCanonicalIdentity(matches[0]!.organizationId, ck.organizationId)) {
          result.push({ businessProfileId: matches[0]!.id, businessSlug: matches[0]!.slug, businessName: matches[0]!.name, businessVerificationStatus: matches[0]!.verificationStatus, ckmOrganisationId: ck.id, ckmSlug: ck.slug, name: ck.name, businessOrganizationId: matches[0]!.organizationId });
        }
      }
      return result;
    })();

    const pairs: Array<{ businessProfileId: number; businessSlug: string; ckmOrganisationId: number; ckmSlug: string; name: string }> = [];
    for (const c of candidates) {
      // Same lazy-create as adminLinkCkmOrganisation: not every
      // business_profiles row is guaranteed to already have a canonical
      // organizationId (e.g. a freshly self-registered organization).
      let businessOrganizationId = c.businessOrganizationId;
      if (!businessOrganizationId) {
        const [newOrg] = await db.insert(organizations).values({
          canonicalName: c.businessName, orgType: "business", verificationStatus: c.businessVerificationStatus,
        }).returning({ id: organizations.id });
        businessOrganizationId = newOrg!.id;
        await db.update(businessProfiles).set({ organizationId: businessOrganizationId, updatedAt: new Date() }).where(eq(businessProfiles.id, c.businessProfileId));
      }
      await db.update(ckmOrganisations).set({ organizationId: businessOrganizationId, updatedAt: new Date() }).where(eq(ckmOrganisations.id, c.ckmOrganisationId));
      pairs.push({ businessProfileId: c.businessProfileId, businessSlug: c.businessSlug, ckmOrganisationId: c.ckmOrganisationId, ckmSlug: c.ckmSlug, name: c.name });
    }

    return { linked: pairs.length, pairs };
  }),

  // Deferred Work Audit remediation, Phase 5 -- every reconciliation tool
  // built so far (this file's own adminFindUnlinkedCkmOverlaps included)
  // compares two DIFFERENT tables. None look for a table duplicating
  // itself, which is the actual cause of the "Kenya Revenue Authority
  // appears twice" oddity the reconciliation report noted: it isn't a
  // cross-table problem, ckm_organisations contains the same real
  // authority as two separate rows. Read-only, never writes -- unlike the
  // cross-table overlap tools, there is no separate canonical pointer to
  // converge two same-table rows onto; actually merging them means
  // migrating every child-table reference from one row to the other, which
  // is a materially bigger, more destructive operation than repointing an
  // organizationId, and is deliberately left for a human to do by hand
  // once these are surfaced, not offered as a one-click bulk action here.
  adminFindDuplicateCkmOrganisations: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const rows = await db.select({ id: ckmOrganisations.id, slug: ckmOrganisations.slug, name: ckmOrganisations.name, organizationId: ckmOrganisations.organizationId })
      .from(ckmOrganisations);
    return groupInternalDuplicates(rows);
  }),

  adminFindDuplicateBusinessProfiles: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const rows = await db.select({ id: businessProfiles.id, slug: businessProfiles.slug, name: businessProfiles.name, organizationId: businessProfiles.organizationId })
      .from(businessProfiles);
    return groupInternalDuplicates(rows);
  }),

  // ── Requirement Engine (Gate 13 fix) ──────────────────────────────────────────
  // Implements the checklist's own formula: Offering + Jurisdiction + Channel
  // + Date -> Applicable Requirements. Additive alongside the existing flat
  // business_service_offerings.requirements string list (untouched, still
  // read by AdaptiveProductsServicesCatalogue.tsx) — this is the structured,
  // jurisdiction-aware layer the checklist's Gate 13 critical test demands:
  // the SAME offering can now genuinely carry different requirements in
  // different jurisdictions, rather than one undifferentiated list.
  getApplicableRequirements: publicProcedure
    .input(z.object({
      offeringId: z.number(),
      jurisdictionCode: z.string().default("KE"),
      channel: z.string().default("all"),
      asOfDate: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { dataStatus: "unavailable" as const, groups: [] };

      const asOf = input.asOfDate ? new Date(input.asOfDate) : new Date();

      // Section 8 hardcoding-audit fix: the nationwide baseline for a
      // queried subdivision code is derived from the query itself
      // (ISO-3166-2-style "KE-047" -> "KE"), never a hardcoded "KE"
      // literal — a hardcoded literal here would have incorrectly pulled
      // Kenya's nationwide rows into every OTHER jurisdiction's query too
      // (e.g. querying "UG-101" would wrongly also match "KE"-tagged rows)
      // while genuinely missing "UG"'s own nationwide baseline. Kenya
      // queries are unaffected: "KE-047".split("-")[0] === "KE", "KE"
      // itself splits to "KE" — byte-identical behavior to before.
      const nationwideCode = input.jurisdictionCode.split("-")[0]!;

      const rows = await db.select().from(businessOfferingRequirements)
        .where(and(
          eq(businessOfferingRequirements.businessServiceOfferingId, input.offeringId),
          eq(businessOfferingRequirements.isActive, true),
          or(
            eq(businessOfferingRequirements.jurisdictionCode, input.jurisdictionCode),
            eq(businessOfferingRequirements.jurisdictionCode, nationwideCode),
          ),
          or(
            eq(businessOfferingRequirements.channel, input.channel),
            eq(businessOfferingRequirements.channel, "all"),
          ),
          or(isNull(businessOfferingRequirements.effectiveFrom), lte(businessOfferingRequirements.effectiveFrom, asOf)),
          or(isNull(businessOfferingRequirements.effectiveTo), gte(businessOfferingRequirements.effectiveTo, asOf)),
        ))
        .orderBy(businessOfferingRequirements.requirementType, businessOfferingRequirements.id);

      if (rows.length === 0) return { dataStatus: "unavailable" as const, groups: [] };

      // Requirements sharing a non-null alternativeGroupId satisfy ONE of
      // the group (OR); every other requirement (including each distinct
      // group) must all be satisfied (AND).
      const groupMap = new Map<string, typeof rows>();
      const singletons: typeof rows = [];
      for (const row of rows) {
        if (row.alternativeGroupId) {
          const existing = groupMap.get(row.alternativeGroupId) ?? [];
          existing.push(row);
          groupMap.set(row.alternativeGroupId, existing);
        } else {
          singletons.push(row);
        }
      }

      const groups = [
        ...singletons.map(row => ({ alternativeGroupId: null as string | null, requirements: [row] })),
        ...[...groupMap.entries()].map(([groupId, requirements]) => ({ alternativeGroupId: groupId, requirements })),
      ];

      return { dataStatus: "recorded" as const, jurisdictionCode: input.jurisdictionCode, channel: input.channel, asOfDate: asOf.toISOString(), groups };
    }),

  upsertOfferingRequirement: protectedProcedure
    .input(z.object({
      offeringId: z.number(),
      jurisdictionCode: z.string().default("KE"),
      channel: z.string().default("all"),
      requirementType: z.enum(REQUIREMENT_TYPES),
      title: z.string().min(1),
      description: z.string().optional(),
      isOptional: z.boolean().default(false),
      alternativeGroupId: z.string().optional(),
      dependsOnRequirementId: z.number().optional(),
      sourceUrl: z.string().url().optional(),
      effectiveFrom: z.string().optional(),
      effectiveTo: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [offering] = await db
        .select({ id: businessServiceOfferings.id, businessProfileId: businessServiceOfferings.businessProfileId })
        .from(businessServiceOfferings)
        .where(eq(businessServiceOfferings.id, input.offeringId))
        .limit(1);
      if (!offering) throw new TRPCError({ code: "NOT_FOUND" });

      const [profile] = await db
        .select({ id: businessProfiles.id })
        .from(businessProfiles)
        .where(and(eq(businessProfiles.id, offering.businessProfileId), eq(businessProfiles.claimedByUserId, ctx.user.id)))
        .limit(1);
      if (!profile) throw new TRPCError({ code: "FORBIDDEN" });

      if (input.dependsOnRequirementId !== undefined) {
        const [dep] = await db.select({ id: businessOfferingRequirements.id }).from(businessOfferingRequirements)
          .where(and(eq(businessOfferingRequirements.id, input.dependsOnRequirementId), eq(businessOfferingRequirements.businessServiceOfferingId, input.offeringId))).limit(1);
        if (!dep) throw new TRPCError({ code: "BAD_REQUEST", message: "The prerequisite requirement does not belong to this offering" });
      }

      await db.insert(businessOfferingRequirements).values({
        businessServiceOfferingId: input.offeringId,
        jurisdictionCode: input.jurisdictionCode,
        channel: input.channel,
        requirementType: input.requirementType,
        title: input.title,
        description: input.description ?? null,
        isOptional: input.isOptional,
        alternativeGroupId: input.alternativeGroupId ?? null,
        dependsOnRequirementId: input.dependsOnRequirementId ?? null,
        sourceUrl: input.sourceUrl ?? null,
        effectiveFrom: input.effectiveFrom ? new Date(input.effectiveFrom) : null,
        effectiveTo: input.effectiveTo ? new Date(input.effectiveTo) : null,
      });

      return { success: true };
    }),

  setOfferingRequirementActive: protectedProcedure
    .input(z.object({ requirementId: z.number(), isActive: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [row] = await db
        .select({ id: businessOfferingRequirements.id, offeringId: businessOfferingRequirements.businessServiceOfferingId })
        .from(businessOfferingRequirements)
        .where(eq(businessOfferingRequirements.id, input.requirementId))
        .limit(1);
      if (!row) throw new TRPCError({ code: "NOT_FOUND" });

      const [offering] = await db.select({ businessProfileId: businessServiceOfferings.businessProfileId })
        .from(businessServiceOfferings).where(eq(businessServiceOfferings.id, row.offeringId)).limit(1);
      if (!offering) throw new TRPCError({ code: "NOT_FOUND" });

      const [profile] = await db.select({ id: businessProfiles.id }).from(businessProfiles)
        .where(and(eq(businessProfiles.id, offering.businessProfileId), eq(businessProfiles.claimedByUserId, ctx.user.id))).limit(1);
      if (!profile) throw new TRPCError({ code: "FORBIDDEN" });

      await db.update(businessOfferingRequirements)
        .set({ isActive: input.isActive, updatedAt: new Date() })
        .where(eq(businessOfferingRequirements.id, input.requirementId));

      return { success: true };
    }),

  listMyOfferingRequirements: protectedProcedure
    .input(z.object({ offeringId: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return [];

      const [offering] = await db.select({ businessProfileId: businessServiceOfferings.businessProfileId })
        .from(businessServiceOfferings).where(eq(businessServiceOfferings.id, input.offeringId)).limit(1);
      if (!offering) return [];

      const [profile] = await db.select({ id: businessProfiles.id }).from(businessProfiles)
        .where(and(eq(businessProfiles.id, offering.businessProfileId), eq(businessProfiles.claimedByUserId, ctx.user.id))).limit(1);
      if (!profile) throw new TRPCError({ code: "FORBIDDEN" });

      return db.select().from(businessOfferingRequirements)
        .where(eq(businessOfferingRequirements.businessServiceOfferingId, input.offeringId))
        .orderBy(desc(businessOfferingRequirements.createdAt));
    }),

  adminListBusinesses: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(businessProfiles).orderBy(businessProfiles.name);
  }),

  adminApproveClaim: adminProcedure
    .input(z.object({ claimId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [claim] = await db
        .select()
        .from(businessClaims)
        .where(eq(businessClaims.id, input.claimId))
        .limit(1);

      if (!claim) throw new TRPCError({ code: "NOT_FOUND" });

      const [profile] = await db.select({
        id: businessProfiles.id, name: businessProfiles.name,
        verificationStatus: businessProfiles.verificationStatus, organizationId: businessProfiles.organizationId,
      }).from(businessProfiles).where(eq(businessProfiles.id, claim.businessProfileId)).limit(1);
      if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "business_profiles record not found" });

      await db.update(businessClaims).set({
        status: "approved",
        reviewedBy: ctx.user.id,
        reviewedAt: new Date()
      }).where(eq(businessClaims.id, input.claimId));

      await db.update(businessProfiles).set({
        claimStatus: "claimed",
        verificationStatus: "verified",
        claimedByUserId: claim.userId
      }).where(eq(businessProfiles.id, claim.businessProfileId));

      // Deferred Work Audit remediation, Phase 3: approving a claim grants
      // real ownership -- it must also grant the canonical membership that
      // ownership implies, not just the legacy claimedByUserId flag.
      // Lazily creates a canonical identity if this row still doesn't have
      // one (same pattern as adminLinkCkmOrganisation), same reasoning:
      // Phase 6's backfill covered rows that existed then, not every row
      // that exists now.
      let organizationId = profile.organizationId;
      if (!organizationId) {
        const [newOrg] = await db.insert(organizations).values({
          canonicalName: profile.name, orgType: "business", verificationStatus: profile.verificationStatus,
        }).returning({ id: organizations.id });
        organizationId = newOrg!.id;
        await db.update(businessProfiles).set({ organizationId }).where(eq(businessProfiles.id, profile.id));
      }

      const [existingMembership] = await db.select({ id: organizationMemberships.id })
        .from(organizationMemberships)
        .where(and(eq(organizationMemberships.organizationId, organizationId), eq(organizationMemberships.userId, claim.userId)))
        .limit(1);
      if (existingMembership) {
        await db.update(organizationMemberships)
          .set({ role: "owner", status: "active", revokedBy: null, revokedAt: null, updatedAt: new Date() })
          .where(eq(organizationMemberships.id, existingMembership.id));
      } else {
        await db.insert(organizationMemberships).values({
          organizationId, userId: claim.userId, role: "owner", status: "active", scopeType: "organization",
        });
      }

      return { success: true };
    }),

  adminVerifyBusiness: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(businessProfiles).set({
        verificationStatus: "verified",
        claimStatus: "verified",
        // Approving a self-registered organization (previously
        // isActive=false, pending) is what makes it publicly visible —
        // already-active organizations are unaffected by this no-op set.
        isActive: true,
        updatedAt: new Date()
      } as any).where(eq(businessProfiles.id, input.id));
      return { success: true };
    }),

  // Rejects a self-registered organization submission. The row is kept
  // (never deleted) for audit purposes, marked rejected and left inactive
  // — distinct from adminModerateFeedback's "rejected" (that moderates a
  // citizen's feedback text; this moderates an organization's own
  // registration submission).
  adminRejectOrganization: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(businessProfiles).set({
        claimStatus: "rejected",
        isActive: false,
        updatedAt: new Date(),
      } as any).where(eq(businessProfiles.id, input.id));
      return { success: true };
    }),

  adminModerateFeedback: adminProcedure
    .input(z.object({ id: z.number(), action: z.enum(['approved', 'rejected']) }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.update(businessFeedback).set({ moderationStatus: input.action }).where(eq(businessFeedback.id, input.id));
      await db.insert(businessModerationEvents).values({
        feedbackId: input.id,
        moderatorId: ctx.user.id,
        action: input.action === 'approved' ? 'approved' : 'rejected'
      } as any);
      return { success: true };
    }),

  adminListClaims: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(businessClaims).orderBy(desc(businessClaims.createdAt));
  }),

  adminListFeedback: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(businessFeedback).orderBy(desc(businessFeedback.submittedAt));
  }),

  getEcosystemAnalytics: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Organization intelligence is temporarily unavailable" });
    }
    let allProfiles: any[];
    try {
      allProfiles = await db.select().from(businessProfiles);
    } catch (err) {
      console.warn("[getEcosystemAnalytics] canonical DB query failed:", err);
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Organization intelligence is temporarily unavailable" });
    }

    const verifiedProfiles = allProfiles.filter(p => p.verificationStatus === "verified");

    // Compute category counts
    const categoryCounts: Record<string, number> = {};
    const countyCounts: Record<string, number> = {};
    const orgTypeCounts: Record<string, number> = {};

    allProfiles.forEach(p => {
      if (p.category) {
        categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
      }
      if (p.county) {
        countyCounts[p.county] = (countyCounts[p.county] || 0) + 1;
      }
      const type = (p as any).organizationType || p.ownership || "Private";
      orgTypeCounts[type] = (orgTypeCounts[type] || 0) + 1;
    });

    // Top trusted entities
    const topTrusted = [...allProfiles]
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 6);

    return {
      totalOrganizations: allProfiles.length,
      totalVerified: verifiedProfiles.length,
      averageRating: allProfiles.length > 0 
        ? Math.round((allProfiles.reduce((acc, p) => acc + (p.rating || 0), 0) / allProfiles.length) * 10) / 10 
        : 0,
      digitalMaturityBenchmark: null,
      avgResolutionRate: null,
      categoryCounts,
      countyCounts,
      orgTypeCounts,
      topTrusted
    };
  }),
});
