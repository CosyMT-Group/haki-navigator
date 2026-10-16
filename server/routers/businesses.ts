import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { businessProfiles, businessClaims, businessServiceOfferings, businessFeedback, businessInquiries, businessResponses, businessModerationEvents, businessAnnouncements, businessFollows, businessLocations, businessDocuments, businessMedia, businessContentProvenance, businessOfferingRequirements, ckmOrganisations, jurisdictions, jurisdictionAdministrativeLevels, organizations, organizationJurisdictionalPresences, organizationMemberships, organizationSectorTaxonomy, organizationSubscriptions, organizationPlans, organizationClassifications, organizationInstitutionTypeLinks, organizationInstitutionTypes, organizationNames, analyticsEvents, users } from "../../drizzle/schema";
import { eq, ne, and, asc, desc, ilike, or, gte, lte, isNull, isNotNull, inArray, sql, count } from "drizzle-orm";
import { getEffectivePlanSlug } from "../lib/entitlements";
import { TRPCError } from "@trpc/server";
import { calculateBusinessIntelligenceScore } from "../utils/businessIntelligence";
import { normalizeEcosystemKey, getEcosystem } from "../../client/src/lib/ecosystemIntelligence";
import { resolveOicViewTarget, requireOrgAccess } from "../_core/orgAccess";
import { publishCivicNotification } from "../_core/civicNotifications";
import { findLikelyExistingOrganization } from "../lib/organizationDedup";
import { writeOrganizationCanonicalProfile } from "../lib/organizationOrchestration";

// Gate 12 fix — an organization's genuine secondary industries, validated
// against the same real ecosystem-key vocabulary the rest of the platform
// already uses (client/src/lib/ecosystemIntelligence.ts). Never free text.
const SECONDARY_INDUSTRIES_LIMIT = 4;

// business_profiles.socialLinks has existed since migration as a bare json
// column (comment: "{ twitter, linkedin, facebook, instagram, whatsapp }")
// but had zero read or write call sites anywhere in the app -- an org could
// never actually set these through any form. This is the first real write
// path for it, reused by updateMyOrganization below. whatsapp is a phone
// number (click-to-chat), not a URL, so it gets its own validation shape;
// the rest are platform profile URLs.
const SOCIAL_LINKS_SCHEMA = z.object({
  twitter: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
  youtube: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
  linkedin: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
  whatsapp: z.string().trim().min(7, "Enter a valid WhatsApp number").max(20).optional().or(z.literal("")),
  facebook: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
  instagram: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
  tiktok: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
}).partial();

// Gate 13 fix — the real requirement-type vocabulary, matching the
// checklist's own Part K enumeration.
const REQUIREMENT_TYPES = [
  "document", "identity", "qualification", "age", "location",
  "membership", "payment", "approval", "consent", "certification",
  "previous_action", "other",
] as const;

// Organization announcement lifecycle (public board + archive sweep):
// routine content defaults to a 21-day shelf life before the grace period
// starts counting down to archive; dated events/offers can override
// expiresAt explicitly at publish time.
const DEFAULT_ANNOUNCEMENT_LIFESPAN_DAYS = 21;
// Grace period after expiresAt before an announcement leaves the default
// board query -- never deleted, still fetchable with includeArchived:true.
const ANNOUNCEMENT_ARCHIVE_GRACE_DAYS = 7;
// Fallback for the (currently empty-in-production) announcements that
// never got an expiresAt before this column existed.
const ANNOUNCEMENT_NO_EXPIRY_ARCHIVE_DAYS = 28;

// Resolves the business profile an edit-capable procedure should act on.
// Normal path (no targetBusinessProfileId): the caller's own claimed
// profile, exactly as before. Admin path: a real, always-on production
// capability (role check only -- unlike resolveOicViewTarget's
// analytics-only, env-gated "admin-dev-access") so HAKI staff can
// correct/complete content on ANY organization's profile, including
// unclaimed reference/benchmark organizations with no owner at all. Never
// silently falls back to the admin's own profile -- a bad id is a real
// NOT_FOUND, never someone else's data.
async function resolveEditableBusinessProfile(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  user: { id: number; role: string },
  targetBusinessProfileId?: number,
) {
  if (targetBusinessProfileId !== undefined) {
    if (user.role !== "admin") {
      throw new TRPCError({ code: "FORBIDDEN", message: "Only HAKI staff can edit another organization's profile." });
    }
    const [profile] = await db.select().from(businessProfiles).where(eq(businessProfiles.id, targetBusinessProfileId)).limit(1);
    if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "Organization not found." });
    return profile;
  }
  const [profile] = await db.select().from(businessProfiles).where(eq(businessProfiles.claimedByUserId, user.id)).limit(1);
  if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "No organization on file for this account." });
  return profile;
}

function normalizeCountyForMatch(county: string | null | undefined): string | null {
  if (!county) return null;
  return county.trim().toLowerCase().replace(/\s*county$/i, "").replace(/-/g, " ");
}

