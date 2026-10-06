/**
 * In-process performance metrics registry.
 *
 * Why this exists: the scale audit (HAKI_SCALE_ARCHITECTURE.md §9) found
 * HAKI had zero structured logging, metrics or tracing -- error handling was
 * bare console.error. That makes the directive's own requirements
 * (P50/P95/P99 SLOs, load-test validation, "no 'it should scale' without
 * measurements") literally impossible to satisfy: nothing could be measured,
 * so no other optimization could be validated rather than merely asserted.
 * This is deliberately the measurement substrate landed *before* the caching
 * work, so cache hit rates and latency deltas can be shown instead of
 * claimed.
 *
 * Deliberate design decisions:
 * - ZERO new dependencies. No pino/OpenTelemetry/Sentry. The directive
 *   forbids unnecessary technology additions, and a hosted APM is a cost +
 *   vendor decision that isn't mine to make unilaterally. This module is a
 *   few hundred lines of plain TypeScript that can be swapped for (or
 *   exported into) a real APM later -- `snapshot()` is already shaped like
 *   something a scrape endpoint or exporter would consume.
 * - BOUNDED MEMORY, always. A metrics layer that leaks is worse than none
 *   at a 10M-DAU target. Latency uses fixed-boundary histogram buckets
 *   (Prometheus-style) rather than retaining samples, the tracked-key map is
 *   hard-capped with overflow folded into a single "__other__" bucket, and
 *   the slow-query list is a fixed-size top-N.
 * - NO PARAMETER VALUES are ever recorded. Only normalized SQL text and
 *   procedure paths. Query parameters routinely contain personal data, and
 *   the directive is explicit that performance work must not weaken
 *   security or leak sensitive data.
 *
 * Honest limitation, stated rather than hidden: percentiles derived from
 * bucket boundaries are APPROXIMATIONS (linear interpolation within the
 * containing bucket), not exact order statistics. They are accurate enough
 * to spot regressions and compare before/after, and every value is reported
 * through fields named `*Approx` so no reader mistakes them for exact.
 */

/** Upper bounds in milliseconds. Final +Inf bucket is implicit. */
const LATENCY_BUCKETS_MS = [1, 2, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000] as const;

const MAX_TRACKED_KEYS = 500;
const OVERFLOW_KEY = "__other__";
const SLOW_QUERY_CAPACITY = 20;
const SLOW_QUERY_THRESHOLD_MS = 200;
const NORMALIZED_SQL_MAX_LENGTH = 160;

type Histogram = {
  /** counts[i] = observations <= LATENCY_BUCKETS_MS[i]; last element = overflow (+Inf). */
  counts: number[];
  count: number;
  sumMs: number;
  maxMs: number;
};

type OperationStats = {
  histogram: Histogram;
  errors: number;
  errorsByCode: Record<string, number>;
};

function emptyHistogram(): Histogram {
  return { counts: new Array(LATENCY_BUCKETS_MS.length + 1).fill(0), count: 0, sumMs: 0, maxMs: 0 };
}

function emptyStats(): OperationStats {
  return { histogram: emptyHistogram(), errors: 0, errorsByCode: {} };
}

function observe(histogram: Histogram, durationMs: number): void {
  const value = Number.isFinite(durationMs) && durationMs >= 0 ? durationMs : 0;
  let index = LATENCY_BUCKETS_MS.findIndex((bound) => value <= bound);
  if (index === -1) index = LATENCY_BUCKETS_MS.length; // +Inf bucket
  histogram.counts[index] += 1;
  histogram.count += 1;
  histogram.sumMs += value;
  if (value > histogram.maxMs) histogram.maxMs = value;
}

/**
 * Approximate percentile via linear interpolation inside the bucket that
 * contains the target rank. Returns null when there are no observations.
 * See the module header: this is intentionally approximate and every
 * consumer-facing field name says so.
 */
function percentileApprox(histogram: Histogram, quantile: number): number | null {
  if (histogram.count === 0) return null;
  const target = quantile * histogram.count;
  let cumulative = 0;
  for (let i = 0; i < histogram.counts.length; i++) {
    const bucketCount = histogram.counts[i];
    if (bucketCount === 0) continue;
    if (cumulative + bucketCount >= target) {
      const lower = i === 0 ? 0 : LATENCY_BUCKETS_MS[i - 1];
      // The overflow bucket has no upper bound; the best honest answer
      // there is the largest value actually seen.
      const upper = i >= LATENCY_BUCKETS_MS.length ? histogram.maxMs : LATENCY_BUCKETS_MS[i];
      const positionInBucket = (target - cumulative) / bucketCount;
      const interpolated = lower + (upper - lower) * positionInBucket;
      // Clamp to the largest value actually observed. Without this, a
      // percentile can interpolate up toward a bucket's upper *boundary*
      // even when nothing near it was ever recorded -- which produced a
      // real, caught-in-verification absurdity: p95 = 850ms reported while
      // max = 534ms. A percentile can never exceed the maximum observation,
      // so reporting one that does is simply wrong, however standard the
      // underlying bucket-interpolation technique is.
      return Math.round(Math.min(interpolated, histogram.maxMs));
    }
    cumulative += bucketCount;
  }
  return histogram.maxMs;
}

