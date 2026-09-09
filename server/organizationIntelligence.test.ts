import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { getDb } from "./db";
import { businessAnnouncements, businessProfiles } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("Phase 4 organization intelligence", () => {
  it("persists announcement engagement events and derives recorded trends", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable for organization analytics regression");
    const caller = appRouter.createCaller(makePublicContext());
    const sessionToken = `phase4-test-${Date.now()}`;
    const [profile] = await db.select().from(businessProfiles).limit(1);
    if (!profile) throw new Error("Organization profile fixture unavailable");
    const [announcement] = await db.insert(businessAnnouncements).values({
      businessProfileId: profile.id,
      businessName: profile.name,
      title: `Organization intelligence announcement ${Date.now()}`,
      summary: "Canonical test announcement.",
      content: "Canonical test announcement content.",
    }).returning();

    await caller.notifications.trackAnnouncementEvent({ announcementId: announcement.id, eventType: "view", sessionToken });
    await caller.notifications.trackAnnouncementEvent({ announcementId: announcement.id, eventType: "read_completion", sessionToken });
    await caller.notifications.trackAnnouncementEvent({ announcementId: announcement.id, eventType: "click_through", sessionToken });
    await caller.notifications.trackAnnouncementEvent({ announcementId: announcement.id, eventType: "time_spent", durationSeconds: 42, sessionToken });

    const analytics = await caller.notifications.getOrganizationAnalytics({ businessProfileId: profile.id });

    expect(analytics.analyticsDataStatus).toBe("recorded");
    expect(analytics.analyticsDataSource).toBe("organization_announcement_events");
    expect(analytics.analyticsPersistence).toBe("durable");
    expect(analytics.recordedEventCount).toBeGreaterThanOrEqual(4);
    expect(analytics.totalRecipients).toBe(0);
    expect(analytics.totalViews).toBeGreaterThanOrEqual(1);
    expect(analytics.engagementTrends.length).toBeGreaterThan(0);
    expect(analytics.engagementTrends.some((trend: any) => trend.views >= 1 && trend.clickThroughs >= 1)).toBe(true);
    expect(analytics.announcements[0].viewsCount).toBeGreaterThanOrEqual(1);
  }, 45000); // first DB-touching test in this file pays the one-time PGlite master-reseed cost (see server/db.ts)
});
