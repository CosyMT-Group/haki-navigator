import { getDb } from "../db";
import { platformNotifications } from "../../drizzle/schema";
import { dispatchRealtimeNotification } from "./realtimeNotifications";

export type CivicNotificationInput = {
  userId: number;
  notificationType: string;
  title: string;
  body: string;
  actionUrl?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  priority?: "low" | "normal" | "high" | "urgent";
};

/**
 * Publish a user-scoped civic event through the existing platform notification
 * store. This helper intentionally does nothing for anonymous recipients.
 */
export async function publishCivicNotification(input: CivicNotificationInput): Promise<void> {
  if (!Number.isInteger(input.userId) || input.userId <= 0) return;
  const db = await getDb();
  if (!db) return;

  const [created] = await db.insert(platformNotifications).values({
    userId: input.userId,
    category: "general",
    notificationType: input.notificationType,
    title: input.title,
    body: input.body,
    actionUrl: input.actionUrl ?? null,
    entityType: input.entityType ?? null,
    entityId: input.entityId ?? null,
    priority: input.priority ?? "normal",
    isRead: false,
    isArchived: false,
  }).returning();

  if (created) {
    dispatchRealtimeNotification(created);
  }
}
