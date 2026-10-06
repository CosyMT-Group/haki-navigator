import { describe, expect, it, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { normalizeSql, recordDbQuery, recordProcedure, resetMetrics, snapshot, instrumentPool } from "./_core/metrics";

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makeAdminContext(): TrpcContext {
  return {
    user: { id: 77_001, openId: "metrics-test-admin", name: "Metrics Admin", role: "admin" } as any,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

/**
 * Covers the observability layer landed for HAKI_SCALE_ARCHITECTURE.md §9.
 * The point of these tests is that metrics reflect REAL traffic through the
 * real tRPC middleware and a real pg-shaped pool -- not that the module's
 * functions can be called directly.
 */
describe("metrics registry", () => {
  beforeEach(() => resetMetrics());

  it("records latency and computes approximate percentiles", () => {
    for (const ms of [5, 10, 10, 20, 40, 1200]) recordProcedure("test.proc", ms, true);
    const snap = snapshot();
    const proc = snap.api.procedures.find((p) => p.path === "test.proc");

    expect(proc).toBeTruthy();
    expect(proc!.count).toBe(6);
    expect(snap.api.totalRequests).toBe(6);
    // Bucket-interpolated, so assert a sane range rather than an exact value --
    // pretending these are exact would be the dishonest thing to test for.
    expect(proc!.p50Approx).toBeGreaterThan(0);
    expect(proc!.p50Approx).toBeLessThan(100);
    expect(proc!.p99Approx).toBeGreaterThanOrEqual(proc!.p50Approx!);
    expect(proc!.maxMs).toBe(1200);
  });

  it("never reports a percentile above the observed maximum", () => {
    // Regression guard for a real bug caught during live verification
    // against the production database: bucket interpolation reported
    // p95Approx=850ms while max was 534ms, because interpolation can run
    // toward a bucket's upper boundary even with no observation near it.
    // A percentile mathematically cannot exceed the maximum observation.
    for (const ms of [190, 200, 210, 240, 250, 534]) recordDbQuery("SELECT 1", ms, true);
    const db = snapshot().database;

    expect(db.p50Approx).toBeLessThanOrEqual(db.maxMs);
    expect(db.p95Approx).toBeLessThanOrEqual(db.maxMs);
    expect(db.p99Approx).toBeLessThanOrEqual(db.maxMs);
    expect(db.maxMs).toBe(534);
  });

  it("keeps percentiles within bounds even when every value lands in the overflow bucket", () => {
    for (const ms of [15000, 16000, 17000]) recordProcedure("test.veryslow", ms, true);
    const proc = snapshot().api.procedures.find((p) => p.path === "test.veryslow")!;
    expect(proc.p99Approx).toBeLessThanOrEqual(proc.maxMs);
    expect(proc.p50Approx).toBeGreaterThan(0);
  });

  it("tracks error counts and codes separately from successes", () => {
    recordProcedure("test.failing", 5, true);
    recordProcedure("test.failing", 5, false, "UNAUTHORIZED");
    recordProcedure("test.failing", 5, false, "UNAUTHORIZED");
    recordProcedure("test.failing", 5, false, "INTERNAL_SERVER_ERROR");

    const proc = snapshot().api.procedures.find((p) => p.path === "test.failing")!;
    expect(proc.count).toBe(4);
    expect(proc.errors).toBe(3);
    expect(proc.errorsByCode.UNAUTHORIZED).toBe(2);
    expect(proc.errorsByCode.INTERNAL_SERVER_ERROR).toBe(1);
    expect(proc.errorRate).toBeCloseTo(0.75, 4);
  });

  it("captures slow queries above the threshold but ignores fast ones", () => {
    recordDbQuery("SELECT 1", 5, true);
    recordDbQuery("SELECT pg_sleep(1)", 950, true);

    const db = snapshot().database;
    expect(db.totalQueries).toBe(2);
    expect(db.slowestQueries).toHaveLength(1);
    expect(db.slowestQueries[0].sql).toContain("pg_sleep");
    expect(db.slowestQueries[0].durationMs).toBe(950);
  });

  it("never records query parameter values, only normalized SQL text", () => {
    // Security property: pg keeps values in a separate array this module is
    // never handed. normalizeSql must also not be a place secrets could be
    // reconstructed from -- it only ever sees the statement text.
    const normalized = normalizeSql("SELECT   *\n  FROM users\n WHERE email = $1");
    expect(normalized).toBe("SELECT * FROM users WHERE email = $1");
    expect(normalized).not.toContain("@");
  });

  it("bounds slow-query memory to a fixed top-N instead of growing forever", () => {
    for (let i = 0; i < 200; i++) recordDbQuery(`SELECT ${i}`, 300 + i, true);
    const slowest = snapshot().database.slowestQueries;
    expect(slowest.length).toBeLessThanOrEqual(20);
    // It must retain the genuinely slowest, not simply the first 20 seen.
    expect(slowest[0].durationMs).toBe(499);
  });

  it("instrumentPool times real promise-form queries and rethrows failures unchanged", async () => {
    const fakePool = {
      query: (sql: string) => (sql.includes("BOOM") ? Promise.reject(new Error("boom")) : Promise.resolve({ rows: [{ ok: 1 }] })),
    };
    const instrumented = instrumentPool(fakePool);

    const good = await instrumented.query("SELECT 1");
    expect(good).toEqual({ rows: [{ ok: 1 }] });
    await expect(instrumented.query("SELECT BOOM")).rejects.toThrow("boom");

    const db = snapshot().database;
    expect(db.totalQueries).toBe(2);
    expect(db.totalErrors).toBe(1);
  });

  it("is idempotent, so a pool is never double-wrapped (which would double-count)", async () => {
    const fakePool = { query: () => Promise.resolve({ rows: [] }) };
    const once = instrumentPool(fakePool);
    const twice = instrumentPool(once);
    await twice.query("SELECT 1");
    expect(snapshot().database.totalQueries).toBe(1);
  });
});

describe("metrics via real tRPC traffic", () => {
  beforeEach(() => resetMetrics());

  it("records a real procedure call made through the actual router middleware", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await caller.organizations.getTaxonomyTree();

    const snap = snapshot();
    expect(snap.api.totalRequests).toBeGreaterThanOrEqual(1);
    const proc = snap.api.procedures.find((p) => p.path === "organizations.getTaxonomyTree");
    expect(proc).toBeTruthy();
    expect(proc!.count).toBeGreaterThanOrEqual(1);
  }, 45000);

  it("records a real failed call with its TRPC error code", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    // Unauthenticated call to an admin procedure: a real rejection flowing
    // through the real middleware chain.
    await expect(caller.admin.getPerformanceMetrics()).rejects.toBeTruthy();

    const proc = snapshot().api.procedures.find((p) => p.path === "admin.getPerformanceMetrics")!;
    expect(proc.errors).toBeGreaterThanOrEqual(1);
    expect(Object.keys(proc.errorsByCode).length).toBeGreaterThanOrEqual(1);
  }, 45000);

  it("exposes the snapshot to admins and denies it to everyone else", async () => {
    await expect(
      appRouter.createCaller(makePublicContext()).admin.getPerformanceMetrics(),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    const result = await appRouter.createCaller(makeAdminContext()).admin.getPerformanceMetrics();
    expect(result.api).toBeTruthy();
    expect(result.database).toBeTruthy();
    // The approximation caveat must travel with the data, not live only in
    // source comments where an operator reading the endpoint would miss it.
    expect(result.note).toMatch(/approximation/i);
  }, 45000);
});
