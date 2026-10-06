import { describe, expect, it, beforeEach } from "vitest";
import {
  cached,
  cachedPerUser,
  cacheSize,
  clearCacheForTests,
  invalidate,
  invalidateKey,
  invalidateNamespace,
  TTL,
} from "./_core/cache";
import { resetMetrics, snapshot } from "./_core/metrics";

/**
 * Covers server/_core/cache.ts, landed for HAKI_SCALE_ARCHITECTURE.md §5.
 * The properties under test are the ones that make caching safe rather than
 * merely fast: no cross-user leakage, no caching of failures, stampede
 * coalescing, bounded memory, and working invalidation.
 */
describe("TTL cache", () => {
  beforeEach(() => {
    clearCacheForTests();
    resetMetrics();
  });

  it("returns the cached value without re-running the loader", async () => {
    let calls = 0;
    const load = async () => { calls += 1; return "value"; };

    expect(await cached("reference", "k", 10_000, load)).toBe("value");
    expect(await cached("reference", "k", 10_000, load)).toBe("value");
    expect(await cached("reference", "k", 10_000, load)).toBe("value");
    expect(calls).toBe(1);
  });

  it("re-runs the loader once the TTL has expired", async () => {
    let calls = 0;
    const load = async () => { calls += 1; return calls; };

    expect(await cached("reference", "expiring", 20, load)).toBe(1);
    await new Promise((r) => setTimeout(r, 40));
    expect(await cached("reference", "expiring", 20, load)).toBe(2);
    expect(calls).toBe(2);
  });

  it("coalesces concurrent misses into ONE loader call (stampede protection)", async () => {
    let calls = 0;
    const load = async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 50));
      return "shared";
    };

    // Ten simultaneous misses for the same key: the whole point is that this
    // issues one database round-trip, not ten.
    const results = await Promise.all(Array.from({ length: 10 }, () => cached("reference", "hot", 10_000, load)));

    expect(calls).toBe(1);
    expect(results.every((r) => r === "shared")).toBe(true);
    expect(snapshot().cache.coalesced).toBe(9);
  });

  it("does NOT cache a failure, and propagates the real error to every waiter", async () => {
    let calls = 0;
    const failing = async () => { calls += 1; throw new Error("db down"); };

    await expect(cached("reference", "bad", 10_000, failing)).rejects.toThrow("db down");
    // A memoized failure would be far worse than a slow retry: it would turn
    // one transient blip into TTL-long downtime for that key.
    await expect(cached("reference", "bad", 10_000, failing)).rejects.toThrow("db down");
    expect(calls).toBe(2);
    expect(cacheSize()).toBe(0);
  });

  it("isolates per-user entries so one user can never receive another's data", async () => {
    const a = await cachedPerUser("user-a", "authRow", 10_000, async () => ({ name: "Amina" }));
    const b = await cachedPerUser("user-b", "authRow", 10_000, async () => ({ name: "Brian" }));

    expect(a).toEqual({ name: "Amina" });
    expect(b).toEqual({ name: "Brian" });
    // And re-reading each returns their own value, not the most recent write.
    expect(await cachedPerUser("user-a", "authRow", 10_000, async () => ({ name: "WRONG" }))).toEqual({ name: "Amina" });
    expect(await cachedPerUser("user-b", "authRow", 10_000, async () => ({ name: "WRONG" }))).toEqual({ name: "Brian" });
  });

  it("evicts a single key on invalidateKey and leaves siblings intact", async () => {
    await cached("reference", "keep", 10_000, async () => "keep");
    await cached("reference", "drop", 10_000, async () => "drop");

    invalidateKey("reference", "drop");

    let reloaded = false;
    await cached("reference", "drop", 10_000, async () => { reloaded = true; return "drop2"; });
    expect(reloaded).toBe(true);

    let keepReloaded = false;
    await cached("reference", "keep", 10_000, async () => { keepReloaded = true; return "x"; });
    expect(keepReloaded).toBe(false);
  });

  it("clears a whole namespace without touching other namespaces", async () => {
    await cached("taxonomy", "t1", 10_000, async () => "t1");
    await cached("reference", "r1", 10_000, async () => "r1");

    invalidateNamespace("taxonomy");

    let taxonomyReloaded = false;
    await cached("taxonomy", "t1", 10_000, async () => { taxonomyReloaded = true; return "t1"; });
    expect(taxonomyReloaded).toBe(true);

    let referenceReloaded = false;
    await cached("reference", "r1", 10_000, async () => { referenceReloaded = true; return "r1"; });
    expect(referenceReloaded).toBe(false);
  });

  it("bounds total entries instead of growing without limit", async () => {
    for (let i = 0; i < 1300; i++) {
      await cached("reference", `key-${i}`, 60_000, async () => i);
    }
    // Hard cap is 1000; a cache that ignored this would be a memory leak.
    expect(cacheSize()).toBeLessThanOrEqual(1000);
    expect(snapshot().cache.eviction).toBeGreaterThan(0);
  });

  it("records hit/miss/eviction metrics with a computed hit rate", async () => {
    const load = async () => "v";
    await cached("reference", "m", 10_000, load); // miss
    await cached("reference", "m", 10_000, load); // hit
    await cached("reference", "m", 10_000, load); // hit

    const cache = snapshot().cache;
    expect(cache.miss).toBe(1);
    expect(cache.hit).toBe(2);
    expect(cache.hitRate).toBeCloseTo(2 / 3, 2);
    expect(cache.byNamespace.reference.hitRate).toBeCloseTo(2 / 3, 2);
  });

  it("invalidate() evicts locally even when the event bus broadcast is unavailable", async () => {
    await cached("taxonomy", "local", 10_000, async () => "v");
    // In test mode the bus is the local transport; either way, local
    // eviction must be synchronous and unconditional so the instance
    // handling a write is never the one serving stale data.
    await invalidate("taxonomy", "local");

    let reloaded = false;
    await cached("taxonomy", "local", 10_000, async () => { reloaded = true; return "v2"; });
    expect(reloaded).toBe(true);
  });

  it("exposes sane auth TTL bounds (short enough to bound a stale role)", () => {
    // Guards against someone casually raising this: it is the window during
    // which a role change or deactivation can go unobserved.
    expect(TTL.AUTH_USER_MS).toBeLessThanOrEqual(30_000);
    expect(TTL.AUTH_USER_MS).toBeGreaterThan(0);
  });
});
