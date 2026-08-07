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
