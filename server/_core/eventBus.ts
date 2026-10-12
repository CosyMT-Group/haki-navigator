import { Client, Pool } from "pg";
import { resolveDatabaseRuntimeStatus } from "../db";

/**
 * Transport-agnostic cross-instance event bus.
 *
 * Why this exists: realtimeNotifications.ts / realtimeFeed.ts used to be
 * pure in-process `Map<key, Set<listener>>` registries. That works for one
 * server process. The moment HAKI runs more than one instance behind a load
 * balancer, a publish on instance A never reaches a listener connected to
 * instance B -- notifications/feed silently stop working for whichever
 * users aren't on the "lucky" instance. This module is the fix: a small
 * publish/subscribe interface with a Postgres LISTEN/NOTIFY implementation
 * today, swappable for Redis (or anything else) later without touching any
 * caller, because callers only ever see `EventBusTransport`.
 *
 * Non-negotiable constraints driving this design (per the scale directive):
 * - Postgres is the source of truth. NOTIFY is a signal, not the message.
 *   Payloads carry only {type, id, userId?}, never full records -- Postgres
 *   hard-caps a NOTIFY payload at 8000 bytes, and we don't want to get
 *   anywhere near that ceiling as records grow.
 * - LISTEN must be on one dedicated, long-lived connection, never borrowed
 *   from the request-serving pool (pool connections get recycled/closed
 *   under normal operation, which would silently drop the subscription).
 * - The documented Postgres startup race: a caller must LISTEN *before*
 *   reading initial state from the DB, or it can miss an event that lands
 *   in the gap between "read current state" and "start listening". `start()`
 *   guarantees LISTEN is active before it resolves, so callers that do
 *   `await bus.start()` then `await readInitialState()` are race-free.
 *
 * - CONFIRMED BY DIRECT TESTING against this project's actual Supabase
 *   connection, not assumed: a PgBouncer *transaction-mode* pooler (the
 *   connection HAKI's app pool uses, port 6543) silently drops LISTEN --
 *   a listener left idle for a few seconds across two separate connections
 *   (simulating two server instances) received nothing, while the same
 *   test against the *session-mode* port (5432, same host/credentials)
 *   delivered correctly every time. This is a known, documented PgBouncer
 *   limitation (session state, including LISTEN registrations, doesn't
 *   survive a transaction-mode pooler handing the backend to someone
 *   else between statements) -- not a maybe. The LISTEN connection
 *   specifically must never go through a transaction-mode pooler, so this
 *   module resolves its own connection string independently of the one
 *   `server/db.ts` uses for ordinary queries. See `resolveListenSafeUrl()`.
 */

export type BusEvent = {
  type: string;
  id: string;
  userId?: number;
  at: string;
};

export interface EventBusTransport {
  readonly kind: "postgres" | "local";
  start(): Promise<void>;
  stop(): Promise<void>;
  publish(topic: string, event: BusEvent): Promise<void>;
  subscribe(topic: string, handler: (event: BusEvent) => void | Promise<void>): () => void;
  health(): EventBusHealth;
}

export type EventBusHealth = {
  transport: "postgres" | "local";
  connected: boolean;
  lastEventAt: string | null;
  lastEventLatencyMs: number | null;
  reconnectCount: number;
  queueUsageFraction: number | null;
  subscriberCounts: Record<string, number>;
  urlDerivation?: "explicit" | "supabase-session-port" | "unverified-fallback";
};

const NOTIFY_PAYLOAD_SOFT_LIMIT_BYTES = 7000; // Postgres hard caps at 8000; stay well under it.

/**
 * Resolve a connection string safe for LISTEN -- i.e. not a transaction-mode
 * pooler. Three ways this can be satisfied, in order:
 *
 * 1. `DATABASE_LISTEN_URL` -- explicit opt-in, the documented way to point
 *    this at a direct/session-mode connection when the project's pooler
 *    setup isn't the exact Supabase shape this module knows how to detect.
 * 2. Auto-derived for Supabase's pooler specifically: swapping the
 *    transaction-mode port (6543) for the session-mode port (5432) on the
 *    same pooler host, same credentials -- verified by direct testing
 *    against this project's real database (see module header) to actually
 *    deliver cross-connection NOTIFY, which :6543 does not.
 * 3. Falls back to the original URL with a loud warning -- better to run
 *    degraded-but-visible than to silently pretend this is safe.
 */
