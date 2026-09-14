import { z } from "zod";
import { router, protectedProcedure, publicProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { analyticsEvents, reportSnapshots, activeJourneys, journeyTemplates } from "../../drizzle/schema";
import { eq, desc, sql, gte, and } from "drizzle-orm";

// ─── Analytics Router (Phase 13) ──────────────────────────────────────────────
export const analyticsRouter = router({

  // ── trackEvent ──────────────────────────────────────────────────────────────
  // Records a user interaction event. Called fire-and-forget from the client.
  trackEvent: publicProcedure
    .input(z.object({
      eventType: z.enum([
        "page_view",
        "journey_start",
        "journey_complete",
        "search",
        "report_filed",
        "resource_viewed",
        "consultation_submitted",
        "notice_read",
        "business_viewed",
        "barrier_report_filed",
        "ticket_created",
        "feedback_submitted",
        "service_clicked",
        "contact_clicked",
      ]),
      entityType: z.string().max(64).optional(),
      entityId: z.number().int().optional(),
      sessionId: z.string().max(128).optional(),
      metadata: z.record(z.string(), z.unknown()).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return { ok: true };
      await db.insert(analyticsEvents).values({
        userId: ctx.user?.id ?? null,
        sessionId: input.sessionId ?? null,
        eventType: input.eventType,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        metadata: input.metadata ?? null,
      });
      return { ok: true };
    }),

  // ── adminGetDashboard ────────────────────────────────────────────────────────
  // Returns aggregate counts for the overview stats cards.
  adminGetDashboard: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return {
      totalEvents: 0,
      journeysStarted: 0,
      journeysCompleted: 0,
      totalSearches: 0,
      resourcesViewed: 0,
      reportsFiledToday: 0,
    };

    const [totalEvents] = await db
      .select({ count: sql<number>`count(*)` })
      .from(analyticsEvents);

    const [journeysStarted] = await db
      .select({ count: sql<number>`count(*)` })
      .from(analyticsEvents)
      .where(eq(analyticsEvents.eventType, "journey_start"));

    const [journeysCompleted] = await db
      .select({ count: sql<number>`count(*)` })
      .from(analyticsEvents)
      .where(eq(analyticsEvents.eventType, "journey_complete"));

    const [totalSearches] = await db
      .select({ count: sql<number>`count(*)` })
      .from(analyticsEvents)
      .where(eq(analyticsEvents.eventType, "search"));

    const [resourcesViewed] = await db
      .select({ count: sql<number>`count(*)` })
      .from(analyticsEvents)
      .where(eq(analyticsEvents.eventType, "resource_viewed"));

    // Events filed in the last 24 hours
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [reportsFiledToday] = await db
      .select({ count: sql<number>`count(*)` })
      .from(analyticsEvents)
      .where(and(
        eq(analyticsEvents.eventType, "report_filed"),
        gte(analyticsEvents.createdAt, yesterday),
      ));

    return {
      totalEvents: Number(totalEvents?.count ?? 0),
      journeysStarted: Number(journeysStarted?.count ?? 0),
      journeysCompleted: Number(journeysCompleted?.count ?? 0),
      totalSearches: Number(totalSearches?.count ?? 0),
      resourcesViewed: Number(resourcesViewed?.count ?? 0),
      reportsFiledToday: Number(reportsFiledToday?.count ?? 0),
    };
  }),

  // ── adminGetJourneyFunnel ────────────────────────────────────────────────────
  // Returns journey completion funnel by state from active_journeys.
  adminGetJourneyFunnel: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const rows = await db
      .select({
        state: activeJourneys.state,
        count: sql<number>`count(*)`,
      })
      .from(activeJourneys)
      .groupBy(activeJourneys.state)
      .orderBy(desc(sql`count(*)`));
    return rows.map((r: any) => ({ state: r.state, count: Number(r.count) }));
  }),

  // ── adminGetSearchTrends ─────────────────────────────────────────────────────
  // Returns top 20 search terms from analytics_events in the last 30 days.
  adminGetSearchTrends: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const rows = await db
      .select({
        query: sql<string>`metadata->>'query'`,
        count: sql<number>`count(*)`,
      })
      .from(analyticsEvents)
      .where(and(
        eq(analyticsEvents.eventType, "search"),
        gte(analyticsEvents.createdAt, thirtyDaysAgo),
      ))
      .groupBy(sql`metadata->>'query'`)
      .orderBy(desc(sql`count(*)`))
      .limit(20);
    return rows
      .filter((r: any) => r.query && r.query !== "null")
      .map((r: any) => ({ query: r.query, count: Number(r.count) }));
  }),

  // ── adminGetEngagementTimeline ───────────────────────────────────────────────
  // Returns daily event counts for the last 30 days.
  adminGetEngagementTimeline: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const rows = await db
      .select({
        day: sql<string>`DATE("createdAt")`,
        count: sql<number>`count(*)`,
      })
      .from(analyticsEvents)
      .where(gte(analyticsEvents.createdAt, thirtyDaysAgo))
      .groupBy(sql`DATE("createdAt")`)
      .orderBy(sql`DATE("createdAt")`);
    return rows.map((r: any) => ({ day: r.day, count: Number(r.count) }));
  }),

  // ── adminListSnapshots ───────────────────────────────────────────────────────
  // Returns the last 50 generated report snapshots.
  adminListSnapshots: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) return [];
    return db
      .select()
      .from(reportSnapshots)
      .orderBy(desc(reportSnapshots.generatedAt))
      .limit(50);
  }),

  // ── adminGenerateSnapshot ────────────────────────────────────────────────────
  // Generates and stores a weekly summary snapshot.
  adminGenerateSnapshot: adminProcedure
    .input(z.object({
      reportType: z.enum(["weekly_summary", "journey_completion", "search_trends", "engagement"]),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("DB unavailable");

      const now = new Date();
      const periodEnd = now.toISOString().split("T")[0];
      const periodStartDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const periodStart = periodStartDate.toISOString().split("T")[0];

      // Gather data for the snapshot
      const [totalEvents] = await db
        .select({ count: sql<number>`count(*)` })
        .from(analyticsEvents)
        .where(gte(analyticsEvents.createdAt, periodStartDate));

      const [journeysStarted] = await db
        .select({ count: sql<number>`count(*)` })
        .from(analyticsEvents)
        .where(and(
          eq(analyticsEvents.eventType, "journey_start"),
          gte(analyticsEvents.createdAt, periodStartDate),
        ));

      const [journeysCompleted] = await db
        .select({ count: sql<number>`count(*)` })
        .from(analyticsEvents)
        .where(and(
          eq(analyticsEvents.eventType, "journey_complete"),
          gte(analyticsEvents.createdAt, periodStartDate),
        ));

      const topSearchRows = await db
        .select({
          query: sql<string>`metadata->>'query'`,
          count: sql<number>`count(*)`,
        })
        .from(analyticsEvents)
        .where(and(
          eq(analyticsEvents.eventType, "search"),
          gte(analyticsEvents.createdAt, periodStartDate),
        ))
        .groupBy(sql`metadata->>'query'`)
        .orderBy(desc(sql`count(*)`))
        .limit(10);

      const snapshotData = {
        generatedAt: now.toISOString(),
        period: { start: periodStart, end: periodEnd },
        summary: {
          totalEvents: Number(totalEvents?.count ?? 0),
          journeysStarted: Number(journeysStarted?.count ?? 0),
          journeysCompleted: Number(journeysCompleted?.count ?? 0),
          topSearchTerms: topSearchRows
            .filter((r: any) => r.query && r.query !== "null")
            .map((r: any) => ({ query: r.query, count: Number(r.count) })),
        },
      };

      const [inserted] = await db
        .insert(reportSnapshots)
        .values({
          reportType: input.reportType,
          periodStart,
          periodEnd,
          data: snapshotData,
        })
        .returning();

      return inserted;
    }),
});
