import type { Express } from "express";
import { eq, gt, and } from "drizzle-orm";
import { createContext } from "./context";
import { getDb } from "../db";
import { platformNotifications, type PlatformNotificationRow } from "../../drizzle/schema";
import { getEventBus } from "./eventBus";

export type RealtimeNotificationEvent = {
  id: number;
  userId: number;
  category: "general" | "business";
  notificationType: string;
  title: string;
  body: string;
  isRead: boolean;
  isArchived: boolean;
  entityType?: string | null;
  entityId?: string | null;
  actionUrl?: string | null;
  priority: "low" | "normal" | "high" | "urgent";
  createdAt: Date | string;
  updatedAt: Date | string;
};

type RealtimeNotificationListener = (event: RealtimeNotificationEvent) => void;

const TOPIC = "notifications";

/**
 * Per-instance SSE listener registry. This used to be the *entire* delivery
 * mechanism (see git history) -- now it's purely "who is connected to this
 * one process", fed exclusively by the event bus subscription below, never
 * written to directly by dispatchRealtimeNotification. That's what makes
 * delivery identical regardless of which instance published the event or
 * which instance the listener happens to be connected to.
 */
const listenersByUser = new Map<number, Set<RealtimeNotificationListener>>();

function rowToEvent(row: PlatformNotificationRow): RealtimeNotificationEvent {
  return {
    id: row.id,
    userId: row.userId,
    category: row.category as "general" | "business",
    notificationType: row.notificationType,
    title: row.title,
    body: row.body,
    isRead: row.isRead,
    isArchived: row.isArchived,
    entityType: row.entityType,
    entityId: row.entityId,
    actionUrl: row.actionUrl,
    priority: row.priority as "low" | "normal" | "high" | "urgent",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function deliverLocally(event: RealtimeNotificationEvent): void {
  if (!Number.isInteger(event.userId) || event.userId <= 0) return;
  const listeners = listenersByUser.get(event.userId);
  if (!listeners || listeners.size === 0) return;
  for (const listener of [...listeners]) {
    try {
      listener(event);
    } catch (error) {
      console.warn("[RealtimeNotifications] Listener dispatch failed:", (error as Error).message);
    }
  }
}

let subscribed = false;
let missedEventCount = 0;
let recoveredEventCount = 0;

/**
 * Subscribe this process to the bus exactly once, lazily (first call to
 * subscribeRealtimeNotifications or dispatchRealtimeNotification). On every
 * bus event -- regardless of which instance published it, including this
 * one -- re-fetch the actual row from Postgres before fanning out locally.
 * The bus payload is only {id, userId}; the database is the only source of
 * truth for the notification's real content.
 */
async function ensureBusSubscription(): Promise<void> {
  if (subscribed) return;
  subscribed = true;
  const bus = await getEventBus();
  bus.subscribe(TOPIC, async (busEvent) => {
    const id = Number(busEvent.id);
    if (!Number.isInteger(id)) return;
    try {
      const db = await getDb();
      if (!db) return;
      const [row] = await db.select().from(platformNotifications).where(eq(platformNotifications.id, id));
      if (row) deliverLocally(rowToEvent(row));
    } catch (error) {
      console.warn("[RealtimeNotifications] Failed to resolve notification", id, (error as Error).message);
    }
  });
}

export function subscribeRealtimeNotifications(
  userId: number,
  listener: RealtimeNotificationListener,
): () => void {
  if (!Number.isInteger(userId) || userId <= 0) return () => undefined;
  void ensureBusSubscription();

  const listeners = listenersByUser.get(userId) ?? new Set<RealtimeNotificationListener>();
  listeners.add(listener);
  listenersByUser.set(userId, listeners);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) listenersByUser.delete(userId);
  };
}

/**
 * Called by every write path right after a notification row is committed
 * (civicNotifications.ts, routers/notifications.ts). Publishes a small
 * {type, id, userId} signal to the bus -- it does NOT fan out locally
 * itself, so there is exactly one delivery path for every instance,
 * including the one that called this function. If the bus is unreachable,
 * falls back to best-effort local-only delivery so this instance's own
 * connected clients aren't silently starved -- the database row remains
 * the durable record regardless.
 */
