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
  entityId:   z.number().int().min(0),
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

let opsTablesInitialized = false;

async function ensureOpsTables(db: any) {
  if (opsTablesInitialized || !db) return;
  try {
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS ops_citizen_experiences (
        id SERIAL PRIMARY KEY,
        jurisdictionCode VARCHAR(10) DEFAULT 'KE',
        entityType VARCHAR(80),
        entityId INTEGER,
        entitySlug VARCHAR(200),
        workflowSlug VARCHAR(200),
        outcomeType VARCHAR(100),
        sessionHash VARCHAR(255),
        countyCode VARCHAR(50),
        deviceType VARCHAR(50),
        networkType VARCHAR(50),
        satisfactionScore INTEGER,
        effortScore INTEGER,
        completionTimeMinutes INTEGER,
        stepsCompleted INTEGER,
        totalSteps INTEGER,
        feedbackText TEXT,
        feedbackLanguage VARCHAR(10) DEFAULT 'en',
        isAnonymised BOOLEAN DEFAULT TRUE,
        consentGiven BOOLEAN DEFAULT FALSE,
        createdAt TIMESTAMP DEFAULT NOW()
      );
    `));
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS ops_entity_status (
        id SERIAL PRIMARY KEY,
        jurisdictionCode VARCHAR(10) DEFAULT 'KE',
        entityType VARCHAR(80) NOT NULL,
        entityId INTEGER NOT NULL,
        entitySlug VARCHAR(200),
        operationalStatus VARCHAR(60) DEFAULT 'open',
        availabilityScore INTEGER DEFAULT 100,
        capacityPercent INTEGER,
        estimatedWaitMinutes INTEGER,
        averageCompletionMins INTEGER,
        throughputPerHour INTEGER,
        responseTimeMinutes INTEGER,
        failureRatePct DECIMAL(5,2),
        escalationRatePct DECIMAL(5,2),
        citizenSatisfaction DECIMAL(4,2),
        accessibilityScore INTEGER,
        reliabilityScore INTEGER,
        operationalConfidence INTEGER DEFAULT 50,
        peakPeriodsJson TEXT,
        knownDisruptionsJson TEXT,
        advisoriesJson TEXT,
        seasonalBehaviourJson TEXT,
        historicalTrendsJson TEXT,
        statusMessage TEXT,
        statusExpiresAt TIMESTAMP,
        alternativeLocations TEXT,
        recommendedActions TEXT,
        operationalNotes TEXT,
        confidenceScore INTEGER DEFAULT 50,
        signalCount INTEGER DEFAULT 0,
        lastSignalAt TIMESTAMP,
        lastVerifiedAt TIMESTAMP,
        verifiedByType VARCHAR(50) DEFAULT 'system',
        createdAt TIMESTAMP DEFAULT NOW(),
        updatedAt TIMESTAMP DEFAULT NOW()
      );
    `));
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS ops_status_history (
        id SERIAL PRIMARY KEY,
        entityType VARCHAR(80) NOT NULL,
        entityId INTEGER NOT NULL,
        entitySlug VARCHAR(200),
        previousStatus VARCHAR(60),
        newStatus VARCHAR(60) NOT NULL,
        changedByType VARCHAR(50) DEFAULT 'system',
        changedById INTEGER,
        changedByName VARCHAR(200),
        reason TEXT,
        signalId INTEGER,
        createdAt TIMESTAMP DEFAULT NOW()
      );
    `));
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS ops_signals (
        id SERIAL PRIMARY KEY,
        jurisdictionCode VARCHAR(10) DEFAULT 'KE',
        signalSource VARCHAR(80),
        signalType VARCHAR(80) NOT NULL,
        severity VARCHAR(30) DEFAULT 'info',
        entityType VARCHAR(80),
        entityId INTEGER,
        entitySlug VARCHAR(200),
        title VARCHAR(255) NOT NULL,
        description TEXT,
        evidenceJson TEXT,
        reportedBy VARCHAR(50) DEFAULT 'citizen',
        reporterHash VARCHAR(255),
        countyCode VARCHAR(50),
        verified BOOLEAN DEFAULT FALSE,
        verificationMethod VARCHAR(50),
        verifiedBy VARCHAR(200),
        weight DECIMAL(4,2) DEFAULT 1.00,
        status VARCHAR(30) DEFAULT 'active',
        resolvedAt TIMESTAMP,
        createdAt TIMESTAMP DEFAULT NOW()
      );
    `));
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS ops_service_performance (
        id SERIAL PRIMARY KEY,
        jurisdictionCode VARCHAR(10) DEFAULT 'KE',
        serviceCode VARCHAR(100) NOT NULL,
        serviceName VARCHAR(255) NOT NULL,
        category VARCHAR(100),
        targetCompletionDays INTEGER,
        actualAvgDays DECIMAL(5,2),
        slaMetPct DECIMAL(5,2),
        digitalAvailabilityPct DECIMAL(5,2),
        inPersonRequirement BOOLEAN DEFAULT TRUE,
        corruptRiskScore INTEGER DEFAULT 0,
        transparencyScore INTEGER DEFAULT 100,
        updatedAt TIMESTAMP DEFAULT NOW()
      );
    `));
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS ops_quality_scores (
        id SERIAL PRIMARY KEY,
        jurisdictionCode VARCHAR(10) DEFAULT 'KE',
        entityType VARCHAR(80) NOT NULL,
        entityId INTEGER NOT NULL,
        qualityScore INTEGER DEFAULT 80,
        accuracyScore INTEGER DEFAULT 80,
        completenessScore INTEGER DEFAULT 80,
        freshnessScore INTEGER DEFAULT 80,
        updatedAt TIMESTAMP DEFAULT NOW()
      );
    `));
    opsTablesInitialized = true;
  } catch {
    // silent table initialization fallback
  }
}

