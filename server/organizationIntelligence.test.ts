import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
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
    const caller = appRouter.createCaller(makePublicContext());
    const sessionToken = `phase4-test-${Date.now()}`;

    await caller.notifications.trackAnnouncementEvent({ announcementId: 201, eventType: "view", sessionToken });
    await caller.notifications.trackAnnouncementEvent({ announcementId: 201, eventType: "read_completion", sessionToken });
    await caller.notifications.trackAnnouncementEvent({ announcementId: 201, eventType: "click_through", sessionToken });
    await caller.notifications.trackAnnouncementEvent({ announcementId: 201, eventType: "time_spent", durationSeconds: 42, sessionToken });

    const analytics = await caller.notifications.getOrganizationAnalytics({ businessProfileId: 1 });

    expect(analytics.analyticsDataStatus).toBe("recorded");
    expect(analytics.analyticsDataSource).toBe("organization_announcement_events");
    expect(analytics.analyticsPersistence).toBe("durable");
    expect(analytics.recordedEventCount).toBeGreaterThanOrEqual(4);
    expect(analytics.totalRecipients).toBe(0);
    expect(analytics.totalViews).toBeGreaterThanOrEqual(1);
    expect(analytics.engagementTrends.length).toBeGreaterThan(0);
    expect(analytics.engagementTrends.some((trend: any) => trend.views >= 1 && trend.clickThroughs >= 1)).toBe(true);
    expect(analytics.announcements[0].viewsCount).toBeGreaterThanOrEqual(1);
  }, 15000);
});
