import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { notices, noticeSources, civicPolls, consultations } from "../drizzle/schema";
import { subscribeRealtimeFeed, dispatchRealtimeFeedEvent, getRealtimeFeedListenerCount } from "./_core/realtimeFeed";

/**
 * Same event-bus architecture as realtimeNotifications.test.ts: dispatch
 * now publishes a small {channel, id} signal, and the one process-wide
 * subscriber re-fetches the real row from its backing table (notices /
 * civic_polls / consultations) before fanning out locally -- it no longer
 * fabricates delivery from whatever object the caller passed in, so these
 * tests persist a real row first and `await` dispatch for determinism on
 * the local (test-mode/PGlite) transport.
 */
describe("realtimeFeed", () => {
  it("fans out an event to every listener on the same channel", async () => {
    const db = await getDb();
    const [source] = await db.insert(noticeSources).values({ name: `Test Source ${Date.now()}`, authorityType: "government" } as any).returning();
    const [notice] = await db.insert(notices).values({
      sourceId: source.id,
      title: "Test notice",
      headline: "Test notice headline",
      slug: `realtime-feed-test-notice-${Date.now()}`,
      category: "other",
      isPublished: true,
      publishedAt: new Date(),
    } as any).returning();

    const received: unknown[] = [];
    const unsubA = subscribeRealtimeFeed("notices", (event) => received.push(["a", event]));
    const unsubB = subscribeRealtimeFeed("notices", (event) => received.push(["b", event]));

    await dispatchRealtimeFeedEvent("notices", { id: notice.id, title: notice.title, createdAt: notice.publishedAt });

    expect(received).toHaveLength(2);
    expect(received[0]).toEqual(["a", expect.objectContaining({ channel: "notices", id: notice.id, title: "Test notice" })]);
    expect(received[1]).toEqual(["b", expect.objectContaining({ channel: "notices", id: notice.id, title: "Test notice" })]);

    unsubA();
    unsubB();
  }, 45000);

  it("does not cross-talk between channels", async () => {
    const db = await getDb();
    const [poll] = await db.insert(civicPolls).values({
      slug: `realtime-feed-test-poll-${Date.now()}`,
      title: "Test poll",
      organizationName: "Test Ministry",
      organizationType: "ministry",
      isIssuerVerified: true,
      whyItMatters: "Regression coverage.",
      essentialBackground: "Inserted directly for test verification.",
      estimatedTimeSeconds: 10,
      category: "Testing",
      jurisdiction: "national",
      pollType: "yes_no",
      question: "Does cross-channel isolation hold?",
    } as any).returning();

    const noticesReceived: unknown[] = [];
    const pollsReceived: unknown[] = [];
    const unsubNotices = subscribeRealtimeFeed("notices", (event) => noticesReceived.push(event));
    const unsubPolls = subscribeRealtimeFeed("polls", (event) => pollsReceived.push(event));

    await dispatchRealtimeFeedEvent("polls", { id: poll.id, title: poll.title, createdAt: new Date() });

    expect(pollsReceived).toHaveLength(1);
    expect(noticesReceived).toHaveLength(0);

    unsubNotices();
    unsubPolls();
  }, 45000);

  it("removes the listener set once the last subscriber unsubscribes", () => {
    const unsub = subscribeRealtimeFeed("pulses", () => undefined);
    expect(getRealtimeFeedListenerCount("pulses")).toBe(1);
    unsub();
    expect(getRealtimeFeedListenerCount("pulses")).toBe(0);
  });

  it("does nothing when dispatching an id that doesn't resolve to a real row", async () => {
    await expect(
      dispatchRealtimeFeedEvent("pulses", { id: 999999999, title: "No such row", createdAt: new Date() }),
    ).resolves.not.toThrow();
  });

  it("isolates a listener that throws, so one bad consumer cannot block the rest", async () => {
    const db = await getDb();
    const [consultation] = await db.insert(consultations).values({
      creatorId: 1,
      title: "Still delivered",
      slug: `realtime-feed-test-pulse-${Date.now()}`,
      mode: "community_pulse",
      status: "open",
    } as any).returning();

    const received: unknown[] = [];
    const unsubBad = subscribeRealtimeFeed("pulses", () => {
      throw new Error("boom");
    });
    const unsubGood = subscribeRealtimeFeed("pulses", (event) => received.push(event));

    await expect(
      dispatchRealtimeFeedEvent("pulses", { id: consultation.id, title: consultation.title, createdAt: new Date() }),
    ).resolves.not.toThrow();
    expect(received).toHaveLength(1);

    unsubBad();
    unsubGood();
  }, 45000);
});
