import { describe, expect, it } from "vitest";
import { and, eq, inArray } from "drizzle-orm";
import { appRouter } from "./routers";
import { getDb } from "./db";
import { platformNotifications } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";

function makeContext(userId: number): TrpcContext {
  return {
    user: {
      id: userId,
      openId: `notification-security-${userId}`,
      name: `Notification Security ${userId}`,
      email: `notification-security-${userId}@example.test`,
      role: "user",
    } as any,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("notification store user scoping", () => {
  it("lists and counts only the authenticated user’s notifications", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable for notification security test");
    const userOne = 5201;
    const userTwo = 5202;

    await db.delete(platformNotifications).where(inArray(platformNotifications.userId, [userOne, userTwo]));
    const [owned, foreign] = await db.insert(platformNotifications).values([
      {
        userId: userOne,
        category: "general",
        notificationType: "security_owned",
        title: "Owned notification",
        body: "Visible only to user one.",
        isRead: false,
        isArchived: false,
        priority: "normal",
      },
      {
        userId: userTwo,
        category: "general",
        notificationType: "security_foreign",
        title: "Foreign notification",
        body: "Must not be visible to user one.",
        isRead: false,
        isArchived: false,
        priority: "normal",
      },
    ]).returning();

    const caller = appRouter.createCaller(makeContext(userOne));
    const listed = await caller.notifications.listNotifications({ category: "all" });
    const counts = await caller.notifications.getUnreadCounts();

    expect(listed.some((item) => item.id === owned.id)).toBe(true);
    expect(listed.some((item) => item.id === foreign.id)).toBe(false);
    expect(counts.total).toBe(1);

    await caller.notifications.markRead({ id: foreign.id });
    await caller.notifications.archive({ id: foreign.id });
    await caller.notifications.delete({ id: foreign.id });

    const [foreignAfter] = await db.select().from(platformNotifications).where(and(eq(platformNotifications.id, foreign.id), eq(platformNotifications.userId, userTwo)));
    expect(foreignAfter?.isRead).toBe(false);
    expect(foreignAfter?.isArchived).toBe(false);

    await db.delete(platformNotifications).where(inArray(platformNotifications.userId, [userOne, userTwo]));
  }, 45000); // first DB-touching test in this file pays the one-time PGlite master-reseed cost (see server/db.ts) -- 15s was tighter than the project's own vitest.config.ts default
});
