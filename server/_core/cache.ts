/**
 * In-process TTL cache with stampede protection and cross-instance
 * invalidation.
 *
 * Why in-process and not Redis: the scale directive requires proving the
 * need before adding infrastructure. The measured problem (see
 * HAKI_SCALE_ARCHITECTURE.md §0a) is that every database round-trip costs
 * ~180 ms of network latency while the queries themselves execute in
 * ~0.7 ms. An in-process cache eliminates that round-trip entirely and
 * costs nothing to operate. Redis would *add* a network hop to solve a
 * problem caused by network hops, so it is not justified by anything
 * measured so far. If cross-instance cache-miss amplification ever shows up
 * as a real problem in the metrics, this module's surface is small enough
 * to re-point at Redis without touching call sites.
 *
 * Why NOT HTTP/CDN caching for these reads: the client uses tRPC's
 * `httpBatchLink`, which batches several procedures into a single HTTP
 * request/response. One response can therefore contain both public
 * reference data and user-private data, so marking it `Cache-Control:
 * public` would push private data into shared caches -- precisely what the
 * directive forbids. Edge caching would first require splitting public and
 * private procedures onto separate links; it is deliberately not done here.
 *
 * Safety rules enforced by design:
 * - Caching is OPT-IN per call site with an explicit key and TTL. Nothing
 *   is cached implicitly.
 * - `cached()` is for data that is NOT user-specific. User-scoped data must
 *   use `cachedPerUser()`, which namespaces the key by user id so one
 *   user's data can never be served to another.
 * - Bounded entry count with oldest-first eviction; a cache that grows
 *   without limit is a memory leak, which the audit explicitly flags.
 * - Single-flight: concurrent misses for the same key await ONE underlying
 *   query instead of stampeding the database.
 * - Cross-instance invalidation rides the existing Postgres LISTEN/NOTIFY
 *   event bus (server/_core/eventBus.ts), so an invalidation on instance A
 *   evicts the matching entries on instance B. Without this, in-process
 *   caching would reintroduce the same multi-instance inconsistency the
 *   event bus was built to fix.
 */

import { recordCacheEvent } from "./metrics";

type Entry = { value: unknown; expiresAt: number };

const MAX_ENTRIES = 1000;
const store = new Map<string, Entry>();
const inFlight = new Map<string, Promise<unknown>>();

/** Namespaces exist so invalidation can target a related group of keys. */
export type CacheNamespace =
  | "taxonomy"
  | "reference"
  | "user";

function fullKey(namespace: CacheNamespace, key: string): string {
  return `${namespace}:${key}`;
}

function evictIfNeeded(): void {
  if (store.size <= MAX_ENTRIES) return;
  // Map preserves insertion order, so the first key is the oldest write.
  // Evicting a fixed slice keeps this O(1)-amortized rather than sorting.
  const overflow = store.size - MAX_ENTRIES;
  let removed = 0;
  for (const key of store.keys()) {
    store.delete(key);
    removed += 1;
    recordCacheEvent("eviction");
    if (removed >= overflow) break;
  }
}

/**
 * Cache a non-user-specific value. `loader` runs only on a miss, and
 * concurrent misses for the same key share one `loader` call.
 *
 * On loader failure nothing is cached and the error propagates to every
 * waiter -- a failed query must never be memoized as if it were a result,
 * and callers must be able to see and handle the real error.
 */
export async function cached<T>(
  namespace: CacheNamespace,
  key: string,
  ttlMs: number,
  loader: () => Promise<T>,
): Promise<T> {
  const k = fullKey(namespace, key);
  const now = Date.now();

  const hit = store.get(k);
  if (hit && hit.expiresAt > now) {
    recordCacheEvent("hit", namespace);
    return hit.value as T;
  }
  if (hit) {
    // Expired: drop it so a loader failure can't resurrect stale data.
    store.delete(k);
  }

  const existing = inFlight.get(k);
  if (existing) {
    // Stampede protection: a concurrent miss joins the in-flight load
    // rather than issuing its own query.
    recordCacheEvent("coalesced", namespace);
    return existing as Promise<T>;
  }

  recordCacheEvent("miss", namespace);
  const promise = (async () => {
    try {
      const value = await loader();
      store.set(k, { value, expiresAt: Date.now() + ttlMs });
      evictIfNeeded();
      return value;
    } finally {
      inFlight.delete(k);
    }
  })();

  inFlight.set(k, promise);
  return promise;
}

/**
 * Cache a user-scoped value. The user id is folded into the key, so
 * cross-user leakage is structurally impossible rather than relying on
 * every call site remembering to namespace correctly.
 */
