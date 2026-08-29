import { describe, expect, it } from "vitest";
import { subscribeRealtimeFeed, dispatchRealtimeFeedEvent, getRealtimeFeedListenerCount } from "./_core/realtimeFeed";

describe("realtimeFeed", () => {
  it("fans out an event to every listener on the same channel", () => {
    const received: unknown[] = [];
    const unsubA = subscribeRealtimeFeed("notices", (event) => received.push(["a", event]));
    const unsubB = subscribeRealtimeFeed("notices", (event) => received.push(["b", event]));

    dispatchRealtimeFeedEvent("notices", { id: 1, title: "Test notice", createdAt: new Date() });

    expect(received).toHaveLength(2);
    expect(received[0]).toEqual(["a", expect.objectContaining({ channel: "notices", id: 1, title: "Test notice" })]);
    expect(received[1]).toEqual(["b", expect.objectContaining({ channel: "notices", id: 1, title: "Test notice" })]);

    unsubA();
    unsubB();
  });

  it("does not cross-talk between channels", () => {
    const noticesReceived: unknown[] = [];
    const pollsReceived: unknown[] = [];
    const unsubNotices = subscribeRealtimeFeed("notices", (event) => noticesReceived.push(event));
    const unsubPolls = subscribeRealtimeFeed("polls", (event) => pollsReceived.push(event));

    dispatchRealtimeFeedEvent("polls", { id: "poll-1", title: "Test poll", createdAt: new Date() });

    expect(pollsReceived).toHaveLength(1);
    expect(noticesReceived).toHaveLength(0);

    unsubNotices();
    unsubPolls();
  });

  it("removes the listener set once the last subscriber unsubscribes", () => {
    const unsub = subscribeRealtimeFeed("pulses", () => undefined);
    expect(getRealtimeFeedListenerCount("pulses")).toBe(1);
    unsub();
    expect(getRealtimeFeedListenerCount("pulses")).toBe(0);
  });

  it("does nothing when dispatching to a channel with no listeners", () => {
    expect(() =>
      dispatchRealtimeFeedEvent("pulses", { id: 1, title: "No listeners", createdAt: new Date() })
    ).not.toThrow();
  });

  it("isolates a listener that throws, so one bad consumer cannot block the rest", () => {
    const received: unknown[] = [];
    const unsubBad = subscribeRealtimeFeed("notices", () => {
      throw new Error("boom");
    });
    const unsubGood = subscribeRealtimeFeed("notices", (event) => received.push(event));

    expect(() =>
      dispatchRealtimeFeedEvent("notices", { id: 2, title: "Still delivered", createdAt: new Date() })
    ).not.toThrow();
    expect(received).toHaveLength(1);

    unsubBad();
    unsubGood();
  });
});