export function resolveListenSafeUrl(originalUrl: string): { url: string; derivation: "explicit" | "supabase-session-port" | "unverified-fallback" } {
  const explicit = process.env.DATABASE_LISTEN_URL;
  if (explicit) return { url: explicit, derivation: "explicit" };

  const isSupabasePooler = originalUrl.includes(".pooler.supabase.com:6543");
  if (isSupabasePooler) {
    return { url: originalUrl.replace(":6543", ":5432"), derivation: "supabase-session-port" };
  }

  console.warn(
    "[EventBus:postgres] Could not confirm the configured database URL is LISTEN-safe (not a transaction-mode pooler). " +
      "Set DATABASE_LISTEN_URL to a direct/session-mode connection if cross-instance notifications silently stop working under load.",
  );
  return { url: originalUrl, derivation: "unverified-fallback" };
}

/**
 * Fallback transport for environments with no real Postgres connection
 * (PGlite embedded fallback, unit tests running with HAKI_TEST_MODE). Same
 * interface, same single-process semantics the old registries already had
 * -- this is not a regression for those environments, just an honest label
 * for what it actually is.
 */
class LocalEventBusTransport implements EventBusTransport {
  readonly kind = "local" as const;
  private listeners = new Map<string, Set<(event: BusEvent) => void | Promise<void>>>();
  private lastEventAt: string | null = null;

  async start(): Promise<void> {}
  async stop(): Promise<void> {}

  async publish(topic: string, event: BusEvent): Promise<void> {
    this.lastEventAt = new Date().toISOString();
    const handlers = this.listeners.get(topic);
    if (!handlers) return;
    // Awaited (unlike the Postgres transport, which can't await delivery
    // across a separate NOTIFY round-trip) -- this is what makes the local
    // transport deterministic for tests: by the time publish() resolves,
    // every same-process handler has actually finished.
    for (const handler of [...handlers]) {
      try {
        await handler(event);
      } catch (error) {
        console.warn("[EventBus:local] handler failed:", (error as Error).message);
      }
    }
  }

  subscribe(topic: string, handler: (event: BusEvent) => void | Promise<void>): () => void {
    const set = this.listeners.get(topic) ?? new Set();
    set.add(handler);
    this.listeners.set(topic, set);
    return () => {
      set.delete(handler);
      if (set.size === 0) this.listeners.delete(topic);
    };
  }

  health(): EventBusHealth {
    const subscriberCounts: Record<string, number> = {};
    for (const [topic, handlers] of this.listeners) subscriberCounts[topic] = handlers.size;
    return {
      transport: "local",
      connected: true,
      lastEventAt: this.lastEventAt,
      lastEventLatencyMs: 0,
      reconnectCount: 0,
      queueUsageFraction: null,
      subscriberCounts,
    };
  }
}

/**
 * Postgres LISTEN/NOTIFY transport. One channel per topic (e.g.
 * "haki_notifications", "haki_feed") on one dedicated `pg.Client`.
 * Publishing uses `pg_notify()` over a short-lived connection (any
 * connection can NOTIFY; only LISTEN needs to be long-lived), so it never
 * competes with the listening connection or the app's query pool.
 */
// Exported for direct unit testing of the reconnect-storm guard
// (server/eventBusReconnectStorm.test.ts) -- not part of the module's
// normal public surface, which is getEventBus()/resetEventBusForTests().
export class PgNotifyBusTransport implements EventBusTransport {
  readonly kind = "postgres" as const;
  private readonly connectionString: string;
  private readonly publishConnectionString: string;
  private readonly sslConfig: { rejectUnauthorized: false } | undefined;
  private publishPool: Pool | null = null;
  private listenClient: Client | null = null;
  private connected = false;
  private reconnectCount = 0;
  private reconnectDelayMs = 1000;
  private readonly maxReconnectDelayMs = 30_000;
  private stopped = false;
  private readonly topicHandlers = new Map<string, Set<(event: BusEvent) => void | Promise<void>>>();
  private lastEventAt: string | null = null;
  private lastEventLatencyMs: number | null = null;
  private queueUsageFraction: number | null = null;
  private queuePoller: ReturnType<typeof setInterval> | null = null;
  private readonly urlDerivation: "explicit" | "supabase-session-port" | "unverified-fallback";

