import { describe, expect, it } from "vitest";
import { isLastSignedInStale, LAST_SIGNED_IN_THROTTLE_MS } from "./_core/sdk";

/**
 * Scale-directive fix: server/_core/sdk.ts's authenticateRequest used to
 * write `lastSignedIn` to the database on *every single* authenticated
 * request -- confirmed independently by two audit passes as the single
 * highest-leverage fix in HAKI_SCALE_ARCHITECTURE.md (unbounded write
 * amplification on the users table at a 10M-DAU target). The fix throttles
 * that write to once per LAST_SIGNED_IN_THROTTLE_MS; this covers the pure
 * staleness decision directly, since mocking the full cookie/JWT/session
 * flow just to exercise this one comparison would test the auth plumbing,
 * not the fix.
 */
describe("isLastSignedInStale", () => {
  const now = new Date("2026-10-04T12:00:00.000Z");

  it("treats a never-signed-in user as stale (first write must still happen)", () => {
    expect(isLastSignedInStale(null, now)).toBe(true);
    expect(isLastSignedInStale(undefined, now)).toBe(true);
  });

  it("is not stale immediately after signing in", () => {
    expect(isLastSignedInStale(now, now)).toBe(false);
  });

  it("is not stale for a timestamp just under the throttle window", () => {
    const justUnder = new Date(now.getTime() - (LAST_SIGNED_IN_THROTTLE_MS - 1000));
    expect(isLastSignedInStale(justUnder, now)).toBe(false);
  });

  it("is stale once the throttle window has elapsed", () => {
    const justOver = new Date(now.getTime() - (LAST_SIGNED_IN_THROTTLE_MS + 1000));
    expect(isLastSignedInStale(justOver, now)).toBe(true);
  });

  it("accepts a string timestamp the same as a Date (DB rows deserialize either way)", () => {
    const recentString = new Date(now.getTime() - 1000).toISOString();
    expect(isLastSignedInStale(recentString, now)).toBe(false);
  });
});
