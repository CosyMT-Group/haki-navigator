import { getDb } from "../db";
import { platformNotifications, users } from "../../drizzle/schema";
import { dispatchRealtimeNotification } from "./realtimeNotifications";

export type CivicNotificationInput = {
  userId: number;
  category?: "general" | "business";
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
 * category defaults to "general" -- the original, only-ever-used value --
 * so every existing caller (notices.ts, participation.ts, polls.ts) is
 * unaffected by this becoming overridable.
 */
export async function publishCivicNotification(input: CivicNotificationInput): Promise<void> {
  if (!Number.isInteger(input.userId) || input.userId <= 0) return;
  const db = await getDb();
  if (!db) return;

  const [created] = await db.insert(platformNotifications).values({
    userId: input.userId,
    category: input.category ?? "general",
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

export type CivicBroadcastInput = Omit<CivicNotificationInput, "userId">;

/**
 * Publish the same civic event to every registered user. No real
 * per-user location/jurisdiction data exists to target this more
 * precisely (see server/routers/emergency.ts's approvePublicAlert for
 * why -- public_alerts.generalArea is free text, not a structured
 * jurisdiction), so this is an honest broadcast, not a fabricated match.
 */
export async function publishBroadcastCivicNotification(input: CivicBroadcastInput): Promise<void> {
  const db = await getDb();
  if (!db) return;

  const allUsers = await db.select({ id: users.id }).from(users);
  await Promise.all(allUsers.map((user) => publishCivicNotification({ ...input, userId: user.id })));
}