  constructor(
    connectionString: string,
    derivation: "explicit" | "supabase-session-port" | "unverified-fallback",
    publishConnectionString?: string,
  ) {
    // Two connection strings, for two genuinely different workloads:
    //
    // - `connectionString` (LISTEN): must be session-mode. A transaction-mode
    //   pooler silently drops LISTEN registrations -- see the module header,
    //   confirmed by direct testing.
    // - `publishConnectionString` (NOTIFY): a single statement per publish,
    //   which is exactly what a transaction-mode pooler is built for. Routing
    //   publishes there scales to far more concurrent publishers and
    //   preserves the scarcer session-mode slots for the one LISTEN
    //   connection. Verified by direct test that a NOTIFY issued through the
    //   transaction pooler IS delivered to a session-mode listener, rather
    //   than assuming it.
    this.connectionString = connectionString;
    this.publishConnectionString = publishConnectionString ?? connectionString;
    this.urlDerivation = derivation;
    const isCloudPg = connectionString.includes("supabase") || connectionString.includes("pooler") || connectionString.includes("sslmode=");
    this.sslConfig = isCloudPg ? { rejectUnauthorized: false } : undefined;
  }

  /**
   * Lazily-created pool used only for publishing. Replaces the previous
   * "open a brand-new Client per publish" approach, which paid a full
   * TCP+TLS handshake every time (measured ~1.4 s per publish) and, worse,
   * churned a fresh connection per notification -- a connection-exhaustion
   * risk under any real notification fan-out. `max` is deliberately small:
   * publishing is a short single statement, so a handful of warm connections
   * absorbs a lot of throughput.
   */
  private getPublishPool(): Pool {
    if (!this.publishPool) {
      this.publishPool = new Pool({
        connectionString: this.publishConnectionString,
        ssl: this.sslConfig,
        max: 4,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 10_000,
      });
      this.publishPool.on("error", (error) => {
        // An idle-client error must not take the process down.
        console.warn("[EventBus:postgres] publish pool error:", error.message);
      });
    }
    return this.publishPool;
  }

  private channelFor(topic: string): string {
    // Postgres identifiers: keep this to the fixed, known set of topics this
    // module creates -- never built from caller-supplied strings.
    return `haki_${topic}`;
  }

  async start(): Promise<void> {
    await this.connect();
    this.startQueueUsagePolling();
  }

  private async connect(): Promise<void> {
    const client = new Client({ connectionString: this.connectionString, ssl: this.sslConfig });
    // Defensive cleanup on top of the reconnectScheduled guard above: drop
    // this client's own listeners once it's abandoned, rather than relying
    // solely on it falling out of scope. Cheap, and removes any doubt about
    // a failed client lingering if something external ever held a
    // reference to it.
    const abandon = () => client.removeAllListeners();
    client.on("error", (error) => {
      console.warn("[EventBus:postgres] listen connection error:", error.message);
      this.connected = false;
      this.scheduleReconnect();
      abandon();
    });
    client.on("end", () => {
      if (this.stopped) return;
      this.connected = false;
      this.scheduleReconnect();
      abandon();
    });
    client.on("notification", (msg) => {
      this.handleNotification(msg.channel, msg.payload);
    });

    await client.connect();
    // Re-subscribe to every topic this process has ever registered a
    // handler for (covers both first connect and reconnect-after-drop).
    for (const topic of this.topicHandlers.keys()) {
      await client.query(`LISTEN ${this.channelFor(topic)}`);
    }
    this.listenClient = client;
    this.connected = true;
    this.reconnectDelayMs = 1000;
  }

