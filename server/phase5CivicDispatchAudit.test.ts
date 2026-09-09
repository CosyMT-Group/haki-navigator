import { describe, expect, it } from "vitest";
import { and, eq, sql } from "drizzle-orm";
import { appRouter } from "./routers";
import { getDb } from "./db";
import { notices, noticeSubscriptions, noticeSources } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";
import { subscribeRealtimeNotifications } from "./_core/realtimeNotifications";

function makeContext(userId: number, role: "user" | "admin" = "user"): TrpcContext {
  return {
    user: {
      id: userId,
      openId: `phase5-audit-${userId}`,
      name: `Phase 5 Audit ${userId}`,
      email: `phase5-${userId}@example.test`,
      role,
    } as any,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("Phase 5 civic dispatcher coverage", () => {
  it("dispatches authenticated Polls and Survey/Community Pulse receipts", async () => {
    const pollUserId = 4101;
    const surveyUserId = 4102;
    const pollEvents: any[] = [];
    const surveyEvents: any[] = [];
    const stopPoll = subscribeRealtimeNotifications(pollUserId, (event) => pollEvents.push(event));
    const stopSurvey = subscribeRealtimeNotifications(surveyUserId, (event) => surveyEvents.push(event));

    try {
      const pollCaller = appRouter.createCaller(makeContext(pollUserId));
      const [poll] = await pollCaller.polls.listPolls({});
      const option = (poll.options[0] as { id: string }).id;
      const pollReceipt = await pollCaller.polls.submitResponse({
        pollId: poll.id,
        voteId: option,
        selectedReasons: [],
        consentGiven: true,
      });

      const surveyCaller = appRouter.createCaller(makeContext(surveyUserId));
      const pulse = (await surveyCaller.participation.listOpenPulses()).find((item: any) => item.isDemo) as any;
      const detail = await surveyCaller.participation.getPulse({ slug: pulse.slug });
      const surveyReceipt = await surveyCaller.participation.submitResponse({
        consultationId: pulse.id,
        isAnonymous: false,
        consentGiven: true,
        answers: detail.questions.map((question: any) => ({
          questionId: question.id,
          answerText: "Phase 5 audit response",
        })),
      });

      expect(pollReceipt.success).toBe(true);
      expect(pollEvents).toHaveLength(1);
      expect(pollEvents[0]).toMatchObject({
        userId: pollUserId,
        notificationType: "poll_response_receipt",
        entityType: "civic_poll",
      });
      expect(surveyReceipt.id).toBeGreaterThan(0);
      expect(surveyEvents).toHaveLength(1);
      expect(surveyEvents[0]).toMatchObject({
        userId: surveyUserId,
        notificationType: "participation_response_receipt",
        entityType: "consultation",
      });
    } finally {
      stopPoll();
      stopSurvey();
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("dispatches a subscribed Notice publication to the matching user", async () => {
    const subscriberId = 4103;
    const events: any[] = [];
    const stop = subscribeRealtimeNotifications(subscriberId, (event) => events.push(event));
    const db = await getDb();
    if (!db) throw new Error("Database unavailable for Phase 5 audit");

    try {
      await db.delete(noticeSubscriptions).where(eq(noticeSubscriptions.userId, subscriberId));
      let [notice] = await db.select({ id: notices.id }).from(notices).limit(1);
      if (!notice) {
        await db.execute(sql`INSERT INTO notice_sources (name, "shortName") VALUES ('Test Source', 'TS') ON CONFLICT DO NOTHING`);
        const [source] = await db.select({ id: noticeSources.id }).from(noticeSources).limit(1);
        await db.execute(sql`INSERT INTO notices ("sourceId", title, slug, category, headline, "isPublished") VALUES (${source.id}, 'Test Audit Notice', 'test-audit-notice', 'regulation', 'Audit test notice headline', false) ON CONFLICT DO NOTHING`);
        const [inserted] = await db.select({ id: notices.id }).from(notices).limit(1);
        notice = inserted;
      }
      expect(notice).toBeDefined();
      await db.insert(noticeSubscriptions).values({ userId: subscriberId, sourceId: null, category: null });

      const adminCaller = appRouter.createCaller(makeContext(1, "admin"));
      const result = await adminCaller.notices.adminPublishNotice({ id: notice.id });

      expect(result.success).toBe(true);
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        userId: subscriberId,
        notificationType: "notice_published",
        entityType: "notice",
      });
    } finally {
      await db.delete(noticeSubscriptions).where(and(eq(noticeSubscriptions.userId, subscriberId)));
      stop();
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)
});