function resolveKey(store: Map<string, OperationStats>, key: string): string {
  if (store.has(key)) return key;
  if (store.size >= MAX_TRACKED_KEYS) return OVERFLOW_KEY;
  return key;
}

// ─── API (tRPC procedure) metrics ──────────────────────────────────────────

const procedureStats = new Map<string, OperationStats>();
let procedureTotal = 0;
let procedureErrorTotal = 0;

export function recordProcedure(path: string, durationMs: number, ok: boolean, errorCode?: string): void {
  const key = resolveKey(procedureStats, path || "unknown");
  const stats = procedureStats.get(key) ?? emptyStats();
  observe(stats.histogram, durationMs);
  if (!ok) {
    stats.errors += 1;
    const code = errorCode ?? "UNKNOWN";
    stats.errorsByCode[code] = (stats.errorsByCode[code] ?? 0) + 1;
    procedureErrorTotal += 1;
  }
  procedureStats.set(key, stats);
  procedureTotal += 1;
}

// ─── Database query metrics ────────────────────────────────────────────────

const dbHistogram = emptyHistogram();
let dbQueryTotal = 0;
let dbErrorTotal = 0;

type SlowQuery = { sql: string; durationMs: number; at: string };
/** Fixed-capacity ascending-by-duration top-N. */
const slowQueries: SlowQuery[] = [];

/**
 * Collapse whitespace and truncate. Parameters are never included -- callers
 * pass only the SQL text, and pg keeps values in a separate array that this
 * module never receives.
 */
export function normalizeSql(sql: string | undefined): string {
  if (!sql) return "unknown";
  const collapsed = sql.replace(/\s+/g, " ").trim();
  return collapsed.length > NORMALIZED_SQL_MAX_LENGTH
    ? `${collapsed.slice(0, NORMALIZED_SQL_MAX_LENGTH)}…`
    : collapsed;
}

export function recordDbQuery(sql: string | undefined, durationMs: number, ok: boolean): void {
  observe(dbHistogram, durationMs);
  dbQueryTotal += 1;
  if (!ok) dbErrorTotal += 1;

  if (durationMs >= SLOW_QUERY_THRESHOLD_MS) {
    const entry: SlowQuery = { sql: normalizeSql(sql), durationMs: Math.round(durationMs), at: new Date().toISOString() };
    if (slowQueries.length < SLOW_QUERY_CAPACITY) {
      slowQueries.push(entry);
      slowQueries.sort((a, b) => a.durationMs - b.durationMs);
    } else if (slowQueries[0] && entry.durationMs > slowQueries[0].durationMs) {
      slowQueries[0] = entry;
      slowQueries.sort((a, b) => a.durationMs - b.durationMs);
    }
  }
}

/**
 * Wrap a pg Pool so every promise-form query is timed. Deliberately
 * conservative: the callback form is passed straight through untouched, and
 * a non-promise return is handed back as-is, so this cannot change the
 * semantics of any existing call site (drizzle uses the promise form).
 * Connection-level queries obtained via `pool.connect()` are not wrapped --
 * noted honestly as a known gap rather than papered over; the pooled
 * `pool.query` path is what the overwhelming majority of app queries use.
 */
export function instrumentPool<T extends { query: (...args: any[]) => any }>(pool: T): T {
  const anyPool = pool as any;
  if (anyPool.__hakiInstrumented) return pool;
  const originalQuery = anyPool.query.bind(pool);

  anyPool.query = function instrumentedQuery(...args: any[]) {
    if (typeof args[args.length - 1] === "function") return originalQuery(...args);

    const sqlText = typeof args[0] === "string" ? args[0] : args[0]?.text;
    const start = Date.now();
    let result: any;
    try {
      result = originalQuery(...args);
    } catch (error) {
      recordDbQuery(sqlText, Date.now() - start, false);
      throw error;
    }
    if (result && typeof result.then === "function") {
      return result.then(
        (value: unknown) => {
          recordDbQuery(sqlText, Date.now() - start, true);
          return value;
        },
        (error: unknown) => {
          recordDbQuery(sqlText, Date.now() - start, false);
          throw error;
        },
      );
    }
    return result;
  };
  anyPool.__hakiInstrumented = true;
  return pool;
}

// ─── Cache metrics ─────────────────────────────────────────────────────────

export type CacheEventKind = "hit" | "miss" | "coalesced" | "eviction" | "invalidation";

const cacheTotals: Record<CacheEventKind, number> = {
  hit: 0,
  miss: 0,
  coalesced: 0,
  eviction: 0,
  invalidation: 0,
};
const cacheByNamespace = new Map<string, Record<CacheEventKind, number>>();