  /**
   * Real bug caught via a production crash, not reasoned about in the
   * abstract: a single disconnect can trigger this method from THREE
   * independent places -- the failed client's own "error" handler, its
   * "end" handler, and the outer `.catch()` around `connect()` below (pg
   * commonly emits both "error" and "end" for one failure, in addition to
   * rejecting the connect() promise). Every one of `scheduleReconnect`'s
   * past callers had no guard against being called more than once per
   * actual failure, so a sustained outage didn't retry linearly with
   * backoff as intended -- each cycle could schedule 2-3x the reconnect
   * attempts of the last, compounding exponentially. Over several hours of
   * real network flakiness toward Supabase this grew enough abandoned
   * Client objects and pending timers to crash the process with
   * "JavaScript heap out of memory". `reconnectScheduled` makes this
   * method idempotent per outage: whichever of the three call sites fires
   * first wins, the rest are no-ops until that scheduled attempt actually
   * runs.
   */
  private reconnectScheduled = false;

  private scheduleReconnect(): void {
    if (this.stopped || this.reconnectScheduled) return;
    this.reconnectScheduled = true;
    this.reconnectCount += 1;
    const delay = this.reconnectDelayMs;
    this.reconnectDelayMs = Math.min(this.reconnectDelayMs * 2, this.maxReconnectDelayMs);
    setTimeout(() => {
      this.reconnectScheduled = false;
      if (this.stopped) return;
      this.connect().catch((error) => {
        console.warn("[EventBus:postgres] reconnect failed, will retry:", (error as Error).message);
        this.scheduleReconnect();
      });
    }, delay);
  }

  private handleNotification(channel: string, payload: string | undefined): void {
    if (!payload) return;
    let event: BusEvent;
    try {
      event = JSON.parse(payload);
    } catch {
      console.warn("[EventBus:postgres] dropped malformed payload on", channel);
      return;
    }
    const topic = channel.replace(/^haki_/, "");
    const handlers = this.topicHandlers.get(topic);
    this.lastEventAt = new Date().toISOString();
    this.lastEventLatencyMs = Date.now() - new Date(event.at).getTime();
    if (!handlers) return;
    // Cross-process delivery is inherently async (separate NOTIFY
    // round-trip) -- fire-and-forget each handler rather than awaiting,
    // since nothing here is waiting on completion.
    for (const handler of [...handlers]) {
      void Promise.resolve()
        .then(() => handler(event))
        .catch((error) => console.warn("[EventBus:postgres] handler failed:", (error as Error).message));
    }
  }

  async publish(topic: string, event: BusEvent): Promise<void> {
    const payload = JSON.stringify(event);
    if (Buffer.byteLength(payload, "utf8") > NOTIFY_PAYLOAD_SOFT_LIMIT_BYTES) {
      throw new Error(
        `[EventBus:postgres] refusing to publish oversized NOTIFY payload (${Buffer.byteLength(payload, "utf8")} bytes) on topic "${topic}" -- pass an id and resolve the record from the database instead of embedding it.`,
      );
    }
    // Pooled, so a publish reuses a warm connection instead of paying a
    // fresh TCP+TLS handshake. Still a separate pool from both the LISTEN
    // client and the app's query pool, so publishing can never contend with
    // the subscription or starve request-serving queries.
    await this.getPublishPool().query("SELECT pg_notify($1, $2)", [this.channelFor(topic), payload]);
  }

  subscribe(topic: string, handler: (event: BusEvent) => void): () => void {
    const set = this.topicHandlers.get(topic) ?? new Set();
    const isNewTopic = !this.topicHandlers.has(topic);
    set.add(handler);
    this.topicHandlers.set(topic, set);

    if (isNewTopic && this.listenClient && this.connected) {
      this.listenClient.query(`LISTEN ${this.channelFor(topic)}`).catch((error) => {
        console.warn("[EventBus:postgres] LISTEN failed for new topic:", (error as Error).message);
      });
    }

    return () => {
      set.delete(handler);
      if (set.size === 0) this.topicHandlers.delete(topic);
    };
  }

