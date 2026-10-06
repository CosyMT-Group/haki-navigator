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
    await dispatchRealtimeNotification(created);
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

  // Scale fix (HAKI_SCALE_ARCHITECTURE.md §10/§11): this was
  // `Promise.all(allUsers.map(...))` -- an unbounded fan-out that issued one
  // insert AND one NOTIFY per user, all at once, inside a single request.
  // At any real user count that is precisely the "one request spawning
  // uncontrolled work" the directive forbids: it would saturate the
  // connection pool, and a 10k-user broadcast would attempt 20k concurrent
  // database operations.
  //
  // Bounded batching is the honest interim fix, not the final one. It caps
  // concurrent work and lets a broadcast complete predictably, but it is
  // still synchronous with the caller's request. The correct architecture is
  // a queued background job (open item 7): enqueue once, let a worker fan
  // out with retries and idempotency. This change makes the current
  // behaviour SAFE rather than pretending it is now scalable -- a 1M-user
  // broadcast still has no business running inside an HTTP request.
  const BATCH_SIZE = 25;
  const allUsers = await db.select({ id: users.id }).from(users);

  let delivered = 0;
  let failed = 0;
  for (let i = 0; i < allUsers.length; i += BATCH_SIZE) {
    const batch = allUsers.slice(i, i + BATCH_SIZE);
    // allSettled, not all: one bad recipient (deleted mid-broadcast, say)
    // must not abort delivery to everyone after them in the list.
    const outcomes = await Promise.allSettled(
      batch.map((user) => publishCivicNotification({ ...input, userId: user.id })),
    );
    for (const outcome of outcomes) {
      if (outcome.status === "fulfilled") delivered += 1;
      else failed += 1;
    }
  }

  if (failed > 0) {
    // Report the real outcome rather than silently succeeding -- the
    // directive is explicit that an operation must never imply success it
    // did not achieve.
    console.warn(
      `[CivicNotifications] Broadcast "${input.notificationType}" delivered to ${delivered}/${allUsers.length} recipients; ${failed} failed.`,
    );
  }
}