export function recordCacheEvent(kind: CacheEventKind, namespace?: string): void {
  cacheTotals[kind] += 1;
  if (!namespace) return;
  // Same hard cap discipline as the procedure map, without reaching for the
  // OperationStats-shaped resolveKey: namespaces are a small fixed set today,
  // but the cap keeps this bounded even if that ever stops being true.
  const key = cacheByNamespace.has(namespace) || cacheByNamespace.size < MAX_TRACKED_KEYS ? namespace : OVERFLOW_KEY;
  const bucket = cacheByNamespace.get(key) ?? { hit: 0, miss: 0, coalesced: 0, eviction: 0, invalidation: 0 };
  bucket[kind] += 1;
  cacheByNamespace.set(key, bucket);
}

function cacheSummary() {
  // "Served without a query" counts both plain hits and coalesced waiters:
  // a coalesced request also avoided issuing its own database round-trip,
  // so excluding it would understate what the cache actually prevented.
  const servedWithoutQuery = cacheTotals.hit + cacheTotals.coalesced;
  const lookups = servedWithoutQuery + cacheTotals.miss;
  return {
    ...cacheTotals,
    lookups,
    hitRate: lookups > 0 ? Number((servedWithoutQuery / lookups).toFixed(4)) : null,
    byNamespace: Object.fromEntries(
      [...cacheByNamespace.entries()].map(([ns, counts]) => {
        const served = counts.hit + counts.coalesced;
        const total = served + counts.miss;
        return [ns, { ...counts, hitRate: total > 0 ? Number((served / total).toFixed(4)) : null }];
      }),
    ),
  };
}

// ─── Snapshot ──────────────────────────────────────────────────────────────

function summarize(histogram: Histogram) {
  return {
    count: histogram.count,
    p50Approx: percentileApprox(histogram, 0.5),
    p95Approx: percentileApprox(histogram, 0.95),
    p99Approx: percentileApprox(histogram, 0.99),
    maxMs: Math.round(histogram.maxMs),
    meanMsApprox: histogram.count > 0 ? Math.round(histogram.sumMs / histogram.count) : null,
  };
}

const processStartedAt = Date.now();

export function snapshot() {
  const procedures = [...procedureStats.entries()]
    .map(([path, stats]) => ({
      path,
      ...summarize(stats.histogram),
      errors: stats.errors,
      errorsByCode: stats.errorsByCode,
      errorRate: stats.histogram.count > 0 ? Number((stats.errors / stats.histogram.count).toFixed(4)) : 0,
    }))
    // Slowest-by-P95 first: that's the ranking that actually points at the
    // next thing worth fixing.
    .sort((a, b) => (b.p95Approx ?? 0) - (a.p95Approx ?? 0));

  return {
    // Stated prominently so nobody reads these as exact order statistics.
    note: "Latency percentiles are bucket-interpolated approximations (fields suffixed 'Approx'), not exact order statistics. Counters are since process start; this is per-instance in-process state, not cluster-wide.",
    collectedAt: new Date().toISOString(),
    processUptimeSeconds: Math.round((Date.now() - processStartedAt) / 1000),
    api: {
      totalRequests: procedureTotal,
      totalErrors: procedureErrorTotal,
      errorRate: procedureTotal > 0 ? Number((procedureErrorTotal / procedureTotal).toFixed(4)) : 0,
      trackedProcedureCount: procedureStats.size,
      trackedKeyCap: MAX_TRACKED_KEYS,
      procedures,
    },
    database: {
      ...summarize(dbHistogram),
      totalQueries: dbQueryTotal,
      totalErrors: dbErrorTotal,
      errorRate: dbQueryTotal > 0 ? Number((dbErrorTotal / dbQueryTotal).toFixed(4)) : 0,
      slowQueryThresholdMs: SLOW_QUERY_THRESHOLD_MS,
      slowestQueries: [...slowQueries].sort((a, b) => b.durationMs - a.durationMs),
    },
    cache: cacheSummary(),
    process: {
      memory: (() => {
        const m = process.memoryUsage();
        return {
          rssMb: Math.round(m.rss / 1048576),
          heapUsedMb: Math.round(m.heapUsed / 1048576),
          heapTotalMb: Math.round(m.heapTotal / 1048576),
        };
      })(),
    },
    histogramBucketsMs: LATENCY_BUCKETS_MS,
  };
}

/** Test/ops hook. Not wired to any user-facing route. */
export function resetMetrics(): void {
  procedureStats.clear();
  procedureTotal = 0;
  procedureErrorTotal = 0;
  dbHistogram.counts.fill(0);
  dbHistogram.count = 0;
  dbHistogram.sumMs = 0;
  dbHistogram.maxMs = 0;
  dbQueryTotal = 0;
  dbErrorTotal = 0;
  slowQueries.length = 0;
  for (const kind of Object.keys(cacheTotals) as CacheEventKind[]) cacheTotals[kind] = 0;
  cacheByNamespace.clear();
}