export function cachedPerUser<T>(
  userKey: string | number,
  key: string,
  ttlMs: number,
  loader: () => Promise<T>,
): Promise<T> {
  return cached("user", `${userKey}::${key}`, ttlMs, loader);
}

/** True when a user's auth row is currently cached (used in tests/diagnostics). */
export function hasCachedUser(userKey: string | number): boolean {
  const entry = store.get(fullKey("user", authUserCacheKey(userKey)));
  return Boolean(entry && entry.expiresAt > Date.now());
}

/** Drop one exact key locally. */
export function invalidateKey(namespace: CacheNamespace, key: string): void {
  if (store.delete(fullKey(namespace, key))) recordCacheEvent("invalidation", namespace);
}

/** Drop every key in a namespace locally. */
export function invalidateNamespace(namespace: CacheNamespace): void {
  const prefix = `${namespace}:`;
  for (const k of [...store.keys()]) {
    if (k.startsWith(prefix)) {
      store.delete(k);
      recordCacheEvent("invalidation", namespace);
    }
  }
}

export function cacheSize(): number {
  return store.size;
}

/** Test hook. Not reachable from any route. */
export function clearCacheForTests(): void {
  store.clear();
  inFlight.clear();
}

// ─── Cross-instance invalidation over the existing event bus ───────────────

const INVALIDATION_TOPIC = "cache_invalidation";
let busSubscribed = false;

/**
 * Subscribe this process to invalidation broadcasts. Called lazily by
 * `invalidate()` and explicitly at boot, so a process that only ever reads
 * still receives evictions published by a process that writes.
 */
export async function ensureCacheInvalidationSubscription(): Promise<void> {
  if (busSubscribed) return;
  busSubscribed = true;
  try {
    const { getEventBus } = await import("./eventBus");
    const bus = await getEventBus();
    bus.subscribe(INVALIDATION_TOPIC, (event) => {
      // event.type encodes "<namespace>" or "<namespace>::<key>".
      const [namespace, key] = String(event.type).split("::");
      if (!namespace) return;
      if (key) invalidateKey(namespace as CacheNamespace, key);
      else invalidateNamespace(namespace as CacheNamespace);
    });
  } catch (error) {
    // A bus failure must not break caching -- it degrades to per-instance
    // TTL expiry, which is correct-but-slower-to-converge, not wrong.
    busSubscribed = false;
    console.warn("[Cache] Cross-instance invalidation unavailable:", (error as Error).message);
  }
}

/**
 * Invalidate locally AND broadcast to every other instance. Use this from
 * write paths whose data backs a cached read.
 *
 * Local eviction happens first and synchronously, so the instance handling
 * the write is never the one serving stale data, even if the broadcast
 * fails.
 */
export async function invalidate(namespace: CacheNamespace, key?: string): Promise<void> {
  if (key) invalidateKey(namespace, key);
  else invalidateNamespace(namespace);

  try {
    await ensureCacheInvalidationSubscription();
    const { getEventBus } = await import("./eventBus");
    const bus = await getEventBus();
    await bus.publish(INVALIDATION_TOPIC, {
      type: key ? `${namespace}::${key}` : namespace,
      id: key ?? namespace,
      at: new Date().toISOString(),
    });
  } catch (error) {
    console.warn("[Cache] Invalidation broadcast failed (local eviction still applied):", (error as Error).message);
  }
}

/** Cache key for the auth user row, in one place so no call site rebuilds it. */
export function authUserCacheKey(userKey: string | number): string {
  return `${userKey}::authRow`;
}

/**
 * Drop a user's cached auth row everywhere (local + all instances).
 *
 * Call this from any path that changes what authorization depends on --
 * role changes, deactivation, deletion -- so the change takes effect
 * immediately instead of after TTL.AUTH_USER_MS. Also called after a
 * `lastSignedIn` write, because a stale cached timestamp would otherwise
 * make the throttle in sdk.ts re-issue that write on every request until
 * the entry expired.
 */
export async function invalidateCachedUser(userKey: string | number): Promise<void> {
  await invalidate("user", authUserCacheKey(userKey));
}

/** Standard TTLs, named so call sites express intent rather than magic numbers. */
export const TTL = {
  /** Reference data that effectively only changes on deliberate admin action. */
  REFERENCE_DATA_MS: 5 * 60 * 1000,
  /** Taxonomy + derived counts: same, but counts shift as orgs are classified. */
  TAXONOMY_MS: 5 * 60 * 1000,
  /**
   * Auth user row. Deliberately short: this bounds how long a role change or
   * deactivation can take to be observed, and it is the security-sensitive
   * TTL in this module. JWT/session verification itself is NEVER cached --
   * only the user row lookup that follows it -- so a forged or expired token
   * is still rejected on every single request.
   */
  AUTH_USER_MS: 15 * 1000,
} as const;
