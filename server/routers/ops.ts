/**
 * Haki Navigator — Operational Intelligence tRPC Router
 * Phase 23: Operational Intelligence, Observability & Continuous Learning
 *
 * ARCHITECTURAL GUARANTEE:
 * This router NEVER modifies official CKM knowledge.
 * All writes go to ops_* tables only.
 * Signals create intelligence, not facts.
 *
 * Reconciled 2026-08-17 against verified live production schema
 * (haki-transfer-package/ARCHIVE/CANONICAL-TABLE-MATRIX.md) per the approved
 * MASTER/10 ops/pcp reconciliation report. Every procedure below now reads/
 * writes columns that actually exist in production (either the original flat
 * shape, or an approved Class-B expansion added in
 * drizzle/migrations/0005_ops_pcp_classb_expansion.sql). Raw string-built SQL
 * has been replaced with Drizzle's typed query builder / parameterized `sql`
 * template throughout, which structurally eliminates the unquoted-identifier
 * casing-fold bug class that caused most of the original mismatches.
 */

import { z } from "zod";
import { router, protectedProcedure, publicProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { sql, eq, and, or, desc, gte, inArray } from "drizzle-orm";
import {
  opsEntityStatus,
  opsStatusHistory,
  opsSignals,
  opsServicePerformance,
  opsQualityScores,
  opsCitizenExperiences,
  opsChangeIntelligence,
  opsRecommendations,
  opsAnalyticsSnapshots,
  opsAiLearningEvents,
  opsAiModelPerformance,
  ckmOrganisations,
  businessProfiles,
  businessServiceOfferings,
  businessLocations,
  businessFeedback,
  govEditorialTasks,
  institutions,
  analyticsEvents,
} from "../../drizzle/schema";
import { resolveOicViewTarget } from "../_core/orgAccess";
import { canAccess } from "../lib/entitlements";

// OIC Phase 3 data-provenance taxonomy — extends (does not replace) HAKI's
// existing dataStatus convention (cipe.ts/pel.ts/polls.ts's "recorded" |
// "illustrative"). Every field in getMyOrganizationOperations carries one of
// these so the UI never has to guess whether a number is real.
type OicDataProvenance =
  | "observed"              // directly recorded platform activity (a submitted signal, a citizen report)
  | "calculated"             // arithmetic over observed rows (rates, averages) done in this procedure
  | "derived"                // a trend/direction inferred from >=2 calculated periods
  | "organization_provided"  // the organization's own catalogue/location data
  | "unavailable";           // the capability exists but has zero rows for this organization yet

// ops_entity_status.operationalStatus is a free-form string (no enum
// constraint, no confirmed canonical vocabulary) — normalize into the 4
// buckets the Trust Governance Dashboard UI renders. Unrecognized/missing
// status is deliberately excluded from the bucket counts rather than guessed.
function normalizeStatusBucket(status: string | null | undefined): "open" | "closed" | "limited" | "critical" | null {
  if (!status) return null;
  const s = status.toLowerCase();
  if (["open", "operational", "available"].includes(s)) return "open";
  if (["closed", "unavailable"].includes(s)) return "closed";
  if (["limited", "limited_service", "degraded", "busy"].includes(s)) return "limited";
  if (["critical", "emergency_mode", "strike", "down"].includes(s)) return "critical";
  return null;
}

function scoreTier(score: number): "excellent" | "good" | "fair" | "poor" | "critical" {
  if (score >= 80) return "excellent";
  if (score >= 60) return "good";
  if (score >= 40) return "fair";
  if (score >= 20) return "poor";
  return "critical";
}

const entityRefSchema = z.object({
  entityType: z.string().min(1),
  entityId:   z.number().int().min(0),
});

const paginationSchema = z.object({
  limit:  z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

const jurisdictionSchema = z.object({
  jurisdictionCode: z.string().default("KE"),
});

// ─── Helper: compute statistical reliability ──────────────────────────────────
function getStatisticalReliability(sampleSize: number): string {
  if (sampleSize < 10)   return "insufficient_data";
  if (sampleSize < 50)   return "low";
  if (sampleSize < 200)  return "moderate";
  if (sampleSize < 1000) return "high";
  return "very_high";
}

// ─── Organization-wide Trust identity resolution ─────────────────────────────
// OPS's entityType/entityId columns are a generic (polymorphic) identity pair
// -- nothing in the OPS schema itself restricts them to government bodies.
// In practice, two conventions already coexist: the public Trust Profile
// (below) has always used entityType="organisation" with entityId =
// ckm_organisations.id (see the historical comment further down this file),
// while the OIC business dashboard's getMyOrganizationOperations uses
// entityType="business_profile" with entityId = business_profiles.id. Both
// are real, both are live code paths -- this resolver generalizes "which
// (entityType, entityId) does OPS use for this canonical organization" into
// one place, covering all three domain profiles, rather than adding a third
// bespoke convention or forcing everything through one of the existing two.
// A live audit (2026-08-27) found every ops_* table entirely empty for
// organisation data (ops_citizen_experiences' only 17 rows are unrelated
// "human_navigation_contract" telemetry) -- so this is a forward-looking,
// zero-data-migration-risk generalization, not a remap of real history.
export type OpsOrganizationKind = "government" | "business" | "institution";

export async function resolveOpsEntityForOrganization(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  organizationId: number,
): Promise<{ entityType: string; entityId: number; organizationKind: OpsOrganizationKind } | null> {
  const [ckmOrg] = await db.select({ id: ckmOrganisations.id }).from(ckmOrganisations)
    .where(eq(ckmOrganisations.organizationId, organizationId)).limit(1);
  if (ckmOrg) return { entityType: "organisation", entityId: ckmOrg.id, organizationKind: "government" };

  const [biz] = await db.select({ id: businessProfiles.id }).from(businessProfiles)
    .where(eq(businessProfiles.organizationId, organizationId)).limit(1);
  if (biz) return { entityType: "business_profile", entityId: biz.id, organizationKind: "business" };

  const [inst] = await db.select({ id: institutions.id }).from(institutions)
    .where(eq(institutions.organizationId, organizationId)).limit(1);
  if (inst) return { entityType: "institution", entityId: inst.id, organizationKind: "institution" };

  return null;
}

// ─── Honest assessment states (see AGENTS/trust-profile directive §4) ───────
// Absence of evidence is never treated as evidence of low trust. A numeric
// score is only ever shown when the underlying data can legitimately produce
// one -- these four states exist so the UI can say exactly which situation
// it's in, instead of collapsing "nothing has been assessed yet" and "we
// have a real low score" into the same visual treatment.
export type TrustAssessmentStatus = "assessed" | "limited_evidence" | "not_yet_assessed" | "unavailable";

function computeAssessmentStatus(evidence: {
  hasStatus: boolean;
  hasQualityScore: boolean;
  totalExperiences: number;
  hasPerformanceHistory: boolean;
  hasSignals: boolean;
  hasStatusHistory: boolean;
}): TrustAssessmentStatus {
  const signalCount = [
    evidence.hasStatus, evidence.hasQualityScore, evidence.hasPerformanceHistory,
    evidence.hasSignals, evidence.hasStatusHistory,
  ].filter(Boolean).length;

  if (signalCount === 0 && evidence.totalExperiences === 0) return "not_yet_assessed";
  if (signalCount <= 1 && evidence.totalExperiences < 10) return "limited_evidence";
  return "assessed";
}

// Shared by getOrganisationTrustProfile and getTrustProfileForOrganization --
// the actual OPS aggregation logic, unchanged from before this refactor
// except for the added assessmentStatus field. Do not duplicate this body;
// both procedures below call this one function.
async function computeTrustProfile(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  entityType: string,
  entityId: number,
  jurisdictionCode: string,
) {
  const statusRows = await db.select().from(opsEntityStatus)
    .where(and(eq(opsEntityStatus.entityType, entityType), eq(opsEntityStatus.entityId, entityId))).limit(1);
  const status = statusRows[0] ?? null;

  const performanceHistory = await db.select().from(opsServicePerformance)
    .where(and(eq(opsServicePerformance.entityType, entityType), eq(opsServicePerformance.entityId, entityId)))
    .limit(12);

  const qualityRows = await db.select().from(opsQualityScores)
    .where(and(eq(opsQualityScores.entityType, entityType), eq(opsQualityScores.entityId, entityId))).limit(1);
  const qualityScore = qualityRows[0] ?? null;

  // Provisional quality signal -- real win found while auditing live data
  // for the Executive Intelligence Architecture pass: ops_quality_scores is
  // the administratively-computed trust score, but has zero rows for every
  // organization in production (no scoring pipeline has ever run). Rather
  // than leave "Trust score" permanently blank, derive a disclosed,
  // honestly-labeled fallback from business_feedback -- real citizen
  // ratings submitted through the already-live StructuredFeedbackModal on
  // BusinessProfile.tsx (the same real query getMyOrganizationOperations's
  // serviceExperience.citizenFeedback already uses, reused here rather than
  // duplicated). Only computed when entityType is business_profile (the
  // only entity kind business_feedback's FK actually resolves); never
  // conflated with or overwriting the real qualityScore above -- the two
  // stay structurally distinct fields, so a caller can never confuse a
  // provisional signal for the administrative one.
  let provisionalQualitySignal: { avgRating: number; totalReports: number; methodology: string } | null = null;
  if (qualityScore == null && entityType === "business_profile") {
    const feedbackForSignal = await db.select({ rating: businessFeedback.rating })
      .from(businessFeedback)
      .where(and(eq(businessFeedback.businessProfileId, entityId), eq(businessFeedback.moderationStatus, "approved")));
    if (feedbackForSignal.length > 0) {
      const sum = feedbackForSignal.reduce((acc, f) => acc + (f.rating ?? 5), 0);
      provisionalQualitySignal = {
        avgRating: Number((sum / feedbackForSignal.length).toFixed(1)),
        totalReports: feedbackForSignal.length,
        methodology: "Mean of real citizen ratings (business_feedback), unweighted. Not the administratively-computed ops_quality_scores methodology.",
      };
    }
  }

  const expAggRows = await db.select({
    totalExperiences: sql<number>`COUNT(*)`,
    avgSatisfaction: sql<number>`AVG(${opsCitizenExperiences.satisfactionScore})`,
    avgEffort: sql<number>`AVG(${opsCitizenExperiences.effortScore})`,
    avgCompletionMins: sql<number>`AVG(${opsCitizenExperiences.completionTimeMinutes})`,
    completions: sql<number>`SUM(CASE WHEN ${opsCitizenExperiences.outcomeType} = 'journey_completed' THEN 1 ELSE 0 END)`,
    abandonments: sql<number>`SUM(CASE WHEN ${opsCitizenExperiences.outcomeType} = 'journey_abandoned' THEN 1 ELSE 0 END)`,
    integrityAlerts: sql<number>`SUM(CASE WHEN ${opsCitizenExperiences.outcomeType} IN ('broker_pressure','unofficial_payment_request') THEN 1 ELSE 0 END)`,
  }).from(opsCitizenExperiences).where(and(
    eq(opsCitizenExperiences.entityType, entityType), eq(opsCitizenExperiences.entityId, entityId), eq(opsCitizenExperiences.jurisdictionCode, jurisdictionCode)
  ));
  const experienceAggregates = expAggRows[0] ?? null;

  const outcomeDistribution = await db.select({
    outcomeType: opsCitizenExperiences.outcomeType,
    count: sql<number>`COUNT(*)`,
  }).from(opsCitizenExperiences)
    .where(and(
      eq(opsCitizenExperiences.entityType, entityType), eq(opsCitizenExperiences.entityId, entityId),
      gte(opsCitizenExperiences.createdAt, sql`NOW() - INTERVAL '90 days'`),
    ))
    .groupBy(opsCitizenExperiences.outcomeType).orderBy(sql`COUNT(*) DESC`);

  const recentSignals = await db.select({
    id: opsSignals.id, signalType: opsSignals.signalType, title: opsSignals.title,
    severity: opsSignals.severity, confidenceScore: opsSignals.confidenceScore,
    reviewStatus: opsSignals.reviewStatus, resolutionStatus: opsSignals.resolutionStatus, createdAt: opsSignals.createdAt,
  }).from(opsSignals)
    .where(and(
      eq(opsSignals.entityType, entityType), eq(opsSignals.entityId, entityId), eq(opsSignals.jurisdictionCode, jurisdictionCode),
      gte(opsSignals.createdAt, sql`NOW() - INTERVAL '30 days'`),
    ))
    .orderBy(desc(opsSignals.createdAt)).limit(10);

  // ops_change_intelligence has no entity linkage in production — this is
  // a jurisdiction-wide recent-changes feed, not entity-scoped (see
  // MASTER/10: no confirmed consumer needed entity scoping here).
  const changeIntelligence = await db.select({
    changeType: opsChangeIntelligence.changeType, impact: opsChangeIntelligence.impact,
    description: opsChangeIntelligence.description, createdAt: opsChangeIntelligence.createdAt,
  }).from(opsChangeIntelligence)
    .where(and(eq(opsChangeIntelligence.jurisdictionCode, jurisdictionCode), gte(opsChangeIntelligence.createdAt, sql`NOW() - INTERVAL '180 days'`)))
    .orderBy(desc(opsChangeIntelligence.createdAt)).limit(10);

  const statusHistory = await db.select({
    previousStatus: opsStatusHistory.previousStatus, newStatus: opsStatusHistory.newStatus,
    changedBy: opsStatusHistory.changedBy, reason: opsStatusHistory.reason, createdAt: opsStatusHistory.createdAt,
  }).from(opsStatusHistory)
    .where(and(eq(opsStatusHistory.entityType, entityType), eq(opsStatusHistory.entityId, entityId)))
    .orderBy(desc(opsStatusHistory.createdAt)).limit(10);

  const benchmarkRows = await db.select({
    sectorAvgScore: sql<number>`AVG(${opsQualityScores.score})`,
    sectorEntityCount: sql<number>`COUNT(DISTINCT ${opsQualityScores.entityId})`,
  }).from(opsQualityScores).where(and(eq(opsQualityScores.entityType, entityType), eq(opsQualityScores.jurisdictionCode, jurisdictionCode)));
  const sectorBenchmark = benchmarkRows[0] ?? null;

  const trendRows = await db.select({
    recentCompletionRate: sql<number>`AVG(CASE WHEN ${opsServicePerformance.periodStart} >= NOW() - INTERVAL '3 months' THEN ${opsServicePerformance.completionRatePct} END)`,
    previousCompletionRate: sql<number>`AVG(CASE WHEN ${opsServicePerformance.periodStart} < NOW() - INTERVAL '3 months' AND ${opsServicePerformance.periodStart} >= NOW() - INTERVAL '6 months' THEN ${opsServicePerformance.completionRatePct} END)`,
    recentMedianDays: sql<number>`AVG(CASE WHEN ${opsServicePerformance.periodStart} >= NOW() - INTERVAL '3 months' THEN ${opsServicePerformance.actualMedianDays} END)`,
    previousMedianDays: sql<number>`AVG(CASE WHEN ${opsServicePerformance.periodStart} < NOW() - INTERVAL '3 months' AND ${opsServicePerformance.periodStart} >= NOW() - INTERVAL '6 months' THEN ${opsServicePerformance.actualMedianDays} END)`,
  }).from(opsServicePerformance)
    .where(and(eq(opsServicePerformance.entityType, entityType), eq(opsServicePerformance.entityId, entityId), eq(opsServicePerformance.periodType, "monthly")));
  const trend = trendRows[0] ?? null;

  const totalExp = Number(experienceAggregates?.totalExperiences ?? 0);
  const reliability = getStatisticalReliability(totalExp);

  const recentRate = Number(trend?.recentCompletionRate ?? 0);
  const prevRate = Number(trend?.previousCompletionRate ?? 0);
  const trendDirection =
    !trend || (!recentRate && !prevRate) ? "insufficient_data"
    : recentRate > prevRate + 2 ? "improving"
    : recentRate < prevRate - 2 ? "declining"
    : "stable";

  const assessmentStatus = computeAssessmentStatus({
    hasStatus: !!status,
    hasQualityScore: !!qualityScore,
    totalExperiences: totalExp,
    hasPerformanceHistory: performanceHistory.length > 0,
    hasSignals: recentSignals.length > 0,
    hasStatusHistory: statusHistory.length > 0,
  });

  return {
    entityType, entityId, jurisdictionCode, status, qualityScore, provisionalQualitySignal, sectorBenchmark,
    performanceHistory, trend: { ...trend, direction: trendDirection },
    experienceAggregates, outcomeDistribution, recentSignals, changeIntelligence, statusHistory,
    statisticalReliability: reliability, generatedAt: new Date().toISOString(),
    assessmentStatus,
  };
}

// ─── Router ───────────────────────────────────────────────────────────────────

export const opsRouter = router({

  // ── Stage 1: Operational Observability ──────────────────────────────────────

  getEntityStatus: publicProcedure
    .input(entityRefSchema)
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const rows = await db.select().from(opsEntityStatus)
        .where(and(eq(opsEntityStatus.entityType, input.entityType), eq(opsEntityStatus.entityId, input.entityId)))
        .limit(1);
      return rows[0] ?? null;
    }),

  getEntityStatusBatch: publicProcedure
    .input(z.object({ entities: z.array(entityRefSchema) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db || !input.entities.length) return [];
      const conditions = input.entities.map(e =>
        and(eq(opsEntityStatus.entityType, e.entityType), eq(opsEntityStatus.entityId, e.entityId))
      );
      return db.select().from(opsEntityStatus).where(or(...conditions));
    }),

  upsertEntityStatus: protectedProcedure
    .input(z.object({
      ...entityRefSchema.shape,
      entitySlug:            z.string().optional(),
      jurisdictionCode:      z.string().default("KE"),
      operationalStatus:     z.string(),
      availabilityScore:     z.number().min(0).max(100).optional(),
      citizenSatisfaction:   z.number().min(0).max(5).optional(),
      operationalConfidence: z.number().min(0).max(100).default(50),
      statusMessage:         z.string().optional(),
      recommendedActions:    z.array(z.string()).optional(),
      alternativeLocations:  z.array(z.string()).optional(),
      verifiedByType:        z.string().default("system"),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };

      const existing = await db.select({ id: opsEntityStatus.id, operationalStatus: opsEntityStatus.operationalStatus })
        .from(opsEntityStatus)
        .where(and(eq(opsEntityStatus.entityType, input.entityType), eq(opsEntityStatus.entityId, input.entityId)))
        .limit(1);
      const previousStatus = existing[0]?.operationalStatus;

      const sharedFields = {
        operationalStatus: input.operationalStatus,
        availabilityPct: input.availabilityScore,
        statusMessage: input.statusMessage,
        citizenSatisfaction: input.citizenSatisfaction,
        operationalConfidence: input.operationalConfidence,
        recommendedActions: input.recommendedActions ? JSON.stringify(input.recommendedActions) : undefined,
        alternativeLocations: input.alternativeLocations ? JSON.stringify(input.alternativeLocations) : undefined,
        lastVerifiedAt: new Date(),
        updatedAt: new Date(),
      };

      if (existing.length > 0) {
        await db.update(opsEntityStatus).set(sharedFields)
          .where(and(eq(opsEntityStatus.entityType, input.entityType), eq(opsEntityStatus.entityId, input.entityId)));
      } else {
        await db.insert(opsEntityStatus).values({
          jurisdictionCode: input.jurisdictionCode,
          entityType: input.entityType,
          entityId: input.entityId,
          entitySlug: input.entitySlug,
          ...sharedFields,
        });
      }

      if (previousStatus !== undefined && previousStatus !== input.operationalStatus) {
        await db.insert(opsStatusHistory).values({
          jurisdictionCode: input.jurisdictionCode,
          entityType: input.entityType,
          entityId: input.entityId,
          entitySlug: input.entitySlug,
          previousStatus: previousStatus ?? null,
          newStatus: input.operationalStatus,
          changedBy: input.verifiedByType,
        });
      }

      return { success: true };
    }),

  getStatusHistory: publicProcedure
    .input(entityRefSchema.extend(paginationSchema.shape))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(opsStatusHistory)
        .where(and(eq(opsStatusHistory.entityType, input.entityType), eq(opsStatusHistory.entityId, input.entityId)))
        .orderBy(desc(opsStatusHistory.createdAt))
        .limit(input.limit).offset(input.offset);
    }),

  // ── Stage 2: Signal Engine ───────────────────────────────────────────────────

  submitSignal: publicProcedure
    .input(z.object({
      jurisdictionCode: z.string().default("KE"),
      entityType:       z.string().optional(),
      entityId:         z.number().optional(),
      signalSource:      z.string(),
      signalCategory:    z.string(),
      signalTitle:       z.string().optional(),
      signalBody:        z.string().optional(),
      severity:          z.enum(["info","warning","critical","emergency"]).default("info"),
      confidenceScore:   z.number().min(0).max(100).default(50),
      locationJson:      z.record(z.string(), z.unknown()).optional(),
      affectedEntities:  z.array(z.object({
        entityType: z.string(),
        entityId:   z.number(),
        entitySlug: z.string().optional(),
      })).optional(),
      estimatedDuration: z.number().optional(),
      expiresAt:         z.string().optional(),
      evidenceJson:      z.array(z.record(z.string(), z.unknown())).optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const primaryEntity = input.entityType && input.entityId !== undefined
        ? { entityType: input.entityType, entityId: input.entityId }
        : input.affectedEntities?.[0];

      await db.insert(opsSignals).values({
        jurisdictionCode: input.jurisdictionCode,
        signalType: input.signalCategory,
        entityType: primaryEntity?.entityType ?? null,
        entityId: primaryEntity?.entityId ?? null,
        severity: input.severity,
        title: input.signalTitle ?? input.signalCategory,
        description: input.signalBody ?? null,
        source: input.signalSource,
        originatorType: "citizen",
        confidenceScore: input.confidenceScore,
        locationJson: input.locationJson ? JSON.stringify(input.locationJson) : null,
        affectedEntities: input.affectedEntities ? JSON.stringify(input.affectedEntities) : null,
        estimatedDuration: input.estimatedDuration,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        evidenceJson: input.evidenceJson ? JSON.stringify(input.evidenceJson) : null,
        reviewStatus: "pending",
        status: "active",
      });
      return { success: true };
    }),

  listSignals: protectedProcedure
    .input(z.object({
      entityType:       z.string().optional(),
      entityId:         z.number().optional(),
      severity:         z.string().optional(),
      reviewStatus:     z.string().default("pending"),
      jurisdictionCode: z.string().default("KE"),
      ...paginationSchema.shape,
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions = [eq(opsSignals.jurisdictionCode, input.jurisdictionCode)];
      if (input.severity) conditions.push(eq(opsSignals.severity, input.severity));
      if (input.reviewStatus) conditions.push(eq(opsSignals.reviewStatus, input.reviewStatus));
      if (input.entityType) conditions.push(eq(opsSignals.entityType, input.entityType));
      if (input.entityId !== undefined) conditions.push(eq(opsSignals.entityId, input.entityId));

      return db.select().from(opsSignals).where(and(...conditions))
        .orderBy(sql`CASE ${opsSignals.severity} WHEN 'emergency' THEN 1 WHEN 'critical' THEN 2 WHEN 'warning' THEN 3 WHEN 'info' THEN 4 ELSE 5 END`, desc(opsSignals.createdAt))
        .limit(input.limit).offset(input.offset);
    }),

  reviewSignal: protectedProcedure
    .input(z.object({
      signalId:     z.number(),
      reviewStatus: z.enum(["accepted","rejected","under_review","expired"]),
      reviewNotes:  z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.update(opsSignals).set({
        reviewStatus: input.reviewStatus,
        reviewedById: ctx.user?.id ?? null,
        reviewedAt: new Date(),
        reviewNotes: input.reviewNotes ?? null,
        resolutionStatus: input.reviewStatus === "accepted" ? "resolved" : null,
      }).where(eq(opsSignals.id, input.signalId));
      return { success: true };
    }),

  // ── Stage 3: Service Performance Engine ──────────────────────────────────────

  getServicePerformance: publicProcedure
    .input(entityRefSchema.extend({
      periodType: z.enum(["daily","weekly","monthly","quarterly","annual"]).default("monthly"),
      limit:      z.number().default(12),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(opsServicePerformance)
        .where(and(
          eq(opsServicePerformance.entityType, input.entityType),
          eq(opsServicePerformance.entityId, input.entityId),
          eq(opsServicePerformance.periodType, input.periodType),
        ))
        .orderBy(desc(opsServicePerformance.periodStart))
        .limit(input.limit);
    }),

  upsertServicePerformance: protectedProcedure
    .input(z.object({
      ...entityRefSchema.shape,
      entitySlug:             z.string().optional(),
      jurisdictionCode:       z.string().default("KE"),
      periodType:             z.string(),
      periodStart:            z.string(),
      periodEnd:              z.string(),
      officialTimelineDays:   z.number().optional(),
      actualMedianDays:       z.number().optional(),
      actualP90Days:          z.number().optional(),
      totalRequests:          z.number().default(0),
      completedRequests:      z.number().default(0),
      failedRequests:         z.number().default(0),
      abandonedRequests:      z.number().default(0),
      repeatVisits:           z.number().default(0),
      avgOfficeVisits:        z.number().optional(),
      avgWaitTimeMinutes:     z.number().optional(),
      citizenEffortScore:     z.number().optional(),
      resolutionQualityScore: z.number().optional(),
      operationalStabilityPct: z.number().optional(),
      uptimePct:              z.number().optional(),
      sampleSize:             z.number().default(0),
      confidenceScore:        z.number().default(50),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const completionRatePct = input.totalRequests > 0 ? (input.completedRequests / input.totalRequests) * 100 : null;
      const failureRatePct = input.totalRequests > 0 ? (input.failedRequests / input.totalRequests) * 100 : null;
      const abandonmentRatePct = input.totalRequests > 0 ? (input.abandonedRequests / input.totalRequests) * 100 : null;

      const values = {
        jurisdictionCode: input.jurisdictionCode,
        entityType: input.entityType,
        entityId: input.entityId,
        entitySlug: input.entitySlug,
        periodType: input.periodType,
        periodStart: new Date(input.periodStart),
        periodEnd: new Date(input.periodEnd),
        officialTimelineDays: input.officialTimelineDays,
        actualMedianDays: input.actualMedianDays,
        actualP90Days: input.actualP90Days,
        totalRequests: input.totalRequests,
        completedRequests: input.completedRequests,
        failedRequests: input.failedRequests,
        abandonedRequests: input.abandonedRequests,
        repeatVisits: input.repeatVisits,
        completionRatePct,
        failureRatePct,
        abandonmentRatePct,
        avgOfficeVisits: input.avgOfficeVisits,
        avgWaitTimeMinutes: input.avgWaitTimeMinutes,
        citizenEffortScore: input.citizenEffortScore,
        resolutionQualityScore: input.resolutionQualityScore,
        operationalStabilityPct: input.operationalStabilityPct,
        uptimePct: input.uptimePct,
        sampleSize: input.sampleSize,
        confidenceScore: input.confidenceScore,
        updatedAt: new Date(),
      };

      await db.insert(opsServicePerformance).values(values)
        .onConflictDoUpdate({
          target: [opsServicePerformance.entityType, opsServicePerformance.entityId, opsServicePerformance.periodType, opsServicePerformance.periodStart],
          set: values,
        });
      return { success: true };
    }),

  // Stage 4 (real-time status ping / "reportStatusEvent") retired: it wrote to
  // ops_status_events, a table that was documented/planned (Phase 23 cert doc,
  // 0008 migration) but never provisioned in production, and had zero UI
  // caller — confirmed dead code via the MASTER/10 reconciliation. Status
  // changes are recorded through upsertEntityStatus + ops_status_history above.

  // ── Stage 5: Citizen Experience Engine ───────────────────────────────────────

  recordExperience: publicProcedure
    .input(z.object({
      ...entityRefSchema.shape,
      entitySlug:           z.string().optional(),
      jurisdictionCode:     z.string().default("KE"),
      workflowSlug:         z.string().optional(),
      outcomeType:          z.string(),
      sessionHash:          z.string().optional(),
      countyCode:           z.string().optional(),
      deviceType:           z.string().optional(),
      networkType:          z.string().optional(),
      satisfactionScore:    z.number().min(1).max(5).optional(),
      effortScore:          z.number().min(1).max(5).optional(),
      completionTimeMinutes: z.number().optional(),
      stepsCompleted:       z.number().optional(),
      totalSteps:           z.number().optional(),
      feedbackText:         z.string().max(1000).optional(),
      feedbackLanguage:     z.string().default("en"),
      consentGiven:         z.boolean().default(false),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      try {
        await db.insert(opsCitizenExperiences).values({
          jurisdictionCode: input.jurisdictionCode,
          entityType: input.entityType,
          entityId: input.entityId,
          entitySlug: input.entitySlug,
          workflowSlug: input.workflowSlug,
          outcomeType: input.outcomeType,
          sessionHash: input.sessionHash,
          countyCode: input.countyCode,
          deviceType: input.deviceType ?? "mobile",
          networkType: input.networkType ?? "online",
          satisfactionScore: input.satisfactionScore,
          effortScore: input.effortScore,
          completionTimeMinutes: input.completionTimeMinutes,
          stepsCompleted: input.stepsCompleted,
          totalSteps: input.totalSteps,
          feedbackText: input.feedbackText,
          feedbackLanguage: input.feedbackLanguage,
          isAnonymised: true,
          consentGiven: input.consentGiven,
        });
        return { success: true };
      } catch (err) {
        // This procedure is called from live navigation telemetry
        // (useHumanNavigationDisclosureTelemetry.ts) on every page transition —
        // a DB hiccup here must not break navigation, but (unlike the previous
        // implementation) the failure is now surfaced via success:false and a
        // warning log rather than silently reported as success. See MASTER/10:
        // this procedure was found silently dropping live citizen telemetry due
        // to an unquoted-identifier bug that is now fixed by the typed insert
        // above; this catch remains only for genuine DB unavailability.
        console.warn("[ops.recordExperience] Write failed:", (err as Error).message);
        return { success: false };
      }
    }),

  getExperienceSummary: publicProcedure
    .input(entityRefSchema.extend({ jurisdictionCode: z.string().default("KE") }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { byOutcome: [], totals: null, statisticalReliability: "insufficient_data" };
      const filter = and(eq(opsCitizenExperiences.entityType, input.entityType), eq(opsCitizenExperiences.entityId, input.entityId));

      const byOutcome = await db.select({
        outcomeType: opsCitizenExperiences.outcomeType,
        count: sql<number>`COUNT(*)`,
        avgSatisfaction: sql<number>`AVG(${opsCitizenExperiences.satisfactionScore})`,
        avgEffort: sql<number>`AVG(${opsCitizenExperiences.effortScore})`,
        avgCompletionMins: sql<number>`AVG(${opsCitizenExperiences.completionTimeMinutes})`,
      }).from(opsCitizenExperiences).where(filter)
        .groupBy(opsCitizenExperiences.outcomeType)
        .orderBy(sql`COUNT(*) DESC`);

      const totalsRows = await db.select({
        totalExperiences: sql<number>`COUNT(*)`,
        overallSatisfaction: sql<number>`AVG(${opsCitizenExperiences.satisfactionScore})`,
        overallEffort: sql<number>`AVG(${opsCitizenExperiences.effortScore})`,
        completions: sql<number>`SUM(CASE WHEN ${opsCitizenExperiences.outcomeType} = 'journey_completed' THEN 1 ELSE 0 END)`,
        abandonments: sql<number>`SUM(CASE WHEN ${opsCitizenExperiences.outcomeType} = 'journey_abandoned' THEN 1 ELSE 0 END)`,
      }).from(opsCitizenExperiences).where(filter);
      const totals = totalsRows[0] ?? null;

      return {
        byOutcome,
        totals,
        statisticalReliability: getStatisticalReliability(Number(totals?.totalExperiences ?? 0)),
      };
    }),

  // ── Stage 6: Operational Quality Engine ──────────────────────────────────────
  // Production's ops_quality_scores table is a single flat `score` column, not
  // the 10-dimension breakdown this procedure originally computed toward — and
  // no caller populates the richer write path. Per the approved reconciliation
  // (Class C: no confirmed consumer for the per-dimension write), the
  // computation capability is preserved (still accepts and averages all 10
  // input dimensions) while the persistence honestly reconnects to the one
  // column that actually exists, instead of inventing new schema for an
  // unused write path.

  computeOpsQuality: protectedProcedure
    .input(z.object({
      ...entityRefSchema.shape,
      entitySlug:             z.string().optional(),
      jurisdictionCode:       z.string().default("KE"),
      informationQuality:     z.number().min(0).max(100),
      operationalQuality:     z.number().min(0).max(100),
      serviceQuality:         z.number().min(0).max(100),
      experienceQuality:      z.number().min(0).max(100),
      infrastructureQuality:  z.number().min(0).max(100),
      accessibilityQuality:   z.number().min(0).max(100),
      timeliness:             z.number().min(0).max(100),
      consistency:            z.number().min(0).max(100),
      availability:           z.number().min(0).max(100),
      responsiveness:         z.number().min(0).max(100),
      sampleSize:             z.number().default(0),
      confidenceScore:        z.number().default(50),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false, overallOpsScore: 0, requiresAdditionalEvidence: true };
      const scores = [
        input.informationQuality, input.operationalQuality, input.serviceQuality,
        input.experienceQuality, input.infrastructureQuality, input.accessibilityQuality,
        input.timeliness, input.consistency, input.availability, input.responsiveness,
      ];
      const overallOpsScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
      const requiresAdditionalEvidence = input.confidenceScore < 40 || input.sampleSize < 10;

      await db.insert(opsQualityScores).values({
        jurisdictionCode: input.jurisdictionCode,
        entityType: input.entityType,
        entityId: input.entityId,
        score: overallOpsScore,
        updatedAt: new Date(),
      });
      return { success: true, overallOpsScore, requiresAdditionalEvidence };
    }),

  // ── Stage 7: Change Intelligence ─────────────────────────────────────────────
  // Production's ops_change_intelligence has no entity linkage (entityType/
  // entityId/entitySlug never existed) and no severity/confidence/evidence
  // columns — only (jurisdictionCode, changeType, title, description, impact,
  // createdAt). No caller was found for either the write (flagChange) or the
  // entity-scoped read (listChangeIntelligence) requiring the richer shape,
  // so per the approved reconciliation this stays flat (Class A rename only,
  // no Class-B expansion).

  flagChange: publicProcedure
    .input(z.object({
      ...entityRefSchema.shape,
      changeType:      z.string(),
      description:     z.string(),
      severity:        z.enum(["info","warning","critical"]).default("warning"),
      jurisdictionCode: z.string().default("KE"),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(opsChangeIntelligence).values({
        jurisdictionCode: input.jurisdictionCode,
        changeType: input.changeType,
        title: `${input.entityType} #${input.entityId}: ${input.changeType}`,
        description: input.description,
        impact: input.severity,
      });
      // ALWAYS create a governance review task — never auto-publish. Writes
      // into governance.ts's real gov_editorial_tasks table (Deferred Work
      // Audit remediation Phase 1 provisioned it and moved this router onto
      // Drizzle's query builder — no more raw SQL for this write either).
      await db.insert(govEditorialTasks).values({
        entityType: input.entityType, entityId: input.entityId,
        taskType: "review_change_intelligence", priority: input.severity,
        notes: `Operational change detected: ${input.changeType} — ${input.description}`,
      }).catch((err: Error) => {
        console.warn("[ops.flagChange] gov_editorial_tasks write failed:", err.message);
      });
      return { success: true };
    }),

  listChangeIntelligence: protectedProcedure
    .input(z.object({
      jurisdictionCode: z.string().default("KE"),
      ...paginationSchema.shape,
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(opsChangeIntelligence)
        .where(eq(opsChangeIntelligence.jurisdictionCode, input.jurisdictionCode))
        .orderBy(sql`CASE ${opsChangeIntelligence.impact} WHEN 'critical' THEN 1 WHEN 'warning' THEN 2 WHEN 'medium' THEN 3 WHEN 'info' THEN 4 ELSE 5 END`, desc(opsChangeIntelligence.createdAt))
        .limit(input.limit).offset(input.offset);
    }),

  // ── Stage 8: Decision Support Engine ─────────────────────────────────────────
  // Production's ops_recommendations is flat (jurisdictionCode, category, title,
  // description, priority, createdAt) — no isActive/validUntil/entity-context/
  // confidenceScore columns. getRecommendations has a live caller
  // (OpsEntityPanel.tsx); upsertRecommendation does not. Per the approved
  // reconciliation (Class A only, no confirmed consumer for the richer write),
  // both are reconnected to the real flat shape.

  getRecommendations: publicProcedure
    .input(z.object({
      category:         z.string().optional(),
      jurisdictionCode: z.string().default("KE"),
      limit:            z.number().default(5),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions = [eq(opsRecommendations.jurisdictionCode, input.jurisdictionCode)];
      if (input.category) conditions.push(eq(opsRecommendations.category, input.category));
      return db.select().from(opsRecommendations).where(and(...conditions))
        .orderBy(desc(opsRecommendations.createdAt)).limit(input.limit);
    }),

  upsertRecommendation: protectedProcedure
    .input(z.object({
      jurisdictionCode: z.string().default("KE"),
      category:         z.string(),
      title:            z.string(),
      description:      z.string(),
      priority:         z.string().default("medium"),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(opsRecommendations).values({
        jurisdictionCode: input.jurisdictionCode,
        category: input.category,
        title: input.title,
        description: input.description,
        priority: input.priority,
      });
      return { success: true };
    }),

  // ── Stage 9: Analytics Platform ──────────────────────────────────────────────
  // Production's ops_analytics_snapshots is flat (jurisdictionCode, metric,
  // value, snapshotDate) with no dimension/period/publishability columns and no
  // confirmed caller for either procedure — reconnected to the real shape,
  // upsert semantics dropped (no evidence any caller relies on them).

  getAnalyticsSnapshot: publicProcedure
    .input(z.object({
      metric:           z.string(),
      jurisdictionCode: z.string().default("KE"),
      limit:            z.number().default(12),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(opsAnalyticsSnapshots)
        .where(and(eq(opsAnalyticsSnapshots.jurisdictionCode, input.jurisdictionCode), eq(opsAnalyticsSnapshots.metric, input.metric)))
        .orderBy(desc(opsAnalyticsSnapshots.snapshotDate)).limit(input.limit);
    }),

  writeAnalyticsSnapshot: protectedProcedure
    .input(z.object({
      jurisdictionCode: z.string().default("KE"),
      metric:           z.string(),
      value:            z.number(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(opsAnalyticsSnapshots).values({
        jurisdictionCode: input.jurisdictionCode,
        metric: input.metric,
        value: input.value,
      });
      return { success: true };
    }),

  // ── Stage 10: AI Continuous Learning ─────────────────────────────────────────
  // Production's ops_ai_learning_events is flat (jurisdictionCode, eventType,
  // details, createdAt) with no confirmed caller — the richer predicted/actual/
  // delta context this procedure originally modeled is preserved by folding it
  // into the single `details` text column as JSON, rather than expanding
  // schema for an unused write path.

  recordLearningEvent: publicProcedure
    .input(z.object({
      jurisdictionCode: z.string().default("KE"),
      eventType:        z.string(),
      sessionHash:      z.string().optional(),
      contextJson:      z.record(z.string(), z.unknown()).optional(),
      signalType:       z.enum(["positive","negative","neutral","correction"]).default("neutral"),
      signalStrength:   z.number().min(0).max(100).default(50),
      outcomeJson:      z.record(z.string(), z.unknown()).optional(),
      predictedJson:    z.record(z.string(), z.unknown()).optional(),
      actualJson:       z.record(z.string(), z.unknown()).optional(),
      modelVersion:     z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const details = JSON.stringify({
        sessionHash: input.sessionHash,
        contextJson: input.contextJson,
        signalType: input.signalType,
        signalStrength: input.signalStrength,
        outcomeJson: input.outcomeJson,
        predictedJson: input.predictedJson,
        actualJson: input.actualJson,
        modelVersion: input.modelVersion,
      });
      await db.insert(opsAiLearningEvents).values({
        jurisdictionCode: input.jurisdictionCode,
        eventType: input.eventType,
        details,
      });
      return { success: true };
    }),

  getAIModelPerformance: protectedProcedure
    .input(z.object({
      model:            z.string().optional(),
      jurisdictionCode: z.string().default("KE"),
      limit:            z.number().default(20),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions = [eq(opsAiModelPerformance.jurisdictionCode, input.jurisdictionCode)];
      if (input.model) conditions.push(eq(opsAiModelPerformance.model, input.model));
      return db.select().from(opsAiModelPerformance).where(and(...conditions))
        .orderBy(desc(opsAiModelPerformance.createdAt)).limit(input.limit);
    }),

  // ── Operational Intelligence Dashboard ───────────────────────────────────────

  getDashboardStats: protectedProcedure
    .input(jurisdictionSchema)
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const jc = input.jurisdictionCode;

      const statusDist = await db.select({
        operationalStatus: opsEntityStatus.operationalStatus,
        count: sql<number>`COUNT(*)`,
      }).from(opsEntityStatus).where(eq(opsEntityStatus.jurisdictionCode, jc)).groupBy(opsEntityStatus.operationalStatus);

      const signalStats = await db.select({
        reviewStatus: opsSignals.reviewStatus,
        severity: opsSignals.severity,
        count: sql<number>`COUNT(*)`,
      }).from(opsSignals).where(eq(opsSignals.jurisdictionCode, jc)).groupBy(opsSignals.reviewStatus, opsSignals.severity);

      const experienceStatsRows = await db.select({
        total: sql<number>`COUNT(*)`,
        avgSatisfaction: sql<number>`AVG(${opsCitizenExperiences.satisfactionScore})`,
        completions: sql<number>`SUM(CASE WHEN ${opsCitizenExperiences.outcomeType} = 'journey_completed' THEN 1 ELSE 0 END)`,
        alerts: sql<number>`SUM(CASE WHEN ${opsCitizenExperiences.outcomeType} IN ('broker_pressure','unofficial_payment_request') THEN 1 ELSE 0 END)`,
      }).from(opsCitizenExperiences).where(eq(opsCitizenExperiences.jurisdictionCode, jc));

      const changeFlags = await db.select({
        impact: opsChangeIntelligence.impact,
        count: sql<number>`COUNT(*)`,
      }).from(opsChangeIntelligence).where(eq(opsChangeIntelligence.jurisdictionCode, jc)).groupBy(opsChangeIntelligence.impact);

      const aiEvents = await db.select({
        eventType: opsAiLearningEvents.eventType,
        count: sql<number>`COUNT(*)`,
      }).from(opsAiLearningEvents).where(eq(opsAiLearningEvents.jurisdictionCode, jc)).groupBy(opsAiLearningEvents.eventType);

      return {
        statusDistribution: statusDist,
        signalStats,
        experienceStats: experienceStatsRows[0] ?? null,
        changeFlags,
        aiLearningEvents: aiEvents,
      };
    }),

  // ── Trust Infrastructure: Organisation Trust Profile ─────────────────────────
  // Aggregates OPS intelligence for a single organisation. Reads from the
  // reconciled ops tables above (flat where no B-class expansion was
  // approved, expanded where a live consumer justified it — see MASTER/10).
  getOrganisationTrustProfile: publicProcedure
    .input(z.object({
      entityType:       z.string().default("organisation"),
      entityId:         z.number().int().min(0),
      jurisdictionCode: z.string().default("KE"),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      return computeTrustProfile(db, input.entityType, input.entityId, input.jurisdictionCode);
    }),

  // Organization-wide counterpart, added 2026-08-27: takes the canonical
  // organizations.id (works for a business, institution, or government body
  // alike) instead of requiring the caller to already know OPS's internal
  // entityType/entityId convention. Reuses computeTrustProfile exactly as
  // getOrganisationTrustProfile above does -- no second scoring engine, no
  // duplicate trust tables. See resolveOpsEntityForOrganization for how the
  // canonical id maps to an OPS identity.
  getTrustProfileForOrganization: publicProcedure
    .input(z.object({
      organizationId:   z.number().int().min(0),
      jurisdictionCode: z.string().default("KE"),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { assessmentStatus: "unavailable" as const, unavailableReason: "database_unavailable" as const };

      const resolved = await resolveOpsEntityForOrganization(db, input.organizationId);
      if (!resolved) {
        return { assessmentStatus: "unavailable" as const, unavailableReason: "no_organization_profile" as const };
      }

      const profile = await computeTrustProfile(db, resolved.entityType, resolved.entityId, input.jurisdictionCode);
      return { ...profile, organizationKind: resolved.organizationKind };
    }),

  // ── Trust Governance Dashboard ────────────────────────────────────────────────
  // MASTER/10 Track 4.2: real aggregation, replacing the previous hardcoded
  // stub. Entity identity/sector comes from ckm_organisations (the real
  // canonical registry — confirmed via OrganisationTrustProfilePage.tsx's
  // established entityType="organisation"/entityId=ckmOrganisation.id
  // convention); operational intelligence comes from the reconciled ops_*
  // tables, left-joined in application code since most organisations
  // currently have no OPS telemetry yet — those rows are honestly excluded
  // from score/status aggregates rather than defaulted to a fabricated value.
  // trend30Days is intentionally always empty: no daily-snapshot table is
  // populated anywhere in the schema (ops_analytics_snapshots is unpopulated
  // per the ops/pcp reconciliation), and inventing a trend line would violate
  // the platform's no-fabricated-data standard. The frontend already renders
  // that section conditionally on a non-empty array.
  getTrustGovernanceDashboard: publicProcedure
    .input(z.object({
      jurisdictionCode: z.string().default("KE"),
      sector:           z.string().optional(),
      limit:            z.number().default(10),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      const empty = {
        platform: {
          totalEntities: 0, avgAvailability: 0, avgConfidence: 0, avgSatisfaction: null as number | null,
          statusBreakdown: { open: 0, closed: 0, limited: 0, critical: 0 },
          tierDistribution: { excellent: 0, good: 0, fair: 0, poor: 0, critical: 0 },
        },
        sectorBreakdown: [] as any[], topOrganisations: [] as any[], bottomOrganisations: [] as any[],
        trend30Days: [] as any[], recentCriticalSignals: [] as any[],
        generatedAt: new Date().toISOString(),
      };
      if (!db) return empty;
      const { jurisdictionCode: jc, sector, limit } = input;

      const orgConditions = [eq(ckmOrganisations.jurisdictionCode, jc), eq(ckmOrganisations.isActive, true)];
      if (sector) orgConditions.push(eq(ckmOrganisations.orgType, sector));
      const orgs = await db.select({
        id: ckmOrganisations.id, slug: ckmOrganisations.slug, name: ckmOrganisations.name, orgType: ckmOrganisations.orgType,
      }).from(ckmOrganisations).where(and(...orgConditions));

      if (orgs.length === 0) return empty;

      const [statusRows, qualityRows, expRows, signalRows] = await Promise.all([
        db.select({
          entityId: opsEntityStatus.entityId, operationalStatus: opsEntityStatus.operationalStatus,
          availabilityPct: opsEntityStatus.availabilityPct, operationalConfidence: opsEntityStatus.operationalConfidence,
          updatedAt: opsEntityStatus.updatedAt,
        }).from(opsEntityStatus).where(and(eq(opsEntityStatus.entityType, "organisation"), eq(opsEntityStatus.jurisdictionCode, jc))),
        db.select({
          entityId: opsQualityScores.entityId, score: opsQualityScores.score, updatedAt: opsQualityScores.updatedAt,
        }).from(opsQualityScores).where(and(eq(opsQualityScores.entityType, "organisation"), eq(opsQualityScores.jurisdictionCode, jc))),
        db.select({
          entityId: opsCitizenExperiences.entityId,
          avgSatisfaction: sql<number>`AVG(${opsCitizenExperiences.satisfactionScore})`,
        }).from(opsCitizenExperiences)
          .where(and(eq(opsCitizenExperiences.entityType, "organisation"), eq(opsCitizenExperiences.jurisdictionCode, jc)))
          .groupBy(opsCitizenExperiences.entityId),
        db.select({
          id: opsSignals.id, title: opsSignals.title, description: opsSignals.description,
          severity: opsSignals.severity, entityId: opsSignals.entityId, createdAt: opsSignals.createdAt,
        }).from(opsSignals)
          .where(and(
            eq(opsSignals.entityType, "organisation"), eq(opsSignals.jurisdictionCode, jc),
            sql`${opsSignals.severity} IN ('critical','emergency')`,
            gte(opsSignals.createdAt, sql`NOW() - INTERVAL '7 days'`),
          ))
          .orderBy(desc(opsSignals.createdAt)).limit(20),
      ]);

      const statusByEntity = new Map<number | null, (typeof statusRows)[number]>(statusRows.map(r => [r.entityId, r]));
      const qualityByEntity = new Map<number | null, (typeof qualityRows)[number]>(qualityRows.map(r => [r.entityId, r]));
      const expByEntity = new Map<number | null, (typeof expRows)[number]>(expRows.map(r => [r.entityId, r]));
      const orgById = new Map<number, (typeof orgs)[number]>(orgs.map(o => [o.id, o]));

      const enriched = orgs.map(org => {
        const status = statusByEntity.get(org.id);
        const quality = qualityByEntity.get(org.id);
        const exp = expByEntity.get(org.id);
        return {
          org, status,
          statusBucket: normalizeStatusBucket(status?.operationalStatus),
          score: quality?.score ?? null,
          availabilityPct: status?.availabilityPct ?? null,
          confidence: status?.operationalConfidence ?? null,
          satisfaction: exp?.avgSatisfaction != null ? Number(exp.avgSatisfaction) : null,
          updatedAt: quality?.updatedAt ?? status?.updatedAt ?? null,
        };
      });

      const withScore = enriched.filter(e => e.score != null);
      const withAvailability = enriched.filter(e => e.availabilityPct != null);
      const withConfidence = enriched.filter(e => e.confidence != null);
      const withSatisfaction = enriched.filter(e => e.satisfaction != null);
      const avg = (arr: number[]) => arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0;

      const statusBreakdown = { open: 0, closed: 0, limited: 0, critical: 0 };
      for (const e of enriched) if (e.statusBucket) statusBreakdown[e.statusBucket]++;

      const tierDistribution = { excellent: 0, good: 0, fair: 0, poor: 0, critical: 0 };
      for (const e of withScore) tierDistribution[scoreTier(e.score!)]++;

      const sectorMap = new Map<string, typeof enriched>();
      for (const e of enriched) {
        const list = sectorMap.get(e.org.orgType) ?? [];
        list.push(e);
        sectorMap.set(e.org.orgType, list);
      }
      const sectorBreakdown = [...sectorMap.entries()].map(([sectorName, list]) => {
        const scored = list.filter(e => e.score != null);
        const confidenced = list.filter(e => e.confidence != null);
        return {
          sector: sectorName,
          entityCount: list.length,
          avgScore: avg(scored.map(e => e.score!)),
          countOpen: list.filter(e => e.statusBucket === "open").length,
          avgConfidence: avg(confidenced.map(e => e.confidence!)),
        };
      });

      const ranked = [...withScore].sort((a, b) => (b.score! - a.score!));
      const toOrgRow = (e: typeof enriched[number]) => ({
        entityId: e.org.id, entitySlug: e.org.slug, entityName: e.org.name, sector: e.org.orgType,
        availabilityScore: e.score!, confidence: e.confidence ?? 0, satisfaction: e.satisfaction,
        status: e.statusBucket ?? "unknown", updatedAt: (e.updatedAt ?? new Date()).toISOString(),
      });
      const topOrganisations = ranked.slice(0, limit).map(toOrgRow);
      const bottomOrganisations = ranked.slice(-limit).reverse().map(toOrgRow);

      const recentCriticalSignals = signalRows.map(sig => ({
        id: sig.id,
        title: sig.title,
        summary: sig.description ?? sig.title,
        severity: sig.severity,
        entityName: (sig.entityId != null ? orgById.get(sig.entityId)?.name : null) ?? "Unknown organisation",
        createdAt: sig.createdAt!.toISOString(),
      }));

      return {
        platform: {
          totalEntities: orgs.length,
          avgAvailability: avg(withAvailability.map(e => e.availabilityPct!)),
          avgConfidence: avg(withConfidence.map(e => e.confidence!)),
          avgSatisfaction: withSatisfaction.length ? Number((withSatisfaction.reduce((a, e) => a + e.satisfaction!, 0) / withSatisfaction.length).toFixed(1)) : null,
          statusBreakdown,
          tierDistribution,
        },
        sectorBreakdown,
        topOrganisations,
        bottomOrganisations,
        trend30Days: [] as Array<{ day: string; avgScore: number }>,
        recentCriticalSignals,
        generatedAt: new Date().toISOString(),
      };
    }),

  // ── Trust Intelligence Dashboard (Sprint 02) ─────────────────────────────────
  // Answers: "What is happening inside this organisation over time?"
  getOrganisationTrustDashboard: publicProcedure
    .input(z.object({
      entityType:       z.string().min(1),
      entityId:         z.number().int().min(0),
      jurisdictionCode: z.string().default("KE"),
      months:           z.number().int().min(1).max(24).default(12),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const { entityType, entityId, jurisdictionCode, months } = input;
      const sinceMonths = sql.raw(`NOW() - INTERVAL '${months} months'`);

      const trustTrend = await db.select({
        period: sql<string>`TO_CHAR(${opsServicePerformance.periodStart}, 'YYYY-MM')`,
        completionRatePct: opsServicePerformance.completionRatePct,
        actualMedianDays: opsServicePerformance.actualMedianDays,
        slaCompliancePct: opsServicePerformance.slaCompliancePct,
        totalRequests: opsServicePerformance.totalRequests,
        totalCompleted: opsServicePerformance.completedRequests,
        totalAbandoned: opsServicePerformance.abandonedRequests,
        totalDelayed: opsServicePerformance.totalDelayed,
      }).from(opsServicePerformance)
        .where(and(
          eq(opsServicePerformance.entityType, entityType), eq(opsServicePerformance.entityId, entityId),
          eq(opsServicePerformance.periodType, "monthly"), gte(opsServicePerformance.periodStart, sinceMonths),
        ))
        .orderBy(opsServicePerformance.periodStart);

      const opsRows = await db.select({
        operationalStatus: opsEntityStatus.operationalStatus, availabilityPct: opsEntityStatus.availabilityPct,
        avgResponseHours: opsEntityStatus.avgResponseHours, backlogCount: opsEntityStatus.backlogCount,
        lastVerifiedAt: opsEntityStatus.lastVerifiedAt, updatedAt: opsEntityStatus.updatedAt,
      }).from(opsEntityStatus)
        .where(and(eq(opsEntityStatus.entityType, entityType), eq(opsEntityStatus.entityId, entityId)))
        .orderBy(desc(opsEntityStatus.updatedAt)).limit(1);
      const currentOps = opsRows[0] ?? null;

      const disruptions = await db.select({
        signalType: opsSignals.signalType, severity: opsSignals.severity, title: opsSignals.title,
        createdAt: opsSignals.createdAt, resolutionStatus: opsSignals.resolutionStatus, reviewNotes: opsSignals.reviewNotes,
      }).from(opsSignals)
        .where(and(
          eq(opsSignals.entityType, entityType), eq(opsSignals.entityId, entityId),
          sql`${opsSignals.severity} IN ('emergency','critical','warning')`, gte(opsSignals.createdAt, sinceMonths),
        ))
        .orderBy(desc(opsSignals.createdAt)).limit(20);

      const citizenTrend = await db.select({
        period: sql<string>`TO_CHAR(${opsCitizenExperiences.createdAt}, 'YYYY-MM')`,
        total: sql<number>`COUNT(*)`,
        avgSatisfaction: sql<number>`AVG(${opsCitizenExperiences.satisfactionScore})`,
        avgEffort: sql<number>`AVG(${opsCitizenExperiences.effortScore})`,
        completions: sql<number>`SUM(CASE WHEN ${opsCitizenExperiences.outcomeType} = 'journey_completed' THEN 1 ELSE 0 END)`,
        abandonments: sql<number>`SUM(CASE WHEN ${opsCitizenExperiences.outcomeType} = 'journey_abandoned' THEN 1 ELSE 0 END)`,
        integrityAlerts: sql<number>`SUM(CASE WHEN ${opsCitizenExperiences.outcomeType} IN ('broker_pressure','unofficial_payment_request') THEN 1 ELSE 0 END)`,
      }).from(opsCitizenExperiences)
        .where(and(eq(opsCitizenExperiences.entityType, entityType), eq(opsCitizenExperiences.entityId, entityId), gte(opsCitizenExperiences.createdAt, sinceMonths)))
        .groupBy(sql`TO_CHAR(${opsCitizenExperiences.createdAt}, 'YYYY-MM')`)
        .orderBy(sql`TO_CHAR(${opsCitizenExperiences.createdAt}, 'YYYY-MM') ASC`);

      const outcomeDistribution = await db.select({
        outcomeType: opsCitizenExperiences.outcomeType, count: sql<number>`COUNT(*)`,
      }).from(opsCitizenExperiences)
        .where(and(eq(opsCitizenExperiences.entityType, entityType), eq(opsCitizenExperiences.entityId, entityId), gte(opsCitizenExperiences.createdAt, sinceMonths)))
        .groupBy(opsCitizenExperiences.outcomeType).orderBy(sql`COUNT(*) DESC`);

      const qualityRows = await db.select({ score: opsQualityScores.score, updatedAt: opsQualityScores.updatedAt })
        .from(opsQualityScores)
        .where(and(eq(opsQualityScores.entityType, entityType), eq(opsQualityScores.entityId, entityId)))
        .orderBy(desc(opsQualityScores.updatedAt)).limit(1);
      const qualityScore = qualityRows[0] ?? null;

      const sectorRows = await db.select({
        sectorAvgScore: sql<number>`AVG(${opsQualityScores.score})`,
        sectorMinScore: sql<number>`MIN(${opsQualityScores.score})`,
        sectorMaxScore: sql<number>`MAX(${opsQualityScores.score})`,
        sectorStdDev: sql<number>`STDDEV(${opsQualityScores.score})`,
        sectorEntityCount: sql<number>`COUNT(DISTINCT ${opsQualityScores.entityId})`,
      }).from(opsQualityScores).where(and(eq(opsQualityScores.entityType, entityType), eq(opsQualityScores.jurisdictionCode, jurisdictionCode)));
      const sectorBenchmark = sectorRows[0] ?? null;

      const momentumRows = await db.select({
        recent3MonthCompletion: sql<number>`AVG(CASE WHEN ${opsServicePerformance.periodStart} >= NOW() - INTERVAL '3 months' THEN ${opsServicePerformance.completionRatePct} END)`,
        prior3MonthCompletion: sql<number>`AVG(CASE WHEN ${opsServicePerformance.periodStart} < NOW() - INTERVAL '3 months' AND ${opsServicePerformance.periodStart} >= NOW() - INTERVAL '6 months' THEN ${opsServicePerformance.completionRatePct} END)`,
        recent3MonthDays: sql<number>`AVG(CASE WHEN ${opsServicePerformance.periodStart} >= NOW() - INTERVAL '3 months' THEN ${opsServicePerformance.actualMedianDays} END)`,
        prior3MonthDays: sql<number>`AVG(CASE WHEN ${opsServicePerformance.periodStart} < NOW() - INTERVAL '3 months' AND ${opsServicePerformance.periodStart} >= NOW() - INTERVAL '6 months' THEN ${opsServicePerformance.actualMedianDays} END)`,
        recent3MonthSla: sql<number>`AVG(CASE WHEN ${opsServicePerformance.periodStart} >= NOW() - INTERVAL '3 months' THEN ${opsServicePerformance.slaCompliancePct} END)`,
        prior3MonthSla: sql<number>`AVG(CASE WHEN ${opsServicePerformance.periodStart} < NOW() - INTERVAL '3 months' AND ${opsServicePerformance.periodStart} >= NOW() - INTERVAL '6 months' THEN ${opsServicePerformance.slaCompliancePct} END)`,
      }).from(opsServicePerformance)
        .where(and(eq(opsServicePerformance.entityType, entityType), eq(opsServicePerformance.entityId, entityId), eq(opsServicePerformance.periodType, "monthly")));
      const momentum = momentumRows[0] ?? null;

      // ops_change_intelligence has no entity linkage in production — jurisdiction-wide feed (see getOrganisationTrustProfile above).
      const changeIntelligence = await db.select({
        changeType: opsChangeIntelligence.changeType, impact: opsChangeIntelligence.impact,
        description: opsChangeIntelligence.description, createdAt: opsChangeIntelligence.createdAt,
      }).from(opsChangeIntelligence)
        .where(and(eq(opsChangeIntelligence.jurisdictionCode, jurisdictionCode), gte(opsChangeIntelligence.createdAt, sinceMonths)))
        .orderBy(desc(opsChangeIntelligence.createdAt)).limit(15);

      const recoveryRows = await db.select({
        totalSignals: sql<number>`COUNT(*)`,
        resolvedSignals: sql<number>`SUM(CASE WHEN ${opsSignals.resolutionStatus} = 'resolved' THEN 1 ELSE 0 END)`,
      }).from(opsSignals)
        .where(and(eq(opsSignals.entityType, entityType), eq(opsSignals.entityId, entityId), gte(opsSignals.createdAt, sinceMonths)));
      const recoveryStats = recoveryRows[0] ?? null;

      const statusHistory = await db.select({
        previousStatus: opsStatusHistory.previousStatus, newStatus: opsStatusHistory.newStatus,
        changedBy: opsStatusHistory.changedBy, reason: opsStatusHistory.reason, createdAt: opsStatusHistory.createdAt,
      }).from(opsStatusHistory)
        .where(and(eq(opsStatusHistory.entityType, entityType), eq(opsStatusHistory.entityId, entityId), gte(opsStatusHistory.createdAt, sinceMonths)))
        .orderBy(desc(opsStatusHistory.createdAt)).limit(20);

      const totalExperiences = citizenTrend.reduce((sum, m) => sum + Number(m.total ?? 0), 0);
      const reliability = getStatisticalReliability(totalExperiences);

      const recentCompletion = Number(momentum?.recent3MonthCompletion ?? 0);
      const priorCompletion  = Number(momentum?.prior3MonthCompletion ?? 0);
      const recentDays       = Number(momentum?.recent3MonthDays ?? 0);
      const priorDays        = Number(momentum?.prior3MonthDays ?? 0);
      const recentSla        = Number(momentum?.recent3MonthSla ?? 0);
      const priorSla         = Number(momentum?.prior3MonthSla ?? 0);

      const completionMomentum = priorCompletion > 0 ? recentCompletion - priorCompletion : null;
      const daysMomentum       = priorDays > 0 ? priorDays - recentDays : null;
      const slaMomentum        = priorSla > 0 ? recentSla - priorSla : null;

      const overallTrend =
        completionMomentum === null ? "insufficient_data"
        : completionMomentum > 3   ? "improving"
        : completionMomentum < -3  ? "declining"
        : "stable";

      const orgScore  = Number(qualityScore?.score ?? 0);
      const sectorAvg = Number(sectorBenchmark?.sectorAvgScore ?? 0);
      const vsSector  = orgScore > sectorAvg + 5 ? "above_sector"
                      : orgScore < sectorAvg - 5 ? "below_sector"
                      : "in_line_with_sector";

      const executiveSummary = {
        overallScore: orgScore, sectorAvg, vsSector, overallTrend, totalExperiences,
        statisticalReliability: reliability, completionMomentum, daysMomentum, slaMomentum,
        disruptionCount: disruptions.length, changeCount: changeIntelligence.length,
        resolvedSignals: Number(recoveryStats?.resolvedSignals ?? 0),
        totalSignals: Number(recoveryStats?.totalSignals ?? 0),
      };

      return {
        entityType, entityId, jurisdictionCode, months, executiveSummary, currentOps, trustTrend,
        citizenTrend, outcomeDistribution, qualityScore, sectorBenchmark, momentum, disruptions,
        changeIntelligence, recoveryStats, statusHistory, statisticalReliability: reliability,
        generatedAt: new Date().toISOString(),
      };
    }),

  // ── OIC Phase 3: Services & Operations Intelligence ──────────────────────────
  // Reconnects two things that already exist but were never joined:
  //   1. The organization's own real catalogue (business_service_offerings,
  //      business_locations) and real citizen feedback (business_feedback) —
  //      all populated, live tables already used by getBusinessProfile /
  //      getMyBusinessDashboard.
  //   2. The entity-generic operational intelligence layer above
  //      (ops_entity_status / ops_signals / ops_service_performance /
  //      ops_citizen_experiences), addressed here with entityType =
  //      "business_profile" — a value that layer already supported (its
  //      entityType column is a free-form varchar, never constrained to
  //      "organisation"), simply never previously queried with it.
  // No new table. No new metrics engine — every rate/average below reuses the
  // same arithmetic the Trust dashboards above already compute. Authorization
  // re-derives the caller's organization from ctx.user.id itself (never a
  // client-supplied id), the same derivation getMyOicAuthorization uses, so
  // this procedure is safe to call directly from the OIC shell.
  // organizationSlug is the investigative counterpart to "my own
  // organization" -- same resolveOicViewTarget 3-way check businesses.
  // getMyOicAuthorization uses. Omitted -> unchanged claimedByUserId-only
  // default, exactly as before this addition.
  getMyOrganizationOperations: protectedProcedure
    .input(z.object({ organizationSlug: z.string().trim().min(1).optional() }).optional())
    .query(async ({ ctx, input }) => {
    const db = await getDb();
    if (!db) return null;

    let org: { id: number; slug: string; name: string } | undefined;
    if (input?.organizationSlug) {
      const target = await resolveOicViewTarget(db, ctx.user, input.organizationSlug);
      if (!target) return null;
      org = { id: target.organizationId, slug: target.organizationSlug, name: target.organizationName };
    } else {
      [org] = await db
        .select({ id: businessProfiles.id, slug: businessProfiles.slug, name: businessProfiles.name })
        .from(businessProfiles)
        .where(eq(businessProfiles.claimedByUserId, ctx.user.id))
        .limit(1);
    }
    if (!org) return null;

    const entityType = "business_profile";
    const entityId = org.id;

    const [offeringsRows, locationRows, feedbackRows, statusRows, performanceRows, experienceRows, signalRows] = await Promise.all([
      db.select().from(businessServiceOfferings)
        .where(and(eq(businessServiceOfferings.businessProfileId, org.id), eq(businessServiceOfferings.isActive, true))),
      db.select().from(businessLocations)
        .where(and(eq(businessLocations.businessProfileId, org.id), eq(businessLocations.isActive, true))),
      db.select().from(businessFeedback)
        .where(and(eq(businessFeedback.businessProfileId, org.id), eq(businessFeedback.moderationStatus, "approved")))
        .orderBy(desc(businessFeedback.submittedAt)).limit(50),
      db.select().from(opsEntityStatus)
        .where(and(eq(opsEntityStatus.entityType, entityType), eq(opsEntityStatus.entityId, entityId))).limit(1),
      db.select().from(opsServicePerformance)
        .where(and(eq(opsServicePerformance.entityType, entityType), eq(opsServicePerformance.entityId, entityId), eq(opsServicePerformance.periodType, "monthly")))
        .orderBy(desc(opsServicePerformance.periodStart)).limit(12),
      db.select().from(opsCitizenExperiences)
        .where(and(eq(opsCitizenExperiences.entityType, entityType), eq(opsCitizenExperiences.entityId, entityId)))
        .orderBy(desc(opsCitizenExperiences.createdAt)).limit(50),
      db.select().from(opsSignals)
        .where(and(
          eq(opsSignals.entityType, entityType), eq(opsSignals.entityId, entityId),
          sql`${opsSignals.severity} IN ('warning','critical','emergency')`,
        ))
        .orderBy(desc(opsSignals.createdAt)).limit(20),
    ]);

    // A: Service/Offering Landscape — real, organization-provided.
    const offeringsByType = { product: 0, service: 0 };
    for (const o of offeringsRows) {
      if (o.offeringType === "product") offeringsByType.product++;
      else offeringsByType.service++;
    }
    const offeringLandscape = {
      dataStatus: "organization_provided" as OicDataProvenance,
      total: offeringsRows.length,
      byType: offeringsByType,
      list: offeringsRows,
    };

    // G: Geographic Operations — real, organization-provided.
    const geographicOperations = {
      dataStatus: "organization_provided" as OicDataProvenance,
      total: locationRows.length,
      list: locationRows.map(l => ({ id: l.id, locationName: l.locationName, locationType: l.locationType, town: l.town, county: l.county })),
    };

    // B: Operational Status — real if ever recorded, honestly absent otherwise.
    const status = statusRows[0] ?? null;
    const operationalStatus = {
      dataStatus: (status ? "observed" : "unavailable") as OicDataProvenance,
      status,
    };

    // C/D: Service Performance & Performance Metrics — real if ever recorded.
    const servicePerformance = {
      dataStatus: (performanceRows.length > 0 ? "calculated" : "unavailable") as OicDataProvenance,
      periods: performanceRows,
    };

    // H: Trends — only derived when there are >=2 real periods to compare;
    // never a single-point "trend".
    let trend: { dataStatus: OicDataProvenance; direction: "improving" | "declining" | "stable" | "insufficient_data" } = {
      dataStatus: "unavailable", direction: "insufficient_data",
    };
    if (performanceRows.length >= 2) {
      const mostRecent = Number(performanceRows[0]!.completionRatePct ?? 0);
      const priorAvg = performanceRows.slice(1).reduce((sum, p) => sum + Number(p.completionRatePct ?? 0), 0) / (performanceRows.length - 1);
      const direction = mostRecent > priorAvg + 2 ? "improving" : mostRecent < priorAvg - 2 ? "declining" : "stable";
      trend = { dataStatus: "derived", direction };
    }

    // E: Service Experience — two real, distinct sources, never merged into
    // one fabricated number. business_feedback is HAKI's live, populated
    // citizen-feedback channel for organizations (submitFeedback →
    // getMyBusinessDashboard); ops_citizen_experiences is the platform-wide
    // operational-telemetry channel, reconnected here for the first time for
    // this entity type and currently unpopulated for it.
    const feedbackByType = { positive: 0, neutral: 0, negative: 0, question: 0 } as Record<string, number>;
    let ratingSum = 0;
    for (const f of feedbackRows) {
      feedbackByType[f.experienceType] = (feedbackByType[f.experienceType] ?? 0) + 1;
      ratingSum += f.rating ?? 5;
    }
    const serviceExperience = {
      citizenFeedback: {
        dataStatus: (feedbackRows.length > 0 ? "observed" : "unavailable") as OicDataProvenance,
        total: feedbackRows.length,
        avgRating: feedbackRows.length > 0 ? Number((ratingSum / feedbackRows.length).toFixed(1)) : null,
        byExperienceType: feedbackByType,
        recent: feedbackRows.slice(0, 10),
      },
      operationalTelemetry: {
        dataStatus: (experienceRows.length > 0 ? "observed" : "unavailable") as OicDataProvenance,
        total: experienceRows.length,
        statisticalReliability: getStatisticalReliability(experienceRows.length),
      },
    };

    // F: Bottlenecks — real if ever recorded, honestly absent otherwise.
    const bottlenecks = {
      dataStatus: (signalRows.length > 0 ? "observed" : "unavailable") as OicDataProvenance,
      total: signalRows.length,
      list: signalRows,
    };

    // I: Operational Insights — a plain-language summary built only from
    // fields already computed above; never a claim beyond what those fields
    // show. J (drill-down) is satisfied by the raw lists already returned
    // above (offerings/locations/feedback/signals/performance periods).
    const insights: string[] = [];
    if (offeringLandscape.total === 0) insights.push("No services or products are published yet — this organization's offering landscape is empty.");
    if (operationalStatus.dataStatus === "unavailable") insights.push("No operational status has ever been recorded for this organization.");
    if (servicePerformance.dataStatus === "unavailable") insights.push("No service performance data has been recorded — completion rates, wait times, and SLA compliance are not yet available.");
    if (serviceExperience.citizenFeedback.total > 0) insights.push(`${serviceExperience.citizenFeedback.total} citizen feedback report(s) on file, averaging ${serviceExperience.citizenFeedback.avgRating}/5.`);
    if (bottlenecks.total > 0) insights.push(`${bottlenecks.total} unresolved operational signal(s) at warning severity or above.`);

    return {
      organization: org,
      offeringLandscape,
      geographicOperations,
      operationalStatus,
      servicePerformance,
      trend,
      serviceExperience,
      bottlenecks,
      insights,
      generatedAt: new Date().toISOString(),
    };
  }),

  // ── OIC Market & Customer Intelligence: Demand ───────────────────────────────
  // The one genuinely new capture path this Section required. HAKI's
  // directory search (businesses.searchBusinesses) is now instrumented to
  // log every real, filtered search into the existing generic analytics_events
  // table (eventType="search" -- the same convention analytics.ts's
  // trackEvent/adminGetSearchTrends already use; no parallel event table).
  // This procedure reads that same table, scoped to the requesting
  // organization's own category, and returns it honestly: a category with no
  // recorded searches yet returns dataStatus "unavailable", not a zeroed
  // chart pretending to be real. Nothing here is org-specific click-through
  // (HAKI does not track which organization a searcher ultimately chose) --
  // this is category-level demand, disclosed as exactly that, the same way
  // GrowthCompetitivePanel discloses "directory composition, not market
  // share" for its own peer comparison.
  getOrganizationDemandIntelligence: protectedProcedure
    .input(z.object({ organizationSlug: z.string().trim().min(1).optional() }).optional())
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return null;

      let org: { id: number; slug: string; name: string; category: string | null; county: string | null } | undefined;
      // The canonical organizations.id -- organization_subscriptions
      // (and canAccess()) key off this, NOT business_profiles.id, which is
      // what `org.id` above actually is throughout this file (it's what
      // analyticsEvents.entityId needs). Resolved separately so the
      // entitlement check queries the right id space.
      let canonicalOrganizationId: number | null = null;
      if (input?.organizationSlug) {
        const target = await resolveOicViewTarget(db, ctx.user, input.organizationSlug);
        if (!target) return null;
        const [profile] = await db.select({ category: businessProfiles.category, county: businessProfiles.county, organizationId: businessProfiles.organizationId })
          .from(businessProfiles).where(eq(businessProfiles.id, target.organizationId)).limit(1);
        org = { id: target.organizationId, slug: target.organizationSlug, name: target.organizationName, category: profile?.category ?? null, county: profile?.county ?? null };
        canonicalOrganizationId = profile?.organizationId ?? null;
      } else {
        const [profile] = await db
          .select({ id: businessProfiles.id, slug: businessProfiles.slug, name: businessProfiles.name, category: businessProfiles.category, county: businessProfiles.county, organizationId: businessProfiles.organizationId })
          .from(businessProfiles)
          .where(eq(businessProfiles.claimedByUserId, ctx.user.id))
          .limit(1);
        org = profile;
        canonicalOrganizationId = profile?.organizationId ?? null;
      }
      if (!org) return null;

      if (!org.category) {
        return {
          organization: org,
          dataStatus: "unavailable" as OicDataProvenance,
          reason: "no_category_on_file" as const,
          totalSearches: 0, byDay: [], byCounty: [], topQueries: [],
          generatedAt: new Date().toISOString(),
        };
      }

      const categoryFilter = sql`${analyticsEvents.metadata}->>'category' = ${org.category}`;
      const since90 = sql`NOW() - INTERVAL '90 days'`;

      // HAKI commercial packages Phase 2: Starter sees totals only ("Basic
      // profile views" in the document); the daily trend, county split, and
      // top-query breakdown are Professional+ ("Advanced analytics" /
      // "Search-demand intelligence"). Enforced here, server-side, not just
      // hidden in the UI -- the detail queries aren't even run for Starter.
      const canSeeDetail = canonicalOrganizationId ? await canAccess(db, canonicalOrganizationId, "professional") : false;

      const [totalRow, byDay, byCounty, topQueriesRows] = await Promise.all([
        db.select({ total: sql<number>`COUNT(*)` }).from(analyticsEvents)
          .where(and(eq(analyticsEvents.eventType, "search"), categoryFilter, gte(analyticsEvents.createdAt, since90))),
        canSeeDetail ? db.select({
          day: sql<string>`DATE(${analyticsEvents.createdAt})`,
          count: sql<number>`COUNT(*)`,
        }).from(analyticsEvents)
          .where(and(eq(analyticsEvents.eventType, "search"), categoryFilter, gte(analyticsEvents.createdAt, since90)))
          .groupBy(sql`DATE(${analyticsEvents.createdAt})`).orderBy(sql`DATE(${analyticsEvents.createdAt})`) : Promise.resolve([]),
        canSeeDetail ? db.select({
          county: sql<string>`${analyticsEvents.metadata}->>'county'`,
          count: sql<number>`COUNT(*)`,
        }).from(analyticsEvents)
          .where(and(eq(analyticsEvents.eventType, "search"), categoryFilter, gte(analyticsEvents.createdAt, since90), sql`${analyticsEvents.metadata}->>'county' IS NOT NULL`))
          .groupBy(sql`${analyticsEvents.metadata}->>'county'`).orderBy(desc(sql`COUNT(*)`)).limit(10) : Promise.resolve([]),
        canSeeDetail ? db.select({
          query: sql<string>`${analyticsEvents.metadata}->>'query'`,
          count: sql<number>`COUNT(*)`,
        }).from(analyticsEvents)
          .where(and(eq(analyticsEvents.eventType, "search"), categoryFilter, gte(analyticsEvents.createdAt, since90), sql`${analyticsEvents.metadata}->>'query' IS NOT NULL`))
          .groupBy(sql`${analyticsEvents.metadata}->>'query'`).orderBy(desc(sql`COUNT(*)`)).limit(10) : Promise.resolve([]),
      ]);

      const totalSearches = Number(totalRow[0]?.total ?? 0);

      return {
        organization: org,
        dataStatus: (totalSearches > 0 ? "observed" : "unavailable") as OicDataProvenance,
        reason: totalSearches === 0 ? ("no_searches_recorded_yet" as const) : null,
        totalSearches,
        detailLevel: (canSeeDetail ? "full" : "totals_only") as "full" | "totals_only",
        byDay: byDay.map((r: any) => ({ day: r.day, count: Number(r.count) })),
        byCounty: byCounty.map((r: any) => ({ county: r.county, count: Number(r.count) })),
        topQueries: topQueriesRows.map((r: any) => ({ query: r.query, count: Number(r.count) })),
        generatedAt: new Date().toISOString(),
      };
    }),

  // ── OIC Executive Command Center / Market & Customer Intelligence: real
  // per-organization engagement ──────────────────────────────────────────────
  // Companion to getOrganizationDemandIntelligence above, but org-specific
  // rather than category-level: reads the same analytics_events table for
  // the "business_viewed" / "service_clicked" / "contact_clicked" events now
  // fired by getBusinessProfile (businesses.ts) and the profile page's
  // service-card and contact-link click handlers. analytics_events has no
  // organizationId column, so this scopes by entityType="business_profile" +
  // entityId=<business_profiles.id>, the same convention already used
  // elsewhere (e.g. ops.getOrganisationTrustProfile). Honest by construction:
  // an organization with no recorded activity yet returns dataStatus
  // "unavailable", never a zeroed chart pretending to be real.
  getOrganizationEngagementIntelligence: protectedProcedure
    .input(z.object({ organizationSlug: z.string().trim().min(1).optional() }).optional())
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return null;

      let org: { id: number; slug: string; name: string } | undefined;
      // See the matching comment in getOrganizationDemandIntelligence above
      // -- canAccess() needs the canonical organizations.id, not org.id
      // (business_profiles.id).
      let canonicalOrganizationId: number | null = null;
      if (input?.organizationSlug) {
        const target = await resolveOicViewTarget(db, ctx.user, input.organizationSlug);
        if (!target) return null;
        org = { id: target.organizationId, slug: target.organizationSlug, name: target.organizationName };
        const [profileForOrgId] = await db.select({ organizationId: businessProfiles.organizationId })
          .from(businessProfiles).where(eq(businessProfiles.id, target.organizationId)).limit(1);
        canonicalOrganizationId = profileForOrgId?.organizationId ?? null;
      } else {
        const [profile] = await db
          .select({ id: businessProfiles.id, slug: businessProfiles.slug, name: businessProfiles.name, organizationId: businessProfiles.organizationId })
          .from(businessProfiles)
          .where(eq(businessProfiles.claimedByUserId, ctx.user.id))
          .limit(1);
        org = profile;
        canonicalOrganizationId = profile?.organizationId ?? null;
      }
      if (!org) return null;

      const engagementEventTypes = ["business_viewed", "service_clicked", "contact_clicked"] as const;
      const entityFilter = and(
        eq(analyticsEvents.entityType, "business_profile"),
        eq(analyticsEvents.entityId, org.id),
        inArray(analyticsEvents.eventType, engagementEventTypes),
      );
      const since90 = sql`NOW() - INTERVAL '90 days'`;

      // Starter sees totals only; the daily trend is Professional+ -- see
      // the matching comment in getOrganizationDemandIntelligence above.
      const canSeeDetail = canonicalOrganizationId ? await canAccess(db, canonicalOrganizationId, "professional") : false;

      const [totalsRows, byDayRows] = await Promise.all([
        db.select({
          eventType: analyticsEvents.eventType,
          count: sql<number>`COUNT(*)`,
        }).from(analyticsEvents)
          .where(and(entityFilter, gte(analyticsEvents.createdAt, since90)))
          .groupBy(analyticsEvents.eventType),
        canSeeDetail ? db.select({
          day: sql<string>`DATE(${analyticsEvents.createdAt})`,
          eventType: analyticsEvents.eventType,
          count: sql<number>`COUNT(*)`,
        }).from(analyticsEvents)
          .where(and(entityFilter, gte(analyticsEvents.createdAt, since90)))
          .groupBy(sql`DATE(${analyticsEvents.createdAt})`, analyticsEvents.eventType)
          .orderBy(sql`DATE(${analyticsEvents.createdAt})`) : Promise.resolve([]),
      ]);

      const totals = { businessViewed: 0, serviceClicked: 0, contactClicked: 0 };
      for (const row of totalsRows) {
        const count = Number(row.count);
        if (row.eventType === "business_viewed") totals.businessViewed = count;
        else if (row.eventType === "service_clicked") totals.serviceClicked = count;
        else if (row.eventType === "contact_clicked") totals.contactClicked = count;
      }
      const totalEvents = totals.businessViewed + totals.serviceClicked + totals.contactClicked;

      const byDayMap = new Map<string, { day: string; businessViewed: number; serviceClicked: number; contactClicked: number; total: number }>();
      for (const row of byDayRows) {
        const entry = byDayMap.get(row.day) ?? { day: row.day, businessViewed: 0, serviceClicked: 0, contactClicked: 0, total: 0 };
        const count = Number(row.count);
        if (row.eventType === "business_viewed") entry.businessViewed = count;
        else if (row.eventType === "service_clicked") entry.serviceClicked = count;
        else if (row.eventType === "contact_clicked") entry.contactClicked = count;
        entry.total += count;
        byDayMap.set(row.day, entry);
      }

      return {
        organization: org,
        dataStatus: (totalEvents > 0 ? "observed" : "unavailable") as OicDataProvenance,
        reason: totalEvents === 0 ? ("no_activity_recorded_yet" as const) : null,
        detailLevel: (canSeeDetail ? "full" : "totals_only") as "full" | "totals_only",
        totals: { ...totals, total: totalEvents },
        byDay: Array.from(byDayMap.values()).sort((a, b) => a.day.localeCompare(b.day)),
        generatedAt: new Date().toISOString(),
      };
    }),
});
