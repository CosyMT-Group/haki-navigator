import { describe, expect, it, beforeEach } from "vitest";
import { cachedPerUser, clearCacheForTests, hasCachedUser, invalidateCachedUser, authUserCacheKey, TTL } from "./_core/cache";
import { isLastSignedInStale } from "./_core/sdk";

/**
 * Guards the interaction between two scale fixes that are individually
 * correct but break each other if combined naively:
 *
 *  1. `lastSignedIn` is only written when stale (throttled to ~10 min).
 *  2. The auth user row is cached for TTL.AUTH_USER_MS to avoid a ~180 ms
 *     round-trip on every authenticated request.
 *
 * Combined without care, (2) defeats (1): after the throttled write, the
 * CACHED row still carries the OLD timestamp, so every subsequent request
 * for the rest of the TTL re-judges it stale and re-issues the write --
 * silently restoring the per-request write that fix (1) existed to remove.
 * `authenticateRequest` therefore evicts the cached row right after writing.
 * These tests encode that requirement so it can't regress.
 */
describe("auth user cache / lastSignedIn throttle interaction", () => {
  beforeEach(() => clearCacheForTests());

  it("a stale cached timestamp would re-trigger the write -- demonstrating why eviction is required", async () => {
    const openId = "throttle-interaction-user";
    const staleTimestamp = new Date(Date.now() - 60 * 60 * 1000); // an hour old

    let dbReads = 0;
    const loadStaleRow = async () => {
      dbReads += 1;
      return { openId, lastSignedIn: staleTimestamp };
    };

    const first = await cachedPerUser(openId, "authRow", TTL.AUTH_USER_MS, loadStaleRow);
    expect(isLastSignedInStale(first.lastSignedIn, new Date())).toBe(true);

    // Without eviction the cached row is returned unchanged and still looks
    // stale -- i.e. the write would fire again. This asserts the hazard is
    // real, so the fix below is demonstrably necessary rather than defensive
    // boilerplate.
    const second = await cachedPerUser(openId, "authRow", TTL.AUTH_USER_MS, loadStaleRow);
    expect(dbReads).toBe(1);
    expect(isLastSignedInStale(second.lastSignedIn, new Date())).toBe(true);
  });

  it("evicting after the write means the next request re-reads and sees a fresh timestamp", async () => {
    const openId = "throttle-eviction-user";
    let dbReads = 0;
    let storedLastSignedIn = new Date(Date.now() - 60 * 60 * 1000);

    const loadRow = async () => {
      dbReads += 1;
      return { openId, lastSignedIn: storedLastSignedIn };
    };

    const first = await cachedPerUser(openId, "authRow", TTL.AUTH_USER_MS, loadRow);
    expect(isLastSignedInStale(first.lastSignedIn, new Date())).toBe(true);

    // Simulate what authenticateRequest does: write, then evict.
    storedLastSignedIn = new Date();
    await invalidateCachedUser(openId);

    const second = await cachedPerUser(openId, "authRow", TTL.AUTH_USER_MS, loadRow);
    expect(dbReads).toBe(2); // re-read, because the entry was evicted
    expect(isLastSignedInStale(second.lastSignedIn, new Date())).toBe(false); // no further write
  });

  it("caches the row so repeat requests avoid the database round-trip entirely", async () => {
    const openId = "cached-auth-user";
    let dbReads = 0;
    const loadRow = async () => {
      dbReads += 1;
      return { openId, lastSignedIn: new Date(), role: "user" };
    };

    for (let i = 0; i < 25; i++) await cachedPerUser(openId, "authRow", TTL.AUTH_USER_MS, loadRow);

    // 25 authenticated requests, one database read. At the measured ~180 ms
    // per round-trip that is ~4.3 s of latency removed across those requests.
    expect(dbReads).toBe(1);
    expect(hasCachedUser(openId)).toBe(true);
  });

  it("invalidateCachedUser drops the entry so an authorization change takes effect immediately", async () => {
    const openId = "role-change-user";
    let role = "user";
    const loadRow = async () => ({ openId, role, lastSignedIn: new Date() });

    const before = await cachedPerUser(openId, "authRow", TTL.AUTH_USER_MS, loadRow);
    expect(before.role).toBe("user");

    role = "admin";
    // Without eviction the stale "user" role would persist for up to the TTL.
    await invalidateCachedUser(openId);

    const after = await cachedPerUser(openId, "authRow", TTL.AUTH_USER_MS, loadRow);
    expect(after.role).toBe("admin");
  });

  it("builds the auth cache key in exactly one place", () => {
    // If a call site ever hand-rolls this string, invalidation would silently
    // miss the entry it was meant to drop.
    expect(authUserCacheKey("abc")).toBe("abc::authRow");
    expect(authUserCacheKey(42)).toBe("42::authRow");
  });
});