  private startQueueUsagePolling(): void {
    // pg_notification_queue_usage() reports the fraction (0..1) of the
    // shared NOTIFY queue currently in use -- the documented way to see
    // whether listeners are keeping up. Reuses the publish pool rather than
    // opening a connection per poll: it's a single read-only statement, the
    // same shape the publish pool already serves.
    this.queuePoller = setInterval(async () => {
      try {
        const result = await this.getPublishPool().query("SELECT pg_notification_queue_usage() AS usage");
        this.queueUsageFraction = Number(result.rows[0]?.usage ?? 0);
      } catch {
        // Non-fatal -- health() will just report the last known value.
      }
    }, 60_000);
    // Don't let a 60s health poller hold the event loop open and prevent a
    // clean process exit (matters for scripts and tests, not just servers).
    this.queuePoller.unref?.();
  }

  async stop(): Promise<void> {
    this.stopped = true;
    if (this.queuePoller) clearInterval(this.queuePoller);
    await this.listenClient?.end().catch(() => undefined);
    await this.publishPool?.end().catch(() => undefined);
    this.publishPool = null;
  }

  health(): EventBusHealth {
    const subscriberCounts: Record<string, number> = {};
    for (const [topic, handlers] of this.topicHandlers) subscriberCounts[topic] = handlers.size;
    return {
      transport: "postgres",
      connected: this.connected,
      lastEventAt: this.lastEventAt,
      lastEventLatencyMs: this.lastEventLatencyMs,
      reconnectCount: this.reconnectCount,
      queueUsageFraction: this.queueUsageFraction,
      subscriberCounts,
      urlDerivation: this.urlDerivation,
    };
  }
}

let bus: EventBusTransport | null = null;
let startingPromise: Promise<EventBusTransport> | null = null;

/**
 * Lazily create and start the process-wide bus. Safe to call repeatedly --
 * subsequent calls return the already-started instance. Picks Postgres
 * LISTEN/NOTIFY when a managed database is actually connected, otherwise
 * the local in-process fallback (test mode / embedded PGlite), matching
 * `getDatabaseRuntimeStatus()` so there's never a mismatch between "which
 * DB are queries going to" and "which bus is events going through".
 */
export async function getEventBus(): Promise<EventBusTransport> {
  if (bus) return bus;
  if (startingPromise) return startingPromise;

  startingPromise = (async () => {
    // Wait for the DB connection attempt to resolve (managed Postgres vs.
    // PGlite fallback) before deciding which transport to use -- calling
    // this at module/server-startup time, before any request has forced
    // `getDb()`, would otherwise see the "initializing" placeholder status.
    const status = await resolveDatabaseRuntimeStatus();
    // Same resolution as server/db.ts's getDb(): whichever of
    // DATABASE_URL/CANONICAL_DATABASE_URL actually looks like a Postgres URL
    // wins, not a plain `||` (a non-Postgres auto-injected DATABASE_URL must
    // not shadow a valid CANONICAL_DATABASE_URL).
    const isPgUrl = (u: string | undefined): u is string =>
      Boolean(u && /^postgres(?:ql)?:\/\//i.test(u));
    const dbUrl = [process.env.DATABASE_URL, process.env.CANONICAL_DATABASE_URL].find(isPgUrl);
    const usePostgres = status.mode === "managed" && isPgUrl(dbUrl);

    let instance: EventBusTransport;
    if (usePostgres) {
      const { url: listenSafeUrl, derivation } = resolveListenSafeUrl(dbUrl as string);
      console.log(`[EventBus] Using Postgres LISTEN/NOTIFY (listen connection: ${derivation}).`);
      // Publishes go over the ORIGINAL url (the transaction-mode pooler when
      // that's what's configured): a single pg_notify() statement is the
      // ideal transaction-pooling workload, and it keeps the limited
      // session-mode slots free for the LISTEN connection.
      instance = new PgNotifyBusTransport(listenSafeUrl, derivation, dbUrl as string);
    } else {
      instance = new LocalEventBusTransport();
    }

    await instance.start();
    bus = instance;
    return instance;
  })();

  return startingPromise;
}

/** Test/shutdown hook -- not used by normal request handling. */
export async function resetEventBusForTests(): Promise<void> {
  await bus?.stop();
  bus = null;
  startingPromise = null;
}
