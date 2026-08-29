import { useEffect, useRef } from "react";

export type RealtimeFeedChannel = "notices" | "polls" | "pulses";

export interface RealtimeFeedEvent {
  channel: RealtimeFeedChannel;
  id: number | string;
  title: string;
  createdAt: string;
}

/**
 * Public, channel-scoped counterpart to NotificationContext's per-user SSE
 * connection (client/src/contexts/NotificationContext.tsx). One EventSource
 * per hook instance, mirroring that context's approach exactly -- no manual
 * reconnect logic, EventSource retries natively on its own; the heartbeat on
 * the server side just keeps the connection from being treated as idle.
 *
 * A single shared connection across every mounted instance would save a
 * socket when e.g. NoticeInbox and a notification badge both want "notices"
 * events at once, but no such second consumer exists yet -- one connection
 * per page that needs it is simple, correct, and easy to reason about.
 */
export function useRealtimeFeed(
  channels: RealtimeFeedChannel[],
  onEvent: (event: RealtimeFeedEvent) => void,
): void {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  const channelsKey = channels.join(",");

  useEffect(() => {
    if (!channelsKey) return;
    const source = new EventSource(`/api/feed/stream?channels=${encodeURIComponent(channelsKey)}`);

    source.addEventListener("feed", (event) => {
      try {
        const payload = JSON.parse((event as MessageEvent).data) as RealtimeFeedEvent;
        onEventRef.current(payload);
      } catch (err) {
        console.warn("[RealtimeFeed] Failed to parse event:", err);
      }
    });

    return () => source.close();
  }, [channelsKey]);
}
