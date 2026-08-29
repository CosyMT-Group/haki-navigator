import type { Express } from "express";
import { formatSseFrame } from "./realtimeNotifications";

/**
 * Public, channel-scoped realtime broadcast -- a sibling to
 * realtimeNotifications.ts's per-user registry, not a replacement for it.
 * Personal notifications are addressed to one userId; this is addressed to
 * everyone watching a public content channel (notices/polls/pulses), so it
 * uses its own Map<channel, Set<listener>> registry and its own no-auth
 * endpoint rather than being bolted onto the user-scoped one.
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

const listenersByChannel = new Map<RealtimeFeedChannel, Set<RealtimeFeedListener>>();

function isRealtimeFeedChannel(value: string): value is RealtimeFeedChannel {
  return (REALTIME_FEED_CHANNELS as string[]).includes(value);
}

/** Register an in-process listener for one public feed channel. */
export function subscribeRealtimeFeed(
  channel: RealtimeFeedChannel,
  listener: RealtimeFeedListener,
): () => void {
  const listeners = listenersByChannel.get(channel) ?? new Set<RealtimeFeedListener>();
  listeners.add(listener);
  listenersByChannel.set(channel, listeners);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) listenersByChannel.delete(channel);
  };
}

/** Fan out a newly published/opened item to that channel's active listeners only -- no cross-channel talk. */
export function dispatchRealtimeFeedEvent(
  channel: RealtimeFeedChannel,
  event: Omit<RealtimeFeedEvent, "channel">,
): void {
  const listeners = listenersByChannel.get(channel);
  if (!listeners || listeners.size === 0) return;

  const fullEvent: RealtimeFeedEvent = { channel, ...event };
  for (const listener of [...listeners]) {
    try {
      listener(fullEvent);
    } catch (error) {
      console.warn("[RealtimeFeed] Listener dispatch failed:", (error as Error).message);
    }
  }
}

export function getRealtimeFeedListenerCount(channel?: RealtimeFeedChannel): number {
  if (channel) return listenersByChannel.get(channel)?.size ?? 0;
  let total = 0;
  for (const listeners of listenersByChannel.values()) total += listeners.size;
  return total;
}

/**
 * Public SSE stream, e.g. GET /api/feed/stream?channels=notices,polls,pulses.
 * No auth -- notices/polls/pulses are already public content. Mirrors
 * realtimeNotifications.ts's heartbeat/close handling exactly.
 */
export function registerRealtimeFeedStream(app: Express): void {
  app.get("/api/feed/stream", (req, res) => {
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
    const writeEvent = (eventName: string, payload: unknown) => {
      if (closed || res.writableEnded) return;
      res.write(formatSseFrame(eventName, payload));
    };

    const unsubscribes = channels.map((channel) =>
      subscribeRealtimeFeed(channel, (event) => writeEvent("feed", event)),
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
