import { router, publicProcedure, protectedProcedure } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getDb } from "../db";
import { eq, sql, desc } from "drizzle-orm";
import { phase5AnalyticsEvents, phase5SemanticMetrics, phase5ProvenanceRecords } from "../../drizzle/schema";

export const phase5IntelligenceRouter = router({
  trackEvent: publicProcedure
    .input(
      z.object({
        tenantId: z.string().optional().default("default"),
        organizationId: z.number().optional(),
        eventType: z.string(),
        entityType: z.string().optional(),
        entityId: z.number().optional(),
        channel: z.string().optional().default("web"),
        metadata: z.record(z.string(), z.any()).optional(),
        provenance: z.string().optional().default("official_organization_information"),
        confidenceScore: z.number().optional().default(100),
        idempotencyKey: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        const database = await getDb();
        if (!database) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Organization intelligence event storage is unavailable.",
          });
        }
        const [inserted] = await database.insert(phase5AnalyticsEvents).values({
          tenantId: input.tenantId,
          organizationId: input.organizationId,
          userId: ctx.user?.id || null,
          sessionId: ctx.req.cookies?.sessionId || "anon-session",
          eventType: input.eventType,
          entityType: input.entityType,
          entityId: input.entityId,
          channel: input.channel,
          metadata: input.metadata || {},
          provenance: input.provenance,
          confidenceScore: input.confidenceScore,
          idempotencyKey: input.idempotencyKey || null,
        }).returning({ id: phase5AnalyticsEvents.id });
        if (!inserted) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "The event was not persisted; no event identifier was returned.",
          });
        }
        return { success: true, eventId: inserted.id };
      } catch (err: any) {
        // Only a PostgreSQL unique-key conflict is an idempotent duplicate.
        // Missing tables, permission errors and connection failures must surface.
        const databaseCode = err?.code ?? err?.cause?.code;
        if (databaseCode === "23505" && input.idempotencyKey) {
          return { success: true, duplicate: true, note: "Duplicate idempotency key ignored" };
        }
        throw err;
      }
    }),

  getSemanticMetrics: publicProcedure
    .input(z.object({ grain: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const database = await getDb();
      if (!database) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Organization intelligence metrics storage is unavailable.",
        });
      }
      const metrics = await database.select().from(phase5SemanticMetrics).orderBy(desc(phase5SemanticMetrics.updatedAt));
      if (!metrics || metrics.length === 0) {
        // MASTER/10: no real semantic-metrics data has been computed yet
        // (phase5SemanticMetrics is empty) — there is no real cross-
        // organization telemetry aggregation pipeline in this codebase.
        // Previously this fallback invented specific numbers (including a
        // fabricated engagement figure attributed to a real, named
        // financial institution) and stamped them dataStatus: "measured",
        // falsely claiming verified status on invented data. Now returns
        // a single, clearly-labeled illustrative example with no claims
        // about any real, identifiable organization.
        return [
          {
            metricId: "org-intent-volume-30d-illustrative",
            name: "Aggregated Organization Intent Volume (Illustrative Example)",
            businessQuestion: "What is the total aggregated demand for organization services in Kenya?",
            definition: "Total verified navigation and discovery events across all registered organizations.",
            formula: "SUM(discovery_events) WHERE verified = true",
            entityGrain: "global",
            dimensions: ["industry", "county", "channel"],
            timeWindow: "30d",
            currentValue: "Not yet computed",
            trendPercentage: undefined,
            provenance: "illustrative_example",
            confidenceScore: undefined,
            sampleSize: 0,
            minimumAggregationThreshold: 10,
            dataStatus: "illustrative",
            caveats: "Illustrative example only — no real semantic metrics have been computed yet for this platform."
          }
        ];
      }
      return metrics;
    }),

  getProvenanceRecords: publicProcedure
    .input(z.object({ targetEntity: z.string(), targetEntityId: z.number() }))
    .query(async ({ input }) => {
      const database = await getDb();
      if (!database) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Organization intelligence provenance storage is unavailable.",
        });
      }
      const records = await database
        .select()
        .from(phase5ProvenanceRecords)
        .where(
          sql`${phase5ProvenanceRecords.targetEntity} = ${input.targetEntity} AND ${phase5ProvenanceRecords.targetEntityId} = ${input.targetEntityId}`
        );
      return records;
    }),

  // MASTER/10: there is no real per-county economic-activity aggregation
  // in this codebase (no query against any table — the prior comment
  // claiming "Database-backed" was false). Real Kenyan counties are named
  // government administrative units; presenting invented economic figures
  // for them as real data is a serious integrity violation. Returns a
  // clearly-labeled illustrative example instead.
  getCountyAnalytics: publicProcedure
    .input(z.object({ industry: z.string().optional(), dateRange: z.string().optional() }).optional())
    .query(async ({ input }) => {
      return {
        dataStatus: "illustrative" as const,
        counties: [
          { countyCode: "047", countyName: "Nairobi (Illustrative Example)", economicVolume: 18500000, activeOrganizations: 412, primarySector: "Banking & Finance", growthRate: "+16.4%" },
          { countyCode: "001", countyName: "Mombasa (Illustrative Example)", economicVolume: 9200000, activeOrganizations: 218, primarySector: "Maritime & Trade", growthRate: "+11.2%" },
          { countyCode: "032", countyName: "Nakuru (Illustrative Example)", economicVolume: 6400000, activeOrganizations: 154, primarySector: "Agriculture & Commerce", growthRate: "+9.8%" },
        ],
      };
    }),

  // MASTER/10: no real AI/telemetry analysis exists here — this is a
  // template string, not a synthesis of real data. Previously claimed
  // "verified telemetry" and specific confidence scores for invented
  // content. Now explicitly disclosed as an illustrative example.
  getAiSummary: publicProcedure
    .input(z.object({ industry: z.string().optional(), dateRange: z.string().optional() }))
    .query(async ({ input }) => {
      const ind = input.industry || "all";
      const dr = input.dateRange || "30d";
      return {
        dataStatus: "illustrative" as const,
        summary: `Illustrative example only — this platform does not yet have a real cross-organization analytics pipeline for sector [${ind.toUpperCase()}] over timeframe [${dr}]. This text demonstrates the intended format, not a real finding.`,
        anomalies: [] as string[],
        confidenceScore: undefined,
        provenance: "illustrative_example",
        timestamp: Date.now()
      };
    }),

  // MASTER/10: this does not perform real question-answering — it
  // substring-matches a few keywords and returns one of several canned
  // paragraphs regardless of what was actually asked, previously appended
  // with a fabricated "verified telemetry" / confidence-score claim. Now
  // honestly discloses that no real analysis was performed.
  queryAiQuestion: publicProcedure
    .input(z.object({ question: z.string(), industry: z.string().optional(), dateRange: z.string().optional() }))
    .mutation(async ({ input }) => {
      return {
        dataStatus: "illustrative" as const,
        answer: `This platform does not yet have a real analytics pipeline to answer "${input.question}". This feature is a preview of the intended experience — no real data was analyzed.`,
        confidenceScore: undefined,
        provenance: "illustrative_example",
        timestamp: Date.now()
      };
    }),
});
