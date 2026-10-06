import type { Express } from "express";
import { eq, gt, and } from "drizzle-orm";
import { getDb } from "../db";
import { notices, civicPolls, consultations } from "../../drizzle/schema";
import { getEventBus } from "./eventBus";
import { formatSseFrame } from "./realtimeNotifications";

/**
 * Public, channel-scoped realtime broadcast -- a sibling to
 * realtimeNotifications.ts's per-user registry, not a replacement for it.
 * Personal notifications are addressed to one userId; this is addressed to
 * everyone watching a public content channel (notices/polls/pulses).
 *
 * Same event-bus architecture as realtimeNotifications.ts: this file's
 * local Map<channel, Set<listener>> is purely "who is connected to this
 * instance", fed only by the bus subscription below -- dispatch publishes
 * a small {channel, id} signal, and every instance (including the
 * publisher) resolves the real row from its backing table before
 * delivering to its own local listeners.
 */
export type RealtimeFeedChannel = "notices" | "polls" | "pulses";

export const REALTIME_FEED_CHANNELS: RealtimeFeedChannel[] = ["notices", "polls", "pulses"];

export interface RealtimeFeedEvent {
  channel: RealtimeFeedChannel;
  id: number | string;
  title: string;
  createdAt: Date | string;
}

type RealtimeFeedListener = (event: RealtimeFeedEvent) => void;

const TOPIC = "feed";
const listenersByChannel = new Map<RealtimeFeedChannel, Set<RealtimeFeedListener>>();

function isRealtimeFeedChannel(value: string): value is RealtimeFeedChannel {
  return (REALTIME_FEED_CHANNELS as string[]).includes(value);
}

/**
 * Per-channel "fetch the real row by id" resolvers. Each table's own
 * primary key doubles as the SSE `id:` field used for Last-Event-ID replay.
 * Best-effort note: notices only dispatch on publish (isPublished=true), so
 * its catch-up query mirrors that; polls/pulses currently dispatch on
 * activity rather than creation (see routers/polls.ts, participation.ts),
 * so their catch-up is an honest "anything newer than your last-seen id"
 * rather than a perfect replay of that specific trigger semantics -- no
 * data is fabricated, but it's a slightly broader set than "exactly what
 * you missed".
 */
const RESOLVERS: Record<
  RealtimeFeedChannel,
  {
    byId: (db: any, id: number) => Promise<{ id: number; title: string; createdAt: Date } | null>;
    since: (db: any, afterId: number) => Promise<{ id: number; title: string; createdAt: Date }[]>;
  }
> = {
  notices: {
    byId: async (db, id) => {
      const [row] = await db.select().from(notices).where(and(eq(notices.id, id), eq(notices.isPublished, true)));
      return row ? { id: row.id, title: row.title ?? row.headline, createdAt: row.publishedAt ?? row.createdAt ?? new Date() } : null;
    },
    since: async (db, afterId) => {
      const rows = await db.select().from(notices).where(and(gt(notices.id, afterId), eq(notices.isPublished, true))).orderBy(notices.id).limit(50);
      return rows.map((row: any) => ({ id: row.id, title: row.title ?? row.headline, createdAt: row.publishedAt ?? row.createdAt ?? new Date() }));
    },
  },
  polls: {
    byId: async (db, id) => {
      const [row] = await db.select().from(civicPolls).where(eq(civicPolls.id, id));
      return row ? { id: row.id, title: row.title, createdAt: row.createdAt ?? new Date() } : null;
    },
    since: async (db, afterId) => {
      const rows = await db.select().from(civicPolls).where(gt(civicPolls.id, afterId)).orderBy(civicPolls.id).limit(50);
      return rows.map((row: any) => ({ id: row.id, title: row.title, createdAt: row.createdAt ?? new Date() }));
    },
  },
  pulses: {
    byId: async (db, id) => {
      const [row] = await db.select().from(consultations).where(eq(consultations.id, id));
      return row ? { id: row.id, title: row.title, createdAt: row.createdAt ?? new Date() } : null;
    },
    since: async (db, afterId) => {
      const rows = await db.select().from(consultations).where(gt(consultations.id, afterId)).orderBy(consultations.id).limit(50);
      return rows.map((row: any) => ({ id: row.id, title: row.title, createdAt: row.createdAt ?? new Date() }));
    },
  },
};

function deliverLocally(event: RealtimeFeedEvent): void {
  const listeners = listenersByChannel.get(event.channel);
  if (!listeners || listeners.size === 0) return;
  for (const listener of [...listeners]) {
    try {
      listener(event);
    } catch (error) {
      console.warn("[RealtimeFeed] Listener dispatch failed:", (error as Error).message);
    }
  }
}