/**
 * Returns a Promise so tests can await full delivery determinism on the
 * local transport; production callers are free to ignore the returned
 * promise (fire-and-forget) since the row is already durably committed by
 * the time this runs -- a failed/slow publish never loses data, only
 * delays the realtime nudge.
 */
export function dispatchRealtimeNotification(event: RealtimeNotificationEvent): Promise<void> {
  if (!Number.isInteger(event.userId) || event.userId <= 0) return Promise.resolve();
  // Ensure this process's resolve-from-DB handler is registered before
  // publishing -- otherwise a same-process publish racing ahead of the
  // lazy subscription could find no handler yet on the local transport.
  return ensureBusSubscription()
    .then(() => getEventBus())
    .then((bus) =>
      bus.publish(TOPIC, {
        type: "notification.created",
        id: String(event.id),
        userId: event.userId,
        at: new Date().toISOString(),
      }),
    )
    .catch((error) => {
      console.warn("[RealtimeNotifications] Bus publish failed, delivering locally only:", (error as Error).message);
      deliverLocally(event);
    });
}

export function getRealtimeListenerCount(userId?: number): number {
  if (userId !== undefined) return listenersByUser.get(userId)?.size ?? 0;
  let total = 0;
  for (const listeners of listenersByUser.values()) total += listeners.size;
  return total;
}

/** Observability surface for the admin-only health check (server/routers/admin.ts). */
export async function getRealtimeNotificationsHealth() {
  const bus = await getEventBus();
  return {
    bus: bus.health(),
    localListenerCount: getRealtimeListenerCount(),
    missedEventCount,
    recoveredEventCount,
  };
}

/**
 * The actual SSE wire format. `id` becomes the frame's `id:` field, which
 * makes EventSource's built-in Last-Event-ID reconnection mechanism work --
 * browsers automatically resend it as a `Last-Event-ID` header on
 * reconnect, which registerNotificationStream below uses to replay exactly
 * what was missed from the durable table rather than losing it.
 */
export function formatSseFrame(eventName: string, payload: unknown, id?: string | number): string {
  const idLine = id !== undefined ? `id: ${id}\n` : "";
  return `${idLine}event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
}

export function registerNotificationStream(app: Express): void {
  app.get("/api/notifications/stream", async (req, res) => {
    const context = await createContext({ req, res } as any);
    if (!context.user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    const userId = context.user.id;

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

    // Reconnect recovery: browsers automatically resend the last frame's
    // `id:` as this header when EventSource reconnects. Replay every
    // notification the client missed from the durable table before
    // switching to live delivery -- realtime is an acceleration layer, not
    // the only copy, so a dropped connection must never mean lost data.
    const lastEventIdHeader = req.headers["last-event-id"];
    const sinceParam = typeof req.query.since === "string" ? req.query.since : undefined;
    const lastSeenId = Number(lastEventIdHeader ?? sinceParam ?? 0);
    if (Number.isInteger(lastSeenId) && lastSeenId > 0) {
      try {
        const db = await getDb();
        if (db) {
          const missed = await db
            .select()
            .from(platformNotifications)
            .where(and(eq(platformNotifications.userId, userId), gt(platformNotifications.id, lastSeenId)))
            .orderBy(platformNotifications.id)
            .limit(100);
          if (missed.length > 0) {
            missedEventCount += missed.length;
            recoveredEventCount += missed.length;
          }
          for (const row of missed) {
            writeEvent("notification", rowToEvent(row), row.id);
          }
        }
      } catch (error) {
        console.warn("[RealtimeNotifications] Missed-event replay failed:", (error as Error).message);
      }
    }

    const unsubscribe = subscribeRealtimeNotifications(userId, (event) => {
      writeEvent("notification", event, event.id);
    });
    const heartbeat = setInterval(() => writeEvent("heartbeat", { at: new Date().toISOString() }), 25000);
    writeEvent("ready", { at: new Date().toISOString() });

    const close = () => {
      if (closed) return;
      closed = true;
      clearInterval(heartbeat);
      unsubscribe();
    };
    req.on("close", close);
    res.on("close", close);
  });
}
