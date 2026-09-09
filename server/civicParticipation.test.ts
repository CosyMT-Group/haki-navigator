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
  it("lists clearly labelled canonical demonstration polls", async () => {
    const caller = appRouter.createCaller(makeContext());
    const polls = await caller.polls.listPolls({});

    expect(polls.length).toBeGreaterThanOrEqual(4);
    expect(polls.every((poll) => poll.isDemo === true)).toBe(true);
    expect(polls.every((poll) => poll.dataStatus === "illustrative")).toBe(true);
    // Illustrative fallback polls report no source URL (honest "no real source" signal)
    // rather than a fabricated external link, once the canonical civic_polls table is
    // reachable and consulted first — see MASTER/03 §6.2, MASTER/10 Track 4.7.
    expect(polls[0].sourceUrl).toBeNull();
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("derives canonical poll analytics from a stored response", async () => {
    const caller = appRouter.createCaller(makeContext());
    const [poll] = await caller.polls.listPolls({});
    const before = await caller.polls.getPollAnalytics({ pollId: poll.id });
    const firstOption = (poll.options[0] as { id: string }).id;

    const receipt = await caller.polls.submitResponse({
      pollId: poll.id,
      voteId: firstOption,
      selectedReasons: [poll.influenceReasons[0] ?? "Clarity"],
      county: "Nairobi",
      consentGiven: true,
    });
    const after = await caller.polls.getPollAnalytics({ pollId: poll.id });

    expect(receipt.success).toBe(true);
    expect(receipt.dataStatus).toBe("illustrative");
    expect(receipt.receiptId).toMatch(/^HAKI-POLL-/);
    expect(after.totalResponses).toBe(before.totalResponses + 1);
    expect(after.distribution.find((item) => item.optionId === firstOption)?.count).toBeGreaterThanOrEqual(1);
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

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
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("applies privacy thresholds to CIPE analytics and decision intelligence", async () => {
    const caller = appRouter.createCaller(makeContext());
    const pulses = await caller.participation.listOpenPulses();
    const pulse = pulses.find((item: any) => item.slug === "demo-community-health-access") as any;
    const national = await caller.cipe.getCivicAnalytics();
    const scoped = await caller.cipe.getCivicAnalytics({ consultationId: pulse.id });
    const decision = await caller.cipe.getDecisionIntelligence({ consultationId: pulse.id });

    // The platform-wide (no consultationId) branch's dataStatus reflects
    // whether any real official_consultation rows exist at all, not their
    // participant counts -- server/seeds/cipe.ts legitimately seeds 2 real
    // ones, so "measured" here is correct, current behavior, not a bug.
    // What this test actually guards -- privacy thresholds -- is proven by
    // the per-consultation `scoped` call below, which genuinely differs by
    // real participant count.
    expect(national.dataStatus).toBe("measured");
    expect(scoped.dataStatus).toBe("measured");
    expect(scoped.overallStats.totalParticipants).toBeGreaterThanOrEqual(3);
    expect(decision.executiveBrief.executiveSummaryText).not.toContain("null%");
    expect(decision.prioritizedRecommendations).toEqual([]);
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("publishes an authenticated poll receipt through platform notifications", async () => {
    const caller = appRouter.createCaller(makeContext({
      id: 1,
      openId: "test-user-1",
      name: "Test User",
      email: "test@example.com",
      role: "user",
    } as any));
    const [poll] = await caller.polls.listPolls({});
    const option = (poll.options[0] as { id: string }).id;
    await caller.polls.submitResponse({
      pollId: poll.id,
      voteId: option,
      selectedReasons: [],
      consentGiven: true,
    });
    const counts = await caller.notifications.getUnreadCounts();
    expect(counts.total).toBeGreaterThanOrEqual(1);
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("does not expose personal notice unread state to public callers", async () => {
    const caller = appRouter.createCaller(makeContext());
    await expect(caller.notices.getUnreadCount()).resolves.toBe(0);
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)
});
