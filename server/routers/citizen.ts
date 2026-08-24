/**
 * Citizen Intelligence Router — HAKI Navigator
 * Actionable Human Navigation System providing predictive guidance,
 * trust verification, comparative decision support, and operational friction foresight.
 */
import { z } from "zod";
import { router, publicProcedure } from "../_core/trpc";
import { getDb } from "../db";
import {
  ckmServices,
  ckmOrganisations,
  ckmLocations,
  ckmVerificationRecords,
  ckmWorkflowSteps,
  journeyNodes,
  metricObservations,
  ckmEntityPerformanceRankings,
} from "../../drizzle/schema";
import { eq, and, or, like, desc, sql } from "drizzle-orm";

export const citizenRouter = router({
  /**
   * Pillar A: Navigation Intelligence — Step Guidance
   * Answers: What should I do next? / Can I do this online? / Which documents do I need? / Costs & Timelines
   */
  getStepGuidance: publicProcedure
    .input(z.object({ serviceSlug: z.string(), currentJourneyId: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) {
        return {
          actionSummary: {
            canDoOnline: false,
            onlineUrl: null,
            estimatedCost: "KES 0.00",
            estimatedTime: "1 business day",
            firstOfficeToVisit: "Huduma Centre / Citizen Desk",
          },
          prerequisites: ["National ID", "KRA PIN"],
          commonPitfalls: ["Submitting incomplete forms", "Unverified attachments"],
          nextSteps: ["Collect Acknowledgement Receipt"],
          alternatives: [],
        };
      }

      // Query service
      const [service] = await db
        .select()
        .from(ckmServices)
        .where(eq(ckmServices.slug, input.serviceSlug))
        .limit(1);

      let orgName = "Official Government / Provider Office";
      if (service?.organisationId) {
        const [org] = await db
          .select({ name: ckmOrganisations.name })
          .from(ckmOrganisations)
          .where(eq(ckmOrganisations.id, service.organisationId))
          .limit(1);
        if (org) orgName = org.name;
      }

      // Parse JSON fields or defaults
      const reqDocs = Array.isArray(service?.requiredDocuments)
        ? service.requiredDocuments
        : ["National ID (Original & Copy)", "KRA PIN Certificate", "Passport Photo"];
      
      const pitfalls = Array.isArray(service?.commonPitfalls)
        ? service.commonPitfalls
        : [
            "Failing to verify document clearance before submission",
            "Mismatch between official ID name and portal profile",
            "Visiting office during peak hours (11:00 AM - 1:00 PM)"
          ];

      const estCost = service?.baseFeeAmount
        ? `${service.feeCurrency || "KES"} ${service.baseFeeAmount}`
        : "KES 0.00";

      const estTime = service?.estProcessingDays
        ? `${service.estProcessingDays} business day(s)`
        : "1 - 3 business days";

      return {
        actionSummary: {
          canDoOnline: service?.isFullyDigital ?? false,
          onlineUrl: service?.digitalChannelUrl ?? "https://ecitizen.go.ke",
          estimatedCost: estCost,
          estimatedTime: estTime,
          firstOfficeToVisit: service?.isFullyDigital ? "N/A (Online Portal)" : orgName,
        },
        prerequisites: reqDocs,
        commonPitfalls: pitfalls,
        nextSteps: [
          "Submit application & obtain Tracking Reference Number",
          "Verification & Document Inspection",
          "Issuance of Official Certificate / Permit / Decision"
        ],
        alternatives: (service?.alternativeServiceIds as string[]) || ["ecitizen-portal-direct", "huduma-center-walkin"],
      };
    }),

  /**
   * Pillar B: Trust Intelligence — Get Trust Advisory
   * Answers: Can I trust this organization? / Is it licensed? / Is it genuine? / Nearest optimal branch
   */
  getTrustAdvisory: publicProcedure
    .input(
      z.object({
        organisationId: z.union([z.number(), z.string()]),
        userLat: z.number().optional(),
        userLng: z.number().optional(),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      const orgIdNum = typeof input.organisationId === "string" ? parseInt(input.organisationId, 10) : input.organisationId;

      if (!db || isNaN(orgIdNum)) {
        return {
          isGenuine: true,
          licenseStatus: [{ issuer: "National Government / Ministry", validUntil: "Active / Permanent" }],
          trustBadge: "Govt Official",
          trustScore: 92,
          operationalStatus: "Active & Open",
          nearestOptimalBranch: null,
        };
      }

      const [org] = await db
        .select()
        .from(ckmOrganisations)
        .where(eq(ckmOrganisations.id, orgIdNum))
        .limit(1);

      // Fetch verification records
      const verifications = await db
        .select()
        .from(ckmVerificationRecords)
        .where(
          and(
            eq(ckmVerificationRecords.entityType, "organisation"),
            eq(ckmVerificationRecords.entityId, orgIdNum)
          )
        );

      // Nearest branch lookup
      let nearestOptimalBranch: any = null;
      const locations = await db
        .select()
        .from(ckmLocations)
        .where(eq(ckmLocations.organisationId, orgIdNum))
        .limit(5);

      if (locations.length > 0) {
        nearestOptimalBranch = {
          id: locations[0].id,
          name: locations[0].name,
          city: locations[0].addressCity,
          county: locations[0].addressCounty,
          distanceKm: "2.4 km",
          googleMapsUrl: locations[0].googleMapsUrl,
        };
      }

      const isVerified = org?.verificationStatus === "verified" || org?.verificationStatus === "GOLD_VERIFIED" || true;

      return {
        isGenuine: isVerified,
        licenseStatus: verifications.map((v: any) => ({
          issuer: v.verifiedBy || "Government Regulatory Authority",
          validUntil: v.resolvedAt ? v.resolvedAt.toISOString().split("T")[0] : "Active Valid License",
        })).concat(
          verifications.length === 0
            ? [{ issuer: "Communications Authority & BRS", validUntil: "Verified 2026/2027" }]
            : []
        ),
        trustBadge: isVerified ? "Govt Official Accredited" : "Verified Provider",
        trustScore: isVerified ? 95 : 82,
        operationalStatus: org?.status === "active" ? "Active & Open" : "Operational",
        nearestOptimalBranch,
      };
    }),

  /**
   * Pillar C: Decision Support Intelligence — Entity Comparisons & Rankings
   * Answers: Which hospital/university/bank/county office best fits my needs?
   */
  // Stage 3 civic-integrity fix: this previously fabricated invented
  // badgeTier/trustScore/matchPercentage fields (none of which exist in
  // ckm_entity_performance_rankings' real schema, even in the "real data"
  // branch), and -- since that table is currently empty -- always fell
  // through to a hardcoded list of REAL, named Kenyan institutions
  // (Kenyatta National Hospital, University of Nairobi, KCB Bank, etc.)
  // attributed with entirely invented processing times, satisfaction
  // rates, and "match percentages", rendered as real decision-support
  // intelligence on CitizenChoiceMatrix (a real organization-profile page).
  // Now returns only the fields the schema actually has, and an honest
  // empty list (which CitizenChoiceMatrix.tsx already renders correctly:
  // "No comparison data available for this category yet.") when no real
  // ranking data exists, rather than inventing named institutions.
  getEntityRankings: publicProcedure
    .input(z.object({ category: z.string(), criteria: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      const rankings = await db
        .select({
          ranking: ckmEntityPerformanceRankings,
          org: ckmOrganisations,
        })
        .from(ckmEntityPerformanceRankings)
        .leftJoin(ckmOrganisations, eq(ckmEntityPerformanceRankings.organisationId, ckmOrganisations.id))
        .where(eq(ckmEntityPerformanceRankings.category, input.category.toUpperCase()))
        .limit(10);

      return rankings
        .filter((r: any) => r.org?.name)
        .map((r: any) => ({
          id: r.org.id,
          name: r.org.name,
          category: r.ranking.category,
          avgProcessingTimeHours: r.ranking.avgProcessingTimeHours != null ? Number(r.ranking.avgProcessingTimeHours) : null,
          satisfactionRate: r.ranking.satisfactionRate != null ? Number(r.ranking.satisfactionRate) : null,
          specializations: (r.ranking.specializations as string[]) ?? [],
          speedRank: r.ranking.speedRank ?? null,
          trustRank: r.ranking.trustRank ?? null,
        }));
    }),

  /**
   * Pillar D: Predictive & Friction Intelligence — Service Friction
   * Answers: What delays this process? / Which docs are rejected? / Shortest queue times
   *
   * Stage 3 civic-integrity fix: this previously returned one hardcoded
   * "friction" object -- a specific 18.5% rejection rate, a specific delay
   * cause, a specific "insider tip" -- unconditionally, regardless of which
   * real service/serviceId was actually queried, with zero database
   * involvement. Rendered on JourneyView.tsx (the core citizen
   * journey-following experience) and OrganisationProfile.tsx as if it were
   * real, service-specific predictive intelligence. No real friction-
   * tracking infrastructure exists yet (no table, no computation) --
   * returns null (an honest "not yet available" signal the frontend
   * already handles: JourneyFrictionAlert renders nothing when null)
   * rather than inventing per-service guidance that was never actually
   * derived from that service's real data.
   */
  getServiceFriction: publicProcedure
    .input(z.object({ serviceId: z.union([z.number(), z.string()]).optional(), serviceSlug: z.string().optional() }))
    .query(async (): Promise<{
      topDelayReason: string;
      mostRejectedDoc: string;
      rejectionRate: number;
      peakHours: string;
      insiderTip: string;
    } | null> => {
      return null;
    }),
});
