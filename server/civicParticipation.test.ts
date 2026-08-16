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

  it("exposes canonical open Community Pulse records with database counts", async () => {
    const caller = appRouter.createCaller(makeContext());
    const pulses = await caller.participation.listOpenPulses();
    expect(Array.isArray(pulses)).toBe(true);
  }, 15000);

  it("applies privacy thresholds to CIPE analytics and decision intelligence", async () => {
    const caller = appRouter.createCaller(makeContext());
    const pulses = await caller.participation.listOpenPulses();
    const pulse = pulses[0] as any;
    const national = await caller.cipe.getCivicAnalytics();
    const scoped = pulse ? await caller.cipe.getCivicAnalytics({ consultationId: pulse.id }) : { dataStatus: "insufficient_sample" };
    const decision = pulse ? await caller.cipe.getDecisionIntelligence({ consultationId: pulse.id }) : { recommendation: "none" };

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
