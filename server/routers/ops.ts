/**
 * Haki Navigator — Operational Intelligence tRPC Router
 * Phase 23: Operational Intelligence, Observability & Continuous Learning
 *
 * ARCHITECTURAL GUARANTEE:
 * This router NEVER modifies official CKM knowledge.
 * All writes go to ops_* tables only.
 * Signals create intelligence, not facts.
 */

import { z } from "zod";
import { router, protectedProcedure, publicProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { sql } from "drizzle-orm";

const entityRefSchema = z.object({
  entityType: z.string().min(1),
  entityId:   z.number().int().positive(),
});

const paginationSchema = z.object({
  limit:  z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

const jurisdictionSchema = z.object({
  jurisdictionCode: z.string().default("KE"),
});

// ─── Helper: safe SQL string ──────────────────────────────────────────────────
const s = (v: string | undefined | null) =>
  v === undefined || v === null ? "NULL" : `'${String(v).replace(/'/g, "''")}'`;

// ─── Helper: compute statistical reliability ──────────────────────────────────
function getStatisticalReliability(sampleSize: number): string {
  if (sampleSize < 10)   return "insufficient_data";
  if (sampleSize < 50)   return "low";
  if (sampleSize < 200)  return "moderate";
  if (sampleSize < 1000) return "high";
  return "very_high";
}

// ─── Router ───────────────────────────────────────────────────────────────────

export const opsRouter = router({

  // ── Stage 1: Operational Observability ──────────────────────────────────────

  getEntityStatus: publicProcedure
    .input(entityRefSchema)
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const [rows] = await db.execute(sql.raw(
        `SELECT * FROM ops_entity_status
         WHERE entityType = ${s(input.entityType)} AND entityId = ${input.entityId} LIMIT 1`
      ));
      return (rows as unknown as unknown as any[])[0] ?? null;
    }),

  getEntityStatusBatch: publicProcedure
    .input(z.object({ entities: z.array(entityRefSchema) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      if (!input.entities.length) return [];
      const conditions = input.entities
        .map(e => `(entityType = ${s(e.entityType)} AND entityId = ${e.entityId})`)
        .join(" OR ");
      const [rows] = await db.execute(sql.raw(
        `SELECT * FROM ops_entity_status WHERE ${conditions}`
      ));
      return rows;
    }),

  upsertEntityStatus: protectedProcedure
    .input(z.object({
      ...entityRefSchema.shape,
      entitySlug:             z.string().optional(),
      jurisdictionCode:       z.string().default("KE"),
      operationalStatus:      z.string(),
      availabilityScore:      z.number().min(0).max(100).optional(),
      capacityPercent:        z.number().min(0).max(100).optional(),
      estimatedWaitMinutes:   z.number().optional(),
      averageCompletionMins:  z.number().optional(),
      citizenSatisfaction:    z.number().min(0).max(5).optional(),
      operationalConfidence:  z.number().min(0).max(100).default(50),
      statusMessage:          z.string().optional(),
      statusExpiresAt:        z.string().optional(),
      recommendedActions:     z.array(z.string()).optional(),
      operationalNotes:       z.string().optional(),
      verifiedByType:         z.string().default("system"),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const [existing] = await db.execute(sql.raw(
        `SELECT id, operationalStatus FROM ops_entity_status
         WHERE entityType = ${s(input.entityType)} AND entityId = ${input.entityId} LIMIT 1`
      ));
      const previousStatus = (existing as unknown as unknown as any[])[0]?.operationalStatus;

      if ((existing as unknown as unknown as any[]).length > 0) {
        await db.execute(sql.raw(
          `UPDATE ops_entity_status SET
           operationalStatus = ${s(input.operationalStatus)},
           availabilityScore = ${input.availabilityScore ?? "NULL"},
           capacityPercent = ${input.capacityPercent ?? "NULL"},
           estimatedWaitMinutes = ${input.estimatedWaitMinutes ?? "NULL"},
           averageCompletionMins = ${input.averageCompletionMins ?? "NULL"},
           citizenSatisfaction = ${input.citizenSatisfaction ?? "NULL"},
           operationalConfidence = ${input.operationalConfidence},
           statusMessage = ${s(input.statusMessage)},
           statusExpiresAt = ${input.statusExpiresAt ? s(input.statusExpiresAt) : "NULL"},
           recommendedActions = ${input.recommendedActions ? s(JSON.stringify(input.recommendedActions)) : "NULL"},
           operationalNotes = ${s(input.operationalNotes)},
           verifiedByType = ${s(input.verifiedByType)},
           lastVerifiedAt = NOW(),
           signalCount = signalCount + 1,
           lastSignalAt = NOW()
           WHERE entityType = ${s(input.entityType)} AND entityId = ${input.entityId}`
        ));
      } else {
        await db.execute(sql.raw(
          `INSERT INTO ops_entity_status
           (jurisdictionCode, entityType, entityId, entitySlug, operationalStatus,
            availabilityScore, capacityPercent, estimatedWaitMinutes, averageCompletionMins,
            citizenSatisfaction, operationalConfidence, statusMessage, statusExpiresAt,
            recommendedActions, operationalNotes, verifiedByType, lastVerifiedAt, signalCount, lastSignalAt)
           VALUES
           (${s(input.jurisdictionCode)}, ${s(input.entityType)}, ${input.entityId}, ${s(input.entitySlug)},
            ${s(input.operationalStatus)},
            ${input.availabilityScore ?? "NULL"}, ${input.capacityPercent ?? "NULL"},
            ${input.estimatedWaitMinutes ?? "NULL"}, ${input.averageCompletionMins ?? "NULL"},
            ${input.citizenSatisfaction ?? "NULL"}, ${input.operationalConfidence},
            ${s(input.statusMessage)},
            ${input.statusExpiresAt ? s(input.statusExpiresAt) : "NULL"},
            ${input.recommendedActions ? s(JSON.stringify(input.recommendedActions)) : "NULL"},
            ${s(input.operationalNotes)}, ${s(input.verifiedByType)}, NOW(), 1, NOW())`
        ));
      }

      // Record status history if changed
      if (previousStatus !== input.operationalStatus) {
        await db.execute(sql.raw(
          `INSERT INTO ops_status_history
           (entityType, entityId, entitySlug, previousStatus, newStatus, changedByType)
           VALUES
           (${s(input.entityType)}, ${input.entityId}, ${s(input.entitySlug)},
            ${s(previousStatus)}, ${s(input.operationalStatus)}, ${s(input.verifiedByType)})`
        ));
      }

      return { success: true };
    }),

  getStatusHistory: publicProcedure
    .input(entityRefSchema.extend(paginationSchema.shape))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const [rows] = await db.execute(sql.raw(
        `SELECT * FROM ops_status_history
         WHERE entityType = ${s(input.entityType)} AND entityId = ${input.entityId}
         ORDER BY createdAt DESC LIMIT ${input.limit} OFFSET ${input.offset}`
      ));
      return rows;
    }),

  // ── Stage 2: Signal Engine ───────────────────────────────────────────────────

  submitSignal: publicProcedure
    .input(z.object({
      jurisdictionCode:  z.string().default("KE"),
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
      sessionHash:       z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const [result] = await db.execute(sql.raw(
        `INSERT INTO ops_signals
         (jurisdictionCode, signalSource, originatorType, signalCategory, signalTitle, signalBody,
          severity, confidenceScore, locationJson, affectedEntities, estimatedDuration, expiresAt, evidenceJson)
         VALUES
         (${s(input.jurisdictionCode)}, ${s(input.signalSource)}, 'citizen',
          ${s(input.signalCategory)}, ${s(input.signalTitle)}, ${s(input.signalBody)},
          ${s(input.severity)}, ${input.confidenceScore},
          ${input.locationJson ? s(JSON.stringify(input.locationJson)) : "NULL"},
          ${input.affectedEntities ? s(JSON.stringify(input.affectedEntities)) : "NULL"},
          ${input.estimatedDuration ?? "NULL"},
          ${input.expiresAt ? s(input.expiresAt) : "NULL"},
          ${input.evidenceJson ? s(JSON.stringify(input.evidenceJson)) : "NULL"})`
      ));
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
      if (!db) return [] as any;
      const where: string[] = [`jurisdictionCode = ${s(input.jurisdictionCode)}`];
      if (input.severity)     where.push(`severity = ${s(input.severity)}`);
      if (input.reviewStatus) where.push(`reviewStatus = ${s(input.reviewStatus)}`);
      if (input.entityType && input.entityId) {
        where.push(`JSON_CONTAINS(affectedEntities, JSON_OBJECT('entityType', ${s(input.entityType)}, 'entityId', ${input.entityId}))`);
      }
      const [rows] = await db.execute(sql.raw(
        `SELECT * FROM ops_signals WHERE ${where.join(" AND ")}
         ORDER BY FIELD(severity,'emergency','critical','warning','info'), observedAt DESC
         LIMIT ${input.limit} OFFSET ${input.offset}`
      ));
      return rows;
    }),

  reviewSignal: protectedProcedure
    .input(z.object({
      signalId:     z.number(),
      reviewStatus: z.enum(["accepted","rejected","under_review","expired"]),
      reviewNotes:  z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return [] as any;
      await db.execute(sql.raw(
        `UPDATE ops_signals SET
         reviewStatus = ${s(input.reviewStatus)},
         reviewedById = ${ctx.user?.id ?? "NULL"},
         reviewedAt = NOW(),
         reviewNotes = ${s(input.reviewNotes)}
         WHERE id = ${input.signalId}`
      ));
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
      if (!db) return [] as any;
      const [rows] = await db.execute(sql.raw(
        `SELECT * FROM ops_service_performance
         WHERE entityType = ${s(input.entityType)} AND entityId = ${input.entityId}
         AND periodType = ${s(input.periodType)}
         ORDER BY periodStart DESC LIMIT ${input.limit}`
      ));
      return rows;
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
      if (!db) return [] as any;
      // Compute derived rates
      const completionRate = input.totalRequests > 0
        ? (input.completedRequests / input.totalRequests * 100).toFixed(2) : "NULL";
      const failureRate = input.totalRequests > 0
        ? (input.failedRequests / input.totalRequests * 100).toFixed(2) : "NULL";
      const abandonmentRate = input.totalRequests > 0
        ? (input.abandonedRequests / input.totalRequests * 100).toFixed(2) : "NULL";

      await db.execute(sql.raw(
        `INSERT INTO ops_service_performance
         (jurisdictionCode, entityType, entityId, entitySlug, periodType, periodStart, periodEnd,
          officialTimelineDays, actualMedianDays, actualP90Days, totalRequests, completedRequests,
          failedRequests, abandonedRequests, repeatVisits, completionRatePct, failureRatePct,
          abandonmentRatePct, avgOfficeVisits, avgWaitTimeMinutes, citizenEffortScore,
          resolutionQualityScore, operationalStabilityPct, uptimePct, sampleSize, confidenceScore)
         VALUES
         (${s(input.jurisdictionCode)}, ${s(input.entityType)}, ${input.entityId}, ${s(input.entitySlug)},
          ${s(input.periodType)}, ${s(input.periodStart)}, ${s(input.periodEnd)},
          ${input.officialTimelineDays ?? "NULL"}, ${input.actualMedianDays ?? "NULL"},
          ${input.actualP90Days ?? "NULL"}, ${input.totalRequests}, ${input.completedRequests},
          ${input.failedRequests}, ${input.abandonedRequests}, ${input.repeatVisits},
          ${completionRate}, ${failureRate}, ${abandonmentRate},
          ${input.avgOfficeVisits ?? "NULL"}, ${input.avgWaitTimeMinutes ?? "NULL"},
          ${input.citizenEffortScore ?? "NULL"}, ${input.resolutionQualityScore ?? "NULL"},
          ${input.operationalStabilityPct ?? "NULL"}, ${input.uptimePct ?? "NULL"},
          ${input.sampleSize}, ${input.confidenceScore})
         ON DUPLICATE KEY UPDATE
          totalRequests = VALUES(totalRequests), completedRequests = VALUES(completedRequests),
          failedRequests = VALUES(failedRequests), completionRatePct = VALUES(completionRatePct),
          actualMedianDays = VALUES(actualMedianDays), sampleSize = VALUES(sampleSize),
          confidenceScore = VALUES(confidenceScore), updatedAt = NOW()`
      ));
      return { success: true };
    }),

  // ── Stage 4: Real-Time Status Events ─────────────────────────────────────────

  reportStatusEvent: publicProcedure
    .input(z.object({
      ...entityRefSchema.shape,
      entitySlug:           z.string().optional(),
      jurisdictionCode:     z.string().default("KE"),
      newStatus:            z.string(),
      statusMessage:        z.string().optional(),
      expectedDurationMins: z.number().optional(),
      expiresAt:            z.string().optional(),
      alternativeLocations: z.array(z.record(z.string(), z.unknown())).optional(),
      recommendedActions:   z.array(z.string()).optional(),
      confidenceScore:      z.number().default(50),
      reportedByType:       z.string().default("citizen"),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      await db.execute(sql.raw(
        `INSERT INTO ops_status_events
         (jurisdictionCode, entityType, entityId, entitySlug, newStatus, statusMessage,
          expectedDurationMins, expiresAt, alternativeLocations, recommendedActions,
          confidenceScore, reportedByType)
         VALUES
         (${s(input.jurisdictionCode)}, ${s(input.entityType)}, ${input.entityId}, ${s(input.entitySlug)},
          ${s(input.newStatus)}, ${s(input.statusMessage)},
          ${input.expectedDurationMins ?? "NULL"},
          ${input.expiresAt ? s(input.expiresAt) : "NULL"},
          ${input.alternativeLocations ? s(JSON.stringify(input.alternativeLocations)) : "NULL"},
          ${input.recommendedActions ? s(JSON.stringify(input.recommendedActions)) : "NULL"},
          ${input.confidenceScore}, ${s(input.reportedByType)})`
      ));
      return { success: true };
    }),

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
      if (!db) return [] as any;
      await db.execute(sql.raw(
        `INSERT INTO ops_citizen_experiences
         (jurisdictionCode, entityType, entityId, entitySlug, workflowSlug, outcomeType,
          sessionHash, countyCode, deviceType, networkType, satisfactionScore, effortScore,
          completionTimeMinutes, stepsCompleted, totalSteps, feedbackText, feedbackLanguage,
          isAnonymised, consentGiven)
         VALUES
         (${s(input.jurisdictionCode)}, ${s(input.entityType)}, ${input.entityId}, ${s(input.entitySlug)},
          ${s(input.workflowSlug)}, ${s(input.outcomeType)},
          ${s(input.sessionHash)}, ${s(input.countyCode)},
          ${s(input.deviceType ?? "mobile")}, ${s(input.networkType ?? "online")},
          ${input.satisfactionScore ?? "NULL"}, ${input.effortScore ?? "NULL"},
          ${input.completionTimeMinutes ?? "NULL"}, ${input.stepsCompleted ?? "NULL"},
          ${input.totalSteps ?? "NULL"}, ${s(input.feedbackText)},
          ${s(input.feedbackLanguage)}, TRUE, ${input.consentGiven})`
      ));
      return { success: true };
    }),

  getExperienceSummary: publicProcedure
    .input(entityRefSchema.extend({ jurisdictionCode: z.string().default("KE") }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const [rows] = await db.execute(sql.raw(
        `SELECT
           outcomeType,
           COUNT(*) as count,
           AVG(satisfactionScore) as avgSatisfaction,
           AVG(effortScore) as avgEffort,
           AVG(completionTimeMinutes) as avgCompletionMins
         FROM ops_citizen_experiences
         WHERE entityType = ${s(input.entityType)} AND entityId = ${input.entityId}
         GROUP BY outcomeType
         ORDER BY count DESC`
      ));
      const [totals] = await db.execute(sql.raw(
        `SELECT
           COUNT(*) as totalExperiences,
           AVG(satisfactionScore) as overallSatisfaction,
           AVG(effortScore) as overallEffort,
           SUM(CASE WHEN outcomeType = 'journey_completed' THEN 1 ELSE 0 END) as completions,
           SUM(CASE WHEN outcomeType = 'journey_abandoned' THEN 1 ELSE 0 END) as abandonments
         FROM ops_citizen_experiences
         WHERE entityType = ${s(input.entityType)} AND entityId = ${input.entityId}`
      ));
      return {
        byOutcome: rows,
        totals: (totals as unknown as unknown as any[])[0],
        statisticalReliability: getStatisticalReliability((totals as unknown as unknown as any[])[0]?.totalExperiences ?? 0),
      };
    }),

  // ── Stage 6: Operational Quality Engine ──────────────────────────────────────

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
      scoringNotes:           z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const scores = [
        input.informationQuality, input.operationalQuality, input.serviceQuality,
        input.experienceQuality, input.infrastructureQuality, input.accessibilityQuality,
        input.timeliness, input.consistency, input.availability, input.responsiveness,
      ];
      const overallOpsScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
      const requiresAdditionalEvidence = input.confidenceScore < 40 || input.sampleSize < 10;

      await db.execute(sql.raw(
        `INSERT INTO ops_quality_scores
         (jurisdictionCode, entityType, entityId, entitySlug, informationQuality, operationalQuality,
          serviceQuality, experienceQuality, infrastructureQuality, accessibilityQuality,
          timeliness, consistency, availability, responsiveness, overallOpsScore,
          confidenceScore, sampleSize, requiresAdditionalEvidence, scoringNotes)
         VALUES
         (${s(input.jurisdictionCode)}, ${s(input.entityType)}, ${input.entityId}, ${s(input.entitySlug)},
          ${input.informationQuality}, ${input.operationalQuality}, ${input.serviceQuality},
          ${input.experienceQuality}, ${input.infrastructureQuality}, ${input.accessibilityQuality},
          ${input.timeliness}, ${input.consistency}, ${input.availability}, ${input.responsiveness},
          ${overallOpsScore}, ${input.confidenceScore}, ${input.sampleSize},
          ${requiresAdditionalEvidence}, ${s(input.scoringNotes)})`
      ));
      return { success: true, overallOpsScore, requiresAdditionalEvidence };
    }),

  // ── Stage 7: Change Intelligence ─────────────────────────────────────────────

  flagChange: publicProcedure
    .input(z.object({
      ...entityRefSchema.shape,
      entitySlug:      z.string().optional(),
      jurisdictionCode: z.string().default("KE"),
      changeType:      z.string(),
      description:     z.string(),
      severity:        z.enum(["info","warning","critical"]).default("warning"),
      confidenceScore: z.number().default(50),
      evidenceJson:    z.array(z.record(z.string(), z.unknown())).optional(),
      sourceUrl:       z.string().optional(),
      detectionSource: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      // Insert change intelligence record
      await db.execute(sql.raw(
        `INSERT INTO ops_change_intelligence
         (jurisdictionCode, entityType, entityId, entitySlug, changeType, description,
          severity, confidenceScore, evidenceJson, sourceUrl, detectionSource)
         VALUES
         (${s(input.jurisdictionCode)}, ${s(input.entityType)}, ${input.entityId}, ${s(input.entitySlug)},
          ${s(input.changeType)}, ${s(input.description)},
          ${s(input.severity)}, ${input.confidenceScore},
          ${input.evidenceJson ? s(JSON.stringify(input.evidenceJson)) : "NULL"},
          ${s(input.sourceUrl)}, ${s(input.detectionSource)})`
      ));
      // ALWAYS create a governance review task — never auto-publish
      await db.execute(sql.raw(
        `INSERT INTO gov_editorial_tasks
         (entityType, entityId, entitySlug, taskType, priority, notes)
         VALUES
         (${s(input.entityType)}, ${input.entityId}, ${s(input.entitySlug)},
          'review_change_intelligence', ${s(input.severity)},
          ${s(`Operational change detected: ${input.changeType} — ${input.description}`)})`
      ));
      return { success: true };
    }),

  listChangeIntelligence: protectedProcedure
    .input(z.object({
      entityType:       z.string().optional(),
      entityId:         z.number().optional(),
      reviewStatus:     z.string().default("pending_review"),
      jurisdictionCode: z.string().default("KE"),
      ...paginationSchema.shape,
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const where: string[] = [`jurisdictionCode = ${s(input.jurisdictionCode)}`];
      if (input.entityType) where.push(`entityType = ${s(input.entityType)}`);
      if (input.entityId)   where.push(`entityId = ${input.entityId}`);
      if (input.reviewStatus) where.push(`reviewStatus = ${s(input.reviewStatus)}`);
      const [rows] = await db.execute(sql.raw(
        `SELECT * FROM ops_change_intelligence WHERE ${where.join(" AND ")}
         ORDER BY FIELD(severity,'critical','warning','info'), detectedAt DESC
         LIMIT ${input.limit} OFFSET ${input.offset}`
      ));
      return rows;
    }),

  // ── Stage 8: Decision Support Engine ─────────────────────────────────────────

  getRecommendations: publicProcedure
    .input(z.object({
      recommendationType: z.string().optional(),
      contextEntityType:  z.string().optional(),
      contextEntityId:    z.number().optional(),
      countyCode:         z.string().optional(),
      jurisdictionCode:   z.string().default("KE"),
      limit:              z.number().default(5),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const where: string[] = [
        `jurisdictionCode = ${s(input.jurisdictionCode)}`,
        `isActive = TRUE`,
        `(validUntil IS NULL OR validUntil > NOW())`,
      ];
      if (input.recommendationType) where.push(`recommendationType = ${s(input.recommendationType)}`);
      if (input.contextEntityType)  where.push(`contextEntityType = ${s(input.contextEntityType)}`);
      if (input.contextEntityId)    where.push(`contextEntityId = ${input.contextEntityId}`);
      if (input.countyCode)         where.push(`countyCode = ${s(input.countyCode)}`);
      const [rows] = await db.execute(sql.raw(
        `SELECT * FROM ops_recommendations WHERE ${where.join(" AND ")}
         ORDER BY confidenceScore DESC LIMIT ${input.limit}`
      ));
      return rows;
    }),

  upsertRecommendation: protectedProcedure
    .input(z.object({
      jurisdictionCode:       z.string().default("KE"),
      recommendationType:     z.string(),
      contextEntityType:      z.string().optional(),
      contextEntityId:        z.number().optional(),
      contextWorkflowSlug:    z.string().optional(),
      countyCode:             z.string().optional(),
      locationJson:           z.record(z.string(), z.unknown()).optional(),
      recommendedEntityType:  z.string(),
      recommendedEntityId:    z.number(),
      recommendedEntitySlug:  z.string().optional(),
      reason:                 z.string(),
      confidenceScore:        z.number().default(50),
      supportingEvidenceJson: z.array(z.record(z.string(), z.unknown())).optional(),
      alternativesJson:       z.array(z.record(z.string(), z.unknown())).optional(),
      validUntil:             z.string().optional(),
      generatedByAI:          z.boolean().default(false),
      aiModelVersion:         z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      await db.execute(sql.raw(
        `INSERT INTO ops_recommendations
         (jurisdictionCode, recommendationType, contextEntityType, contextEntityId,
          contextWorkflowSlug, countyCode, locationJson, recommendedEntityType, recommendedEntityId,
          recommendedEntitySlug, reason, confidenceScore, supportingEvidenceJson, alternativesJson,
          validUntil, generatedByAI, aiModelVersion, lastVerifiedAt)
         VALUES
         (${s(input.jurisdictionCode)}, ${s(input.recommendationType)},
          ${s(input.contextEntityType)}, ${input.contextEntityId ?? "NULL"},
          ${s(input.contextWorkflowSlug)}, ${s(input.countyCode)},
          ${input.locationJson ? s(JSON.stringify(input.locationJson)) : "NULL"},
          ${s(input.recommendedEntityType)}, ${input.recommendedEntityId}, ${s(input.recommendedEntitySlug)},
          ${s(input.reason)}, ${input.confidenceScore},
          ${input.supportingEvidenceJson ? s(JSON.stringify(input.supportingEvidenceJson)) : "NULL"},
          ${input.alternativesJson ? s(JSON.stringify(input.alternativesJson)) : "NULL"},
          ${input.validUntil ? s(input.validUntil) : "NULL"},
          ${input.generatedByAI}, ${s(input.aiModelVersion)}, NOW())`
      ));
      return { success: true };
    }),

  // ── Stage 9: Analytics Platform ──────────────────────────────────────────────

  getAnalyticsSnapshot: publicProcedure
    .input(z.object({
      snapshotType:     z.string(),
      dimensionType:    z.string().optional(),
      dimensionId:      z.string().optional(),
      periodType:       z.string().default("monthly"),
      jurisdictionCode: z.string().default("KE"),
      audienceType:     z.string().default("public"),
      limit:            z.number().default(12),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const where: string[] = [
        `jurisdictionCode = ${s(input.jurisdictionCode)}`,
        `snapshotType = ${s(input.snapshotType)}`,
        `isPublishable = TRUE`,
      ];
      if (input.dimensionType) where.push(`dimensionType = ${s(input.dimensionType)}`);
      if (input.dimensionId)   where.push(`dimensionId = ${s(input.dimensionId)}`);
      if (input.periodType)    where.push(`periodType = ${s(input.periodType)}`);
      const [rows] = await db.execute(sql.raw(
        `SELECT * FROM ops_analytics_snapshots WHERE ${where.join(" AND ")}
         ORDER BY periodStart DESC LIMIT ${input.limit}`
      ));
      return rows;
    }),

  writeAnalyticsSnapshot: protectedProcedure
    .input(z.object({
      jurisdictionCode: z.string().default("KE"),
      snapshotType:     z.string(),
      dimensionType:    z.string().optional(),
      dimensionId:      z.string().optional(),
      periodType:       z.string(),
      periodStart:      z.string(),
      periodEnd:        z.string(),
      metricsJson:      z.record(z.string(), z.unknown()),
      audienceType:     z.string().default("public"),
      sampleSize:       z.number().default(0),
      confidenceScore:  z.number().default(50),
      dataQualityNotes: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      // Only publishable if confidence >= 60 and sample >= 50
      const isPublishable = input.confidenceScore >= 60 && input.sampleSize >= 50;
      await db.execute(sql.raw(
        `INSERT INTO ops_analytics_snapshots
         (jurisdictionCode, snapshotType, dimensionType, dimensionId, periodType, periodStart, periodEnd,
          metricsJson, audienceType, sampleSize, confidenceScore, dataQualityNotes, isPublishable)
         VALUES
         (${s(input.jurisdictionCode)}, ${s(input.snapshotType)},
          ${s(input.dimensionType)}, ${s(input.dimensionId)},
          ${s(input.periodType)}, ${s(input.periodStart)}, ${s(input.periodEnd)},
          ${s(JSON.stringify(input.metricsJson))}, ${s(input.audienceType)},
          ${input.sampleSize}, ${input.confidenceScore}, ${s(input.dataQualityNotes)}, ${isPublishable})
         ON DUPLICATE KEY UPDATE
          metricsJson = VALUES(metricsJson), sampleSize = VALUES(sampleSize),
          confidenceScore = VALUES(confidenceScore), isPublishable = VALUES(isPublishable),
          generatedAt = NOW()`
      ));
      return { success: true, isPublishable };
    }),

  // ── Stage 10: AI Continuous Learning ─────────────────────────────────────────

  recordLearningEvent: publicProcedure
    .input(z.object({
      jurisdictionCode: z.string().default("KE"),
      learningType:     z.string(),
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
      if (!db) return [] as any;
      // Compute delta if both predicted and actual are provided
      const deltaJson = (input.predictedJson && input.actualJson)
        ? JSON.stringify({ predicted: input.predictedJson, actual: input.actualJson })
        : null;

      await db.execute(sql.raw(
        `INSERT INTO ops_ai_learning_events
         (jurisdictionCode, learningType, sessionHash, contextJson, signalType, signalStrength,
          outcomeJson, predictedJson, actualJson, deltaJson, modelVersion)
         VALUES
         (${s(input.jurisdictionCode)}, ${s(input.learningType)}, ${s(input.sessionHash)},
          ${input.contextJson ? s(JSON.stringify(input.contextJson)) : "NULL"},
          ${s(input.signalType)}, ${input.signalStrength},
          ${input.outcomeJson ? s(JSON.stringify(input.outcomeJson)) : "NULL"},
          ${input.predictedJson ? s(JSON.stringify(input.predictedJson)) : "NULL"},
          ${input.actualJson ? s(JSON.stringify(input.actualJson)) : "NULL"},
          ${deltaJson ? s(deltaJson) : "NULL"},
          ${s(input.modelVersion)})`
      ));
      return { success: true };
    }),

  getAIModelPerformance: protectedProcedure
    .input(z.object({
      modelName:        z.string().optional(),
      learningType:     z.string().optional(),
      jurisdictionCode: z.string().default("KE"),
      limit:            z.number().default(20),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const where: string[] = [];
      if (input.modelName)    where.push(`modelName = ${s(input.modelName)}`);
      if (input.learningType) where.push(`learningType = ${s(input.learningType)}`);
      if (input.jurisdictionCode) where.push(`jurisdictionCode = ${s(input.jurisdictionCode)}`);
      const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const [rows] = await db.execute(sql.raw(
        `SELECT * FROM ops_ai_model_performance ${whereClause}
         ORDER BY evaluationDate DESC LIMIT ${input.limit}`
      ));
      return rows;
    }),

  // ── Operational Intelligence Dashboard ───────────────────────────────────────

  getDashboardStats: protectedProcedure
    .input(jurisdictionSchema)
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const [statusDist] = await db.execute(sql.raw(
        `SELECT operationalStatus, COUNT(*) as count
         FROM ops_entity_status WHERE jurisdictionCode = ${s(input.jurisdictionCode)}
         GROUP BY operationalStatus`
      ));
      const [signalStats] = await db.execute(sql.raw(
        `SELECT reviewStatus, severity, COUNT(*) as count
         FROM ops_signals WHERE jurisdictionCode = ${s(input.jurisdictionCode)}
         GROUP BY reviewStatus, severity`
      ));
      const [experienceStats] = await db.execute(sql.raw(
        `SELECT
           COUNT(*) as total,
           AVG(satisfactionScore) as avgSatisfaction,
           SUM(CASE WHEN outcomeType = 'journey_completed' THEN 1 ELSE 0 END) as completions,
           SUM(CASE WHEN outcomeType IN ('broker_pressure','unofficial_payment_request') THEN 1 ELSE 0 END) as alerts
         FROM ops_citizen_experiences WHERE jurisdictionCode = ${s(input.jurisdictionCode)}`
      ));
      const [changeFlags] = await db.execute(sql.raw(
        `SELECT severity, COUNT(*) as count
         FROM ops_change_intelligence
         WHERE jurisdictionCode = ${s(input.jurisdictionCode)} AND reviewStatus = 'pending_review'
         GROUP BY severity`
      ));
      const [aiEvents] = await db.execute(sql.raw(
        `SELECT learningType, signalType, COUNT(*) as count
         FROM ops_ai_learning_events WHERE jurisdictionCode = ${s(input.jurisdictionCode)}
         GROUP BY learningType, signalType`
      ));
      return {
        statusDistribution: statusDist,
        signalStats,
        experienceStats: (experienceStats as unknown as unknown as any[])[0],
        changeFlags,
        aiLearningEvents: aiEvents,
      };
    }),

  // ── Trust Infrastructure: Organisation Trust Profile ─────────────────────────
  // Aggregates all OPS intelligence for a single organisation into a unified
  // Trust Profile. Reads from existing OPS tables only. No schema changes.
  getOrganisationTrustProfile: publicProcedure
    .input(z.object({
      entityType:       z.string().default("organisation"),
      entityId:         z.number().int().positive(),
      jurisdictionCode: z.string().default("KE"),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const { entityType, entityId, jurisdictionCode } = input;

      // 1. Operational Status
      const [statusRows] = await db.execute(sql.raw(
        `SELECT * FROM ops_entity_status
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId} LIMIT 1`
      ));
      const status = (statusRows as unknown as unknown as any[])[0] ?? null;

      // 2. Service Performance — last 12 monthly periods
      const [perfRows] = await db.execute(sql.raw(
        `SELECT * FROM ops_service_performance
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND periodType = 'monthly'
         ORDER BY periodStart DESC LIMIT 12`
      ));
      const performanceHistory = perfRows as unknown as any[];

      // 3. Quality Scores — most recent
      const [qualityRows] = await db.execute(sql.raw(
        `SELECT * FROM ops_quality_scores
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         ORDER BY scoredAt DESC LIMIT 1`
      ));
      const qualityScore = (qualityRows as unknown as unknown as any[])[0] ?? null;

      // 4. Citizen Experience Aggregates
      const [expAggRows] = await db.execute(sql.raw(
        `SELECT
           COUNT(*) as totalExperiences,
           AVG(satisfactionScore) as avgSatisfaction,
           AVG(effortScore) as avgEffort,
           AVG(completionTimeMinutes) as avgCompletionMins,
           SUM(CASE WHEN outcomeType = 'journey_completed' THEN 1 ELSE 0 END) as completions,
           SUM(CASE WHEN outcomeType = 'journey_abandoned' THEN 1 ELSE 0 END) as abandonments,
           SUM(CASE WHEN outcomeType IN ('broker_pressure','unofficial_payment_request') THEN 1 ELSE 0 END) as integrityAlerts,
           SUM(CASE WHEN outcomeType = 'positive_experience' THEN 1 ELSE 0 END) as positiveOutcomes,
           SUM(CASE WHEN outcomeType = 'exceptional_service' THEN 1 ELSE 0 END) as exceptionalOutcomes,
           SUM(CASE WHEN outcomeType = 'delay_encountered' THEN 1 ELSE 0 END) as delayOutcomes
         FROM ops_citizen_experiences
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND jurisdictionCode = ${s(jurisdictionCode)}`
      ));
      const experienceAggregates = (expAggRows as unknown as unknown as any[])[0] ?? null;

      // 5. Outcome distribution (last 90 days)
      const [outcomeRows] = await db.execute(sql.raw(
        `SELECT outcomeType, COUNT(*) as count
         FROM ops_citizen_experiences
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND observedAt >= DATE_SUB(NOW(), INTERVAL 90 DAY)
         GROUP BY outcomeType ORDER BY count DESC`
      ));
      const outcomeDistribution = outcomeRows as unknown as any[];

      // 6. Recent Signals (last 30 days)
      const [signalRows] = await db.execute(sql.raw(
        `SELECT id, signalCategory, signalTitle, severity, confidenceScore,
                reviewStatus, resolutionStatus, observedAt
         FROM ops_signals
         WHERE JSON_CONTAINS(affectedEntities, JSON_OBJECT('entityType', ${s(entityType)}, 'entityId', ${entityId}))
         AND jurisdictionCode = ${s(jurisdictionCode)}
         AND observedAt >= DATE_SUB(NOW(), INTERVAL 30 DAY)
         ORDER BY observedAt DESC LIMIT 10`
      ));
      const recentSignals = signalRows as unknown as any[];

      // 7. Change Intelligence (last 6 months)
      const [changeRows] = await db.execute(sql.raw(
        `SELECT changeType, severity, description, detectedAt, reviewStatus, confidenceScore
         FROM ops_change_intelligence
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND detectedAt >= DATE_SUB(NOW(), INTERVAL 180 DAY)
         ORDER BY detectedAt DESC LIMIT 10`
      ));
      const changeIntelligence = changeRows as unknown as any[];

      // 8. Status History (last 10 changes)
      const [historyRows] = await db.execute(sql.raw(
        `SELECT previousStatus, newStatus, changedByType, reason, createdAt
         FROM ops_status_history
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         ORDER BY createdAt DESC LIMIT 10`
      ));
      const statusHistory = historyRows as unknown as any[];

      // 9. Sector Benchmark
      const [benchmarkRows] = await db.execute(sql.raw(
        `SELECT
           AVG(overallOpsScore) as sectorAvgOpsScore,
           AVG(informationQuality) as sectorAvgInfoQuality,
           AVG(serviceQuality) as sectorAvgServiceQuality,
           AVG(timeliness) as sectorAvgTimeliness,
           AVG(responsiveness) as sectorAvgResponsiveness,
           COUNT(DISTINCT entityId) as sectorEntityCount
         FROM ops_quality_scores
         WHERE entityType = ${s(entityType)}
         AND jurisdictionCode = ${s(jurisdictionCode)}`
      ));
      const sectorBenchmark = (benchmarkRows as unknown as unknown as any[])[0] ?? null;

      // 10. Trend: last 3 vs previous 3 months
      const [trendRows] = await db.execute(sql.raw(
        `SELECT
           AVG(CASE WHEN periodStart >= DATE_SUB(NOW(), INTERVAL 3 MONTH) THEN completionRatePct END) as recentCompletionRate,
           AVG(CASE WHEN periodStart < DATE_SUB(NOW(), INTERVAL 3 MONTH) AND periodStart >= DATE_SUB(NOW(), INTERVAL 6 MONTH) THEN completionRatePct END) as previousCompletionRate,
           AVG(CASE WHEN periodStart >= DATE_SUB(NOW(), INTERVAL 3 MONTH) THEN actualMedianDays END) as recentMedianDays,
           AVG(CASE WHEN periodStart < DATE_SUB(NOW(), INTERVAL 3 MONTH) AND periodStart >= DATE_SUB(NOW(), INTERVAL 6 MONTH) THEN actualMedianDays END) as previousMedianDays
         FROM ops_service_performance
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND periodType = 'monthly'`
      ));
      const trend = (trendRows as unknown as unknown as any[])[0] ?? null;

      // Compute statistical reliability
      const totalExp = parseInt(String(experienceAggregates?.totalExperiences ?? "0"), 10);
      const reliability = getStatisticalReliability(totalExp);

      // Compute trend direction
      const recentRate = parseFloat(String(trend?.recentCompletionRate ?? "0"));
      const prevRate   = parseFloat(String(trend?.previousCompletionRate ?? "0"));
      const trendDirection =
        !trend || (!recentRate && !prevRate) ? "insufficient_data"
        : recentRate > prevRate + 2  ? "improving"
        : recentRate < prevRate - 2  ? "declining"
        : "stable";

      return {
        entityType,
        entityId,
        jurisdictionCode,
        status,
        qualityScore,
        sectorBenchmark,
        performanceHistory,
        trend: { ...trend, direction: trendDirection },
        experienceAggregates,
        outcomeDistribution,
        recentSignals,
        changeIntelligence,
        statusHistory,
        statisticalReliability: reliability,
        generatedAt: new Date().toISOString(),
      };
    }),

  // ── Trust Intelligence Dashboard (Sprint 02) ─────────────────────────────────
  // Answers: "What is happening inside this organisation over time?"
  // Consumes: ops_service_performance, ops_entity_status, ops_signals,
  //           ops_citizen_experiences, ops_quality_scores, ops_change_intelligence,
  //           ops_status_history — zero schema changes.

  getOrganisationTrustDashboard: publicProcedure
    .input(z.object({
      entityType:       z.string().min(1),
      entityId:         z.number().int().positive(),
      jurisdictionCode: z.string().default("KE"),
      months:           z.number().int().min(1).max(24).default(12),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const { entityType, entityId, jurisdictionCode, months } = input;

      // 1. Trust Trend — monthly performance over time
      const [trendRows] = await db.execute(sql.raw(
        `SELECT
           DATE_FORMAT(periodStart, '%Y-%m') as period,
           completionRatePct, actualMedianDays, slaCompliancePct,
           totalRequests, totalCompleted, totalAbandoned, totalDelayed
         FROM ops_service_performance
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND periodType = 'monthly'
         AND periodStart >= DATE_SUB(NOW(), INTERVAL ${months} MONTH)
         ORDER BY periodStart ASC`
      ));
      const trustTrend = trendRows as unknown as any[];

      // 2. Current Operational Status
      const [opsRows] = await db.execute(sql.raw(
        `SELECT operationalStatus, availabilityScore, operationalConfidence,
                estimatedWaitMinutes, statusMessage, lastVerifiedAt, updatedAt
         FROM ops_entity_status
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         ORDER BY updatedAt DESC LIMIT 1`
      ));
      const currentOps = (opsRows as unknown as unknown as any[])[0] ?? null;

      // 3. Disruption Events (emergency/critical/warning signals)
      const [disruptionRows] = await db.execute(sql.raw(
        `SELECT signalCategory, severity, signalTitle, observedAt, resolutionStatus, resolutionNotes
         FROM ops_signals
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND severity IN ('emergency','critical','warning')
         AND observedAt >= DATE_SUB(NOW(), INTERVAL ${months} MONTH)
         ORDER BY observedAt DESC LIMIT 20`
      ));
      const disruptions = disruptionRows as unknown as any[];

      // 4. Citizen Intelligence — monthly satisfaction & effort trends
      const [citizenTrendRows] = await db.execute(sql.raw(
        `SELECT
           DATE_FORMAT(experiencedAt, '%Y-%m') as period,
           COUNT(*) as total,
           AVG(satisfactionScore) as avgSatisfaction,
           AVG(effortScore) as avgEffort,
           SUM(CASE WHEN journeyCompleted = 1 THEN 1 ELSE 0 END) as completions,
           SUM(CASE WHEN journeyAbandoned = 1 THEN 1 ELSE 0 END) as abandonments,
           SUM(CASE WHEN integrityFlag = 1 THEN 1 ELSE 0 END) as integrityAlerts
         FROM ops_citizen_experiences
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND experiencedAt >= DATE_SUB(NOW(), INTERVAL ${months} MONTH)
         GROUP BY DATE_FORMAT(experiencedAt, '%Y-%m')
         ORDER BY period ASC`
      ));
      const citizenTrend = citizenTrendRows as unknown as any[];

      // 5. Outcome Distribution
      const [outcomeRows] = await db.execute(sql.raw(
        `SELECT outcomeType, COUNT(*) as count
         FROM ops_citizen_experiences
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND experiencedAt >= DATE_SUB(NOW(), INTERVAL ${months} MONTH)
         GROUP BY outcomeType ORDER BY count DESC`
      ));
      const outcomeDistribution = outcomeRows as unknown as any[];

      // 6. Quality Score (latest)
      const [qualityRows] = await db.execute(sql.raw(
        `SELECT overallOpsScore, informationQuality, serviceQuality, timeliness,
                responsiveness, accessibilityQuality, consistency, sampleSize, updatedAt
         FROM ops_quality_scores
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         ORDER BY updatedAt DESC LIMIT 1`
      ));
      const qualityScore = (qualityRows as unknown as unknown as any[])[0] ?? null;

      // 7. Sector Benchmark
      const [sectorRows] = await db.execute(sql.raw(
        `SELECT
           AVG(overallOpsScore) as sectorAvgOpsScore,
           AVG(informationQuality) as sectorAvgInfoQuality,
           AVG(serviceQuality) as sectorAvgServiceQuality,
           AVG(timeliness) as sectorAvgTimeliness,
           AVG(responsiveness) as sectorAvgResponsiveness,
           MIN(overallOpsScore) as sectorMinOpsScore,
           MAX(overallOpsScore) as sectorMaxOpsScore,
           STDDEV(overallOpsScore) as sectorStdDev,
           COUNT(DISTINCT entityId) as sectorEntityCount
         FROM ops_quality_scores
         WHERE entityType = ${s(entityType)}
         AND jurisdictionCode = ${s(jurisdictionCode)}`
      ));
      const sectorBenchmark = (sectorRows as unknown as unknown as any[])[0] ?? null;

      // 8. Predictive Momentum (last 3 vs prior 3 months)
      const [momentumRows] = await db.execute(sql.raw(
        `SELECT
           AVG(CASE WHEN periodStart >= DATE_SUB(NOW(), INTERVAL 3 MONTH)
               THEN completionRatePct END) as recent3MonthCompletion,
           AVG(CASE WHEN periodStart < DATE_SUB(NOW(), INTERVAL 3 MONTH)
               AND periodStart >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
               THEN completionRatePct END) as prior3MonthCompletion,
           AVG(CASE WHEN periodStart >= DATE_SUB(NOW(), INTERVAL 3 MONTH)
               THEN actualMedianDays END) as recent3MonthDays,
           AVG(CASE WHEN periodStart < DATE_SUB(NOW(), INTERVAL 3 MONTH)
               AND periodStart >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
               THEN actualMedianDays END) as prior3MonthDays,
           AVG(CASE WHEN periodStart >= DATE_SUB(NOW(), INTERVAL 3 MONTH)
               THEN slaCompliancePct END) as recent3MonthSla,
           AVG(CASE WHEN periodStart < DATE_SUB(NOW(), INTERVAL 3 MONTH)
               AND periodStart >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
               THEN slaCompliancePct END) as prior3MonthSla
         FROM ops_service_performance
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND periodType = 'monthly'`
      ));
      const momentum = (momentumRows as unknown as unknown as any[])[0] ?? null;

      // 9. Change Intelligence
      const [changeRows] = await db.execute(sql.raw(
        `SELECT changeType, severity, description, detectedAt, reviewStatus,
                confidenceScore, impactAssessment
         FROM ops_change_intelligence
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND detectedAt >= DATE_SUB(NOW(), INTERVAL ${months} MONTH)
         ORDER BY detectedAt DESC LIMIT 15`
      ));
      const changeIntelligence = changeRows as unknown as any[];

      // 10. Recovery Statistics
      const [recoveryRows] = await db.execute(sql.raw(
        `SELECT
           COUNT(*) as totalSignals,
           SUM(CASE WHEN resolutionStatus = 'resolved' THEN 1 ELSE 0 END) as resolvedSignals
         FROM ops_signals
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND observedAt >= DATE_SUB(NOW(), INTERVAL ${months} MONTH)`
      ));
      const recoveryStats = (recoveryRows as unknown as unknown as any[])[0] ?? null;

      // 11. Status History Timeline
      const [historyRows] = await db.execute(sql.raw(
        `SELECT previousStatus, newStatus, changedByType, reason, createdAt
         FROM ops_status_history
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND createdAt >= DATE_SUB(NOW(), INTERVAL ${months} MONTH)
         ORDER BY createdAt DESC LIMIT 20`
      ));
      const statusHistory = historyRows as unknown as any[];

      // ── Compute Intelligence ──────────────────────────────────────────────────
      const totalExperiences = citizenTrend.reduce(
        (sum: number, m: any) => sum + parseInt(String(m.total ?? 0), 10), 0
      );
      const reliability = getStatisticalReliability(totalExperiences);

      const recentCompletion = parseFloat(String(momentum?.recent3MonthCompletion ?? "0"));
      const priorCompletion  = parseFloat(String(momentum?.prior3MonthCompletion ?? "0"));
      const recentDays       = parseFloat(String(momentum?.recent3MonthDays ?? "0"));
      const priorDays        = parseFloat(String(momentum?.prior3MonthDays ?? "0"));
      const recentSla        = parseFloat(String(momentum?.recent3MonthSla ?? "0"));
      const priorSla         = parseFloat(String(momentum?.prior3MonthSla ?? "0"));

      const completionMomentum = priorCompletion > 0 ? recentCompletion - priorCompletion : null;
      const daysMomentum       = priorDays > 0 ? priorDays - recentDays : null;
      const slaMomentum        = priorSla > 0 ? recentSla - priorSla : null;

      const overallTrend =
        completionMomentum === null ? "insufficient_data"
        : completionMomentum > 3   ? "improving"
        : completionMomentum < -3  ? "declining"
        : "stable";

      const orgScore  = parseFloat(String(qualityScore?.overallOpsScore ?? "0"));
      const sectorAvg = parseFloat(String(sectorBenchmark?.sectorAvgOpsScore ?? "0"));
      const vsSector  = orgScore > sectorAvg + 5 ? "above_sector"
                      : orgScore < sectorAvg - 5 ? "below_sector"
                      : "in_line_with_sector";

      const executiveSummary = {
        overallScore: orgScore,
        sectorAvg,
        vsSector,
        overallTrend,
        totalExperiences,
        statisticalReliability: reliability,
        completionMomentum,
        daysMomentum,
        slaMomentum,
        disruptionCount:  disruptions.length,
        changeCount:      changeIntelligence.length,
        resolvedSignals:  parseInt(String(recoveryStats?.resolvedSignals ?? "0"), 10),
        totalSignals:     parseInt(String(recoveryStats?.totalSignals ?? "0"), 10),
      };

      return {
        entityType,
        entityId,
        jurisdictionCode,
        months,
        executiveSummary,
        currentOps,
        trustTrend,
        citizenTrend,
        outcomeDistribution,
        qualityScore,
        sectorBenchmark,
        momentum,
        disruptions,
        changeIntelligence,
        recoveryStats,
        statusHistory,
        statisticalReliability: reliability,
        generatedAt: new Date().toISOString(),
      };
    }),

  // ── FI-08: Platform-Wide Trust Governance Dashboard ─────────────────────────
  // Aggregates trust intelligence across ALL organisations for governance review.
  // Returns NO PII — only aggregate statistics and named entities.
  getTrustGovernanceDashboard: publicProcedure
    .input(z.object({
      jurisdictionCode: z.string().default("KE"),
      sector: z.string().optional(),
      limit: z.number().int().min(1).max(50).default(10),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;
      const { jurisdictionCode, sector, limit } = input;

      // 1. Platform-wide aggregate stats
      const [platformRows]: any = await db.execute(sql.raw(
        `SELECT
           COUNT(*)                                                AS totalEntities,
           ROUND(AVG(availabilityScore), 1)                       AS avgAvailability,
           ROUND(AVG(operationalConfidence), 1)                   AS avgConfidence,
           ROUND(AVG(citizenSatisfaction), 2)                     AS avgSatisfaction,
           SUM(CASE WHEN operationalStatus = 'open'               THEN 1 ELSE 0 END) AS countOpen,
           SUM(CASE WHEN operationalStatus = 'closed'             THEN 1 ELSE 0 END) AS countClosed,
           SUM(CASE WHEN operationalStatus = 'limited_service'    THEN 1 ELSE 0 END) AS countLimited,
           SUM(CASE WHEN operationalStatus IN ('emergency_mode','strike','system_unavailable') THEN 1 ELSE 0 END) AS countCritical,
           SUM(CASE WHEN availabilityScore >= 80                  THEN 1 ELSE 0 END) AS tierExcellent,
           SUM(CASE WHEN availabilityScore >= 60 AND availabilityScore < 80 THEN 1 ELSE 0 END) AS tierGood,
           SUM(CASE WHEN availabilityScore >= 40 AND availabilityScore < 60 THEN 1 ELSE 0 END) AS tierFair,
           SUM(CASE WHEN availabilityScore >= 20 AND availabilityScore < 40 THEN 1 ELSE 0 END) AS tierPoor,
           SUM(CASE WHEN availabilityScore < 20                   THEN 1 ELSE 0 END) AS tierCritical
         FROM ops_entity_status
         WHERE jurisdictionCode = ${s(jurisdictionCode)} AND entityType = 'ckm_organisations'`
      ));
      const platform = (platformRows as any[])[0] ?? {};

      // 2. Sector breakdown
      const sectorFilter = sector ? `AND o.orgType = ${s(sector)}` : "";
      const [sectorRows]: any = await db.execute(sql.raw(
        `SELECT
           o.orgType                                              AS sector,
           COUNT(*)                                               AS entityCount,
           ROUND(AVG(es.availabilityScore), 1)                   AS avgScore,
           ROUND(AVG(es.operationalConfidence), 1)               AS avgConfidence,
           ROUND(AVG(es.citizenSatisfaction), 2)                 AS avgSatisfaction,
           SUM(CASE WHEN es.operationalStatus = 'open'           THEN 1 ELSE 0 END) AS countOpen
         FROM ops_entity_status es
         JOIN ckm_organisations o ON o.id = es.entityId
         WHERE es.jurisdictionCode = ${s(jurisdictionCode)}
           AND es.entityType = 'ckm_organisations'
           ${sectorFilter}
         GROUP BY o.orgType
         ORDER BY avgScore DESC`
      ));

      // 3. Top N organisations by availability score
      const topFilter = sector ? `AND o.orgType = ${s(sector)}` : "";
      const [topRows]: any = await db.execute(sql.raw(
        `SELECT es.entityId, es.entitySlug, o.name AS entityName, o.orgType AS sector,
                es.availabilityScore, es.operationalConfidence, es.citizenSatisfaction,
                es.operationalStatus, es.updatedAt
         FROM ops_entity_status es
         JOIN ckm_organisations o ON o.id = es.entityId
         WHERE es.jurisdictionCode = ${s(jurisdictionCode)}
           AND es.entityType = 'ckm_organisations' ${topFilter}
         ORDER BY es.availabilityScore DESC, es.operationalConfidence DESC
         LIMIT ${limit}`
      ));

      // 4. Bottom N organisations (flagged for governance review)
      const [bottomRows]: any = await db.execute(sql.raw(
        `SELECT es.entityId, es.entitySlug, o.name AS entityName, o.orgType AS sector,
                es.availabilityScore, es.operationalConfidence, es.citizenSatisfaction,
                es.operationalStatus, es.updatedAt
         FROM ops_entity_status es
         JOIN ckm_organisations o ON o.id = es.entityId
         WHERE es.jurisdictionCode = ${s(jurisdictionCode)}
           AND es.entityType = 'ckm_organisations' ${topFilter}
         ORDER BY es.availabilityScore ASC, es.operationalConfidence ASC
         LIMIT ${limit}`
      ));

      // 5. 30-day trend from status history
      const [trendRows]: any = await db.execute(sql.raw(
        `SELECT DATE(sh.createdAt) AS day,
                ROUND(AVG(CASE sh.newStatus
                  WHEN 'open'            THEN 100
                  WHEN 'limited_service' THEN 60
                  WHEN 'busy'            THEN 70
                  WHEN 'closed'          THEN 0
                  WHEN 'emergency_mode'  THEN 10
                  WHEN 'strike'          THEN 5
                  ELSE 50 END), 1)       AS avgScore
         FROM ops_status_history sh
         WHERE sh.jurisdictionCode = ${s(jurisdictionCode)}
           AND sh.entityType = 'ckm_organisations'
           AND sh.createdAt >= DATE_SUB(NOW(), INTERVAL 30 DAY)
         GROUP BY DATE(sh.createdAt)
         ORDER BY day ASC`
      ));

      // 6. Recent critical signals (last 7 days)
      const [signalRows]: any = await db.execute(sql.raw(
        `SELECT sig.entitySlug, sig.signalType, sig.severity, sig.summary, sig.createdAt,
                o.name AS entityName
         FROM ops_signals sig
         LEFT JOIN ckm_organisations o ON o.id = sig.entityId
           AND sig.entityType = 'ckm_organisations'
         WHERE sig.jurisdictionCode = ${s(jurisdictionCode)}
           AND sig.severity IN ('critical','high')
           AND sig.createdAt >= DATE_SUB(NOW(), INTERVAL 7 DAY)
         ORDER BY sig.createdAt DESC
         LIMIT 20`
      ));

      const mapOrg = (r: any) => ({
        entityId:          Number(r.entityId),
        entitySlug:        r.entitySlug,
        entityName:        r.entityName,
        sector:            r.sector,
        availabilityScore: Number(r.availabilityScore ?? 0),
        confidence:        Number(r.operationalConfidence ?? 0),
        satisfaction:      r.citizenSatisfaction != null ? Number(r.citizenSatisfaction) : null,
        status:            r.operationalStatus,
        updatedAt:         r.updatedAt,
      });

      return {
        jurisdictionCode,
        sector: sector ?? null,
        platform: {
          totalEntities:   Number(platform.totalEntities ?? 0),
          avgAvailability: Number(platform.avgAvailability ?? 0),
          avgConfidence:   Number(platform.avgConfidence ?? 0),
          avgSatisfaction: platform.avgSatisfaction != null ? Number(platform.avgSatisfaction) : null,
          statusBreakdown: {
            open:     Number(platform.countOpen ?? 0),
            closed:   Number(platform.countClosed ?? 0),
            limited:  Number(platform.countLimited ?? 0),
            critical: Number(platform.countCritical ?? 0),
          },
          tierDistribution: {
            excellent: Number(platform.tierExcellent ?? 0),
            good:      Number(platform.tierGood ?? 0),
            fair:      Number(platform.tierFair ?? 0),
            poor:      Number(platform.tierPoor ?? 0),
            critical:  Number(platform.tierCritical ?? 0),
          },
        },
        sectorBreakdown: (sectorRows as any[]).map((r: any) => ({
          sector:          r.sector,
          entityCount:     Number(r.entityCount),
          avgScore:        Number(r.avgScore ?? 0),
          avgConfidence:   Number(r.avgConfidence ?? 0),
          avgSatisfaction: r.avgSatisfaction != null ? Number(r.avgSatisfaction) : null,
          countOpen:       Number(r.countOpen ?? 0),
        })),
        topOrganisations:    (topRows as any[]).map(mapOrg),
        bottomOrganisations: (bottomRows as any[]).map(mapOrg),
        trend30Days: (trendRows as any[]).map((r: any) => ({
          day:      r.day,
          avgScore: Number(r.avgScore ?? 0),
        })),
        recentCriticalSignals: (signalRows as any[]).map((r: any) => ({
          entitySlug: r.entitySlug,
          entityName: r.entityName ?? r.entitySlug,
          signalType: r.signalType,
          severity:   r.severity,
          summary:    r.summary,
          createdAt:  r.createdAt,
        })),
        generatedAt: new Date().toISOString(),
      };
    }),
});
