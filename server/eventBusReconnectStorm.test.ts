import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { PgNotifyBusTransport } from "./_core/eventBus";

/**
 * Regression test for a real production incident, not a hypothetical: the
 * dev server crashed with "JavaScript heap out of memory" after a sustained
 * network outage to the database. Root cause, found by reading the actual
 * reconnect path rather than guessing: `scheduleReconnect()` could be
 * triggered from THREE independent places for one disconnect -- the failed
 * client's own "error" handler, its "end" handler, and the outer `.catch()`
 * around `connect()` (node-postgres commonly fires both "error" and "end"
 * for a single failure, on top of rejecting the connect() promise). With no
 * guard, each of those calls scheduled its own retry, so a sustained outage
 * didn't back off linearly as the exponential-delay logic intended --
 * concurrent reconnect attempts could multiply every cycle instead of
 * staying at one, accumulating enough abandoned Client objects and pending
 * timers over several hours to exhaust the heap.
 *
 * These tests exercise `scheduleReconnect()` directly (private, accessed via
 * `as any` -- `PgNotifyBusTransport` is exported from eventBus.ts solely for
 * this file) with `connect()` mocked out, so no real network/database
 * connection is involved.
 */
describe("PgNotifyBusTransport reconnect-storm guard", () => {
  let transport: any;

  beforeEach(() => {
    vi.useFakeTimers();
    transport = new PgNotifyBusTransport("postgresql://unused:5432/unused", "explicit");
    transport.connect = vi.fn().mockRejectedValue(new Error("simulated connection failure"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("schedules exactly one reconnect even when triggered 3 times for the same disconnect", () => {
    // Simulates the real failure mode: error handler, end handler, and the
    // outer catch all firing for one disconnect.
    transport.scheduleReconnect();
    transport.scheduleReconnect();
    transport.scheduleReconnect();

    expect(transport.reconnectCount).toBe(1);
    expect(vi.getTimerCount()).toBe(1);
  });

  it("does not compound across repeated failures -- reconnectCount grows linearly, not exponentially", async () => {
    // Each cycle: the scheduled attempt fires, connect() rejects, and the
    // real class code's own .catch() calls scheduleReconnect() again --
    // exactly the retry-after-failure path, exercised for real (not
    // simulated) via the mocked connect().
    for (let cycle = 1; cycle <= 4; cycle++) {
      // Within a real outage, "error" + "end" + the outer catch could all
      // fire again for this cycle's failure too -- assert the guard still
      // holds every time, not just once at the start.
      transport.scheduleReconnect();
      transport.scheduleReconnect();
      transport.scheduleReconnect();

      expect(transport.reconnectCount).toBe(cycle);
      expect(vi.getTimerCount()).toBe(1);

      await vi.runOnlyPendingTimersAsync();
    }

    // Exactly 4 real attempts were made -- not 12 (3 triggers x 4 cycles)
    // and not 2^4-order growth.
    expect(transport.connect).toHaveBeenCalledTimes(4);
  });

  it("allows a new reconnect to be scheduled once the previous attempt has actually run", async () => {
    transport.scheduleReconnect();
    expect(vi.getTimerCount()).toBe(1);

    await vi.runOnlyPendingTimersAsync();
    // The scheduled attempt ran, connect() rejected, and its own .catch()
    // already scheduled the next retry -- calling scheduleReconnect() again
    // here must be a no-op (still only the one timer from the .catch(),
    // not a second one stacked on top).
    transport.scheduleReconnect();
    expect(vi.getTimerCount()).toBe(1);
    expect(transport.reconnectCount).toBe(2);
  });

  it("never schedules once stopped", () => {
    transport.stopped = true;
    transport.scheduleReconnect();
    expect(vi.getTimerCount()).toBe(0);
    expect(transport.reconnectCount).toBe(0);
  });

  it("applies exponential backoff with a cap, not a fixed or unbounded delay", async () => {
    const delays: number[] = [];
    const originalSetTimeout = global.setTimeout;
    vi.stubGlobal("setTimeout", ((fn: () => void, ms?: number) => {
      delays.push(ms ?? 0);
      return originalSetTimeout(fn, ms);
    }) as any);

    for (let i = 0; i < 6; i++) {
      transport.scheduleReconnect();
      await vi.runOnlyPendingTimersAsync();
    }

    // 1000, 2000, 4000, 8000, 16000, 30000 (capped at maxReconnectDelayMs)
    expect(delays[0]).toBe(1000);
    expect(delays[1]).toBe(2000);
    expect(delays[4]).toBe(16000);
    expect(delays[5]).toBe(30000);
    vi.unstubAllGlobals();
  });
});
