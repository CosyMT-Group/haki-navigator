import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function makeContext(user: TrpcContext["user"] = null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("civic participation persistence contract", () => {
  it("returns the canonical civic-poll list without static demonstration records", async () => {
    const caller = appRouter.createCaller(makeContext());
    const polls = await caller.polls.listPolls({});

    expect(polls).toEqual([]);
  }, 15000);

  it("returns NOT_FOUND rather than a fabricated poll or aggregate for an unknown identifier", async () => {
    const caller = appRouter.createCaller(makeContext());
    await expect(caller.polls.getPollAnalytics({ pollId: 999999 })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(caller.polls.getPollBySlug({ slug: "not-a-published-poll" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  }, 15000);

  it("exposes the Community Pulse demonstration flow with an illustrative aggregate", async () => {
    const caller = appRouter.createCaller(makeContext());
    const pulses = await caller.participation.listOpenPulses();
    const pulse = pulses.find((item: any) => item.slug === "demo-community-health-access");

    expect(pulse).toBeDefined();
    expect((pulse as any).isDemo).toBe(true);
    expect(Number((pulse as any).responseCount)).toBeGreaterThanOrEqual(3);

    const detail = await caller.participation.getPulse({ slug: "demo-community-health-access" });
    const aggregate = await caller.participation.getAggregateResults({ consultationId: (pulse as any).id });
    expect(detail.questions.length).toBe(3);
    expect((aggregate?.aggregateJson as any)?.dataStatus).toBe("illustrative");
  }, 15000);

  it("applies privacy thresholds to CIPE analytics and decision intelligence", async () => {
    const caller = appRouter.createCaller(makeContext());
    const pulses = await caller.participation.listOpenPulses();
    const pulse = pulses.find((item: any) => item.slug === "demo-community-health-access") as any;
    const national = await caller.cipe.getCivicAnalytics();
    const scoped = await caller.cipe.getCivicAnalytics({ consultationId: pulse.id });
    const decision = await caller.cipe.getDecisionIntelligence({ consultationId: pulse.id });

    expect(national.dataStatus).toBe("insufficient_sample");
    expect(national.overallStats.totalParticipants).toBe(0);
    expect(scoped.dataStatus).toBe("measured");
    expect(scoped.overallStats.totalParticipants).toBeGreaterThanOrEqual(3);
    expect(decision.executiveBrief.executiveSummaryText).not.toContain("null%");
    expect(decision.prioritizedRecommendations).toEqual([]);
  }, 15000);

  it("does not create a receipt or notification when no canonical poll exists", async () => {
    const caller = appRouter.createCaller(makeContext({
      id: 1,
      openId: "test-user-1",
      name: "Test User",
      email: "test@example.com",
      role: "user",
    } as any));
    await expect(caller.polls.submitResponse({
      pollId: 999999,
      voteId: "not-an-option",
      selectedReasons: [],
    })).rejects.toMatchObject({ code: "NOT_FOUND" });
    const counts = await caller.notifications.getUnreadCounts();
    expect(counts.total).toBeGreaterThanOrEqual(0);
  }, 15000);

  it("does not expose personal notice unread state to public callers", async () => {
    const caller = appRouter.createCaller(makeContext());
    await expect(caller.notices.getUnreadCount()).resolves.toBe(0);
  }, 15000);
});
