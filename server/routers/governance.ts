/**
 * Haki Navigator — Knowledge Governance tRPC Router
 * Phase 22: Knowledge Governance & Data Operations Framework
 *
 * Provides all server-side procedures for the governance system.
 * Covers: sources, evidence, versions, verification, editorial workflow,
 * audit trail, quality scoring, change detection, import jobs, and knowledge graph.
 *
 * Deferred Work Audit remediation, Phase 1: this router originally targeted
 * 11 tables that were never created (every procedure threw at runtime) via
 * raw, unparameterized SQL with zero authorization on every mutation --
 * reachable, in principle, by any authenticated citizen account, and in one
 * case (getEdges) by anyone at all. The tables are now provisioned
 * (migration 0044) and every procedure below uses Drizzle's query builder
 * exclusively -- no string-interpolated SQL anywhere in this file -- with
 * every mutation gated behind adminProcedure, consistent with ckm.ts's
 * equivalent knowledge-editing procedures.
 */

import { z } from "zod";
import { router, adminProcedure, publicProcedure } from "../_core/trpc";
import { getDb } from "../db";
import {
  govSources, govEvidence, govVersions, govVerificationMetadata, govVerificationHistory,
  govEditorialTasks, govAuditTrail, govQualityScores, govChangeFlags, govImportJobs, govKnowledgeEdges,
} from "../../drizzle/schema";
import { eq, and, or, like, desc, asc, lt, lte, count, avg, sql, type SQL } from "drizzle-orm";

// ─── Input Schemas ────────────────────────────────────────────────────────────

const entityRefSchema = z.object({
  entityType: z.string().min(1),
  entityId:   z.number().int().min(0),
});

