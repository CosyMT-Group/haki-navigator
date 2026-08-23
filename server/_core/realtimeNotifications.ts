import type { Express } from "express";
import { createContext } from "./context";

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

const listenersByUser = new Map<number, Set<RealtimeNotificationListener>>();

/**
 * Register an in-process listener for a single authenticated user.
 * The database remains the durable source of truth; this registry only
 * accelerates delivery for long-lived server transports such as SSE.
 */
export function subscribeRealtimeNotifications(
  userId: number,
  listener: RealtimeNotificationListener,
): () => void {
  if (!Number.isInteger(userId) || userId <= 0) return () => undefined;
  const listeners = listenersByUser.get(userId) ?? new Set<RealtimeNotificationListener>();
  listeners.add(listener);
  listenersByUser.set(userId, listeners);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) listenersByUser.delete(userId);
  };
}

/**
 * Fan out a newly persisted notification to the user’s active listeners.
 * Listener failures are isolated so one broken consumer cannot block delivery.
 */
export function dispatchRealtimeNotification(event: RealtimeNotificationEvent): void {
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

export function getRealtimeListenerCount(userId?: number): number {
  if (userId !== undefined) return listenersByUser.get(userId)?.size ?? 0;
  let total = 0;
  for (const listeners of listenersByUser.values()) total += listeners.size;
  return total;
}

/**
 * The actual SSE wire format, as its own pure function so it can be
 * regression-tested directly (no HTTP, no auth) rather than only via a live
 * request. Previously this was inlined with literal "\\n" (backslash-n
 * text) instead of a real newline, which produced a malformed frame no
 * EventSource could parse -- see server/notificationArchitectureRepair.test.ts.
 */
export function formatSseFrame(eventName: string, payload: unknown): string {
  return `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
}

/**
 * Additive realtime notification stream (matches the registerOAuthRoutes /
 * registerStorageProxy pattern in server/_core/index.ts). Durable
 * platform_notifications remains the source of truth; SSE only delivers
 * newly dispatched user-scoped events.
 */
export function registerNotificationStream(app: Express): void {
  app.get("/api/notifications/stream", async (req, res) => {
    const context = await createContext({ req, res } as any);
    if (!context.user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    res.status(200);
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    let closed = false;
    const writeEvent = (eventName: string, payload: unknown) => {
      if (closed || res.writableEnded) return;
      res.write(formatSseFrame(eventName, payload));
    };

    const unsubscribe = subscribeRealtimeNotifications(context.user.id, (event) => {
      writeEvent("notification", event);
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
