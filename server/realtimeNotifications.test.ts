import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { platformNotifications } from "../drizzle/schema";
import { publishCivicNotification } from "./_core/civicNotifications";
import {
  dispatchRealtimeNotification,
  getRealtimeListenerCount,
  subscribeRealtimeNotifications,
} from "./_core/realtimeNotifications";

/**
 * These tests exercise the event-bus-backed dispatch path (see
 * server/_core/eventBus.ts): dispatch now publishes a small {id, userId}
 * signal and the one process-wide subscriber re-fetches the real row from
 * the database before fanning out to local listeners -- it no longer
 * fabricates delivery from whatever object the caller passed in. That's
 * why these tests persist a real row first and `await` dispatch: on the
 * local (test-mode/PGlite) transport, awaiting it guarantees delivery has
 * actually completed, matching how a production Postgres LISTEN/NOTIFY
 * round-trip is asynchronous by nature.
 */
describe("realtime notification dispatchers", () => {
  it("dispatches only to listeners for the target user and cleans up subscriptions", async () => {
    const db = await getDb();
    const [rowOne] = await db
      .insert(platformNotifications)
      .values({
        userId: 101,
        category: "general",
        notificationType: "test",
        title: "User one",
        body: "Only user one should receive this.",
        isRead: false,
        isArchived: false,
        priority: "normal",
      })
      .returning();

    const userOneEvents: unknown[] = [];
    const userTwoEvents: unknown[] = [];
    const unsubscribeOne = subscribeRealtimeNotifications(101, (event) => userOneEvents.push(event));
    const unsubscribeTwo = subscribeRealtimeNotifications(202, (event) => userTwoEvents.push(event));

    await dispatchRealtimeNotification({
      id: rowOne.id,
      userId: 101,
      category: "general",
      notificationType: "test",
      title: "User one",
      body: "Only user one should receive this.",
      isRead: false,
      isArchived: false,
      priority: "normal",
      createdAt: rowOne.createdAt,
      updatedAt: rowOne.updatedAt,
    });

    expect(userOneEvents).toHaveLength(1);
    expect(userTwoEvents).toHaveLength(0);
    expect(getRealtimeListenerCount(101)).toBe(1);

    unsubscribeOne();
    unsubscribeTwo();
    expect(getRealtimeListenerCount(101)).toBe(0);
    expect(getRealtimeListenerCount(202)).toBe(0);
  }, 45000);

  it("dispatches the protected generic notification after durable creation", async () => {
    const received: any[] = [];
    const unsubscribe = subscribeRealtimeNotifications(404, (event) => received.push(event));
    const context: TrpcContext = {
      user: {
        id: 404,
        openId: "realtime-generic-404",
        email: "realtime-404@example.com",
        name: "Realtime Test User",
        loginMethod: "test",
        role: "user",
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: new Date(),
      },
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
    };

    const caller = appRouter.createCaller(context);
    await caller.notifications.addNotification({
      notificationType: "phase5_generic_test",
      title: "Generic realtime event",
      body: "Protected notification creation should dispatch after persistence.",
      entityType: "phase5_generic",
      entityId: "404",
    });

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      userId: 404,
      notificationType: "phase5_generic_test",
      title: "Generic realtime event",
    });
    unsubscribe();
  }, 45000); // pays the one-time PGlite master-reseed cost (see server/db.ts) via appRouter's first DB access

  it("dispatches the durable civic notification after persistence", async () => {
    const received: any[] = [];
    const unsubscribe = subscribeRealtimeNotifications(303, (event) => received.push(event));

    await publishCivicNotification({
      userId: 303,
      notificationType: "phase5_test",
      title: "Durable civic event",
      body: "The event was persisted and dispatched.",
      entityType: "phase5_test",
      entityId: "303",
    });

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      userId: 303,
      notificationType: "phase5_test",
      title: "Durable civic event",
    });
    unsubscribe();
  }, 45000); // pays the one-time PGlite master-reseed cost (see server/db.ts) via appRouter's first DB access
});