const paginationSchema = z.object({
  limit:  z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

// ─── Router ───────────────────────────────────────────────────────────────────

export const governanceRouter = router({

  // ── Stage 2: Sources ────────────────────────────────────────────────────────

  listSources: publicProcedure
    .input(z.object({
      jurisdictionCode: z.string().default("KE"),
      sourceType:       z.string().optional(),
      reliability:      z.string().optional(),
      status:           z.string().default("active"),
      search:           z.string().optional(),
      ...paginationSchema.shape,
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return { sources: [], total: 0 };
      const conditions = [eq(govSources.status, input.status)];
      if (input.jurisdictionCode) conditions.push(eq(govSources.jurisdictionCode, input.jurisdictionCode));
      if (input.sourceType)       conditions.push(eq(govSources.sourceType, input.sourceType));
      if (input.reliability)      conditions.push(eq(govSources.reliability, input.reliability));
      if (input.search) {
        const q = `%${input.search}%`;
        conditions.push(or(like(govSources.title, q), like(govSources.issuingAuthority, q), like(govSources.publisher, q))!);
      }
      const where = and(...conditions);
      const sources = await db.select().from(govSources).where(where)
        .orderBy(desc(govSources.reliability), asc(govSources.title))
        .limit(input.limit).offset(input.offset);
      const [{ total }] = await db.select({ total: count() }).from(govSources).where(where);
      return { sources, total };
    }),

  getSource: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return undefined;
      const [row] = await db.select().from(govSources).where(eq(govSources.slug, input.slug)).limit(1);
      return row;
    }),

  createSource: adminProcedure
    .input(z.object({
      slug:              z.string().min(1),
      jurisdictionCode:  z.string().default("KE"),
      title:             z.string().min(1),
      sourceType:        z.string(),
      issuingAuthority:  z.string().optional(),
      publisher:         z.string().optional(),
      publicationDate:   z.string().optional(),
      effectiveDate:     z.string().optional(),
      reviewDate:        z.string().optional(),
      url:               z.string().optional(),
      documentIdentifier: z.string().optional(),
      reliability:       z.string().default("unverified"),
      status:            z.string().default("active"),
      language:          z.string().default("en"),
      version:           z.string().optional(),
      notes:             z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(govSources).values({ ...input, createdBy: ctx.user.id });
      return { success: true };
    }),

  // ── Stage 3: Evidence ────────────────────────────────────────────────────────

  listEvidence: publicProcedure
    .input(entityRefSchema.extend({ factField: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select({
        id: govEvidence.id, entityType: govEvidence.entityType, entityId: govEvidence.entityId,
        entitySlug: govEvidence.entitySlug, factField: govEvidence.factField, factValue: govEvidence.factValue,
        sourceId: govEvidence.sourceId, evidenceType: govEvidence.evidenceType, confidenceScore: govEvidence.confidenceScore,
        notes: govEvidence.notes, expiresAt: govEvidence.expiresAt, createdAt: govEvidence.createdAt,
        sourceTitle: govSources.title, sourceReliability: govSources.reliability, sourceUrl: govSources.url,
      })
        .from(govEvidence)
        .leftJoin(govSources, eq(govSources.id, govEvidence.sourceId))
        .where(and(eq(govEvidence.entityType, input.entityType), eq(govEvidence.entityId, input.entityId), eq(govEvidence.isActive, true)))
        .orderBy(desc(govEvidence.confidenceScore));
    }),

  addEvidence: adminProcedure
    .input(z.object({
      entityType:      z.string(),
      entityId:        z.number(),
      entitySlug:      z.string().optional(),
      factField:       z.string(),
      factValue:       z.string(),
      sourceId:        z.number(),
      evidenceType:    z.enum(["primary","secondary","corroborating","conflicting"]).default("primary"),
      confidenceScore: z.number().min(0).max(100).default(80),
      notes:           z.string().optional(),
      expiresAt:       z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(govEvidence).values({
        ...input, expiresAt: input.expiresAt ? new Date(input.expiresAt) : undefined, createdBy: ctx.user.id,
      });
      await _logAudit(input.entityType, input.entityId, "evidence_added",
        ctx.user.id, ctx.user.name ?? undefined, "knowledge_contributor", { factField: input.factField });
      return { success: true };
    }),

  // ── Stage 4: Version Control ─────────────────────────────────────────────────

  listVersions: publicProcedure
    .input(entityRefSchema)
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select({
        id: govVersions.id, entityType: govVersions.entityType, entityId: govVersions.entityId,
        entitySlug: govVersions.entitySlug, versionNumber: govVersions.versionNumber, status: govVersions.status,
        changeSummary: govVersions.changeSummary, changeReason: govVersions.changeReason, authorId: govVersions.authorId,
        publishedAt: govVersions.publishedAt, effectiveAt: govVersions.effectiveAt, createdAt: govVersions.createdAt,
      })
        .from(govVersions)
        .where(and(eq(govVersions.entityType, input.entityType), eq(govVersions.entityId, input.entityId)))
        .orderBy(desc(govVersions.versionNumber));
    }),

  getVersion: publicProcedure
    .input(z.object({ entityType: z.string(), entityId: z.number(), versionNumber: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return undefined;
      const [row] = await db.select().from(govVersions)
        .where(and(eq(govVersions.entityType, input.entityType), eq(govVersions.entityId, input.entityId), eq(govVersions.versionNumber, input.versionNumber)))
        .limit(1);
      return row;
    }),

  createVersion: adminProcedure
    .input(z.object({
      entityType:    z.string(),
      entityId:      z.number(),
      entitySlug:    z.string().optional(),
      snapshotJson:  z.string(),
      changeSummary: z.string().optional(),
      changeReason:  z.string().optional(),
      status:        z.enum(["draft","published","superseded","archived","scheduled"]).default("draft"),
      scheduledFor:  z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false, versionNumber: 0 };
      const [{ maxVersion }] = await db.select({ maxVersion: sql<number>`coalesce(max(${govVersions.versionNumber}), 0)` })
        .from(govVersions)
        .where(and(eq(govVersions.entityType, input.entityType), eq(govVersions.entityId, input.entityId)));
      const nextVersion = (maxVersion ?? 0) + 1;
      await db.insert(govVersions).values({
        entityType: input.entityType, entityId: input.entityId, entitySlug: input.entitySlug,
        versionNumber: nextVersion, status: input.status, snapshotJson: input.snapshotJson,
        changeSummary: input.changeSummary, changeReason: input.changeReason, authorId: ctx.user.id,
        scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : undefined,
      });
      await _logAudit(input.entityType, input.entityId, "version_created",
        ctx.user.id, ctx.user.name ?? undefined, "publisher", { versionNumber: nextVersion });
      return { success: true, versionNumber: nextVersion };
    }),

  publishVersion: adminProcedure
    .input(z.object({ entityType: z.string(), entityId: z.number(), versionNumber: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.update(govVersions).set({ status: "superseded", supersededAt: new Date() })
        .where(and(eq(govVersions.entityType, input.entityType), eq(govVersions.entityId, input.entityId), eq(govVersions.status, "published")));
      await db.update(govVersions).set({ status: "published", publishedAt: new Date(), approverId: ctx.user.id })
        .where(and(eq(govVersions.entityType, input.entityType), eq(govVersions.entityId, input.entityId), eq(govVersions.versionNumber, input.versionNumber)));
      await _logAudit(input.entityType, input.entityId, "published",
        ctx.user.id, ctx.user.name ?? undefined, "publisher", { versionNumber: input.versionNumber });
      return { success: true };
    }),

  // ── Stage 5: Verification ────────────────────────────────────────────────────

  getVerification: publicProcedure
    .input(entityRefSchema)
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return undefined;
      const [row] = await db.select().from(govVerificationMetadata)
        .where(and(eq(govVerificationMetadata.entityType, input.entityType), eq(govVerificationMetadata.entityId, input.entityId)))
        .limit(1);
      return row;
    }),

  upsertVerification: adminProcedure
    .input(z.object({
      entityType:          z.string(),
      entityId:            z.number(),
      entitySlug:          z.string().optional(),
      verificationStatus:  z.string(),
      verificationMethod:  z.string().default("manual_review"),
      reviewFrequency:     z.string().default("quarterly"),
      nextReviewDate:      z.string().optional(),
      confidenceLevel:     z.string().default("unknown"),
      verificationNotes:   z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const [existing] = await db.select({ id: govVerificationMetadata.id, verificationStatus: govVerificationMetadata.verificationStatus })
        .from(govVerificationMetadata)
        .where(and(eq(govVerificationMetadata.entityType, input.entityType), eq(govVerificationMetadata.entityId, input.entityId)))
        .limit(1);
      const previousStatus = existing?.verificationStatus;

      const shared = {
        verificationStatus: input.verificationStatus, verificationMethod: input.verificationMethod,
        reviewFrequency: input.reviewFrequency, nextReviewDate: input.nextReviewDate ? new Date(input.nextReviewDate) : undefined,
        confidenceLevel: input.confidenceLevel, verificationNotes: input.verificationNotes,
        verifiedById: ctx.user.id, verifiedByName: ctx.user.name ?? undefined, verificationDate: new Date(),
      };
      if (existing) {
        await db.update(govVerificationMetadata).set(shared)
          .where(and(eq(govVerificationMetadata.entityType, input.entityType), eq(govVerificationMetadata.entityId, input.entityId)));
      } else {
        await db.insert(govVerificationMetadata).values({ entityType: input.entityType, entityId: input.entityId, entitySlug: input.entitySlug, ...shared });
      }

      if (previousStatus !== input.verificationStatus) {
        await db.insert(govVerificationHistory).values({
          entityType: input.entityType, entityId: input.entityId,
          previousStatus, newStatus: input.verificationStatus,
          changedById: ctx.user.id, changedByName: ctx.user.name ?? undefined,
        });
      }
      await _logAudit(input.entityType, input.entityId, "verified",
        ctx.user.id, ctx.user.name ?? undefined, "reviewer", { from: previousStatus, to: input.verificationStatus });
      return { success: true };
    }),

  listStaleEntities: adminProcedure
    .input(z.object({ jurisdictionCode: z.string().default("KE"), ...paginationSchema.shape }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(govVerificationMetadata)
        .where(or(
          lte(govVerificationMetadata.nextReviewDate, new Date()),
          sql`${govVerificationMetadata.verificationStatus} IN ('stale','critical','unverified')`,
        ))
        .orderBy(asc(govVerificationMetadata.nextReviewDate))
        .limit(input.limit).offset(input.offset);
    }),

  // ── Stage 6: Editorial Workflow ──────────────────────────────────────────────

  listEditorialTasks: adminProcedure
    .input(z.object({
      entityType:    z.string().optional(),
      entityId:      z.number().optional(),
      assignedToId:  z.number().optional(),
      status:        z.string().optional(),
      priority:      z.string().optional(),
      ...paginationSchema.shape,
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions: SQL[] = [];
      if (input.entityType)   conditions.push(eq(govEditorialTasks.entityType, input.entityType));
      if (input.entityId !== undefined) conditions.push(eq(govEditorialTasks.entityId, input.entityId));
      if (input.assignedToId !== undefined) conditions.push(eq(govEditorialTasks.assignedToId, input.assignedToId));
      if (input.status)       conditions.push(eq(govEditorialTasks.status, input.status));
      if (input.priority)     conditions.push(eq(govEditorialTasks.priority, input.priority));
      return db.select().from(govEditorialTasks)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(sql`CASE ${govEditorialTasks.priority} WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 WHEN 'low' THEN 4 ELSE 5 END`, asc(govEditorialTasks.dueDate))
        .limit(input.limit).offset(input.offset);
    }),

  createEditorialTask: adminProcedure
    .input(z.object({
      entityType:     z.string(),
      entityId:       z.number(),
      entitySlug:     z.string().optional(),
      taskType:       z.string(),
      assignedToId:   z.number().optional(),
      assignedToName: z.string().optional(),
      dueDate:        z.string().optional(),
      notes:          z.string().optional(),
      priority:       z.enum(["low","medium","high","critical"]).default("medium"),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(govEditorialTasks).values({
        ...input, dueDate: input.dueDate ? new Date(input.dueDate) : undefined, assignedById: ctx.user.id,
      });
      await _logAudit(input.entityType, input.entityId, "assigned",
        ctx.user.id, ctx.user.name ?? undefined, "administrator",
        { taskType: input.taskType, assignedTo: input.assignedToName });
      return { success: true };
    }),

  completeEditorialTask: adminProcedure
    .input(z.object({ taskId: z.number(), notes: z.string().optional() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.update(govEditorialTasks).set({
        status: "completed", completedAt: new Date(),
        notes: input.notes ? sql`COALESCE(${govEditorialTasks.notes}, '') || ${` | ${input.notes}`}` : govEditorialTasks.notes,
      }).where(eq(govEditorialTasks.id, input.taskId));
      return { success: true };
    }),

  // ── Stage 6: Audit Trail ─────────────────────────────────────────────────────

  listAuditTrail: adminProcedure
    .input(entityRefSchema.extend(paginationSchema.shape))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(govAuditTrail)
        .where(and(eq(govAuditTrail.entityType, input.entityType), eq(govAuditTrail.entityId, input.entityId)))
        .orderBy(desc(govAuditTrail.createdAt))
        .limit(input.limit).offset(input.offset);
    }),

  // ── Stage 7: Quality Scoring ─────────────────────────────────────────────────

  getQualityScore: publicProcedure
    .input(entityRefSchema)
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return undefined;
      const [row] = await db.select().from(govQualityScores)
        .where(and(eq(govQualityScores.entityType, input.entityType), eq(govQualityScores.entityId, input.entityId)))
        .limit(1);
      return row;
    }),

  upsertQualityScore: adminProcedure
    .input(z.object({
      entityType:             z.string(),
      entityId:               z.number(),
      entitySlug:             z.string().optional(),
      completenessScore:      z.number().min(0).max(100),
      accuracyScore:          z.number().min(0).max(100),
      consistencyScore:       z.number().min(0).max(100),
      freshnessScore:         z.number().min(0).max(100),
      evidenceCoverageScore:  z.number().min(0).max(100),
      verificationScore:      z.number().min(0).max(100),
      relationshipScore:      z.number().min(0).max(100),
      languageQualityScore:   z.number().min(0).max(100),
      accessibilityScore:     z.number().min(0).max(100),
      aiReadinessScore:       z.number().min(0).max(100),
      offlineReadinessScore:  z.number().min(0).max(100),
      minimumThreshold:       z.number().min(0).max(100).default(60),
      scoringNotes:           z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false, overallScore: 0, meetsThreshold: false };
      const weights: Record<string, number> = {
        completenessScore: 20, accuracyScore: 20, consistencyScore: 10,
        freshnessScore: 15, evidenceCoverageScore: 15, verificationScore: 10,
        relationshipScore: 5, languageQualityScore: 2, accessibilityScore: 1,
        aiReadinessScore: 1, offlineReadinessScore: 1,
      };
      const overallScore = Math.round(
        Object.entries(weights).reduce((sum, [key, weight]) => sum + ((input as any)[key] * weight) / 100, 0)
      );
      const meetsThreshold = overallScore >= input.minimumThreshold;

      const [existing] = await db.select({ id: govQualityScores.id }).from(govQualityScores)
        .where(and(eq(govQualityScores.entityType, input.entityType), eq(govQualityScores.entityId, input.entityId)))
        .limit(1);

      const shared = {
        completenessScore: input.completenessScore, accuracyScore: input.accuracyScore,
        consistencyScore: input.consistencyScore, freshnessScore: input.freshnessScore,
        evidenceCoverageScore: input.evidenceCoverageScore, verificationScore: input.verificationScore,
        relationshipScore: input.relationshipScore, languageQualityScore: input.languageQualityScore,
        accessibilityScore: input.accessibilityScore, aiReadinessScore: input.aiReadinessScore,
        offlineReadinessScore: input.offlineReadinessScore, overallScore, minimumThreshold: input.minimumThreshold,
        meetsThreshold, scoringNotes: input.scoringNotes, lastScoredAt: new Date(), scoredById: ctx.user.id,
      };
      if (existing) {
        await db.update(govQualityScores).set(shared)
          .where(and(eq(govQualityScores.entityType, input.entityType), eq(govQualityScores.entityId, input.entityId)));
      } else {
        await db.insert(govQualityScores).values({ entityType: input.entityType, entityId: input.entityId, entitySlug: input.entitySlug, ...shared });
      }
      return { success: true, overallScore, meetsThreshold };
    }),

  listLowQualityEntities: adminProcedure
    .input(z.object({ threshold: z.number().default(60), ...paginationSchema.shape }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(govQualityScores)
        .where(lt(govQualityScores.overallScore, input.threshold))
        .orderBy(asc(govQualityScores.overallScore))
        .limit(input.limit).offset(input.offset);
    }),

  // ── Stage 8: Change Detection ────────────────────────────────────────────────

  listChangeFlags: adminProcedure
    .input(z.object({
      entityType: z.string().optional(),
      entityId:   z.number().optional(),
      status:     z.string().default("open"),
      severity:   z.string().optional(),
      ...paginationSchema.shape,
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions = [eq(govChangeFlags.status, input.status)];
      if (input.entityType) conditions.push(eq(govChangeFlags.entityType, input.entityType));
      if (input.entityId !== undefined) conditions.push(eq(govChangeFlags.entityId, input.entityId));
      if (input.severity)   conditions.push(eq(govChangeFlags.severity, input.severity));
      return db.select().from(govChangeFlags)
        .where(and(...conditions))
        .orderBy(sql`CASE ${govChangeFlags.severity} WHEN 'critical' THEN 1 WHEN 'warning' THEN 2 WHEN 'info' THEN 3 ELSE 4 END`, desc(govChangeFlags.detectedAt))
        .limit(input.limit).offset(input.offset);
    }),

  createChangeFlag: adminProcedure
    .input(z.object({
      entityType:  z.string(),
      entityId:    z.number(),
      entitySlug:  z.string().optional(),
      flagType:    z.string(),
      severity:    z.enum(["info","warning","critical"]).default("warning"),
      description: z.string(),
      sourceUrl:   z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(govChangeFlags).values(input);
      return { success: true };
    }),

  resolveChangeFlag: adminProcedure
    .input(z.object({
      flagId:           z.number(),
      status:           z.enum(["resolved","dismissed","under_review"]),
      resolutionNotes:  z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.update(govChangeFlags).set({
        status: input.status, resolvedById: ctx.user.id, resolvedAt: new Date(), resolutionNotes: input.resolutionNotes,
      }).where(eq(govChangeFlags.id, input.flagId));
      return { success: true };
    }),

  // ── Stage 9: Import Jobs ─────────────────────────────────────────────────────

  listImportJobs: adminProcedure
    .input(z.object({ entityType: z.string().optional(), status: z.string().optional(), ...paginationSchema.shape }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const conditions: SQL[] = [];
      if (input.entityType) conditions.push(eq(govImportJobs.entityType, input.entityType));
      if (input.status)     conditions.push(eq(govImportJobs.status, input.status));
      return db.select().from(govImportJobs)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(desc(govImportJobs.createdAt))
        .limit(input.limit).offset(input.offset);
    }),

  createImportJob: adminProcedure
    .input(z.object({
      jobName:          z.string(),
      jurisdictionCode: z.string().default("KE"),
      entityType:       z.string(),
      importFormat:     z.string(),
      sourceFileUrl:    z.string().optional(),
      mappingJson:      z.record(z.string(), z.string()).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false };
      await db.insert(govImportJobs).values({ ...input, createdById: ctx.user.id });
      return { success: true };
    }),

  updateImportJobStatus: adminProcedure
    .input(z.object({
      jobId:           z.number(),
      status:          z.string(),
      totalRecords:    z.number().optional(),
      validRecords:    z.number().optional(),
      invalidRecords:  z.number().optional(),
      importedRecords: z.number().optional(),
      errorLog:        z.any().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const updates: Record<string, unknown> = { status: input.status };
      if (input.totalRecords    !== undefined) updates.totalRecords = input.totalRecords;
      if (input.validRecords    !== undefined) updates.validRecords = input.validRecords;
      if (input.invalidRecords  !== undefined) updates.invalidRecords = input.invalidRecords;
      if (input.importedRecords !== undefined) updates.importedRecords = input.importedRecords;
      if (input.errorLog)                      updates.errorLog = input.errorLog;
      if (input.status === "importing")        updates.startedAt = new Date();
      if (["completed","failed","cancelled"].includes(input.status)) updates.completedAt = new Date();
      await db.update(govImportJobs).set(updates).where(eq(govImportJobs.id, input.jobId));
      return { success: true };
    }),

  // ── Stage 10: Knowledge Graph ────────────────────────────────────────────────

  getEdges: publicProcedure
    .input(z.object({
      entityType:       z.string(),
      entityId:         z.number(),
      direction:        z.enum(["from","to","both"]).default("both"),
      relationshipType: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];
      const directionConditions: SQL[] = [];
      if (input.direction === "from" || input.direction === "both")
        directionConditions.push(and(eq(govKnowledgeEdges.fromEntityType, input.entityType), eq(govKnowledgeEdges.fromEntityId, input.entityId))!);
      if (input.direction === "to" || input.direction === "both")
        directionConditions.push(and(eq(govKnowledgeEdges.toEntityType, input.entityType), eq(govKnowledgeEdges.toEntityId, input.entityId))!);
      const conditions = [eq(govKnowledgeEdges.isActive, true), or(...directionConditions)!];
      if (input.relationshipType) conditions.push(eq(govKnowledgeEdges.relationshipType, input.relationshipType));
      return db.select({
        id: govKnowledgeEdges.id, fromEntityType: govKnowledgeEdges.fromEntityType, fromEntityId: govKnowledgeEdges.fromEntityId,
        fromEntitySlug: govKnowledgeEdges.fromEntitySlug, toEntityType: govKnowledgeEdges.toEntityType, toEntityId: govKnowledgeEdges.toEntityId,
        toEntitySlug: govKnowledgeEdges.toEntitySlug, relationshipType: govKnowledgeEdges.relationshipType, weight: govKnowledgeEdges.weight,
        isDirectional: govKnowledgeEdges.isDirectional, notes: govKnowledgeEdges.notes, sourceId: govKnowledgeEdges.sourceId,
        sourceTitle: govSources.title,
      })
        .from(govKnowledgeEdges)
        .leftJoin(govSources, eq(govSources.id, govKnowledgeEdges.sourceId))
        .where(and(...conditions))
        .orderBy(desc(govKnowledgeEdges.weight));
    }),

  addEdge: adminProcedure
    .input(z.object({
      fromEntityType:   z.string(),
      fromEntityId:     z.number(),
      fromEntitySlug:   z.string().optional(),
      toEntityType:     z.string(),
      toEntityId:       z.number(),
      toEntitySlug:     z.string().optional(),
      relationshipType: z.string().default("related_to"),
      weight:           z.number().min(0).max(100).default(50),
      isDirectional:    z.boolean().default(true),
      notes:            z.string().optional(),
      sourceId:         z.number().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return { success: false };
      const [existing] = await db.select({ id: govKnowledgeEdges.id }).from(govKnowledgeEdges)
        .where(and(
          eq(govKnowledgeEdges.fromEntityType, input.fromEntityType), eq(govKnowledgeEdges.fromEntityId, input.fromEntityId),
          eq(govKnowledgeEdges.toEntityType, input.toEntityType), eq(govKnowledgeEdges.toEntityId, input.toEntityId),
          eq(govKnowledgeEdges.relationshipType, input.relationshipType),
        )).limit(1);
      if (existing) return { success: true };
      await db.insert(govKnowledgeEdges).values({ ...input, createdById: ctx.user.id });
      return { success: true };
    }),

  // ── Governance Dashboard ─────────────────────────────────────────────────────

  getDashboardStats: adminProcedure
    .query(async () => {
      const db = await getDb();
      if (!db) return {};
      const verification = await db.select({ verificationStatus: govVerificationMetadata.verificationStatus, count: count() })
        .from(govVerificationMetadata).groupBy(govVerificationMetadata.verificationStatus);
      const [quality] = await db.select({
        total: count(),
        passing: sql<number>`sum(case when ${govQualityScores.meetsThreshold} then 1 else 0 end)`,
        avgScore: avg(govQualityScores.overallScore),
      }).from(govQualityScores);
      const flags = await db.select({ severity: govChangeFlags.severity, count: count() })
        .from(govChangeFlags).where(eq(govChangeFlags.status, "open")).groupBy(govChangeFlags.severity);
      const tasks = await db.select({ status: govEditorialTasks.status, count: count() })
        .from(govEditorialTasks).groupBy(govEditorialTasks.status);
      const sources = await db.select({ reliability: govSources.reliability, count: count() })
        .from(govSources).where(eq(govSources.status, "active")).groupBy(govSources.reliability);
      return { verification, quality, flags, tasks, sources };
    }),
});

// ─── Internal helper: write to audit trail ────────────────────────────────────

async function _logAudit(
  entityType: string,
  entityId: number,
  action: string,
  actorId?: number,
  actorName?: string,
  actorRole?: string,
  changeJson?: Record<string, unknown>
) {
  try {
    const db = await getDb();
    if (!db) return;
    await db.insert(govAuditTrail).values({ entityType, entityId, action, actorId, actorName, actorRole, changeJson });
  } catch {
    // Audit failures must never break the main operation
  }
}
