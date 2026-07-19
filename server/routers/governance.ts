/**
 * Haki Navigator — Knowledge Governance tRPC Router
 * Phase 22: Knowledge Governance & Data Operations Framework
 *
 * Provides all server-side procedures for the governance system.
 * Covers: sources, evidence, versions, verification, editorial workflow,
 * audit trail, quality scoring, change detection, import jobs, and knowledge graph.
 */

import { z } from "zod";
import { router, protectedProcedure, publicProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { sql } from "drizzle-orm";

// ─── Input Schemas ────────────────────────────────────────────────────────────

const entityRefSchema = z.object({
  entityType: z.string().min(1),
  entityId:   z.number().int().positive(),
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
      if (!db) return [] as any;
      const where: string[] = [`status = '${input.status}'`];
      if (input.jurisdictionCode) where.push(`jurisdictionCode = '${input.jurisdictionCode}'`);
      if (input.sourceType)       where.push(`sourceType = '${input.sourceType}'`);
      if (input.reliability)      where.push(`reliability = '${input.reliability}'`);
      if (input.search) {
        const q = input.search.replace(/'/g, "''");
        where.push(`(title LIKE '%${q}%' OR issuingAuthority LIKE '%${q}%' OR publisher LIKE '%${q}%')`);
      }
      const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const sources = (await db.execute(sql.raw(
        `SELECT * FROM gov_sources ${whereClause} ORDER BY reliability DESC, title ASC LIMIT ${input.limit} OFFSET ${input.offset}`
      ))).rows as any[];
      const count = (await db.execute(sql.raw(
        `SELECT COUNT(*) as total FROM gov_sources ${whereClause}`
      ))).rows as any[];
      return { sources, total: (count as any)[0]?.total ?? 0 };
    }),

  getSource: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM gov_sources WHERE slug = '${input.slug}' LIMIT 1`
      ))).rows as any[];
      return (rows as unknown as any[])[0] ?? undefined;
    }),

  createSource: protectedProcedure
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
      if (!db) return [] as any;
      const fields = Object.entries(input)
        .map(([k, v]) => `\`${k}\``)
        .join(", ");
      const values = Object.values(input)
        .map(v => v === undefined ? "NULL" : `'${String(v).replace(/'/g, "''")}'`)
        .join(", ");
      await db.execute(sql.raw(
        `INSERT INTO gov_sources (${fields}, createdBy) VALUES (${values}, ${ctx.user?.id ?? "NULL"})`
      ));
      return { success: true };
    }),

  // ── Stage 3: Evidence ────────────────────────────────────────────────────────

  listEvidence: publicProcedure
    .input(entityRefSchema.extend({ factField: z.string().optional() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const where = `entityType = '${input.entityType}' AND entityId = ${input.entityId} AND isActive = TRUE`;
      const rows = (await db.execute(sql.raw(
        `SELECT e.*, s.title as sourceTitle, s.reliability as sourceReliability, s.url as sourceUrl
         FROM gov_evidence e
         LEFT JOIN gov_sources s ON s.id = e.sourceId
         WHERE ${where}
         ORDER BY e.confidenceScore DESC`
      ))).rows as any[];
      return rows;
    }),

  addEvidence: protectedProcedure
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
      if (!db) return [] as any;
      await db.execute(sql.raw(
        `INSERT INTO gov_evidence
         (entityType, entityId, entitySlug, factField, factValue, sourceId, evidenceType, confidenceScore, notes, expiresAt, createdBy)
         VALUES
         ('${input.entityType}', ${input.entityId}, ${input.entitySlug ? `'${input.entitySlug}'` : "NULL"},
          '${input.factField}', '${input.factValue.replace(/'/g,"''")}', ${input.sourceId},
          '${input.evidenceType}', ${input.confidenceScore},
          ${input.notes ? `'${input.notes.replace(/'/g,"''")}'` : "NULL"},
          ${input.expiresAt ? `'${input.expiresAt}'` : "NULL"},
          ${ctx.user?.id ?? "NULL"})`
      ));
      // Log audit
      await _logAudit(input.entityType, input.entityId, "evidence_added",
        ctx.user?.id, ctx.user?.name ?? undefined, "knowledge_contributor", { factField: input.factField });
      return { success: true };
    }),

  // ── Stage 4: Version Control ─────────────────────────────────────────────────

  listVersions: publicProcedure
    .input(entityRefSchema)
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const rows = (await db.execute(sql.raw(
        `SELECT id, entityType, entityId, entitySlug, versionNumber, status,
                changeSummary, changeReason, authorId, publishedAt, effectiveAt, createdAt
         FROM gov_versions
         WHERE entityType = '${input.entityType}' AND entityId = ${input.entityId}
         ORDER BY versionNumber DESC`
      ))).rows as any[];
      return rows;
    }),

  getVersion: publicProcedure
    .input(z.object({ entityType: z.string(), entityId: z.number(), versionNumber: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM gov_versions
         WHERE entityType = '${input.entityType}' AND entityId = ${input.entityId}
         AND versionNumber = ${input.versionNumber} LIMIT 1`
      ))).rows as any[];
      return (rows as unknown as any[])[0] ?? undefined;
    }),

  createVersion: protectedProcedure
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
      if (!db) return [] as any;
      // Get next version number
      const maxRow = (await db.execute(sql.raw(
        `SELECT COALESCE(MAX(versionNumber), 0) + 1 as nextVersion
         FROM gov_versions WHERE entityType = '${input.entityType}' AND entityId = ${input.entityId}`
      ))).rows as any[];
      const nextVersion = (maxRow as any)[0]?.nextVersion ?? 1;
      await db.execute(sql.raw(
        `INSERT INTO gov_versions
         (entityType, entityId, entitySlug, versionNumber, status, snapshotJson, changeSummary, changeReason, authorId, scheduledFor)
         VALUES
         ('${input.entityType}', ${input.entityId},
          ${input.entitySlug ? `'${input.entitySlug}'` : "NULL"},
          ${nextVersion}, '${input.status}',
          '${input.snapshotJson.replace(/'/g,"''")}',
          ${input.changeSummary ? `'${input.changeSummary.replace(/'/g,"''")}'` : "NULL"},
          ${input.changeReason ? `'${input.changeReason.replace(/'/g,"''")}'` : "NULL"},
          ${ctx.user?.id ?? "NULL"},
          ${input.scheduledFor ? `'${input.scheduledFor}'` : "NULL"})`
      ));
      await _logAudit(input.entityType, input.entityId, "version_created",
        ctx.user?.id, ctx.user?.name ?? undefined, "publisher", { versionNumber: nextVersion });
      return { success: true, versionNumber: nextVersion };
    }),

  publishVersion: protectedProcedure
    .input(z.object({ entityType: z.string(), entityId: z.number(), versionNumber: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return [] as any;
      // Supersede all currently published versions
      await db.execute(sql.raw(
        `UPDATE gov_versions SET status = 'superseded', supersededAt = NOW()
         WHERE entityType = '${input.entityType}' AND entityId = ${input.entityId}
         AND status = 'published'`
      ));
      // Publish the target version
      await db.execute(sql.raw(
        `UPDATE gov_versions SET status = 'published', publishedAt = NOW(), approverId = ${ctx.user?.id ?? "NULL"}
         WHERE entityType = '${input.entityType}' AND entityId = ${input.entityId}
         AND versionNumber = ${input.versionNumber}`
      ));
      await _logAudit(input.entityType, input.entityId, "published",
        ctx.user?.id, ctx.user?.name ?? undefined, "publisher", { versionNumber: input.versionNumber });
      return { success: true };
    }),

  // ── Stage 5: Verification ────────────────────────────────────────────────────

  getVerification: publicProcedure
    .input(entityRefSchema)
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM gov_verification_metadata
         WHERE entityType = '${input.entityType}' AND entityId = ${input.entityId} LIMIT 1`
      ))).rows as any[];
      return (rows as unknown as any[])[0] ?? undefined;
    }),

  upsertVerification: protectedProcedure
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
      if (!db) return [] as any;
      const existing = (await db.execute(sql.raw(
        `SELECT id, verificationStatus FROM gov_verification_metadata
         WHERE entityType = '${input.entityType}' AND entityId = ${input.entityId} LIMIT 1`
      ))).rows as any[];
      const previousStatus = (existing as unknown as any[])[0]?.verificationStatus;
      if ((existing as unknown as any[]).length > 0) {
        await db.execute(sql.raw(
          `UPDATE gov_verification_metadata SET
           verificationStatus = '${input.verificationStatus}',
           verificationMethod = '${input.verificationMethod}',
           reviewFrequency = '${input.reviewFrequency}',
           nextReviewDate = ${input.nextReviewDate ? `'${input.nextReviewDate}'` : "NULL"},
           confidenceLevel = '${input.confidenceLevel}',
           verificationNotes = ${input.verificationNotes ? `'${input.verificationNotes.replace(/'/g,"''")}'` : "NULL"},
           verifiedById = ${ctx.user?.id ?? "NULL"},
           verifiedByName = ${ctx.user?.name ? `'${ctx.user.name}'` : "NULL"},
           verificationDate = NOW()
           WHERE entityType = '${input.entityType}' AND entityId = ${input.entityId}`
        ));
      } else {
        await db.execute(sql.raw(
          `INSERT INTO gov_verification_metadata
           (entityType, entityId, entitySlug, verificationStatus, verificationMethod, reviewFrequency, nextReviewDate, confidenceLevel, verificationNotes, verifiedById, verifiedByName, verificationDate)
           VALUES
           ('${input.entityType}', ${input.entityId},
            ${input.entitySlug ? `'${input.entitySlug}'` : "NULL"},
            '${input.verificationStatus}', '${input.verificationMethod}', '${input.reviewFrequency}',
            ${input.nextReviewDate ? `'${input.nextReviewDate}'` : "NULL"},
            '${input.confidenceLevel}',
            ${input.verificationNotes ? `'${input.verificationNotes.replace(/'/g,"''")}'` : "NULL"},
            ${ctx.user?.id ?? "NULL"},
            ${ctx.user?.name ? `'${ctx.user.name}'` : "NULL"},
            NOW())`
        ));
      }
      // Record history
      if (previousStatus !== input.verificationStatus) {
        await db.execute(sql.raw(
          `INSERT INTO gov_verification_history
           (entityType, entityId, previousStatus, newStatus, changedById, changedByName)
           VALUES
           ('${input.entityType}', ${input.entityId},
            ${previousStatus ? `'${previousStatus}'` : "NULL"},
            '${input.verificationStatus}',
            ${ctx.user?.id ?? "NULL"},
            ${ctx.user?.name ? `'${ctx.user.name}'` : "NULL"})`
        ));
      }
      await _logAudit(input.entityType, input.entityId, "verified",
        ctx.user?.id, ctx.user?.name ?? undefined, "reviewer",
        { from: previousStatus, to: input.verificationStatus });
      return { success: true };
    }),

  listStaleEntities: protectedProcedure
    .input(z.object({ jurisdictionCode: z.string().default("KE"), ...paginationSchema.shape }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM gov_verification_metadata
         WHERE (nextReviewDate <= CURDATE() OR verificationStatus IN ('stale','critical','unverified'))
         ORDER BY nextReviewDate ASC LIMIT ${input.limit} OFFSET ${input.offset}`
      ))).rows as any[];
      return rows;
    }),

  // ── Stage 6: Editorial Workflow ──────────────────────────────────────────────

  listEditorialTasks: protectedProcedure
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
      if (!db) return [] as any;
      const where: string[] = [];
      if (input.entityType)   where.push(`entityType = '${input.entityType}'`);
      if (input.entityId)     where.push(`entityId = ${input.entityId}`);
      if (input.assignedToId) where.push(`assignedToId = ${input.assignedToId}`);
      if (input.status)       where.push(`status = '${input.status}'`);
      if (input.priority)     where.push(`priority = '${input.priority}'`);
      const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM gov_editorial_tasks ${whereClause}
         ORDER BY CASE priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 WHEN 'low' THEN 4 ELSE 5 END, dueDate ASC
         LIMIT ${input.limit} OFFSET ${input.offset}`
      ))).rows as any[];
      return rows;
    }),

  createEditorialTask: protectedProcedure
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
      if (!db) return [] as any;
      await db.execute(sql.raw(
        `INSERT INTO gov_editorial_tasks
         (entityType, entityId, entitySlug, taskType, assignedToId, assignedToName, assignedById, dueDate, notes, priority)
         VALUES
         ('${input.entityType}', ${input.entityId},
          ${input.entitySlug ? `'${input.entitySlug}'` : "NULL"},
          '${input.taskType}',
          ${input.assignedToId ?? "NULL"},
          ${input.assignedToName ? `'${input.assignedToName}'` : "NULL"},
          ${ctx.user?.id ?? "NULL"},
          ${input.dueDate ? `'${input.dueDate}'` : "NULL"},
          ${input.notes ? `'${input.notes.replace(/'/g,"''")}'` : "NULL"},
          '${input.priority}')`
      ));
      await _logAudit(input.entityType, input.entityId, "assigned",
        ctx.user?.id, ctx.user?.name ?? undefined, "administrator",
        { taskType: input.taskType, assignedTo: input.assignedToName });
      return { success: true };
    }),

  completeEditorialTask: protectedProcedure
    .input(z.object({ taskId: z.number(), notes: z.string().optional() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return [] as any;
      await db.execute(sql.raw(
        `UPDATE gov_editorial_tasks SET status = 'completed', completedAt = NOW(),
         notes = CONCAT(COALESCE(notes,''), ${input.notes ? `' | ${input.notes.replace(/'/g,"''")}'` : "''"})
         WHERE id = ${input.taskId}`
      ));
      return { success: true };
    }),

  // ── Stage 6: Audit Trail ─────────────────────────────────────────────────────

  listAuditTrail: protectedProcedure
    .input(entityRefSchema.extend(paginationSchema.shape))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM gov_audit_trail
         WHERE entityType = '${input.entityType}' AND entityId = ${input.entityId}
         ORDER BY createdAt DESC LIMIT ${input.limit} OFFSET ${input.offset}`
      ))).rows as any[];
      return rows;
    }),

  // ── Stage 7: Quality Scoring ─────────────────────────────────────────────────

  getQualityScore: publicProcedure
    .input(entityRefSchema)
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM gov_quality_scores
         WHERE entityType = '${input.entityType}' AND entityId = ${input.entityId} LIMIT 1`
      ))).rows as any[];
      return (rows as unknown as any[])[0] ?? undefined;
    }),

  upsertQualityScore: protectedProcedure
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
      if (!db) return [] as any;
      // Compute weighted overall score
      const weights: Record<string, number> = {
        completenessScore: 20, accuracyScore: 20, consistencyScore: 10,
        freshnessScore: 15, evidenceCoverageScore: 15, verificationScore: 10,
        relationshipScore: 5, languageQualityScore: 2, accessibilityScore: 1,
        aiReadinessScore: 1, offlineReadinessScore: 1,
      };
      const overallScore = Math.round(
        Object.entries(weights).reduce((sum, [key, weight]) => {
          return sum + ((input as any)[key] * weight) / 100;
        }, 0)
      );
      const meetsThreshold = overallScore >= input.minimumThreshold;
      const existing = (await db.execute(sql.raw(
        `SELECT id FROM gov_quality_scores WHERE entityType = '${input.entityType}' AND entityId = ${input.entityId} LIMIT 1`
      ))).rows as any[];
      if ((existing as unknown as any[]).length > 0) {
        await db.execute(sql.raw(
          `UPDATE gov_quality_scores SET
           completenessScore=${input.completenessScore}, accuracyScore=${input.accuracyScore},
           consistencyScore=${input.consistencyScore}, freshnessScore=${input.freshnessScore},
           evidenceCoverageScore=${input.evidenceCoverageScore}, verificationScore=${input.verificationScore},
           relationshipScore=${input.relationshipScore}, languageQualityScore=${input.languageQualityScore},
           accessibilityScore=${input.accessibilityScore}, aiReadinessScore=${input.aiReadinessScore},
           offlineReadinessScore=${input.offlineReadinessScore}, overallScore=${overallScore},
           minimumThreshold=${input.minimumThreshold}, meetsThreshold=${meetsThreshold},
           scoringNotes=${input.scoringNotes ? `'${input.scoringNotes.replace(/'/g,"''")}'` : "NULL"},
           lastScoredAt=NOW(), scoredById=${ctx.user?.id ?? "NULL"}
           WHERE entityType='${input.entityType}' AND entityId=${input.entityId}`
        ));
      } else {
        await db.execute(sql.raw(
          `INSERT INTO gov_quality_scores
           (entityType, entityId, entitySlug, completenessScore, accuracyScore, consistencyScore,
            freshnessScore, evidenceCoverageScore, verificationScore, relationshipScore,
            languageQualityScore, accessibilityScore, aiReadinessScore, offlineReadinessScore,
            overallScore, minimumThreshold, meetsThreshold, scoringNotes, scoredById)
           VALUES
           ('${input.entityType}', ${input.entityId},
            ${input.entitySlug ? `'${input.entitySlug}'` : "NULL"},
            ${input.completenessScore}, ${input.accuracyScore}, ${input.consistencyScore},
            ${input.freshnessScore}, ${input.evidenceCoverageScore}, ${input.verificationScore},
            ${input.relationshipScore}, ${input.languageQualityScore}, ${input.accessibilityScore},
            ${input.aiReadinessScore}, ${input.offlineReadinessScore},
            ${overallScore}, ${input.minimumThreshold}, ${meetsThreshold},
            ${input.scoringNotes ? `'${input.scoringNotes.replace(/'/g,"''")}'` : "NULL"},
            ${ctx.user?.id ?? "NULL"})`
        ));
      }
      return { success: true, overallScore, meetsThreshold };
    }),

  listLowQualityEntities: protectedProcedure
    .input(z.object({ threshold: z.number().default(60), ...paginationSchema.shape }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM gov_quality_scores WHERE overallScore < ${input.threshold}
         ORDER BY overallScore ASC LIMIT ${input.limit} OFFSET ${input.offset}`
      ))).rows as any[];
      return rows;
    }),

  // ── Stage 8: Change Detection ────────────────────────────────────────────────

  listChangeFlags: protectedProcedure
    .input(z.object({
      entityType: z.string().optional(),
      entityId:   z.number().optional(),
      status:     z.string().default("open"),
      severity:   z.string().optional(),
      ...paginationSchema.shape,
    }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const where: string[] = [`status = '${input.status}'`];
      if (input.entityType) where.push(`entityType = '${input.entityType}'`);
      if (input.entityId)   where.push(`entityId = ${input.entityId}`);
      if (input.severity)   where.push(`severity = '${input.severity}'`);
      const whereClause = `WHERE ${where.join(" AND ")}`;
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM gov_change_flags ${whereClause}
         ORDER BY CASE severity WHEN 'critical' THEN 1 WHEN 'warning' THEN 2 WHEN 'info' THEN 3 ELSE 4 END, detectedAt DESC
         LIMIT ${input.limit} OFFSET ${input.offset}`
      ))).rows as any[];
      return rows;
    }),

  createChangeFlag: protectedProcedure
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
      if (!db) return [] as any;
      await db.execute(sql.raw(
        `INSERT INTO gov_change_flags
         (entityType, entityId, entitySlug, flagType, severity, description, sourceUrl)
         VALUES
         ('${input.entityType}', ${input.entityId},
          ${input.entitySlug ? `'${input.entitySlug}'` : "NULL"},
          '${input.flagType}', '${input.severity}',
          '${input.description.replace(/'/g,"''")}',
          ${input.sourceUrl ? `'${input.sourceUrl}'` : "NULL"})`
      ));
      return { success: true };
    }),

  resolveChangeFlag: protectedProcedure
    .input(z.object({
      flagId:           z.number(),
      status:           z.enum(["resolved","dismissed","under_review"]),
      resolutionNotes:  z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return [] as any;
      await db.execute(sql.raw(
        `UPDATE gov_change_flags SET
         status = '${input.status}',
         resolvedById = ${ctx.user?.id ?? "NULL"},
         resolvedAt = NOW(),
         resolutionNotes = ${input.resolutionNotes ? `'${input.resolutionNotes.replace(/'/g,"''")}'` : "NULL"}
         WHERE id = ${input.flagId}`
      ));
      return { success: true };
    }),

  // ── Stage 9: Import Jobs ─────────────────────────────────────────────────────

  listImportJobs: protectedProcedure
    .input(z.object({ entityType: z.string().optional(), status: z.string().optional(), ...paginationSchema.shape }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [] as any;
      const where: string[] = [];
      if (input.entityType) where.push(`entityType = '${input.entityType}'`);
      if (input.status)     where.push(`status = '${input.status}'`);
      const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const rows = (await db.execute(sql.raw(
        `SELECT * FROM gov_import_jobs ${whereClause} ORDER BY createdAt DESC LIMIT ${input.limit} OFFSET ${input.offset}`
      ))).rows as any[];
      return rows;
    }),

  createImportJob: protectedProcedure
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
      if (!db) return [] as any;
      await db.execute(sql.raw(
        `INSERT INTO gov_import_jobs
         (jobName, jurisdictionCode, entityType, importFormat, sourceFileUrl, mappingJson, createdById)
         VALUES
         ('${input.jobName.replace(/'/g,"''")}', '${input.jurisdictionCode}', '${input.entityType}',
          '${input.importFormat}',
          ${input.sourceFileUrl ? `'${input.sourceFileUrl}'` : "NULL"},
          ${input.mappingJson ? `'${JSON.stringify(input.mappingJson).replace(/'/g,"''")}'` : "NULL"},
          ${ctx.user?.id ?? "NULL"})`
      ));
      return { success: true };
    }),

  updateImportJobStatus: protectedProcedure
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
      if (!db) return [] as any;
      const updates: string[] = [`status = '${input.status}'`];
      if (input.totalRecords    !== undefined) updates.push(`totalRecords = ${input.totalRecords}`);
      if (input.validRecords    !== undefined) updates.push(`validRecords = ${input.validRecords}`);
      if (input.invalidRecords  !== undefined) updates.push(`invalidRecords = ${input.invalidRecords}`);
      if (input.importedRecords !== undefined) updates.push(`importedRecords = ${input.importedRecords}`);
      if (input.errorLog)                      updates.push(`errorLog = '${JSON.stringify(input.errorLog).replace(/'/g,"''")}'`);
      if (input.status === "importing")        updates.push(`startedAt = NOW()`);
      if (["completed","failed","cancelled"].includes(input.status)) updates.push(`completedAt = NOW()`);
      await db.execute(sql.raw(
        `UPDATE gov_import_jobs SET ${updates.join(", ")} WHERE id = ${input.jobId}`
      ));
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
      if (!db) return [] as any;
      const conditions: string[] = ["e.isActive = TRUE"];
      if (input.direction === "from" || input.direction === "both")
        conditions.push(`(e.fromEntityType = '${input.entityType}' AND e.fromEntityId = ${input.entityId})`);
      if (input.direction === "to" || input.direction === "both")
        conditions.push(`(e.toEntityType = '${input.entityType}' AND e.toEntityId = ${input.entityId})`);
      if (input.relationshipType)
        conditions.push(`e.relationshipType = '${input.relationshipType}'`);
      const whereClause = `WHERE ${conditions.join(" AND ")}`;
      const rows = (await db.execute(sql.raw(
        `SELECT e.*, s.title as sourceTitle
         FROM gov_knowledge_edges e
         LEFT JOIN gov_sources s ON s.id = e.sourceId
         ${whereClause}
         ORDER BY e.weight DESC`
      ))).rows as any[];
      return rows;
    }),

  addEdge: protectedProcedure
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
      if (!db) return [] as any;
      await db.execute(sql.raw(
        `INSERT IGNORE INTO gov_knowledge_edges
         (fromEntityType, fromEntityId, fromEntitySlug, toEntityType, toEntityId, toEntitySlug,
          relationshipType, weight, isDirectional, notes, sourceId, createdById)
         VALUES
         ('${input.fromEntityType}', ${input.fromEntityId},
          ${input.fromEntitySlug ? `'${input.fromEntitySlug}'` : "NULL"},
          '${input.toEntityType}', ${input.toEntityId},
          ${input.toEntitySlug ? `'${input.toEntitySlug}'` : "NULL"},
          '${input.relationshipType}', ${input.weight}, ${input.isDirectional},
          ${input.notes ? `'${input.notes.replace(/'/g,"''")}'` : "NULL"},
          ${input.sourceId ?? "NULL"},
          ${ctx.user?.id ?? "NULL"})`
      ));
      return { success: true };
    }),

  // ── Governance Dashboard ─────────────────────────────────────────────────────

  getDashboardStats: protectedProcedure
    .query(async () => {
      const db = await getDb();
      if (!db) return {} as any;
      const lifecycle = (await db.execute(sql.raw(
        `SELECT lifecycleStatus, COUNT(*) as count FROM ckm_organisations
         WHERE lifecycleStatus IS NOT NULL GROUP BY lifecycleStatus
         UNION ALL
         SELECT lifecycleStatus, COUNT(*) as count FROM ckm_workflows
         WHERE lifecycleStatus IS NOT NULL GROUP BY lifecycleStatus`
      ))).rows as any[];
      const verification = (await db.execute(sql.raw(
        `SELECT verificationStatus, COUNT(*) as count FROM gov_verification_metadata GROUP BY verificationStatus`
      ))).rows as any[];
      const quality = (await db.execute(sql.raw(
        `SELECT
           COUNT(*) as total,
           SUM(CASE WHEN meetsThreshold = TRUE THEN 1 ELSE 0 END) as passing,
           AVG(overallScore) as avgScore
         FROM gov_quality_scores`
      ))).rows as any[];
      const flags = (await db.execute(sql.raw(
        `SELECT severity, COUNT(*) as count FROM gov_change_flags WHERE status = 'open' GROUP BY severity`
      ))).rows as any[];
      const tasks = (await db.execute(sql.raw(
        `SELECT status, COUNT(*) as count FROM gov_editorial_tasks GROUP BY status`
      ))).rows as any[];
      const sources = (await db.execute(sql.raw(
        `SELECT reliability, COUNT(*) as count FROM gov_sources WHERE status = 'active' GROUP BY reliability`
      ))).rows as any[];
      return { lifecycle, verification, quality: (quality as unknown as any[])[0], flags, tasks, sources };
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
    await db.execute(sql.raw(
      `INSERT INTO gov_audit_trail
       (entityType, entityId, action, actorId, actorName, actorRole, changeJson)
       VALUES
       ('${entityType}', ${entityId}, '${action}',
        ${actorId ?? "NULL"},
        ${actorName ? `'${actorName.replace(/'/g,"''")}'` : "NULL"},
        ${actorRole ? `'${actorRole}'` : "NULL"},
        ${changeJson ? `'${JSON.stringify(changeJson).replace(/'/g,"''")}'` : "NULL"})`
    ));
  } catch {
    // Audit failures must never break the main operation
  }
}