// Idempotent, time-based, no cron service required: called at the top of
// listAnnouncementBoard so archiving self-heals on read instead of needing
// a scheduled job. Safe to call on every request -- it's a single indexed
// UPDATE that only ever touches rows crossing the threshold for the first
// time (archivedAt IS NULL guards re-touching already-archived rows).
async function sweepAnnouncementArchiving(db: any) {
  try {
    await db.execute(sql`
      UPDATE business_announcements SET "archivedAt" = now()
      WHERE "archivedAt" IS NULL
        AND "expiresAt" IS NOT NULL
        AND "expiresAt" < now() - ${`${ANNOUNCEMENT_ARCHIVE_GRACE_DAYS} days`}::interval
    `);
    await db.execute(sql`
      UPDATE business_announcements SET "archivedAt" = now()
      WHERE "archivedAt" IS NULL
        AND "expiresAt" IS NULL
        AND "publishedAt" < now() - ${`${ANNOUNCEMENT_NO_EXPIRY_ARCHIVE_DAYS} days`}::interval
    `);
  } catch (err) {
    console.warn("[sweepAnnouncementArchiving] failed:", (err as Error).message);
  }
}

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
      // Organization Intelligence taxonomy fix: a real, distinct dimension
      // from subcategory (domain/specialty) -- the organization's
      // institutional type (e.g. "State Corporation", "Ministry",
      // "Regulatory Authority", "SACCO"). Previously not filterable at all
      // because it didn't exist as its own column; the two were
      // concatenated into one subcategory string a plain equality filter
      // could never cleanly select on.
      institutionType: z.string().optional(),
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
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Organization directory is temporarily unavailable" });
      try {
        // Forensic finding (production-fit investigation): this procedure
        // used to query business_profiles exclusively, with zero reference
        // to the canonical `organizations` table (Foundational Remediation
        // Phase 5). business_profiles.organizationId is a documented
        // OPTIONAL extension bridge, not a required 1:1 shadow -- migration
        // 0029 only enforces "at most one profile per organization," never
        // "every organization must have one." Confirmed live: 31
        // orgType='business' organizations exist in `organizations` with no
        // business_profiles row at all (a real, unexplained gap from the
        // population batch, not an intentional design), and were therefore
        // completely invisible to the Directory no matter what any WHERE
        // clause did -- there was no JOIN dropping them, the base table
        // itself never included them.
        //
        // Fix: LEFT JOIN from the canonical organizations table so a
        // business-type organization is visible whether or not it has
        // published a full profile yet. Every row currently returned by the
        // old business_profiles-only query is still returned unchanged
        // (matched via businessProfiles.id IS NOT NULL, regardless of the
        // parent organization's orgType -- some profiles belong to
        // 'institution'/'government'-typed organizations and must keep
        // showing exactly as before). The only rows newly added are real
        // orgType='business' organizations with no profile row.
        const conditions: any[] = [
          or(eq(organizations.orgType, "business"), isNotNull(businessProfiles.id)),
          // Self-registered organizations awaiting admin approval
          // (isActive=false) never appear in public search, unlike
          // verificationStatus above (which is opt-in and only affects
          // already-legitimate, already-public listings). A profile-less
          // organization has no isActive flag to fail this check against --
          // it must not be excluded by a condition that doesn't apply to it.
          or(isNull(businessProfiles.id), eq(businessProfiles.isActive, true)),
        ];

          if (input.query) {
            // Real, high-impact bug found live: this used Postgres's `like`
            // (case-SENSITIVE), so a search for "kcb" returned zero results
            // for "KCB Bank Kenya" while "KCB" found it correctly -- the
            // overwhelming common case of someone typing a lowercase search
            // term returned nothing for almost every real organization.
            // `ilike` is the case-insensitive equivalent; same wildcard
            // pattern, same every other condition, unchanged.
            const q = `%${input.query}%`;
            conditions.push(
              or(
                ilike(businessProfiles.name, q),
                ilike(businessProfiles.tradingName, q),
                ilike(businessProfiles.description, q),
                ilike(businessProfiles.category, q),
                ilike(businessProfiles.industry, q),
                ilike(businessProfiles.subcategory, q),
                ilike(organizations.canonicalName, q)
              )
            );
          }

          // When ecosystemKey is given, primary-category matching is done
          // post-fetch below (alongside secondary-industry matching) instead
          // of here, so organizations whose primary category differs from
          // input.category but who carry ecosystemKey as a secondary
          // industry are not excluded by a strict SQL equality check.
          //
          // input.category is now a taxonomy label (e.g. "Technology &
          // Digital") that can legitimately differ from the raw free-text
          // business_profiles.category values seeded before the sector
          // consolidation (e.g. "Technology") -- a plain equality check here
          // silently returned zero rows for every relabeled sector even
          // though the organizations were correctly classified via
          // sectorTaxonomyId (real "IT shows 0 orgs" bug). Resolve the label
          // to its taxonomy node plus every descendant, and match on
          // sectorTaxonomyId OR the legacy raw string, so both
          // already-classified and not-yet-classified rows stay visible.
          if (!input.ecosystemKey && input.category && input.category !== "All") {
            const descendants = await db.execute(sql`
              WITH RECURSIVE d AS (
                SELECT id, slug FROM organization_sector_taxonomy WHERE label = ${input.category}
                UNION ALL
                SELECT t2.id, t2.slug FROM organization_sector_taxonomy t2 JOIN d ON t2."parentSlug" = d.slug
              )
              SELECT id FROM d;
            `);
            const taxonomyIds = ((descendants.rows ?? descendants) as Array<{ id: number }>).map(r => r.id);
            conditions.push(
              taxonomyIds.length > 0
                ? or(eq(businessProfiles.category, input.category), inArray(businessProfiles.sectorTaxonomyId, taxonomyIds))
                : eq(businessProfiles.category, input.category)
            );
          }

          if (input.subcategory && input.subcategory !== "All") {
            // Same class of bug as category above: the Subcategory dropdown
            // is sourced from real organization_sector_taxonomy child
            // labels, which were never written back to the raw
            // business_profiles.subcategory text column -- a plain equality
            // check here always returned zero rows for any real taxonomy
            // subcategory. Resolve to the node (+ descendants) and OR
            // against the legacy raw string.
            const descendants = await db.execute(sql`
              WITH RECURSIVE d AS (
                SELECT id, slug FROM organization_sector_taxonomy WHERE label = ${input.subcategory}
                UNION ALL
                SELECT t2.id, t2.slug FROM organization_sector_taxonomy t2 JOIN d ON t2."parentSlug" = d.slug
              )
              SELECT id FROM d;
            `);
            const taxonomyIds = ((descendants.rows ?? descendants) as Array<{ id: number }>).map(r => r.id);
            conditions.push(
              taxonomyIds.length > 0
                ? or(eq(businessProfiles.subcategory, input.subcategory), inArray(businessProfiles.sectorTaxonomyId, taxonomyIds))
                : eq(businessProfiles.subcategory, input.subcategory)
            );
          }

          if (input.institutionType && input.institutionType !== "All") {
            conditions.push(eq(businessProfiles.institutionType, input.institutionType));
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

        // FULL JOIN, not LEFT JOIN: production has business_profiles 100%
        // linked to organizations (confirmed live), but organizationId is
        // nullable by design and at least one write path (and this file's
        // own test fixtures) can create a business_profiles row without
        // one. A LEFT JOIN FROM organizations would make any such orphaned
        // profile permanently unreachable -- trading one invisibility bug
        // for its mirror image. FULL JOIN guarantees both directions stay
        // visible: a business_profiles row with no organizations match,
        // and an organizations row with no business_profiles match.
        const joined = await db
          .select()
          .from(organizations)
          .fullJoin(businessProfiles, eq(businessProfiles.organizationId, organizations.id))
          .where(whereClause)
          .limit(input.limit)
          .offset((input.page - 1) * input.limit)
          // Postgres defaults DESC to NULLS FIRST -- a profile-less
          // organization's entirely-null businessProfiles.rating would
          // otherwise sort ahead of every real profile (even one with the
          // default rating of 0), pushing legitimately fuller listings out
          // of limited/paginated result windows. Profiled organizations
          // always rank first; profile-less ones fill in after, still real
          // and still discoverable, never crowding out complete listings.
          .orderBy(asc(isNull(businessProfiles.id)), desc(businessProfiles.rating), businessProfiles.name, organizations.canonicalName);

        // Flatten the join back to the flat business_profiles-shaped object
        // every existing caller already expects -- additive fields only
        // (organizationId, hasProfile), nothing removed, so this stays a
        // backward-compatible response shape. A profile-less organization
        // gets its real canonicalName as `name` and a null `slug` (there is
        // no business_profiles.slug to route a profile page to yet) rather
        // than being silently dropped or given a fabricated one. With a
        // FULL JOIN, `org` itself can also be null (an orphaned profile
        // with no organizations match) -- guarded with optional chaining,
        // never a hard `org.id` access.
        let results = joined.map(({ organizations: org, business_profiles: bp }) => ({
          ...(bp ?? {}),
          id: bp?.id ?? null,
          organizationId: org?.id ?? bp?.organizationId ?? null,
          hasProfile: bp !== null,
          name: bp?.name ?? org?.canonicalName ?? "Unnamed organization",
          slug: bp?.slug ?? null,
          category: bp?.category ?? null,
          verificationStatus: bp?.verificationStatus ?? org?.verificationStatus ?? "unverified",
        }));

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

        // Real demand-signal capture (OIC Market & Customer Intelligence,
        // Section 2): every genuine directory search that carries a category,
        // subcategory, industry, county, or free-text query is the platform's
        // only real evidence of what people are looking for. Logged into the
        // existing generic analytics_events table (same one analytics.ts's
        // trackEvent/adminGetSearchTrends already reads, eventType="search",
        // same metadata->>'query' convention) rather than a new table -- no
        // parallel event-capture system. Best-effort and never blocking: a
        // logging failure must not turn a successful directory search into an
        // error, so this never touches the outer try/catch's error path.
        const hasDemandSignal = !!(input.query || input.category || input.subcategory || input.industry || input.county);
        if (hasDemandSignal) {
          db.insert(analyticsEvents).values({
            userId: ctx.user?.id ?? null,
            eventType: "search",
            entityType: "business_directory",
            metadata: {
              query: input.query ?? null,
              category: input.category ?? null,
              subcategory: input.subcategory ?? null,
              industry: input.industry ?? null,
              county: input.county ?? null,
              town: input.town ?? null,
              resultCount: results.length,
            },
          }).catch((err: Error) => {
            console.warn("[searchBusinesses] demand-signal logging failed:", err.message);
          });
        }

        return results.map(b => ({ ...b, intelligenceScore: b.hasProfile ? calculateBusinessIntelligenceScore(b) : null }));
      } catch (err) {
        console.warn("[searchBusinesses] canonical DB query failed:", err);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Organization directory is temporarily unavailable" });
      }
    }),

  // Home page's video-ad strip (TopStrip.tsx): real published video ads
  // across ALL organizations, not one hardcoded clip. Same real
  // published+verified gate BusinessProfile.tsx's own "Events & ads" media
  // query already uses (business_media.isPublished / verificationStatus) --
  // this is the exact same real data, just aggregated platform-wide instead
  // of scoped to one org. An org's own uploaded ad showing up here, for
  // free, the moment it's published and verified, is real incentive to
  // publish one -- ties directly into Organization Pricing, not a
  // fabricated "featured advertiser" list.
  listHomeVideoAds: publicProcedure
    .input(z.object({ limit: z.number().min(1).max(20).default(10) }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const rows = await db
        .select({
          id: businessMedia.id,
          title: businessMedia.title,
          mediaUrl: businessMedia.mediaUrl,
          actionUrl: businessMedia.actionUrl,
          businessProfileId: businessMedia.businessProfileId,
          businessName: businessProfiles.tradingName,
          businessNameFallback: businessProfiles.name,
          businessSlug: businessProfiles.slug,
          businessLogoUrl: businessProfiles.logoUrl,
          businessIndustry: businessProfiles.industry,
          businessCategory: businessProfiles.category,
          businessVerificationStatus: businessProfiles.verificationStatus,
          publishedAt: businessMedia.publishedAt,
        })
        .from(businessMedia)
        .innerJoin(businessProfiles, eq(businessProfiles.id, businessMedia.businessProfileId))
        .where(and(
          eq(businessMedia.mediaType, "video"),
          eq(businessMedia.isPublished, true),
          eq(businessMedia.verificationStatus, "verified"),
          // Haki Navigator Technologies Ltd's own listing is a real,
          // verified directory entry (its "Events & ads" tab shows this
          // same clip), but the home page's TopStrip already pins Haki's
          // intro as a dedicated, always-first slot -- this query feeds
          // the OTHER real-organization ads rotating after it. Without
          // this exclusion, Haki's own clip would show twice: once as
          // that pinned slot, once again rotating in from here.
          ne(businessProfiles.slug, "haki-navigator-technologies-ltd-muuzza1u"),
        ))
        .orderBy(desc(businessMedia.publishedAt))
        .limit(input?.limit ?? 10);

      return rows.map((r) => ({
        id: r.id,
        title: r.title,
        mediaUrl: r.mediaUrl,
        // Real bug found live: this used to fall through to the row's own
        // `businessMedia.actionUrl` when set, which exists for a different
        // purpose (a general call-to-action link an org can set on its own
        // media, sometimes their own external site) -- not what this
        // endpoint promises. The home video card's button is explicitly
        // labeled "View profile", so its destination must always be this
        // org's real internal directory page. One real org ad (LIFCOT) had
        // an external actionUrl (https://www.life-first.in/solutions) --
        // wouter's client-side router tried `history.pushState` with that
        // cross-origin URL, which the browser's same-origin policy
        // silently rejects (a SecurityError in the console, nothing shown
        // to the user), so "View profile" did nothing at all, not just
        // slowly. Always route to the internal profile now.
        actionUrl: `/directory/${r.businessSlug}`,
        businessName: r.businessName || r.businessNameFallback,
        businessSlug: r.businessSlug,
        businessLogoUrl: r.businessLogoUrl,
        businessCategory: r.businessIndustry || r.businessCategory,
        isVerified: r.businessVerificationStatus === "verified",
      }));
    }),

  // Companion to searchBusinesses, same filter semantics, no limit/offset --
  // backs real database-side pagination (Directory "Load More") instead of
  // the frontend silently capping at whatever the first page returned with
  // no way to know how many organizations actually exist.
  countBusinesses: publicProcedure
    .input(z.object({
      query: z.string().optional(),
      category: z.string().optional(),
      ecosystemKey: z.string().optional(),
      subcategory: z.string().optional(),
      institutionType: z.string().optional(),
      county: z.string().optional(),
      town: z.string().optional(),
      industry: z.string().optional(),
      verificationStatus: z.string().optional(),
      minRating: z.number().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { total: 0 };
      const conditions: any[] = [
        or(eq(organizations.orgType, "business"), isNotNull(businessProfiles.id)),
        or(isNull(businessProfiles.id), eq(businessProfiles.isActive, true)),
      ];
      if (input.query) {
        // Same case-sensitivity fix as searchBusinesses above (ilike, not
        // like) -- without it, a lowercase query here would report 0 while
        // searchBusinesses's own fix lets the listing show real rows, the
        // exact "count trusts one source, listing trusts another" bug class
        // this comment already names.
        const q = `%${input.query}%`;
        conditions.push(or(
          ilike(businessProfiles.name, q), ilike(businessProfiles.tradingName, q),
          ilike(businessProfiles.description, q), ilike(businessProfiles.category, q),
          ilike(businessProfiles.industry, q), ilike(businessProfiles.subcategory, q),
          ilike(organizations.canonicalName, q),
        ));
      }
      // Same fix as searchBusinesses -- input.category is a taxonomy label,
      // which can differ from the raw business_profiles.category text seeded
      // before the sector consolidation. Without this, countBusinesses could
      // report a different total than searchBusinesses returns rows for the
      // exact same filter (the recurring "count trusts one source, listing
      // trusts another" bug class).
      if (!input.ecosystemKey && input.category && input.category !== "All") {
        const descendants = await db.execute(sql`
          WITH RECURSIVE d AS (
            SELECT id, slug FROM organization_sector_taxonomy WHERE label = ${input.category}
            UNION ALL
            SELECT t2.id, t2.slug FROM organization_sector_taxonomy t2 JOIN d ON t2."parentSlug" = d.slug
          )
          SELECT id FROM d;
        `);
        const taxonomyIds = ((descendants.rows ?? descendants) as Array<{ id: number }>).map(r => r.id);
        conditions.push(
          taxonomyIds.length > 0
            ? or(eq(businessProfiles.category, input.category), inArray(businessProfiles.sectorTaxonomyId, taxonomyIds))
            : eq(businessProfiles.category, input.category)
        );
      }
      if (input.subcategory && input.subcategory !== "All") conditions.push(eq(businessProfiles.subcategory, input.subcategory));
      if (input.institutionType && input.institutionType !== "All") conditions.push(eq(businessProfiles.institutionType, input.institutionType));
      if (input.county && input.county !== "All") conditions.push(eq(businessProfiles.county, input.county));
      if (input.town && input.town !== "All") conditions.push(eq(businessProfiles.town, input.town));
      if (input.industry && input.industry !== "All") conditions.push(eq(businessProfiles.industry, input.industry));
      if (input.verificationStatus === "verified") conditions.push(eq(businessProfiles.verificationStatus, "verified"));
      if (input.minRating && input.minRating > 0) conditions.push(gte(businessProfiles.rating, input.minRating));

      // Note: accessibilityOnly and ecosystemKey are post-fetch filters in
      // searchBusinesses (they need fields not cleanly expressible as a
      // single SQL predicate), so this count is a slight overcount when
      // those two specific filters are active -- documented, not hidden.
      const [row] = await db
        .select({ total: count() })
        .from(organizations)
        .fullJoin(businessProfiles, eq(businessProfiles.organizationId, organizations.id))
        .where(and(...conditions));
      return { total: row?.total ?? 0 };
    }),

  getBusinessProfile: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input, ctx }) => {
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

            // Real bug found live: this was hardcoded to [] with a comment claiming the
            // deployed table was missing moderation columns -- it isn't (moderationStatus/
            // isPrivateToBusinessOnly have been on business_feedback since the very first
            // migration, drizzle/migrations/0000_last_clea.sql, and are already queried
            // elsewhere in this file, e.g. line 826/2867). The submission path
            // (submitFeedback, below) was always real and already live on this page's
            // "Leave feedback" button -- only this read was dead, so every real submission
            // vanished with no way to ever see it again. Same safe filter pattern as the
            // documents/media queries just above: only approved, not-business-private rows.
            reviews = await db.select().from(businessFeedback).where(and(
              eq(businessFeedback.businessProfileId, profile.id),
              eq(businessFeedback.moderationStatus, "approved"),
              eq(businessFeedback.isPrivateToBusinessOnly, false),
            )).orderBy(desc(businessFeedback.submittedAt)).limit(20);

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
                  videoUrl: businessAnnouncements.videoUrl,
                  websiteUrl: businessAnnouncements.websiteUrl,
                  isVerified: businessAnnouncements.isVerified,
                  priority: businessAnnouncements.priority,
                  expiresAt: businessAnnouncements.expiresAt,
                  deliveryCount: businessAnnouncements.deliveryCount,
                  viewsCount: businessAnnouncements.viewsCount,
                  publishedAt: businessAnnouncements.publishedAt,
                })
                .from(businessAnnouncements)
                .where(and(eq(businessAnnouncements.businessProfileId, profile.id), isNull(businessAnnouncements.archivedAt)))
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

      // Real activity signal (OIC Executive Command Center / Market &
      // Customer Intelligence): every genuine profile load is evidence this
      // organization was actually viewed. Same analytics_events table and
      // fire-and-forget philosophy as searchBusinesses' demand-signal
      // capture above -- best-effort, never blocking, never turns a
      // successful profile load into an error.
      db.insert(analyticsEvents).values({
        userId: ctx.user?.id ?? null,
        eventType: "business_viewed",
        entityType: "business_profile",
        entityId: profile.id,
        metadata: { slug: profile.slug },
      }).catch((err: Error) => {
        console.warn("[getBusinessProfile] view logging failed:", err.message);
      });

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
      const [{ value: followerCount }] = await db.select({ value: count() })
        .from(businessFollows)
        .where(eq(businessFollows.businessProfileId, profile.id));
      let isFollowing = false;
      if (ctx.user) {
        const [existingFollow] = await db.select({ id: businessFollows.id }).from(businessFollows)
          .where(and(eq(businessFollows.userId, ctx.user.id), eq(businessFollows.businessProfileId, profile.id)))
          .limit(1);
        isFollowing = !!existingFollow;
      }

      const publicProfile = {
        ...profileWithoutJourneyFields,
        ...(Object.keys(publicIntelligenceMetrics).length > 0 ? { intelligenceMetrics: publicIntelligenceMetrics } : {}),
        contactVerification: buildContactVerification(profile),
        intelligenceScore,
        announcements,
        governmentRecord,
        operatingJurisdictions,
        followerCount: Number(followerCount) || 0,
        isFollowing,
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

  // HAKI commercial packages Phase 2 (2026-10-02): fixed to actually fail
  // when the write fails -- this previously returned {success: true} even
  // when the DB insert silently threw (error swallowed in the catch
  // block), telling a citizen their message was sent when it never
  // reached the organization. Also adds a minimal, real spam guard (a
  // single count() query against this same table, no new infrastructure)
  // rather than leaving submission completely unthrottled.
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
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Could not send your enquiry right now -- please try again." });

      const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const [{ recentCount }] = await db.select({ recentCount: count() })
        .from(businessInquiries)
        .where(and(
          eq(businessInquiries.businessProfileId, input.businessProfileId),
          eq(businessInquiries.senderEmail, input.senderEmail),
          gte(businessInquiries.createdAt, since),
        ));
      if (Number(recentCount) >= 5) {
        throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "You've already sent several enquiries to this organization today. Please wait before sending another." });
      }

      try {
        await db.insert(businessInquiries).values({
          ...input,
          status: "unread",
        } as any);
      } catch (err) {
        console.error("[submitInquiry] insert failed:", err);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Could not send your enquiry right now -- please try again." });
      }

      return { success: true, message: "Your enquiry was sent to the organization." };
    }),

  // HAKI commercial packages Phase 2 (2026-10-02): closes the loop on the
  // enquiry flow -- until now an org owner could only passively view a
  // received inquiry (getMyBusinessDashboard), never answer it. Single
  // reply per inquiry (not a thread), matching the document's "organization
  // responds" step without over-building a messaging system.
  respondToInquiry: protectedProcedure
    .input(z.object({ inquiryId: z.number(), response: z.string().min(1, "A response is required").max(4000) }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [viaMembership] = await db
        .select({ organizationId: businessProfiles.organizationId })
        .from(organizationMemberships)
        .innerJoin(businessProfiles, eq(businessProfiles.organizationId, organizationMemberships.organizationId))
        .where(and(eq(organizationMemberships.userId, ctx.user.id), eq(organizationMemberships.status, "active")))
        .limit(1);
      const profile = viaMembership ?? (await db
        .select({ organizationId: businessProfiles.organizationId })
        .from(businessProfiles)
        .where(eq(businessProfiles.claimedByUserId, ctx.user.id))
        .limit(1))[0];

      if (!profile?.organizationId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "You don't manage an organization on HAKI yet." });
      }

      const [myProfile] = await db.select({ id: businessProfiles.id }).from(businessProfiles)
        .where(eq(businessProfiles.organizationId, profile.organizationId)).limit(1);

      const [inquiry] = await db.select({ businessProfileId: businessInquiries.businessProfileId })
        .from(businessInquiries).where(eq(businessInquiries.id, input.inquiryId)).limit(1);
      if (!inquiry) throw new TRPCError({ code: "NOT_FOUND" });
      if (!myProfile || inquiry.businessProfileId !== myProfile.id) {
        throw new TRPCError({ code: "FORBIDDEN", message: "This enquiry was not sent to your organization." });
      }

      const [updated] = await db.update(businessInquiries).set({
        response: input.response,
        respondedAt: new Date(),
        respondedByUserId: ctx.user.id,
        status: "responded",
      }).where(eq(businessInquiries.id, input.inquiryId)).returning();

      return { success: true, inquiry: updated };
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
      acronym: z.string().trim().max(32).optional(),
      // The deepest node the registrant selected in the real, cascading
      // taxonomy picker (any depth -- Sector, or Sector->Industry, or
      // deeper, however far that sector's real structure actually goes).
      // Replaces the old flat category/subcategory string pair -- a single
      // real taxonomy slug is unambiguous, where two free-text label
      // strings could drift from the actual tree.
      taxonomyNodeSlug: z.string().trim().max(160).optional(),
      institutionType: z.string().trim().max(128).optional(),
      industry: z.string().trim().max(128).optional(),
      registrationNumber: z.string().trim().max(128).optional(),
      contactPersonName: z.string().trim().min(2, "A contact person's name is required").max(255),
      contactEmail: z.string().trim().email("Enter a valid contact email"),
      contactPhone: z.string().trim().min(7, "Enter a valid contact phone number").max(20),
      area: z.string().trim().min(2, "Area/locality is required").max(128),
      // A real county code (KE-0xx) from the live 47-county registry, not
      // free text -- resolves to a real organization_locations.
      // administrativeAreaId rather than an unlinked string.
      countyCode: z.string().trim().max(16).optional(),
      town: z.string().trim().max(128).optional(),
      physicalAddress: z.string().trim().max(2000).optional(),
      description: z.string().trim().max(2000).optional(),
      websiteUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
      logoUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
      nseListed: z.boolean().optional(),
      brsRegistered: z.boolean().optional(),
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

      // Root-cause fix for organization duplication: this used to check
      // only per-user ownership above, so nothing stopped a second,
      // unrelated registration of an organization that already exists
      // elsewhere on the canonical spine (as a business, a government/CKM
      // record, or an institution) -- see server/lib/organizationDedup.ts.
      // findLikelyExistingOrganization checks the canonical organization_names
      // registry (every org's primary name AND every alias/acronym/former
      // name on record), not just a single profile table's own name column.
      const likelyDuplicate = await findLikelyExistingOrganization(db, {
        name: input.name,
        websiteUrl: input.websiteUrl,
        registrationNumber: input.registrationNumber,
      });
      if (likelyDuplicate) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "An organization matching this name/website already exists on HAKI. Contact support if you believe this is an error.",
        });
      }

      const slugBase = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-+|-+$)/g, "") || "organization";
      const slug = `${slugBase}-${Date.now().toString(36)}`;

      // Organization Input Form -> Canonical Database Orchestration: one
      // submission coordinates writes to every canonical structure this
      // organization needs (identity, profile, classification, location,
      // contacts, institution type, initial verification/provenance) inside
      // ONE transaction -- a failure partway through rolls back the whole
      // submission rather than leaving a canonical organization row with no
      // profile, or a profile with no classification, half-created.
      const { created, writeResult } = await db.transaction(async (tx: any) => {
        const [newOrg] = await tx.insert(organizations).values({
          canonicalName: input.name, orgType: "business", verificationStatus: "unverified",
        }).returning({ id: organizations.id });

        // Legacy category/subcategory text + the old 2-slot FK pair stay
        // populated for backward compatibility with existing consumers that
        // still read them directly -- derived from the real taxonomy path
        // being resolved below, never entered as independent free text.
        let legacyCategory = "Other";
        let legacySubcategory: string | null = null;
        let sectorCategoryId: number | null = null;
        let sectorSubcategoryId: number | null = null;
        let sectorTaxonomyId: number | null = null;
        if (input.taxonomyNodeSlug) {
          const [deepestNode] = await tx.select({ id: organizationSectorTaxonomy.id })
            .from(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, input.taxonomyNodeSlug)).limit(1);
          sectorTaxonomyId = deepestNode?.id ?? null;
        }

        const [createdRow] = await tx.insert(businessProfiles).values({
          name: input.name,
          slug,
          category: legacyCategory, // corrected below once the real path resolves
          subcategory: legacySubcategory,
          industry: input.industry || null,
          registrationNumber: input.registrationNumber || null,
          contactPersonName: input.contactPersonName,
          contactEmail: input.contactEmail,
          contactPhone: input.contactPhone,
          area: input.area,
          county: null, // resolved below from countyCode via the real registry
          town: input.town || null,
          physicalAddress: input.physicalAddress || null,
          description: input.description || null,
          websiteUrl: input.websiteUrl || null,
          logoUrl: input.logoUrl || null,
          nseListed: input.nseListed ?? false,
          brsRegistered: input.brsRegistered ?? false,
          institutionType: input.institutionType || null,
          sectorCategoryId, sectorSubcategoryId, sectorTaxonomyId,
          claimedByUserId: ctx.user.id,
          claimStatus: "pending",
          verificationStatus: "unverified",
          isActive: false,
          organizationId: newOrg!.id,
        } as any).returning();

        await tx.insert(organizationMemberships).values({
          organizationId: newOrg!.id, userId: ctx.user.id, role: "owner", status: "active", scopeType: "organization",
        });

        const result = await writeOrganizationCanonicalProfile(tx, {
          organizationId: newOrg!.id,
          name: input.name,
          acronym: input.acronym,
          taxonomyNodeSlug: input.taxonomyNodeSlug,
          institutionTypeLabel: input.institutionType,
          countyCode: input.countyCode,
          town: input.town,
          area: input.area,
          physicalAddress: input.physicalAddress,
          contactEmail: input.contactEmail,
          contactPhone: input.contactPhone,
          websiteUrl: input.websiteUrl,
        }, { isCreate: true });

        // Sync the legacy category/subcategory text + 2-slot FK pair on
        // business_profiles and the free-text county to what the real
        // taxonomy/location resolution above actually found, so every
        // existing consumer still reading those columns directly sees
        // values that agree with the new canonical records, not "Other"/null.
        if (result.classification || result.location) {
          const path = result.classification?.path ?? [];
          await tx.update(businessProfiles).set({
            category: result.classification?.sectorLabel ?? legacyCategory,
            subcategory: result.classification?.subcategoryLabel ?? null,
            sectorCategoryId: path[0]?.id ?? null,
            sectorSubcategoryId: path[1]?.id ?? null,
            county: result.location?.countyName ?? null,
          }).where(eq(businessProfiles.id, createdRow.id));
        }

        return { created: createdRow, writeResult: result };
      });

      return {
        success: true,
        id: created.id,
        slug: created.slug,
        organizationId: created.organizationId,
        // Reflects exactly what the transaction actually populated -- never
        // claims a section was created if the backend didn't persist it.
        summary: {
          name: input.name,
          classificationPath: writeResult.classification?.path.map((p) => p.label) ?? [],
          county: writeResult.location?.countyName ?? null,
          contactsLinked: writeResult.contactsLinked,
          institutionType: writeResult.institutionTypeLinked,
          verificationStatus: "unverified" as const,
        },
      };
    }),

  // Admin-only bootstrap for a real gap: an `organizations` row that was
  // seeded some other way (government/CKM/institution import, or just
  // `organizations` + `organization_names` with no profile) has no path
  // today to BECOME a claimable business profile -- registerOrganization
  // always creates a brand-new `organizations` row (and would correctly
  // reject this as a duplicate via findLikelyExistingOrganization if
  // pointed at a name that already exists), and submitClaimRequest can
  // only claim a `business_profiles` row that already exists. This
  // mutation creates that missing `business_profiles` row FOR an existing
  // organizationId -- never a new organizations row -- so the normal
  // submitClaimRequest -> adminApproveClaim flow can then run unmodified.
  // Shares the same canonical write path (writeOrganizationCanonicalProfile)
  // as registerOrganization/updateMyOrganization rather than a third,
  // competing set of business rules.
  adminAttachBusinessProfile: adminProcedure
    .input(z.object({
      organizationId: z.number().int(),
      acronym: z.string().trim().max(32).optional(),
      taxonomyNodeSlug: z.string().trim().max(160).optional(),
      institutionType: z.string().trim().max(128).optional(),
      industry: z.string().trim().max(128).optional(),
      registrationNumber: z.string().trim().max(128).optional(),
      contactEmail: z.string().trim().email("Enter a valid contact email"),
      contactPhone: z.string().trim().min(7, "Enter a valid contact phone number").max(20),
      area: z.string().trim().min(2, "Area/locality is required").max(128),
      countyCode: z.string().trim().max(16).optional(),
      town: z.string().trim().max(128).optional(),
      physicalAddress: z.string().trim().max(2000).optional(),
      description: z.string().trim().max(2000).optional(),
      websiteUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
      logoUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [org] = await db.select({ id: organizations.id, canonicalName: organizations.canonicalName })
        .from(organizations).where(eq(organizations.id, input.organizationId)).limit(1);
      if (!org) throw new TRPCError({ code: "NOT_FOUND", message: "Organization not found." });

      const [existingProfile] = await db.select({ id: businessProfiles.id })
        .from(businessProfiles).where(eq(businessProfiles.organizationId, input.organizationId)).limit(1);
      if (existingProfile) {
        throw new TRPCError({ code: "CONFLICT", message: "This organization already has a business profile." });
      }

      const slugBase = org.canonicalName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-+|-+$)/g, "") || "organization";
      const slug = `${slugBase}-${Date.now().toString(36)}`;

      const { created, writeResult } = await db.transaction(async (tx: any) => {
        const [createdRow] = await tx.insert(businessProfiles).values({
          name: org.canonicalName,
          slug,
          category: "Other", // corrected below once the real taxonomy path resolves
          subcategory: null,
          industry: input.industry || null,
          registrationNumber: input.registrationNumber || null,
          contactEmail: input.contactEmail,
          contactPhone: input.contactPhone,
          area: input.area,
          county: null, // resolved below from countyCode via the real registry
          town: input.town || null,
          physicalAddress: input.physicalAddress || null,
          description: input.description || null,
          websiteUrl: input.websiteUrl || null,
          logoUrl: input.logoUrl || null,
          institutionType: input.institutionType || null,
          claimStatus: "unclaimed",
          verificationStatus: "unverified",
          isActive: true,
          organizationId: org.id,
        } as any).returning();

        const result = await writeOrganizationCanonicalProfile(tx, {
          organizationId: org.id,
          name: org.canonicalName,
          acronym: input.acronym,
          taxonomyNodeSlug: input.taxonomyNodeSlug,
          institutionTypeLabel: input.institutionType,
          countyCode: input.countyCode,
          town: input.town,
          area: input.area,
          physicalAddress: input.physicalAddress,
          contactEmail: input.contactEmail,
          contactPhone: input.contactPhone,
          websiteUrl: input.websiteUrl,
        }, { isCreate: true });

        if (result.classification || result.location) {
          const path = result.classification?.path ?? [];
          await tx.update(businessProfiles).set({
            category: result.classification?.sectorLabel ?? "Other",
            subcategory: result.classification?.subcategoryLabel ?? null,
            sectorCategoryId: path[0]?.id ?? null,
            sectorSubcategoryId: path[1]?.id ?? null,
            county: result.location?.countyName ?? null,
          }).where(eq(businessProfiles.id, createdRow.id));
        }

        return { created: createdRow, writeResult: result };
      });

      return {
        success: true,
        id: created.id,
        slug: created.slug,
        organizationId: created.organizationId,
        summary: {
          name: org.canonicalName,
          classificationPath: writeResult.classification?.path.map((p) => p.label) ?? [],
          county: writeResult.location?.countyName ?? null,
        },
      };
    }),

  // Organization Input Form -> Canonical Database Orchestration: the Edit
  // counterpart to registerOrganization, sharing the exact same canonical
  // mapping via writeOrganizationCanonicalProfile rather than a second,
  // competing set of business rules. Updates the caller's own already-
  // claimed business profile's classification/location/contacts/institution
  // type in place -- never creates a second canonical organization for an
  // edit.
  updateMyOrganization: protectedProcedure
    .input(z.object({
      acronym: z.string().trim().max(32).optional(),
      taxonomyNodeSlug: z.string().trim().max(160).optional(),
      institutionType: z.string().trim().max(128).optional(),
      industry: z.string().trim().max(128).optional(),
      registrationNumber: z.string().trim().max(128).optional(),
      contactEmail: z.string().trim().email("Enter a valid contact email").optional(),
      contactPhone: z.string().trim().min(7, "Enter a valid contact phone number").max(20).optional(),
      area: z.string().trim().max(128).optional(),
      countyCode: z.string().trim().max(16).optional(),
      town: z.string().trim().max(128).optional(),
      physicalAddress: z.string().trim().max(2000).optional(),
      description: z.string().trim().max(2000).optional(),
      websiteUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
      socialLinks: SOCIAL_LINKS_SCHEMA.optional(),
      logoUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
      primaryColor: z.string().trim().regex(/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i, "Enter a hex color").optional().or(z.literal("")),
      secondaryColor: z.string().trim().regex(/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i, "Enter a hex color").optional().or(z.literal("")),
      accentColor: z.string().trim().regex(/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i, "Enter a hex color").optional().or(z.literal("")),
      // Admin-only: edit a DIFFERENT organization's profile (e.g. an
      // unclaimed reference organization with no owner to log in as).
      // Rejected for non-admins by resolveEditableBusinessProfile.
      targetBusinessProfileId: z.number().int().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const profile = await resolveEditableBusinessProfile(db, ctx.user, input.targetBusinessProfileId);
      if (!profile.organizationId) {
        throw new TRPCError({ code: "NOT_FOUND", message: "This organization has no canonical record to update." });
      }

      const writeResult = await db.transaction(async (tx: any) => {
        const result = await writeOrganizationCanonicalProfile(tx, {
          organizationId: profile.organizationId!,
          name: profile.name,
          acronym: input.acronym,
          taxonomyNodeSlug: input.taxonomyNodeSlug,
          institutionTypeLabel: input.institutionType,
          countyCode: input.countyCode,
          town: input.town,
          area: input.area,
          physicalAddress: input.physicalAddress,
          contactEmail: input.contactEmail,
          contactPhone: input.contactPhone,
          websiteUrl: input.websiteUrl,
        }, { isCreate: false });

        const updates: Record<string, unknown> = { updatedAt: new Date() };
        if (input.industry !== undefined) updates.industry = input.industry || null;
        if (input.registrationNumber !== undefined) updates.registrationNumber = input.registrationNumber || null;
        if (input.description !== undefined) updates.description = input.description || null;
        if (input.websiteUrl !== undefined) updates.websiteUrl = input.websiteUrl || null;
        if (input.institutionType !== undefined) updates.institutionType = input.institutionType || null;
        if (result.classification) {
          const path = result.classification.path;
          updates.category = result.classification.sectorLabel;
          updates.subcategory = result.classification.subcategoryLabel;
          updates.sectorCategoryId = path[0]?.id ?? null;
          updates.sectorSubcategoryId = path[1]?.id ?? null;
          updates.sectorTaxonomyId = result.classification.taxonomyNodeId;
        }
        if (result.location) updates.county = result.location.countyName;
        if (input.town !== undefined) updates.town = input.town || null;
        if (input.area !== undefined) updates.area = input.area || profile.name;
        if (input.physicalAddress !== undefined) updates.physicalAddress = input.physicalAddress || null;
        if (input.contactEmail !== undefined) updates.contactEmail = input.contactEmail;
        if (input.contactPhone !== undefined) updates.contactPhone = input.contactPhone;
        if (input.socialLinks !== undefined) {
          const cleaned = Object.fromEntries(Object.entries(input.socialLinks).filter(([, v]) => Boolean(v)));
          updates.socialLinks = Object.keys(cleaned).length > 0 ? cleaned : null;
        }
        if (input.logoUrl !== undefined) updates.logoUrl = input.logoUrl || null;
        if (input.primaryColor !== undefined) updates.primaryColor = input.primaryColor || null;
        if (input.secondaryColor !== undefined) updates.secondaryColor = input.secondaryColor || null;
        if (input.accentColor !== undefined) updates.accentColor = input.accentColor || null;

        await tx.update(businessProfiles).set(updates).where(eq(businessProfiles.id, profile.id));
        return result;
      });

      return {
        success: true,
        summary: {
          classificationPath: writeResult.classification?.path.map((p) => p.label) ?? [],
          county: writeResult.location?.countyName ?? null,
          contactsLinked: writeResult.contactsLinked,
          institutionType: writeResult.institutionTypeLinked,
        },
      };
    }),

  // Real gap found live (taxonomy/branches directive, 2026-10-06):
  // business_locations already models exactly what a multi-country
  // organization needs -- locationType (headquarters/branch/regional
  // office/etc.) and a real `country` column, independent of the parent
  // profile's own home jurisdiction (see that column's own schema comment)
  // -- but no mutation anywhere ever wrote a new row into it. An org owner
  // had a real table ready to hold "we also have an office in Kenya" with
  // no form that could put one there. getMyBusinessDashboard already reads
  // this table (`locations`); this is the missing other half.
  addMyBusinessLocation: protectedProcedure
    .input(z.object({
      locationName: z.string().trim().min(1).max(255),
      locationType: z.enum(["Headquarters", "Branch", "Regional Office", "Project Office", "Manufacturing Facility", "Service Centre", "Other"]).default("Branch"),
      country: z.string().trim().min(1).max(128),
      town: z.string().trim().max(128).optional(),
      county: z.string().trim().max(128).optional(),
      address: z.string().trim().max(2000).optional(),
      phone: z.string().trim().max(64).optional(),
      email: z.string().trim().email("Enter a valid email").max(320).optional().or(z.literal("")),
      targetBusinessProfileId: z.number().int().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const profile = await resolveEditableBusinessProfile(db, ctx.user, input.targetBusinessProfileId);

      const [created] = await db.insert(businessLocations).values({
        businessProfileId: profile.id,
        locationName: input.locationName,
        locationType: input.locationType,
        country: input.country,
        town: input.town || null,
        county: input.county || null,
        address: input.address || null,
        phone: input.phone || null,
        email: input.email || null,
        verificationStatus: "unverified",
        isActive: true,
      }).returning();
      return created;
    }),

  updateMyBusinessLocation: protectedProcedure
    .input(z.object({
      locationId: z.number().int(),
      locationName: z.string().trim().min(1).max(255),
      locationType: z.enum(["Headquarters", "Branch", "Regional Office", "Project Office", "Manufacturing Facility", "Service Centre", "Other"]).default("Branch"),
      country: z.string().trim().min(1).max(128),
      town: z.string().trim().max(128).optional(),
      county: z.string().trim().max(128).optional(),
      address: z.string().trim().max(2000).optional(),
      phone: z.string().trim().max(64).optional(),
      email: z.string().trim().email("Enter a valid email").max(320).optional().or(z.literal("")),
      targetBusinessProfileId: z.number().int().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const profile = await resolveEditableBusinessProfile(db, ctx.user, input.targetBusinessProfileId);

      // Same ownership check as deleteMyBusinessLocation -- never trust a
      // client-supplied location id to belong to this profile.
      const [updated] = await db.update(businessLocations)
        .set({
          locationName: input.locationName,
          locationType: input.locationType,
          country: input.country,
          town: input.town || null,
          county: input.county || null,
          address: input.address || null,
          phone: input.phone || null,
          email: input.email || null,
        })
        .where(and(eq(businessLocations.id, input.locationId), eq(businessLocations.businessProfileId, profile.id)))
        .returning();
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Location not found for this organization." });
      return updated;
    }),

  deleteMyBusinessLocation: protectedProcedure
    .input(z.object({ locationId: z.number().int(), targetBusinessProfileId: z.number().int().optional() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const profile = await resolveEditableBusinessProfile(db, ctx.user, input.targetBusinessProfileId);
      // Never trust a client-supplied location id -- confirm it genuinely
      // belongs to the resolved business profile before deleting it.
      const result = await db.delete(businessLocations)
        .where(and(eq(businessLocations.id, input.locationId), eq(businessLocations.businessProfileId, profile.id)))
        .returning({ id: businessLocations.id });
      if (result.length === 0) throw new TRPCError({ code: "NOT_FOUND", message: "Location not found for this organization." });
      return { success: true };
    }),

  // Same gap as addMyBusinessLocation, for business_service_offerings --
  // read everywhere (BusinessProfile.tsx, OIC's offeringLandscape, the
  // Executive Command Center's "no services published" signal) but never
  // writable by the organization that owns them.
  addMyBusinessOffering: protectedProcedure
    .input(z.object({
      offeringType: z.enum(["product", "service"]).default("service"),
      offeringName: z.string().trim().min(1).max(255),
      description: z.string().trim().max(2000).optional(),
      category: z.string().trim().max(128).optional(),
      priceRangeLabel: z.string().trim().max(128).optional(),
      availability: z.string().trim().max(128).optional(),
      imageUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
      targetBusinessProfileId: z.number().int().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const profile = await resolveEditableBusinessProfile(db, ctx.user, input.targetBusinessProfileId);

      const [created] = await db.insert(businessServiceOfferings).values({
        businessProfileId: profile.id,
        offeringType: input.offeringType,
        offeringName: input.offeringName,
        description: input.description || null,
        category: input.category || null,
        priceRangeLabel: input.priceRangeLabel || null,
        availability: input.availability || null,
        imageUrl: input.imageUrl || null,
        isActive: true,
      }).returning();
      return created;
    }),

  updateMyBusinessOffering: protectedProcedure
    .input(z.object({
      offeringId: z.number().int(),
      offeringType: z.enum(["product", "service"]).default("service"),
      offeringName: z.string().trim().min(1).max(255),
      description: z.string().trim().max(2000).optional(),
      category: z.string().trim().max(128).optional(),
      priceRangeLabel: z.string().trim().max(128).optional(),
      availability: z.string().trim().max(128).optional(),
      imageUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
      targetBusinessProfileId: z.number().int().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const profile = await resolveEditableBusinessProfile(db, ctx.user, input.targetBusinessProfileId);

      const [updated] = await db.update(businessServiceOfferings)
        .set({
          offeringType: input.offeringType,
          offeringName: input.offeringName,
          description: input.description || null,
          category: input.category || null,
          priceRangeLabel: input.priceRangeLabel || null,
          availability: input.availability || null,
          imageUrl: input.imageUrl || null,
        })
        .where(and(eq(businessServiceOfferings.id, input.offeringId), eq(businessServiceOfferings.businessProfileId, profile.id)))
        .returning();
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Offering not found for this organization." });
      return updated;
    }),

  deleteMyBusinessOffering: protectedProcedure
    .input(z.object({ offeringId: z.number().int(), targetBusinessProfileId: z.number().int().optional() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const profile = await resolveEditableBusinessProfile(db, ctx.user, input.targetBusinessProfileId);
      const result = await db.delete(businessServiceOfferings)
        .where(and(eq(businessServiceOfferings.id, input.offeringId), eq(businessServiceOfferings.businessProfileId, profile.id)))
        .returning({ id: businessServiceOfferings.id });
      if (result.length === 0) throw new TRPCError({ code: "NOT_FOUND", message: "Offering not found for this organization." });
      return { success: true };
    }),

  // Same real gap as offerings/locations had: business_media (the "Events &
  // ads" tab on the public profile, BusinessProfile.tsx's communicationCard)
  // was read in getBusinessProfile but had no write path anywhere -- real
  // content could only ever get in via direct DB seeding. isPublished=true
  // and verificationStatus="verified" are set directly on insert, the same
  // trust level offerings already get (an authenticated owner editing their
  // own profile's own content, not a claim about someone else) -- not a
  // "pending forever" gate with no real approval flow behind it, which is
  // the exact bug that left business_locations' own verificationStatus
  // column permanently stuck on "unverified" for every row (see
  // addMyBusinessLocation's own history).
  addMyBusinessMedia: protectedProcedure
    .input(z.object({
      mediaType: z.enum(["video", "image", "audio"]).default("video"),
      title: z.string().trim().min(1).max(255),
      caption: z.string().trim().max(2000).optional(),
      mediaUrl: z.string().trim().url("Enter a valid URL, including https://"),
      thumbnailUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
      actionUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
      sourceUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
      isFeatured: z.boolean().default(false),
      targetBusinessProfileId: z.number().int().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const profile = await resolveEditableBusinessProfile(db, ctx.user, input.targetBusinessProfileId);

      const [created] = await db.insert(businessMedia).values({
        businessProfileId: profile.id,
        mediaType: input.mediaType,
        title: input.title,
        caption: input.caption || null,
        mediaUrl: input.mediaUrl,
        thumbnailUrl: input.thumbnailUrl || null,
        actionUrl: input.actionUrl || null,
        sourceUrl: input.sourceUrl || null,
        isFeatured: input.isFeatured,
        isPublished: true,
        verificationStatus: "verified",
        publishedAt: new Date(),
      }).returning();
      return created;
    }),

  updateMyBusinessMedia: protectedProcedure
    .input(z.object({
      mediaId: z.number().int(),
      mediaType: z.enum(["video", "image", "audio"]).default("video"),
      title: z.string().trim().min(1).max(255),
      caption: z.string().trim().max(2000).optional(),
      mediaUrl: z.string().trim().url("Enter a valid URL, including https://"),
      thumbnailUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
      actionUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
      sourceUrl: z.string().trim().url("Enter a valid URL, including https://").optional().or(z.literal("")),
      isFeatured: z.boolean().default(false),
      targetBusinessProfileId: z.number().int().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const profile = await resolveEditableBusinessProfile(db, ctx.user, input.targetBusinessProfileId);

      const [updated] = await db.update(businessMedia)
        .set({
          mediaType: input.mediaType,
          title: input.title,
          caption: input.caption || null,
          mediaUrl: input.mediaUrl,
          thumbnailUrl: input.thumbnailUrl || null,
          actionUrl: input.actionUrl || null,
          sourceUrl: input.sourceUrl || null,
          isFeatured: input.isFeatured,
          updatedAt: new Date(),
        })
        .where(and(eq(businessMedia.id, input.mediaId), eq(businessMedia.businessProfileId, profile.id)))
        .returning();
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Event/ad not found for this organization." });
      return updated;
    }),

  deleteMyBusinessMedia: protectedProcedure
    .input(z.object({ mediaId: z.number().int(), targetBusinessProfileId: z.number().int().optional() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      const profile = await resolveEditableBusinessProfile(db, ctx.user, input.targetBusinessProfileId);
      const result = await db.delete(businessMedia)
        .where(and(eq(businessMedia.id, input.mediaId), eq(businessMedia.businessProfileId, profile.id)))
        .returning({ id: businessMedia.id });
      if (result.length === 0) throw new TRPCError({ code: "NOT_FOUND", message: "Event/ad not found for this organization." });
      return { success: true };
    }),

  getMyBusinessDashboard: protectedProcedure
    .input(z.object({ targetBusinessProfileId: z.number().int().optional() }).optional())
    .query(async ({ ctx, input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    let profile: typeof businessProfiles.$inferSelect | undefined;
    if (input?.targetBusinessProfileId !== undefined) {
      profile = await resolveEditableBusinessProfile(db, ctx.user, input.targetBusinessProfileId);
    } else {
      [profile] = await db
        .select()
        .from(businessProfiles)
        .where(eq(businessProfiles.claimedByUserId, ctx.user.id))
        .limit(1);
    }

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

    // Real gap closed alongside addMyBusinessMedia/updateMyBusinessMedia/
    // deleteMyBusinessMedia below: the owner's own dashboard had no way to
    // see or manage their "Events & ads" entries (business_media), the
    // same read-only-forever gap offerings/locations used to have.
    const media = await db
      .select()
      .from(businessMedia)
      .where(eq(businessMedia.businessProfileId, profile.id))
      .orderBy(desc(businessMedia.createdAt));

    // Edit Organization needs the REAL current classification/location
    // resolved back to a slug/code (not just the legacy free-text/id
    // columns on business_profiles) so TaxonomyCascadeSelect and the real
    // county dropdown can be pre-populated with what's actually on record.
    let taxonomyNodeSlug: string | null = null;
    let countyCode: string | null = null;
    // Same reasoning as taxonomyNodeSlug above: EditOrganization.tsx must
    // pre-fill from the real organization_institution_type_links table, not
    // the legacy business_profiles.institutionType free-text column, which
    // can drift out of sync whenever the real table is corrected directly
    // (e.g. an admin/data-reconciliation fix) without the legacy mirror
    // column being touched -- confirmed live: 299 active organizations had
    // a stale/disagreeing legacy column as of 2026-10-02.
    let institutionTypeLabel: string | null = null;
    // Same reasoning again: business_profiles.acronym is never written by
    // either registerOrganization or updateMyOrganization (both route the
    // real value into organization_names as a nameType="acronym" row) --
    // reading the legacy column here always showed a blank acronym field
    // on the edit form regardless of what was actually on record.
    let acronym: string | null = null;
    if (profile.organizationId) {
      const [classification] = await db.select({ slug: organizationSectorTaxonomy.slug })
        .from(organizationClassifications)
        .innerJoin(organizationSectorTaxonomy, eq(organizationSectorTaxonomy.id, organizationClassifications.taxonomyNodeId))
        .where(and(eq(organizationClassifications.organizationId, profile.organizationId), eq(organizationClassifications.isPrimary, true)))
        .limit(1);
      taxonomyNodeSlug = classification?.slug ?? null;

      const countyRow = await db.execute(sql`
        SELECT j.code FROM organization_locations l
        JOIN jurisdiction_administrative_levels j ON j.id = l."administrativeAreaId"
        WHERE l."organizationId" = ${profile.organizationId} AND l."isPrimary" = true LIMIT 1;
      `);
      countyCode = ((countyRow.rows ?? countyRow)[0] as { code: string } | undefined)?.code ?? null;

      const [institutionType] = await db.select({ label: organizationInstitutionTypes.label })
        .from(organizationInstitutionTypeLinks)
        .innerJoin(organizationInstitutionTypes, eq(organizationInstitutionTypes.id, organizationInstitutionTypeLinks.institutionTypeId))
        .where(and(eq(organizationInstitutionTypeLinks.organizationId, profile.organizationId), eq(organizationInstitutionTypeLinks.isPrimary, true)))
        .limit(1);
      institutionTypeLabel = institutionType?.label ?? null;

      const [acronymRow] = await db.select({ nameText: organizationNames.nameText })
        .from(organizationNames)
        .where(and(eq(organizationNames.organizationId, profile.organizationId), eq(organizationNames.nameType, "acronym")))
        .limit(1);
      acronym = acronymRow?.nameText ?? null;
    }

    return { profile, offerings, locations, documents, feedback, inquiries, provenance, media, taxonomyNodeSlug, countyCode, institutionTypeLabel, acronym };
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
  // organizationSlug is the investigative path -- see resolveOicViewTarget's
  // own doc comment for the 3-way owner/member/admin-dev-access check. When
  // omitted, behavior is byte-for-byte what it always was: the caller's own
  // organization, membership first, claim as fallback. Never change that
  // default path just to share code with the new one.
  getMyOicAuthorization: protectedProcedure
    .input(z.object({ organizationSlug: z.string().trim().min(1).optional() }).optional())
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      if (input?.organizationSlug) {
        const target = await resolveOicViewTarget(db, ctx.user, input.organizationSlug);
        if (!target) {
          return { authorized: false as const, organizationId: null, organizationSlug: null, organizationName: null, viewMode: null, primaryColor: null, secondaryColor: null, accentColor: null, logoUrl: null, industry: null, category: null, verificationStatus: null };
        }
        return {
          authorized: true as const,
          organizationId: target.organizationId,
          organizationSlug: target.organizationSlug,
          organizationName: target.organizationName,
          viewMode: target.viewMode,
          primaryColor: target.primaryColor,
          secondaryColor: target.secondaryColor,
          accentColor: target.accentColor,
          logoUrl: target.logoUrl,
          industry: target.industry,
          category: target.category,
          verificationStatus: target.verificationStatus,
        };
      }

      const identityCols = { id: businessProfiles.id, slug: businessProfiles.slug, name: businessProfiles.name, primaryColor: businessProfiles.primaryColor, secondaryColor: businessProfiles.secondaryColor, accentColor: businessProfiles.accentColor, logoUrl: businessProfiles.logoUrl, industry: businessProfiles.industry, category: businessProfiles.category, verificationStatus: businessProfiles.verificationStatus };
      const [viaMembership] = await db
        .select(identityCols)
        .from(organizationMemberships)
        .innerJoin(businessProfiles, eq(businessProfiles.organizationId, organizationMemberships.organizationId))
        .where(and(eq(organizationMemberships.userId, ctx.user.id), eq(organizationMemberships.status, "active")))
        .limit(1);

      const profile = viaMembership ?? (await db
        .select(identityCols)
        .from(businessProfiles)
        .where(eq(businessProfiles.claimedByUserId, ctx.user.id))
        .limit(1))[0];

      if (!profile) {
        return { authorized: false as const, organizationId: null, organizationSlug: null, organizationName: null, viewMode: null, primaryColor: null, secondaryColor: null, accentColor: null, logoUrl: null, industry: null, category: null, verificationStatus: null };
      }

      return {
        authorized: true as const,
        organizationId: profile.id,
        organizationSlug: profile.slug,
        organizationName: profile.name,
        viewMode: "owner" as const,
        primaryColor: profile.primaryColor,
        secondaryColor: profile.secondaryColor,
        accentColor: profile.accentColor,
        logoUrl: profile.logoUrl,
        industry: profile.industry,
        category: profile.category,
        verificationStatus: profile.verificationStatus,
      };
    }),

  // Organization Intelligence Center subscription system. No payment
  // gateway is integrated anywhere in this codebase (checked before
  // building this) -- "paid" plans are a real, honest request/activation
  // flow (pending_payment until an admin confirms real payment was
  // received out-of-band), never a fabricated instant-checkout success.
  // The trial needs no payment and activates immediately, once per
  // organization (enforced by a real partial unique DB index, not just
  // application logic).
  //
  // Resolves the caller's own organization the same way
  // getMyOicAuthorization's no-slug branch does (membership, then
  // ownership), but returns the real canonical organizations.id
  // (businessProfiles.organizationId) rather than the profile id --
  // organization_subscriptions FKs to the real organizations table.
  getMySubscription: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const [viaMembership] = await db
      .select({ organizationId: businessProfiles.organizationId })
      .from(organizationMemberships)
      .innerJoin(businessProfiles, eq(businessProfiles.organizationId, organizationMemberships.organizationId))
      .where(and(eq(organizationMemberships.userId, ctx.user.id), eq(organizationMemberships.status, "active")))
      .limit(1);
    const profile = viaMembership ?? (await db
      .select({ organizationId: businessProfiles.organizationId })
      .from(businessProfiles)
      .where(eq(businessProfiles.claimedByUserId, ctx.user.id))
      .limit(1))[0];

    if (!profile?.organizationId) {
      return { hasOrganization: false as const, subscriptions: [], activeEntitlement: null };
    }

    const rows = await db.select().from(organizationSubscriptions)
      .where(eq(organizationSubscriptions.organizationId, profile.organizationId))
      .orderBy(desc(organizationSubscriptions.createdAt));

    const now = new Date();
    // The real, current entitlement for THIS row set -- an "active" row
    // whose expiresAt (if any) hasn't passed. Never trusts the stored
    // status alone: a trial that expired 40 days ago but was never swept
    // to "expired" by a batch job must not silently keep granting access
    // just because the row still says "active".
    //
    // HAKI commercial packages Phase 2 (2026-10-02): an organization can
    // now hold active subscriptions for more than one planSlug at once
    // (e.g. both Professional and Organization Intelligence) -- OicShell's
    // own paywall must keep treating only an Organization-Intelligence-or-
    // higher row as real OIC access, so this resolves to the HIGHEST-TIER
    // active row (by organization_plans.sortOrder), not just the first
    // array match, which previously happened to always be correct only
    // because this table had never represented more than one plan.
    const active = rows.filter((r: any) => r.status === "active" && (!r.expiresAt || new Date(r.expiresAt) > now));
    let activeEntitlement: typeof rows[number] | null = null;
    if (active.length > 0) {
      const plans = await db.select({ slug: organizationPlans.slug, sortOrder: organizationPlans.sortOrder }).from(organizationPlans);
      const sortOrderBySlug = new Map<string, number>(plans.map((p: any) => [p.slug, p.sortOrder]));
      activeEntitlement = active.reduce((best: any, r: any) =>
        (sortOrderBySlug.get(r.planSlug) ?? 0) > (sortOrderBySlug.get(best.planSlug) ?? 0) ? r : best
      , active[0]);
    }

    return { hasOrganization: true as const, organizationId: profile.organizationId, subscriptions: rows, activeEntitlement };
  }),

  startFreeTrial: protectedProcedure.mutation(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const [viaMembership] = await db
      .select({ organizationId: businessProfiles.organizationId })
      .from(organizationMemberships)
      .innerJoin(businessProfiles, eq(businessProfiles.organizationId, organizationMemberships.organizationId))
      .where(and(eq(organizationMemberships.userId, ctx.user.id), eq(organizationMemberships.status, "active")))
      .limit(1);
    const profile = viaMembership ?? (await db
      .select({ organizationId: businessProfiles.organizationId })
      .from(businessProfiles)
      .where(eq(businessProfiles.claimedByUserId, ctx.user.id))
      .limit(1))[0];

    if (!profile?.organizationId) {
      throw new TRPCError({ code: "FORBIDDEN", message: "You don't manage an organization on HAKI yet." });
    }

    const [existingTrial] = await db.select().from(organizationSubscriptions)
      .where(and(eq(organizationSubscriptions.organizationId, profile.organizationId), eq(organizationSubscriptions.plan, "trial")))
      .limit(1);
    if (existingTrial) {
      throw new TRPCError({ code: "CONFLICT", message: "This organization has already used its one free trial." });
    }

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + 30 * 24 * 60 * 60 * 1000);
    const [row] = await db.insert(organizationSubscriptions).values({
      organizationId: profile.organizationId,
      plan: "trial",
      planSlug: "organization_intelligence",
      status: "active",
      amountKsh: null,
      startedAt,
      expiresAt,
      requestedByUserId: ctx.user.id,
      activatedByUserId: ctx.user.id,
      activatedAt: startedAt,
      notes: "Free 1-month trial, self-activated.",
    }).returning();

    return { success: true, subscription: row };
  }),

  // Records real intent to subscribe -- never a fabricated successful
  // charge. Kept pending until an admin confirms real payment was received
  // (adminActivateSubscription below).
  //
  // HAKI commercial packages Phase 2 (2026-10-02): generalized beyond
  // Organization Intelligence -- Professional now requests through this
  // same real "pending -> admin activates" flow rather than routing to
  // /support. planSlug defaults to "organization_intelligence" so the
  // pre-existing OIC paywall caller needs no change.
  requestPaidSubscription: protectedProcedure
    .input(z.object({
      plan: z.enum(["monthly", "annual"]),
      planSlug: z.enum(["professional", "organization_intelligence"]).default("organization_intelligence"),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [viaMembership] = await db
        .select({ organizationId: businessProfiles.organizationId })
        .from(organizationMemberships)
        .innerJoin(businessProfiles, eq(businessProfiles.organizationId, organizationMemberships.organizationId))
        .where(and(eq(organizationMemberships.userId, ctx.user.id), eq(organizationMemberships.status, "active")))
        .limit(1);
      const profile = viaMembership ?? (await db
        .select({ organizationId: businessProfiles.organizationId })
        .from(businessProfiles)
        .where(eq(businessProfiles.claimedByUserId, ctx.user.id))
        .limit(1))[0];

      if (!profile?.organizationId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "You don't manage an organization on HAKI yet." });
      }

      // Price comes from the real organization_plans catalog -- the same
      // single source of truth the /pricing page reads from -- rather than
      // a hardcoded ternary that can drift from what's actually displayed.
      const [planRow] = await db.select({ priceKesMonthly: organizationPlans.priceKesMonthly, priceKesAnnual: organizationPlans.priceKesAnnual })
        .from(organizationPlans).where(eq(organizationPlans.slug, input.planSlug)).limit(1);
      const amountKsh = input.plan === "monthly" ? (planRow?.priceKesMonthly ?? null) : (planRow?.priceKesAnnual ?? null);
      if (amountKsh == null) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "This plan isn't available for self-service subscription requests yet." });
      }

      const [row] = await db.insert(organizationSubscriptions).values({
        organizationId: profile.organizationId,
        plan: input.plan,
        planSlug: input.planSlug,
        status: "pending_payment",
        amountKsh,
        requestedByUserId: ctx.user.id,
        notes: "Awaiting real payment confirmation -- no payment gateway is integrated yet.",
      }).returning();

      return { success: true, subscription: row };
    }),

  adminListPendingSubscriptions: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db.select({
      subscription: organizationSubscriptions,
      organizationName: businessProfiles.name,
      organizationSlug: businessProfiles.slug,
    })
      .from(organizationSubscriptions)
      .innerJoin(businessProfiles, eq(businessProfiles.organizationId, organizationSubscriptions.organizationId))
      .where(eq(organizationSubscriptions.status, "pending_payment"))
      .orderBy(desc(organizationSubscriptions.createdAt));
  }),

  adminActivateSubscription: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [sub] = await db.select().from(organizationSubscriptions).where(eq(organizationSubscriptions.id, input.id)).limit(1);
      if (!sub) throw new TRPCError({ code: "NOT_FOUND" });
      if (sub.status !== "pending_payment") throw new TRPCError({ code: "BAD_REQUEST", message: "Only a pending-payment subscription can be activated." });

      const startedAt = new Date();
      const durationMs = sub.plan === "annual" ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;
      const expiresAt = new Date(startedAt.getTime() + durationMs);

      const [updated] = await db.update(organizationSubscriptions).set({
        status: "active",
        startedAt,
        expiresAt,
        activatedByUserId: ctx.user.id,
        activatedAt: startedAt,
        updatedAt: startedAt,
      }).where(eq(organizationSubscriptions.id, input.id)).returning();

      return { success: true, subscription: updated };
    }),

  // The real publish path business_announcements never had -- prior to
  // this, every row in that table came from seed/test data only, and
  // notifications.ts's category:"business" pipeline (getUnreadCounts,
  // getAnnouncementDetails, trackAnnouncementEvent) had nothing real to
  // ever notify about. Authorization mirrors getMyOicAuthorization's own
  // owner/member check exactly (claimedByUserId or an active
  // organizationMemberships row) rather than inventing a new pattern.
  publishAnnouncement: protectedProcedure
    .input(z.object({
      businessProfileId: z.number().int(),
      title: z.string().trim().min(1).max(255),
      category: z.string().trim().min(1).max(64).default("Announcements"),
      summary: z.string().trim().min(1),
      content: z.string().trim().min(1),
      imageUrl: z.string().url().optional(),
      // A short clip URL (hosted elsewhere -- no file-upload backend exists
      // in this app) for a richer advert/announcement than text alone.
      videoUrl: z.string().url().optional(),
      websiteUrl: z.string().url().optional(),
      contactEmail: z.string().email().optional(),
      contactPhone: z.string().max(64).optional(),
      priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
      // Lets an org set a precise end date for a dated event/offer; when
      // omitted, routine content defaults to a 21-day shelf life (see
      // DEFAULT_ANNOUNCEMENT_LIFESPAN_DAYS below) before the archive sweep
      // starts its grace period.
      expiresAt: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [profile] = await db.select().from(businessProfiles).where(eq(businessProfiles.id, input.businessProfileId)).limit(1);
      if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "Business profile not found." });

      const isOwner = profile.claimedByUserId === ctx.user.id;
      const isAdmin = ctx.user.role === "admin";
      let isMember = false;
      if (!isOwner && !isAdmin && profile.organizationId) {
        const access = await requireOrgAccess(db, ctx.user.id, profile.organizationId, "editor").catch(() => null);
        isMember = access !== null;
      }
      if (!isOwner && !isAdmin && !isMember) {
        throw new TRPCError({ code: "FORBIDDEN", message: "You do not have publishing access to this business profile." });
      }

      const resolvedExpiresAt = input.expiresAt
        ? new Date(input.expiresAt)
        : new Date(Date.now() + DEFAULT_ANNOUNCEMENT_LIFESPAN_DAYS * 24 * 60 * 60 * 1000);

      const [announcement] = await db.insert(businessAnnouncements).values({
        businessProfileId: profile.id,
        businessName: profile.name,
        businessLogoUrl: profile.logoUrl,
        isVerified: profile.verificationStatus === "verified" || profile.claimStatus === "verified",
        title: input.title,
        category: input.category,
        summary: input.summary,
        content: input.content,
        imageUrl: input.imageUrl ?? null,
        videoUrl: input.videoUrl ?? null,
        websiteUrl: input.websiteUrl ?? profile.websiteUrl ?? null,
        contactEmail: input.contactEmail ?? profile.contactEmail ?? null,
        contactPhone: input.contactPhone ?? profile.contactPhone ?? null,
        priority: input.priority,
        expiresAt: resolvedExpiresAt,
      } as any).returning();

      // Reach design (push vs. board, see listAnnouncementBoard below): the
      // ONLY recipients that get an actual push notification (and increment
      // someone's bell badge) are the publisher, organization members, and
      // explicit followers -- three sets whose combined size is bounded by
      // real opt-in relationships, never by total user count. Every other
      // citizen still reaches this announcement through the public board,
      // which is pull-based (they look, nothing is pushed), so it scales to
      // any number of organizations publishing on any day without bombarding
      // anyone's notification feed.
      const recipientUserIds = new Set<number>([ctx.user.id]);
      if (profile.organizationId) {
        const members = await db
          .select({ userId: organizationMemberships.userId })
          .from(organizationMemberships)
          .where(and(eq(organizationMemberships.organizationId, profile.organizationId), eq(organizationMemberships.status, "active")));
        members.forEach((m) => recipientUserIds.add(m.userId));
      }
      const followers = await db
        .select({ userId: businessFollows.userId })
        .from(businessFollows)
        .where(eq(businessFollows.businessProfileId, profile.id));
      followers.forEach((f) => recipientUserIds.add(f.userId));

      await Promise.all([...recipientUserIds].map((userId) => publishCivicNotification({
        userId,
        category: "business" as const,
        notificationType: "business_announcement_published",
        title: input.title,
        body: input.summary,
        entityType: "business_announcement",
        entityId: String(announcement.id),
        priority: input.priority,
      })));

      // Real delivery count, not fabricated -- the size of the push set
      // actually notified above. Distinct from the board's viewsCount
      // (pull-side reach, tracked separately via trackAnnouncementEvent).
      await db.update(businessAnnouncements)
        .set({ deliveryCount: recipientUserIds.size })
        .where(eq(businessAnnouncements.id, announcement.id));

      return { ...announcement, deliveryCount: recipientUserIds.size };
    }),

  // ─── Business Follows ─────────────────────────────────────────────────────
  followBusiness: protectedProcedure
    .input(z.object({ businessProfileId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.insert(businessFollows)
        .values({ userId: ctx.user.id, businessProfileId: input.businessProfileId })
        .onConflictDoNothing();
      return { success: true, isFollowing: true };
    }),

  unfollowBusiness: protectedProcedure
    .input(z.object({ businessProfileId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
      await db.delete(businessFollows)
        .where(and(eq(businessFollows.userId, ctx.user.id), eq(businessFollows.businessProfileId, input.businessProfileId)));
      return { success: true, isFollowing: false };
    }),

  getFollowStatus: publicProcedure
    .input(z.object({ businessProfileId: z.number().int() }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return { isFollowing: false, followerCount: 0 };
      const [{ value: followerCount }] = await db.select({ value: count() })
        .from(businessFollows)
        .where(eq(businessFollows.businessProfileId, input.businessProfileId));
      let isFollowing = false;
      if (ctx.user) {
        const [existing] = await db.select({ id: businessFollows.id }).from(businessFollows)
          .where(and(eq(businessFollows.userId, ctx.user.id), eq(businessFollows.businessProfileId, input.businessProfileId)))
          .limit(1);
        isFollowing = !!existing;
      }
      return { isFollowing, followerCount: Number(followerCount) || 0 };
    }),

  // ─── Public Announcement Board (pull, not push) ──────────────────────────
  // The actual answer to "how does every organization reach the general
  // public without bombarding it": nothing is force-fed into anyone's
  // notification feed here. Every announcement always gets a slot on this
  // board (ranked, not gated), the same way the existing Gazette/Ministries/
  // Counties statutory notice board already absorbs volume today -- a
  // citizen only sees what they scroll to. County match (when the viewer
  // has one set) is ranked first since it's the one real, already-existing
  // structured signal connecting a citizen to a nearby organization (see
  // users.county / businessProfiles.county), ahead of priority and recency.
  listAnnouncementBoard: publicProcedure
    .input(z.object({
      county: z.string().optional(),
      category: z.string().optional(),
      page: z.number().min(1).default(1),
      limit: z.number().min(1).max(50).default(20),
      includeArchived: z.boolean().default(false),
    }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return { items: [], total: 0 };

      await sweepAnnouncementArchiving(db);

      const viewerCounty = input.county
        ?? (ctx.user ? (await db.select({ county: users.county }).from(users).where(eq(users.id, ctx.user.id)).limit(1))[0]?.county : null)
        ?? null;

      const conditions = [input.includeArchived ? undefined : isNull(businessAnnouncements.archivedAt)].filter(Boolean) as any[];
      if (input.category && input.category !== "all") conditions.push(eq(businessAnnouncements.category, input.category));

      const [{ value: total }] = await db.select({ value: count() })
        .from(businessAnnouncements)
        .where(conditions.length ? and(...conditions) : undefined);

      // Normalized county comparison guards against the known "Nairobi" vs
      // "Nairobi County" / hyphen-vs-space data-quality drift (separate,
      // already-logged issue) so county ranking degrades gracefully instead
      // of silently never matching for affected rows.
      const normalizedViewerCounty = normalizeCountyForMatch(viewerCounty);
      const priorityRank = sql<number>`CASE ${businessAnnouncements.priority} WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END`;
      // A bare integer literal in ORDER BY is parsed by Postgres as an
      // ordinal column-position reference (caught by the smoke test:
      // "ORDER BY position 0 is not in select list", even parenthesized).
      // Binding it as a query parameter instead of inline literal text
      // sidesteps the ambiguity entirely -- a parameter is never an ordinal.
      const countyRank = normalizedViewerCounty
        ? sql<number>`CASE WHEN lower(regexp_replace(${businessProfiles.county}, '\\s*county$', '', 'i')) = ${normalizedViewerCounty} THEN 0 ELSE 1 END`
        : sql<number>`${0}::int`;

      const rows = await db
        .select({
          id: businessAnnouncements.id,
          businessProfileId: businessAnnouncements.businessProfileId,
          businessName: businessAnnouncements.businessName,
          businessLogoUrl: businessAnnouncements.businessLogoUrl,
          isVerified: businessAnnouncements.isVerified,
          title: businessAnnouncements.title,
          category: businessAnnouncements.category,
          summary: businessAnnouncements.summary,
          priority: businessAnnouncements.priority,
          publishedAt: businessAnnouncements.publishedAt,
          expiresAt: businessAnnouncements.expiresAt,
          archivedAt: businessAnnouncements.archivedAt,
          viewsCount: businessAnnouncements.viewsCount,
          deliveryCount: businessAnnouncements.deliveryCount,
          profileSlug: businessProfiles.slug,
          county: businessProfiles.county,
        })
        .from(businessAnnouncements)
        .innerJoin(businessProfiles, eq(businessProfiles.id, businessAnnouncements.businessProfileId))
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(countyRank, priorityRank, desc(businessAnnouncements.publishedAt))
        .limit(input.limit)
        .offset((input.page - 1) * input.limit);

      let followedIds = new Set<number>();
      if (ctx.user) {
        const followed = await db.select({ businessProfileId: businessFollows.businessProfileId })
          .from(businessFollows)
          .where(eq(businessFollows.userId, ctx.user.id));
        followedIds = new Set(followed.map((f) => f.businessProfileId));
      }

      const items = rows.map((row) => ({
        ...row,
        isNearYou: normalizedViewerCounty ? normalizeCountyForMatch(row.county) === normalizedViewerCounty : false,
        isFollowing: followedIds.has(row.businessProfileId),
      }));

      return { items, total: Number(total) || 0 };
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

  // Directory forensic investigation, count-integrity fix + category-
  // normalization follow-up: backs the Business Directory Explore page's
  // ecosystem/subcategory count badges and hero summary row, all of which
  // previously read fabricated static strings (e.g. "42 Banks") baked into
  // client/src/lib/ecosystemIntelligence.ts regardless of what the database
  // actually held.
  //
  // Fixed 2026-09-15: this previously grouped by the LEGACY
  // business_profiles.sectorCategoryId/sectorSubcategoryId/sectorTaxonomyId
  // columns, a parallel classification mechanism that the 28-ecosystem
  // migration and its follow-up corrections never touched -- so this
  // procedure's counts (and the subcategory filter dropdown it backs on
  // BusinessDirectorySearch.tsx) silently drifted from organization_
  // classifications, the single source of truth every other count/browse/
  // search endpoint on this platform already uses (countBySector,
  // getTaxonomyChildrenWithCounts, browseOrganizations, getEcosystemAnalytics).
  // Caught live: a sector's own drill-down badge showed "232" for a node
  // with 1 real organization on record. Now sourced from
  // organization_classifications exclusively, same as everywhere else.
  getSectorTaxonomy: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { taxonomy: [] };

    const taxonomyRows = await db.select().from(organizationSectorTaxonomy);

    const joined = await db
      .select({
        businessProfileId: businessProfiles.id,
        taxonomyNodeId: organizationClassifications.taxonomyNodeId,
        county: businessProfiles.county,
        verificationStatus: businessProfiles.verificationStatus,
      })
      .from(organizationClassifications)
      .innerJoin(businessProfiles, eq(businessProfiles.organizationId, organizationClassifications.organizationId))
      .where(eq(businessProfiles.isActive, true));

    type Stats = { total: number; verified: number; counties: Set<string> };
    const statsByTaxonomyId = new Map<number, Stats>();
    const profileToTaxonomyIds = new Map<number, number[]>();

    for (const row of joined) {
      const s = statsByTaxonomyId.get(row.taxonomyNodeId) ?? { total: 0, verified: 0, counties: new Set<string>() };
      s.total++;
      if (row.verificationStatus === "verified") s.verified++;
      if (row.county) s.counties.add(row.county);
      statsByTaxonomyId.set(row.taxonomyNodeId, s);

      const existingIds = profileToTaxonomyIds.get(row.businessProfileId) ?? [];
      existingIds.push(row.taxonomyNodeId);
      profileToTaxonomyIds.set(row.businessProfileId, existingIds);
    }

    const servicesByTaxonomyId = new Map<number, number>();
    const profileIds = [...profileToTaxonomyIds.keys()];
    if (profileIds.length > 0) {
      const offeringRows = await db
        .select({ businessProfileId: businessServiceOfferings.businessProfileId })
        .from(businessServiceOfferings)
        .where(inArray(businessServiceOfferings.businessProfileId, profileIds));
      for (const o of offeringRows) {
        for (const id of profileToTaxonomyIds.get(o.businessProfileId) ?? []) {
          servicesByTaxonomyId.set(id, (servicesByTaxonomyId.get(id) ?? 0) + 1);
        }
      }
    }

    // Descendant-inclusive rollup: the taxonomy consolidation reparented
    // ~65 legacy nodes (e.g. an old flat "Government" bucket with 118
    // organizations directly on it) to become descendants of the 12
    // canonical sectors rather than deleting them. Without rollup, a
    // sector's own displayed total would only count organizations
    // classified EXACTLY on that node, silently missing everything now
    // nested one or more levels beneath it -- the same bug class this
    // page's subcategory rows were already fixed for once before.
    const childrenBySlug = new Map<string, string[]>();
    for (const t of taxonomyRows) {
      if (!t.parentSlug) continue;
      const list = childrenBySlug.get(t.parentSlug) ?? [];
      list.push(t.slug);
      childrenBySlug.set(t.parentSlug, list);
    }
    const bySlugId = new Map<string, number>(taxonomyRows.map(t => [t.slug, t.id]));
    const rolledUpTotal = new Map<string, number>();
    function rollup(slug: string, seen = new Set<string>()): number {
      if (rolledUpTotal.has(slug)) return rolledUpTotal.get(slug)!;
      if (seen.has(slug)) return 0; // cycle guard
      seen.add(slug);
      const id = bySlugId.get(slug);
      let total = id !== undefined ? (statsByTaxonomyId.get(id)?.total ?? 0) : 0;
      for (const child of childrenBySlug.get(slug) ?? []) {
        total += rollup(child, seen);
      }
      rolledUpTotal.set(slug, total);
      return total;
    }
    for (const t of taxonomyRows) rollup(t.slug);

    const taxonomy = taxonomyRows
      .map(t => {
        const s = statsByTaxonomyId.get(t.id);
        return {
          id: t.id,
          slug: t.slug,
          parentSlug: t.parentSlug,
          label: t.label,
          isCurated: t.isCurated,
          total: rolledUpTotal.get(t.slug) ?? s?.total ?? 0,
          ownTotal: s?.total ?? 0,
          verified: s?.verified ?? 0,
          counties: s ? [...s.counties] : [],
          services: servicesByTaxonomyId.get(t.id) ?? 0,
        };
      })
      .sort((a, b) => b.total - a.total);

    return { taxonomy };
  }),

  // Organization Intelligence taxonomy fix, round 2: real distinct
  // institutionType values grouped by category, sourced live off
  // business_profiles -- not a taxonomy table (institutionType is a
  // per-organization attribute, not a hierarchy node) and not a hardcoded
  // per-sector list. Backs both the registration form's cascading
  // institution-type field and the directory search sidebar's real filter,
  // so a sector with no real institutionType data on record simply has no
  // options here (an honest empty list) rather than a menu of choices that
  // would silently return zero matches.
  getInstitutionTypesByCategory: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { byCategory: {} as Record<string, { value: string; count: number }[]> };

    const rows = await db
      .select({ category: businessProfiles.category, institutionType: businessProfiles.institutionType })
      .from(businessProfiles)
      .where(and(isNotNull(businessProfiles.institutionType), eq(businessProfiles.isActive, true)));

    const byCategory: Record<string, Record<string, number>> = {};
    for (const row of rows) {
      if (!row.category || !row.institutionType) continue;
      byCategory[row.category] ??= {};
      byCategory[row.category][row.institutionType] = (byCategory[row.category][row.institutionType] ?? 0) + 1;
    }

    const result: Record<string, { value: string; count: number }[]> = {};
    for (const [category, counts] of Object.entries(byCategory)) {
      result[category] = Object.entries(counts)
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count);
    }
    return { byCategory: result };
  }),

  // Hero gateway live-stats bar: 4 real, directly-counted numbers, kept
  // deliberately separate from getEcosystemAnalytics/getSectorTaxonomy's
  // aggregates rather than reusing their category-scoped sums, which would
  // double-count a service offering under both its category and
  // subcategory taxonomy node. Each field here is a single, unambiguous
  // COUNT(*) -- never a fabricated or rounded-up marketing figure.
  getDirectoryLiveStats: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) return { totalOrganizations: null, totalVerified: null, totalSectors: null, totalServices: null };

    // Fixed: this previously counted businessProfiles alone (isActive=true),
    // which silently undercounted the orgType='business' organizations that
    // have no business_profiles row at all. That's the same divergence
    // getEcosystemAnalytics/countBusinesses/searchBusinesses already fixed
    // (see their own comments) -- this hero stats bar was the one query left
    // behind, which is why it showed a different total/verified count than
    // the Ecosystem Analytics tab and Sector Analytics Dashboard just below
    // it on the same page. Reuses the identical full-join + isActive filter.
    const orgCountConditions = [
      or(eq(organizations.orgType, "business"), isNotNull(businessProfiles.id)),
      or(isNull(businessProfiles.id), eq(businessProfiles.isActive, true)),
    ];
    const [[{ totalOrganizations }], [{ totalVerified }], [{ totalSectors }], [{ totalServices }]] = await Promise.all([
      db.select({ totalOrganizations: count() })
        .from(organizations)
        .fullJoin(businessProfiles, eq(businessProfiles.organizationId, organizations.id))
        .where(and(...orgCountConditions)),
      db.select({ totalVerified: count() })
        .from(organizations)
        .fullJoin(businessProfiles, eq(businessProfiles.organizationId, organizations.id))
        .where(and(...orgCountConditions, or(
          eq(businessProfiles.verificationStatus, "verified"),
          and(isNull(businessProfiles.id), eq(organizations.verificationStatus, "verified")),
        ))),
      db.select({ totalSectors: count() }).from(organizationSectorTaxonomy).where(isNull(organizationSectorTaxonomy.parentSlug)),
      db.select({ totalServices: count() }).from(businessServiceOfferings),
    ]);

    return { totalOrganizations, totalVerified, totalSectors, totalServices };
  }),

  getEcosystemAnalytics: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Organization intelligence is temporarily unavailable" });
    }
    let allProfiles: any[];
    let allNodes: { id: number; slug: string; parentSlug: string | null; label: string }[];
    let classifications: { organizationId: number | null; taxonomyNodeId: number }[];
    try {
      // Forensic finding: this previously read business_profiles directly
      // with no organizations join and no isActive filter, so its counts
      // diverged from searchBusinesses/countBusinesses for the same
      // category -- undercounting the 31 orgType='business' organizations
      // with no profile row, and overcounting pending/unapproved
      // self-registered profiles. Reuses the exact same FULL JOIN +
      // isActive filter those procedures already established as correct.
      // Perf fix: this previously did a bare select() across the full join,
      // pulling every column of both tables (21 + 89 = 110 columns,
      // including large text/json fields never read below) over the wire
      // from the remote pooler -- measured at 4.1s alone vs 0.2s for the
      // same join as a plain count(*), and the dominant cost in this
      // endpoint intermittently reading as "stuck"/failing under load.
      // Trimmed to exactly the fields allProfiles/topTrusted/categoryCounts/
      // countyCounts/orgTypeCounts below actually read.
      // Perf fix 2: the taxonomy node/classification lookups below don't
      // depend on this join's result (only the later per-profile loop
      // combines them), so they were a needless second sequential round
      // trip to the remote pooler -- measured adding ~10s on top of the
      // join alone. Fired together instead of awaited back-to-back.
      const [joined, nodes, classes] = await Promise.all([
        db
          .select({
            organizations: {
              id: organizations.id,
              orgType: organizations.orgType,
              canonicalName: organizations.canonicalName,
              verificationStatus: organizations.verificationStatus,
            },
            business_profiles: {
              id: businessProfiles.id,
              organizationId: businessProfiles.organizationId,
              name: businessProfiles.name,
              slug: businessProfiles.slug,
              category: businessProfiles.category,
              county: businessProfiles.county,
              rating: businessProfiles.rating,
              reviewCount: businessProfiles.reviewCount,
              description: businessProfiles.description,
              verificationStatus: businessProfiles.verificationStatus,
              organizationType: businessProfiles.organizationType,
              ownership: businessProfiles.ownership,
            },
          })
          .from(organizations)
          .fullJoin(businessProfiles, eq(businessProfiles.organizationId, organizations.id))
          .where(and(
            or(eq(organizations.orgType, "business"), isNotNull(businessProfiles.id)),
            or(isNull(businessProfiles.id), eq(businessProfiles.isActive, true)),
          )),
        db.select({ id: organizationSectorTaxonomy.id, slug: organizationSectorTaxonomy.slug, parentSlug: organizationSectorTaxonomy.parentSlug, label: organizationSectorTaxonomy.label })
          .from(organizationSectorTaxonomy),
        db.select({ organizationId: organizationClassifications.organizationId, taxonomyNodeId: organizationClassifications.taxonomyNodeId })
          .from(organizationClassifications)
          .where(eq(organizationClassifications.isPrimary, true)),
      ]);
      allNodes = nodes;
      classifications = classes;
      allProfiles = joined.map(({ organizations: org, business_profiles: bp }) => ({
        ...(bp ?? {}),
        id: bp?.id ?? null,
        organizationId: org?.id ?? bp?.organizationId ?? null,
        name: bp?.name ?? org?.canonicalName ?? "Unnamed organization",
        verificationStatus: bp?.verificationStatus ?? org?.verificationStatus ?? "unverified",
      }));
    } catch (err) {
      console.warn("[getEcosystemAnalytics] canonical DB query failed:", err);
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Organization intelligence is temporarily unavailable" });
    }

    const verifiedProfiles = allProfiles.filter(p => p.verificationStatus === "verified");

    // Canonical Organization Architecture fix: categoryCounts previously
    // grouped by the raw, pre-consolidation business_profiles.category text
    // column -- a different, divergent number from countBySector/
    // getSectorTaxonomy's taxonomy-based counts for "how many orgs in
    // Finance" (the same bug class fixed in searchBusinesses/countBusinesses
    // above). Rolls each organization up to its top-level sector taxonomy
    // label via organization_classifications instead, so this dashboard
    // agrees with every other sector count on the platform.
    type TaxonomyNodeRow = { id: number; slug: string; parentSlug: string | null; label: string };
    const nodesBySlug = new Map<string, TaxonomyNodeRow>(allNodes.map((n: TaxonomyNodeRow) => [n.slug, n]));
    const taxonomyIdToSlug = new Map<number, string>(allNodes.map((n: TaxonomyNodeRow) => [n.id, n.slug]));
    function topLevelLabel(slug: string | undefined): string | null {
      let current = slug ? nodesBySlug.get(slug) : undefined;
      let guard = 0;
      while (current?.parentSlug && guard++ < 20) {
        current = nodesBySlug.get(current.parentSlug);
      }
      return current?.label ?? null;
    }
    const classificationByOrg = new Map<number, string>();
    classifications.forEach(c => {
      if (c.organizationId == null) return;
      const slug = taxonomyIdToSlug.get(c.taxonomyNodeId);
      const label = topLevelLabel(slug);
      if (label) classificationByOrg.set(c.organizationId, label);
    });

    const categoryCounts: Record<string, number> = {};
    const countyCounts: Record<string, number> = {};
    const orgTypeCounts: Record<string, number> = {};

    allProfiles.forEach(p => {
      const canonicalCategory = p.organizationId != null ? classificationByOrg.get(p.organizationId) : undefined;
      const categoryLabel = canonicalCategory ?? p.category;
      if (categoryLabel) {
        categoryCounts[categoryLabel] = (categoryCounts[categoryLabel] || 0) + 1;
      }
      if (p.county) {
        countyCounts[p.county] = (countyCounts[p.county] || 0) + 1;
      }
      const type = (p as any).organizationType || p.ownership || "Private";
      orgTypeCounts[type] = (orgTypeCounts[type] || 0) + 1;
    });

    // Top trusted entities. Ranked only among organizations with at least
    // one real, moderated review (businessFeedback-derived reviewCount) --
    // an org with zero reviews has no CSAT signal to rank on, and including
    // it here (as this previously did via `rating || 0`, which let a
    // genuine zero sort to the bottom but still appear) is what let the
    // frontend's `org.rating || 4.8` fallback paint fabricated 4.8-star
    // scores onto real, unreviewed companies. Honest fix: not enough real
    // reviews yet means an honest empty leaderboard, not an invented one.
    const topTrusted = [...allProfiles]
      .filter(p => (p.reviewCount || 0) > 0)
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 6);

    // Same fix as topTrusted: averaging in every unreviewed org's phantom
    // zero doesn't produce "average trust rating", it produces a number
    // that mostly measures what fraction of the ecosystem has no reviews
    // yet. Average only over organizations with at least one real review;
    // honestly null (not 0) when nobody has reviewed anyone yet.
    const reviewedProfiles = allProfiles.filter(p => (p.reviewCount || 0) > 0);

    return {
      totalOrganizations: allProfiles.length,
      totalVerified: verifiedProfiles.length,
      averageRating: reviewedProfiles.length > 0
        ? Math.round((reviewedProfiles.reduce((acc, p) => acc + (p.rating || 0), 0) / reviewedProfiles.length) * 10) / 10
        : null,
      digitalMaturityBenchmark: null,
      avgResolutionRate: null,
      categoryCounts,
      countyCounts,
      orgTypeCounts,
      topTrusted
    };
  }),
});