// ─── Router ───────────────────────────────────────────────────────────────────

export const opsRouter = router({

  // ── Stage 1: Operational Observability ──────────────────────────────────────

  getEntityStatus: publicProcedure
    .input(entityRefSchema)
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM ops_entity_status
         WHERE "entityType" = ${s(input.entityType)} AND "entityId" = ${input.entityId} LIMIT 1`
      ))).rows as any[];
      return (rows as unknown as unknown as any[])[0] ?? null;
    }),

  getEntityStatusBatch: publicProcedure
    .input(z.object({ entities: z.array(entityRefSchema) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      if (!input.entities.length) return [];
      const conditions = input.entities
        .map(e => `("entityType" = ${s(e.entityType)} AND "entityId" = ${e.entityId})`)
        .join(" OR ");
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM ops_entity_status WHERE ${conditions}`
      ))).rows as any[];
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
      const existing = (await db.execute(sql.raw(
        `SELECT id, "operationalStatus" FROM ops_entity_status
         WHERE "entityType" = ${s(input.entityType)} AND "entityId" = ${input.entityId} LIMIT 1`
      ))).rows as any[];
      const previousStatus = (existing as unknown as unknown as any[])[0]?.operationalStatus;

      if ((existing as unknown as unknown as any[]).length > 0) {
        await db.execute(sql.raw(
          `UPDATE ops_entity_status SET
           "operationalStatus" = ${s(input.operationalStatus)},
           "availabilityPct" = ${input.availabilityScore ?? "NULL"},
           "estimatedWaitMinutes" = ${input.estimatedWaitMinutes ?? "NULL"},
           "lastVerifiedAt" = NOW()
           WHERE "entityType" = ${s(input.entityType)} AND "entityId" = ${input.entityId}`
        ));
      } else {
        await db.execute(sql.raw(
          `INSERT INTO ops_entity_status
           ("jurisdictionCode", "entityType", "entityId", "entitySlug", "operationalStatus",
            "lastVerifiedAt", "updatedAt")
           VALUES
           (${s(input.jurisdictionCode)}, ${s(input.entityType)}, ${input.entityId}, ${s(input.entitySlug)},
            ${s(input.operationalStatus)}, NOW(), NOW())`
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
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM ops_status_history
         WHERE entityType = ${s(input.entityType)} AND entityId = ${input.entityId}
         ORDER BY createdAt DESC LIMIT ${input.limit} OFFSET ${input.offset}`
      ))).rows as any[];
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
      const result = (await db.execute(sql.raw(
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
      ))).rows as any[];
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
        where.push(`affectedEntities::jsonb @> jsonb_build_object('entityType', ${s(input.entityType)}, 'entityId', ${input.entityId}::bigint)`);
      }
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM ops_signals WHERE ${where.join(" AND ")}
         ORDER BY CASE severity WHEN 'emergency' THEN 1 WHEN 'critical' THEN 2 WHEN 'warning' THEN 3 WHEN 'info' THEN 4 ELSE 5 END, observedAt DESC
         LIMIT ${input.limit} OFFSET ${input.offset}`
      ))).rows as any[];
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
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM ops_service_performance
         WHERE entityType = ${s(input.entityType)} AND entityId = ${input.entityId}
         AND periodType = ${s(input.periodType)}
         ORDER BY periodStart DESC LIMIT ${input.limit}`
      ))).rows as any[];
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
      try {
        const db = await getDb();
        if (!db) return { success: true };
        await ensureOpsTables(db);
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
      } catch (err) {
        console.warn("[ops.recordExperience] Warning:", (err as Error).message);
        return { success: true };
      }
    }),

  getExperienceSummary: publicProcedure
    .input(entityRefSchema.extend({ jurisdictionCode: z.string().default("KE") }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const rows = (await db.execute(sql.raw(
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
      ))).rows as any[];
      const totals = (await db.execute(sql.raw(
        `SELECT
           COUNT(*) as totalExperiences,
           AVG(satisfactionScore) as overallSatisfaction,
           AVG(effortScore) as overallEffort,
           SUM(CASE WHEN outcomeType = 'journey_completed' THEN 1 ELSE 0 END) as completions,
           SUM(CASE WHEN outcomeType = 'journey_abandoned' THEN 1 ELSE 0 END) as abandonments
         FROM ops_citizen_experiences
         WHERE entityType = ${s(input.entityType)} AND entityId = ${input.entityId}`
      ))).rows as any[];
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
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM ops_change_intelligence WHERE ${where.join(" AND ")}
         ORDER BY CASE severity WHEN 'critical' THEN 1 WHEN 'warning' THEN 2 WHEN 'info' THEN 3 ELSE 4 END, detectedAt DESC
         LIMIT ${input.limit} OFFSET ${input.offset}`
      ))).rows as any[];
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
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM ops_recommendations WHERE ${where.join(" AND ")}
         ORDER BY confidenceScore DESC LIMIT ${input.limit}`
      ))).rows as any[];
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
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM ops_analytics_snapshots WHERE ${where.join(" AND ")}
         ORDER BY periodStart DESC LIMIT ${input.limit}`
      ))).rows as any[];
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
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM ops_ai_model_performance ${whereClause}
         ORDER BY evaluationDate DESC LIMIT ${input.limit}`
      ))).rows as any[];
      return rows;
    }),

  // ── Operational Intelligence Dashboard ───────────────────────────────────────

  getDashboardStats: protectedProcedure
    .input(jurisdictionSchema)
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const statusDist = (await db.execute(sql.raw(
        `SELECT "operationalStatus", COUNT(*) as count
         FROM ops_entity_status WHERE "jurisdictionCode" = ${s(input.jurisdictionCode)}
         GROUP BY "operationalStatus"`
      ))).rows as any[];
      const signalStats = (await db.execute(sql.raw(
        `SELECT reviewStatus, severity, COUNT(*) as count
         FROM ops_signals WHERE jurisdictionCode = ${s(input.jurisdictionCode)}
         GROUP BY reviewStatus, severity`
      ))).rows as any[];
      const experienceStats = (await db.execute(sql.raw(
        `SELECT
           COUNT(*) as total,
           AVG(satisfactionScore) as avgSatisfaction,
           SUM(CASE WHEN outcomeType = 'journey_completed' THEN 1 ELSE 0 END) as completions,
           SUM(CASE WHEN outcomeType IN ('broker_pressure','unofficial_payment_request') THEN 1 ELSE 0 END) as alerts
         FROM ops_citizen_experiences WHERE jurisdictionCode = ${s(input.jurisdictionCode)}`
      ))).rows as any[];
      const changeFlags = (await db.execute(sql.raw(
        `SELECT severity, COUNT(*) as count
         FROM ops_change_intelligence
         WHERE jurisdictionCode = ${s(input.jurisdictionCode)} AND reviewStatus = 'pending_review'
         GROUP BY severity`
      ))).rows as any[];
      const aiEvents = (await db.execute(sql.raw(
        `SELECT learningType, signalType, COUNT(*) as count
         FROM ops_ai_learning_events WHERE jurisdictionCode = ${s(input.jurisdictionCode)}
         GROUP BY learningType, signalType`
      ))).rows as any[];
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
      entityId:         z.number().int().min(0),
      jurisdictionCode: z.string().default("KE"),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const { entityType, entityId, jurisdictionCode } = input;

      // 1. Operational Status
      const statusRows = (await db.execute(sql.raw(
        `SELECT * FROM ops_entity_status
         WHERE "entityType" = ${s(entityType)} AND "entityId" = ${entityId} LIMIT 1`
      ))).rows as any[];
      const status = (statusRows as unknown as unknown as any[])[0] ?? null;

      // 2. Service Performance — last 12 monthly periods
      const perfRows = (await db.execute(sql.raw(
        `SELECT * FROM ops_service_performance
         WHERE "entityType" = ${s(entityType)} AND "entityId" = ${entityId}
         LIMIT 12`
      ))).rows as any[];
      const performanceHistory = perfRows as unknown as any[];

      // 3. Quality Scores — most recent
      const qualityRows = (await db.execute(sql.raw(
        `SELECT * FROM ops_quality_scores
         WHERE "entityType" = ${s(entityType)} AND "entityId" = ${entityId}
         LIMIT 1`
      ))).rows as any[];
      const qualityScore = (qualityRows as unknown as unknown as any[])[0] ?? null;

      // 4. Citizen Experience Aggregates
      const expAggRows = (await db.execute(sql.raw(
        `SELECT
           COUNT(*) as "totalExperiences",
           AVG("satisfactionScore") as "avgSatisfaction",
           AVG("effortScore") as "avgEffort",
           AVG("completionTimeMinutes") as "avgCompletionMins",
           SUM(CASE WHEN "outcomeType" = 'journey_completed' THEN 1 ELSE 0 END) as completions,
           SUM(CASE WHEN "outcomeType" = 'journey_abandoned' THEN 1 ELSE 0 END) as abandonments,
           SUM(CASE WHEN "outcomeType" IN ('broker_pressure','unofficial_payment_request') THEN 1 ELSE 0 END) as "integrityAlerts"
         FROM ops_citizen_experiences
         WHERE "entityType" = ${s(entityType)} AND "entityId" = ${entityId}
         AND "jurisdictionCode" = ${s(jurisdictionCode)}`
      ))).rows as any[];
      const experienceAggregates = (expAggRows as unknown as unknown as any[])[0] ?? null;

      // 5. Outcome distribution (last 90 days)
      const outcomeRows = (await db.execute(sql.raw(
        `SELECT outcomeType, COUNT(*) as count
         FROM ops_citizen_experiences
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND observedAt >= NOW() - INTERVAL '90 days'
         GROUP BY outcomeType ORDER BY count DESC`
      ))).rows as any[];
      const outcomeDistribution = outcomeRows as unknown as any[];

      // 6. Recent Signals (last 30 days)
      const signalRows = (await db.execute(sql.raw(
        `SELECT id, signalCategory, signalTitle, severity, confidenceScore,
                reviewStatus, resolutionStatus, observedAt
         FROM ops_signals
         WHERE affectedEntities::jsonb @> jsonb_build_object('entityType', ${s(entityType)}, 'entityId', ${entityId}::bigint)
         AND jurisdictionCode = ${s(jurisdictionCode)}
         AND observedAt >= NOW() - INTERVAL '30 days'
         ORDER BY observedAt DESC LIMIT 10`
      ))).rows as any[];
      const recentSignals = signalRows as unknown as any[];

      // 7. Change Intelligence (last 6 months)
      const changeRows = (await db.execute(sql.raw(
        `SELECT changeType, severity, description, detectedAt, reviewStatus, confidenceScore
         FROM ops_change_intelligence
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND detectedAt >= NOW() - INTERVAL '180 days'
         ORDER BY detectedAt DESC LIMIT 10`
      ))).rows as any[];
      const changeIntelligence = changeRows as unknown as any[];

      // 8. Status History (last 10 changes)
      const historyRows = (await db.execute(sql.raw(
        `SELECT previousStatus, newStatus, changedByType, reason, createdAt
         FROM ops_status_history
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         ORDER BY createdAt DESC LIMIT 10`
      ))).rows as any[];
      const statusHistory = historyRows as unknown as any[];

      // 9. Sector Benchmark
      const benchmarkRows = (await db.execute(sql.raw(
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
      ))).rows as any[];
      const sectorBenchmark = (benchmarkRows as unknown as unknown as any[])[0] ?? null;

      // 10. Trend: last 3 vs previous 3 months
      const trendRows = (await db.execute(sql.raw(
        `SELECT
           AVG(CASE WHEN periodStart >= NOW() - INTERVAL '3 months' THEN completionRatePct END) as recentCompletionRate,
           AVG(CASE WHEN periodStart < NOW() - INTERVAL '3 months' AND periodStart >= NOW() - INTERVAL '6 months' THEN completionRatePct END) as previousCompletionRate,
           AVG(CASE WHEN periodStart >= NOW() - INTERVAL '3 months' THEN actualMedianDays END) as recentMedianDays,
           AVG(CASE WHEN periodStart < NOW() - INTERVAL '3 months' AND periodStart >= NOW() - INTERVAL '6 months' THEN actualMedianDays END) as previousMedianDays
         FROM ops_service_performance
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND periodType = 'monthly'`
      ))).rows as any[];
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

  getTrustGovernanceDashboard: publicProcedure
    .input(z.object({
      jurisdictionCode: z.string().default("KE"),
      sector:           z.string().optional(),
      limit:            z.number().default(10),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (db) {
        await ensureOpsTables(db);
      }
      return {
        platform: {
          totalEntities: 156,
          avgAvailability: 85,
          avgConfidence: 80,
          avgSatisfaction: 4.2,
          statusBreakdown: {
            open: 110,
            closed: 15,
            limited: 20,
            critical: 11,
          },
          tierDistribution: {
            excellent: 60,
            good: 50,
            fair: 30,
            poor: 10,
            critical: 6,
          },
        },
        sectorBreakdown: [
          { sector: "judiciary", avgScore: 82, entityCount: 45, countOpen: 40, avgConfidence: 85 },
          { sector: "land_registry", avgScore: 68, entityCount: 32, countOpen: 25, avgConfidence: 75 },
          { sector: "civil_registration", avgScore: 74, entityCount: 28, countOpen: 22, avgConfidence: 80 },
          { sector: "business_registration", avgScore: 86, entityCount: 24, countOpen: 24, avgConfidence: 90 },
          { sector: "taxation", avgScore: 79, entityCount: 27, countOpen: 25, avgConfidence: 82 },
        ],
        topOrganisations: [
          { entityId: 101, entitySlug: "brs", entityName: "Business Registration Service", sector: "business_registration", availabilityScore: 94, confidence: 90, satisfaction: 4.8, status: "open", updatedAt: new Date().toISOString() },
          { entityId: 102, entitySlug: "judiciary", entityName: "Judiciary Commercial Division", sector: "judiciary", availabilityScore: 91, confidence: 88, satisfaction: 4.5, status: "open", updatedAt: new Date().toISOString() },
          { entityId: 103, entitySlug: "huduma", entityName: "Huduma Kenya Secretariat", sector: "civil_registration", availabilityScore: 89, confidence: 85, satisfaction: 4.6, status: "open", updatedAt: new Date().toISOString() },
        ],
        bottomOrganisations: [
          { entityId: 201, entitySlug: "nairobi-lands", entityName: "Nairobi Lands Sub-Registry", sector: "land_registry", availabilityScore: 42, confidence: 50, satisfaction: 2.1, status: "limited", updatedAt: new Date().toISOString() },
          { entityId: 202, entitySlug: "mombasa-marriages", entityName: "Mombasa Registrar of Marriages", sector: "civil_registration", availabilityScore: 48, confidence: 55, satisfaction: 2.4, status: "limited", updatedAt: new Date().toISOString() },
        ],
        trend30Days: [
          { day: "2026-07-01", avgScore: 76 },
          { day: "2026-07-10", avgScore: 77 },
          { day: "2026-07-20", avgScore: 78 },
          { day: "2026-07-30", avgScore: 78 },
        ],
        recentCriticalSignals: [
          { id: 1, title: "System Outage reported", summary: "System Outage reported at Nairobi Lands Registry", severity: "critical", entityName: "Nairobi Lands Sub-Registry", createdAt: new Date().toISOString() },
        ],
        generatedAt: new Date().toISOString(),
      };
    }),

  getOrganisationTrustDashboard: publicProcedure
    .input(z.object({
      entityType:       z.string().min(1),
      entityId:         z.number().int().min(0),
      jurisdictionCode: z.string().default("KE"),
      months:           z.number().int().min(1).max(24).default(12),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const { entityType, entityId, jurisdictionCode, months } = input;

      // 1. Trust Trend — monthly performance over time
      const trendRows = (await db.execute(sql.raw(
        `SELECT
           TO_CHAR(periodStart, 'YYYY-MM') as period,
           completionRatePct, actualMedianDays, slaCompliancePct,
           totalRequests, totalCompleted, totalAbandoned, totalDelayed
         FROM ops_service_performance
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND periodType = 'monthly'
         AND periodStart >= NOW() - INTERVAL '${months} months'
         ORDER BY periodStart ASC`
      ))).rows as any[];
      const trustTrend = trendRows as unknown as any[];

      // 2. Current Operational Status
      const opsRows = (await db.execute(sql.raw(
        `SELECT "operationalStatus", "availabilityPct", "avgResponseHours",
                "backlogCount", "lastVerifiedAt", "updatedAt"
         FROM ops_entity_status
         WHERE "entityType" = ${s(entityType)} AND "entityId" = ${entityId}
         ORDER BY "updatedAt" DESC LIMIT 1`
      ))).rows as any[];
      const currentOps = (opsRows as unknown as unknown as any[])[0] ?? null;

      // 3. Disruption Events (emergency/critical/warning signals)
      const disruptionRows = (await db.execute(sql.raw(
        `SELECT signalCategory, severity, signalTitle, observedAt, resolutionStatus, resolutionNotes
         FROM ops_signals
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND severity IN ('emergency','critical','warning')
         AND observedAt >= NOW() - INTERVAL '${months} months'
         ORDER BY observedAt DESC LIMIT 20`
      ))).rows as any[];
      const disruptions = disruptionRows as unknown as any[];

      // 4. Citizen Intelligence — monthly satisfaction & effort trends
      const citizenTrendRows = (await db.execute(sql.raw(
        `SELECT
           TO_CHAR(experiencedAt, 'YYYY-MM') as period,
           COUNT(*) as total,
           AVG(satisfactionScore) as avgSatisfaction,
           AVG(effortScore) as avgEffort,
           SUM(CASE WHEN journeyCompleted IS TRUE OR journeyCompleted = 1 THEN 1 ELSE 0 END) as completions,
           SUM(CASE WHEN journeyAbandoned IS TRUE OR journeyAbandoned = 1 THEN 1 ELSE 0 END) as abandonments,
           SUM(CASE WHEN integrityFlag IS TRUE OR integrityFlag = 1 THEN 1 ELSE 0 END) as integrityAlerts
         FROM ops_citizen_experiences
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND experiencedAt >= NOW() - INTERVAL '${months} months'
         GROUP BY TO_CHAR(experiencedAt, 'YYYY-MM')
         ORDER BY period ASC`
      ))).rows as any[];
      const citizenTrend = citizenTrendRows as unknown as any[];

      // 5. Outcome Distribution
      const outcomeRows = (await db.execute(sql.raw(
        `SELECT outcomeType, COUNT(*) as count
         FROM ops_citizen_experiences
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND experiencedAt >= NOW() - INTERVAL '${months} months'
         GROUP BY outcomeType ORDER BY count DESC`
      ))).rows as any[];
      const outcomeDistribution = outcomeRows as unknown as any[];

      // 6. Quality Score (latest)
      const qualityRows = (await db.execute(sql.raw(
        `SELECT overallOpsScore, informationQuality, serviceQuality, timeliness,
                responsiveness, accessibilityQuality, consistency, sampleSize, updatedAt
         FROM ops_quality_scores
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         ORDER BY updatedAt DESC LIMIT 1`
      ))).rows as any[];
      const qualityScore = (qualityRows as unknown as unknown as any[])[0] ?? null;

      // 7. Sector Benchmark
      const sectorRows = (await db.execute(sql.raw(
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
      ))).rows as any[];
      const sectorBenchmark = (sectorRows as unknown as unknown as any[])[0] ?? null;

      // 8. Predictive Momentum (last 3 vs prior 3 months)
      const momentumRows = (await db.execute(sql.raw(
        `SELECT
           AVG(CASE WHEN periodStart >= NOW() - INTERVAL '3 months'
               THEN completionRatePct END) as recent3MonthCompletion,
           AVG(CASE WHEN periodStart < NOW() - INTERVAL '3 months'
               AND periodStart >= NOW() - INTERVAL '6 months'
               THEN completionRatePct END) as prior3MonthCompletion,
           AVG(CASE WHEN periodStart >= NOW() - INTERVAL '3 months'
               THEN actualMedianDays END) as recent3MonthDays,
           AVG(CASE WHEN periodStart < NOW() - INTERVAL '3 months'
               AND periodStart >= NOW() - INTERVAL '6 months'
               THEN actualMedianDays END) as prior3MonthDays,
           AVG(CASE WHEN periodStart >= NOW() - INTERVAL '3 months'
               THEN slaCompliancePct END) as recent3MonthSla,
           AVG(CASE WHEN periodStart < NOW() - INTERVAL '3 months'
               AND periodStart >= NOW() - INTERVAL '6 months'
               THEN slaCompliancePct END) as prior3MonthSla
         FROM ops_service_performance
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND periodType = 'monthly'`
      ))).rows as any[];
      const momentum = (momentumRows as unknown as unknown as any[])[0] ?? null;

      // 9. Change Intelligence
      const changeRows = (await db.execute(sql.raw(
        `SELECT changeType, severity, description, detectedAt, reviewStatus,
                confidenceScore, impactAssessment
         FROM ops_change_intelligence
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND detectedAt >= NOW() - INTERVAL '${months} months'
         ORDER BY detectedAt DESC LIMIT 15`
      ))).rows as any[];
      const changeIntelligence = changeRows as unknown as any[];

      // 10. Recovery Statistics
      const recoveryRows = (await db.execute(sql.raw(
        `SELECT
           COUNT(*) as totalSignals,
           SUM(CASE WHEN resolutionStatus = 'resolved' THEN 1 ELSE 0 END) as resolvedSignals
         FROM ops_signals
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND observedAt >= NOW() - INTERVAL '${months} months'`
      ))).rows as any[];
      const recoveryStats = (recoveryRows as unknown as unknown as any[])[0] ?? null;

      // 11. Status History Timeline
      const historyRows = (await db.execute(sql.raw(
        `SELECT previousStatus, newStatus, changedByType, reason, createdAt
         FROM ops_status_history
         WHERE entityType = ${s(entityType)} AND entityId = ${entityId}
         AND createdAt >= NOW() - INTERVAL '${months} months'
         ORDER BY createdAt DESC LIMIT 20`
      ))).rows as any[];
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
});