let subscribed = false;
async function ensureBusSubscription(): Promise<void> {
  if (subscribed) return;
  subscribed = true;
  const bus = await getEventBus();
  bus.subscribe(TOPIC, async (busEvent) => {
    const [channel, rawId] = busEvent.type.split(":");
    if (!isRealtimeFeedChannel(channel)) return;
    const id = Number(rawId ?? busEvent.id);
    if (!Number.isInteger(id)) return;
    try {
      const db = await getDb();
      if (!db) return;
      const resolved = await RESOLVERS[channel].byId(db, id);
      if (resolved) deliverLocally({ channel, id: resolved.id, title: resolved.title, createdAt: resolved.createdAt });
    } catch (error) {
      console.warn("[RealtimeFeed] Failed to resolve feed item", channel, id, (error as Error).message);
    }
  });
}

/** Register an in-process listener for one public feed channel (this instance only). */
export function subscribeRealtimeFeed(
  channel: RealtimeFeedChannel,
  listener: RealtimeFeedListener,
): () => void {
  void ensureBusSubscription();
  const listeners = listenersByChannel.get(channel) ?? new Set<RealtimeFeedListener>();
  listeners.add(listener);
  listenersByChannel.set(channel, listeners);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) listenersByChannel.delete(channel);
  };
}

/**
 * Publishes a small {channel, id} signal to the bus. Returns a Promise so
 * tests can await full local-transport delivery; production callers may
 * ignore it (fire-and-forget) -- the row is already durably committed by
 * the caller before this runs.
 */
export function dispatchRealtimeFeedEvent(
  channel: RealtimeFeedChannel,
  event: Omit<RealtimeFeedEvent, "channel">,
): Promise<void> {
  return ensureBusSubscription()
    .then(() => getEventBus())
    .then((bus) =>
      bus.publish(TOPIC, {
        type: `${channel}:${event.id}`,
        id: String(event.id),
        at: new Date().toISOString(),
      }),
    )
    .catch((error) => {
      console.warn("[RealtimeFeed] Bus publish failed, delivering locally only:", (error as Error).message);
      deliverLocally({ channel, ...event });
    });
}

export function getRealtimeFeedListenerCount(channel?: RealtimeFeedChannel): number {
  if (channel) return listenersByChannel.get(channel)?.size ?? 0;
  let total = 0;
  for (const listeners of listenersByChannel.values()) total += listeners.size;
  return total;
}

/** Observability surface for the admin-only health check (server/routers/admin.ts). */
export async function getRealtimeFeedHealth() {
  const bus = await getEventBus();
  return {
    bus: bus.health(),
    localListenerCount: getRealtimeFeedListenerCount(),
  };
}

/**
 * Public SSE stream, e.g. GET /api/feed/stream?channels=notices,polls,pulses.
 * No auth -- notices/polls/pulses are already public content.
 */
export function registerRealtimeFeedStream(app: Express): void {
  app.get("/api/feed/stream", async (req, res) => {
    const requested = String(req.query.channels ?? "")
      .split(",")
      .map((c) => c.trim())
      .filter(isRealtimeFeedChannel);
    const channels = requested.length > 0 ? requested : REALTIME_FEED_CHANNELS;

    res.status(200);
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    let closed = false;
    const writeEvent = (eventName: string, payload: unknown, id?: string | number) => {
      if (closed || res.writableEnded) return;
      res.write(formatSseFrame(eventName, payload, id));
    };

    // Reconnect recovery per channel, keyed off the same Last-Event-ID
    // mechanism as realtimeNotifications.ts. Since multiple channels share
    // one SSE connection, the id/channel pair comes from an explicit query
    // param per channel (sinceByChannel) in addition to the generic header,
    // since a single Last-Event-ID can't disambiguate three channels' ids.
    const sinceParam = typeof req.query.since === "string" ? req.query.since : undefined;
    let sinceByChannel: Partial<Record<RealtimeFeedChannel, number>> = {};
    if (sinceParam) {
      try {
        sinceByChannel = JSON.parse(sinceParam);
      } catch {
        // ignore malformed since param -- just skip replay
      }
    }
    try {
      const db = await getDb();
      if (db) {
        for (const channel of channels) {
          const afterId = sinceByChannel[channel];
          if (!Number.isInteger(afterId) || (afterId as number) <= 0) continue;
          const missed = await RESOLVERS[channel].since(db, afterId as number);
          for (const row of missed) {
            writeEvent("feed", { channel, id: row.id, title: row.title, createdAt: row.createdAt }, `${channel}:${row.id}`);
          }
        }
      }
    } catch (error) {
      console.warn("[RealtimeFeed] Missed-event replay failed:", (error as Error).message);
    }

    const unsubscribes = channels.map((channel) =>
      subscribeRealtimeFeed(channel, (event) => writeEvent("feed", event, `${event.channel}:${event.id}`)),
    );
    const heartbeat = setInterval(() => writeEvent("heartbeat", { at: new Date().toISOString() }), 25000);
    writeEvent("ready", { at: new Date().toISOString(), channels });

    const close = () => {
      if (closed) return;
      closed = true;
      clearInterval(heartbeat);
      unsubscribes.forEach((unsubscribe) => unsubscribe());
    };
    req.on("close", close);
    res.on("close", close);
  });
}
