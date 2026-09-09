import { describe, expect, it, afterAll } from "vitest";
import { createServer } from "http";
import express from "express";
import { eq, inArray } from "drizzle-orm";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { users, platformNotifications, notices, noticeSources, noticeSubscriptions, emergencyScenarios, incidents, businessProfiles, businessAnnouncements, organizations, organizationMemberships } from "../drizzle/schema";
import { registerNotificationStream, formatSseFrame } from "./_core/realtimeNotifications";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `notif-repair-test-${userId}`, name: "Notif Repair Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}
function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// System-wide notification architecture audit & repair. Covers the three
// concrete bugs found (broken SSE wire format, unreliable >50-notification
// unread count, silent notice deep-link no-op) plus the one genuinely
// missing producer wired in this pass (Emergency public alerts).
describe("Notification architecture repair", () => {
  describe("SSE wire format", () => {
    let server: ReturnType<typeof createServer>;

    it("rejects an anonymous request to the real HTTP route with 401", async () => {
      const app = express();
      registerNotificationStream(app);
      server = createServer(app);
      await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
      const address = server.address();
      if (!address || typeof address === "string") throw new Error("Failed to bind test server");
      const res = await fetch(`http://127.0.0.1:${address.port}/api/notifications/stream`);
      expect(res.status).toBe(401);
    }, 20000);

    // Regression guard for the previous literal "\\n" bug: formatSseFrame is
    // the exact function registerNotificationStream's writeEvent calls, so
    // this proves the real production code path emits real newline bytes,
    // not text a browser EventSource could never parse.
    it("formatSseFrame (the exact function the route uses) emits real newline-terminated frames", () => {
      const frame = formatSseFrame("notification", { id: 1, title: "Test" });
      expect(frame).toBe('event: notification\ndata: {"id":1,"title":"Test"}\n\n');
      expect(frame).not.toContain("\\n");
      expect(frame.endsWith("\n\n")).toBe(true);
    });

    afterAll(async () => {
      if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
    });
  });

  it("unread count stays correct past the 50-item listNotifications cap", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const userId = 993_500_001;
    await db.delete(platformNotifications).where(eq(platformNotifications.userId, userId));

    const rows = Array.from({ length: 60 }, (_, i) => ({
      userId, category: "general" as const, notificationType: "test_bulk",
      title: `Bulk notification ${i}`, body: "Test-only bulk fixture -- should never persist",
      isRead: false, isArchived: false, priority: "normal" as const,
    }));
    await db.insert(platformNotifications).values(rows);

    try {
      const caller = appRouter.createCaller(makeUserContext(userId));
      const counts = await caller.notifications.getUnreadCounts();
      const listed = await caller.notifications.listNotifications({ category: "all" });

      // The real, unlimited count must reflect all 60, even though the
      // list view itself is capped at the default limit (50).
      expect(counts.general).toBe(60);
      expect(listed.length).toBeLessThanOrEqual(50);
      expect(listed.length).toBeLessThan(counts.general);
    } finally {
      await db.delete(platformNotifications).where(eq(platformNotifications.userId, userId));
    }
  }, 60000); // first DB-touching test in this file pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("a published notice's subscriber notification carries a working actionUrl deep link", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [subscriber] = await db.insert(users).values({ openId: `test-only-notice-sub-${Date.now()}`, name: "Test-only Subscriber" } as any).returning();
    const [source] = await db.insert(noticeSources).values({ name: `Test-only Source ${Date.now()}`, authorityType: "government" } as any).returning();
    const [notice] = await db.insert(notices).values({
      sourceId: source.id, title: "Test-only notice -- should never persist",
      headline: "Test-only notice headline -- should never persist",
      slug: `test-only-notice-${Date.now()}`, category: "other", isPublished: false,
    } as any).returning();
    await db.insert(noticeSubscriptions).values({ userId: subscriber.id, sourceId: null, category: null } as any);

    const [admin] = await db.insert(users).values({ openId: `test-only-notice-admin-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
    const adminCaller = appRouter.createCaller(makeUserContext(admin.id, "admin"));

    try {
      await adminCaller.notices.adminPublishNotice({ id: notice.id });

      const [notification] = await db.select().from(platformNotifications)
        .where(eq(platformNotifications.userId, subscriber.id));
      expect(notification).toBeTruthy();
      expect(notification!.notificationType).toBe("notice_published");
      expect(notification!.actionUrl).toBe(`/notices/${notice.slug}`);
      expect(notification!.entityType).toBe("notice");
      expect(notification!.entityId).toBe(String(notice.id));
    } finally {
      await db.delete(platformNotifications).where(eq(platformNotifications.userId, subscriber.id));
      await db.delete(noticeSubscriptions).where(eq(noticeSubscriptions.userId, subscriber.id));
      await db.delete(notices).where(eq(notices.id, notice.id));
      await db.delete(noticeSources).where(eq(noticeSources.id, source.id));
      await db.delete(users).where(inArray(users.id, [subscriber.id, admin.id]));
    }
  });

  it("publishing an Emergency public alert reaches the central notification center as an urgent broadcast", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-alert-notif-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const reporterCaller = appRouter.createCaller(makeUserContext(reporter.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "flood")).limit(1);
    if (!scenario) throw new Error("flood scenario fixture unavailable");
    const { incident } = await reporterCaller.emergency.reportIncident({ scenarioId: scenario.id, description: "Test-only alert-notification fixture -- should never persist" });
    const alert = await reporterCaller.emergency.draftPublicAlert({
      incidentId: incident.id, title: "Test-only flood alert", message: "Test-only: avoid the area",
    });

    const [admin] = await db.insert(users).values({ openId: `test-only-alert-notif-admin-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
    const adminCaller = appRouter.createCaller(makeUserContext(admin.id, "admin"));

    try {
      const beforeCount = (await db.select().from(platformNotifications).where(eq(platformNotifications.entityId, String(alert.id)))).length;
      expect(beforeCount).toBe(0);

      await adminCaller.emergency.approvePublicAlert({ alertId: alert.id, expiresAt: new Date(Date.now() + 60_000) });

      const [reporterNotification] = await db.select().from(platformNotifications)
        .where(eq(platformNotifications.userId, reporter.id));
      expect(reporterNotification).toBeTruthy();
      expect(reporterNotification!.notificationType).toBe("public_alert_published");
      expect(reporterNotification!.priority).toBe("urgent");
      expect(reporterNotification!.entityType).toBe("public_alert");
      expect(reporterNotification!.entityId).toBe(String(alert.id));
      expect(reporterNotification!.actionUrl).toBe("/emergency");
      expect(reporterNotification!.title).toBe("Test-only flood alert");
    } finally {
      await db.delete(platformNotifications).where(eq(platformNotifications.entityId, String(alert.id)));
      const { publicAlerts } = await import("../drizzle/schema");
      await db.delete(publicAlerts).where(eq(publicAlerts.id, alert.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(inArray(users.id, [reporter.id, admin.id]));
    }
  }, 20000);

  describe("Business announcement publishing (previously: no real publish path existed at all)", () => {
    it("a business owner (via claimedByUserId) can publish; a stranger cannot; the owner is notified with the real announcement id as entityId", async () => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      const suffix = Date.now();
      const [owner] = await db.insert(users).values({ openId: `test-only-announce-owner-${suffix}`, name: "Test-only Owner" } as any).returning();
      const [stranger] = await db.insert(users).values({ openId: `test-only-announce-stranger-${suffix}`, name: "Test-only Stranger" } as any).returning();
      const orgId = await createTestOrganization(db, `Test-only Bank ${suffix}`);
      const [profile] = await db.insert(businessProfiles).values({
        organizationId: orgId,
        name: `Test-only Bank ${suffix}`, slug: `test-only-bank-${suffix}`,
        category: "Financial Services", area: "Nairobi", verificationStatus: "verified",
        claimedByUserId: owner.id,
      } as any).returning();

      try {
        const strangerCaller = appRouter.createCaller(makeUserContext(stranger.id));
        await expect(strangerCaller.businesses.publishAnnouncement({
          businessProfileId: profile.id, title: "Test-only", summary: "Test-only", content: "Test-only",
        })).rejects.toMatchObject({ code: "FORBIDDEN" });

        const ownerCaller = appRouter.createCaller(makeUserContext(owner.id));
        const announcement = await ownerCaller.businesses.publishAnnouncement({
          businessProfileId: profile.id, title: "Test-only: new branch opening", summary: "Test-only summary", content: "Test-only full content",
        });
        expect(announcement.businessProfileId).toBe(profile.id);

        const [row] = await db.select().from(businessAnnouncements).where(eq(businessAnnouncements.id, announcement.id));
        expect(row).toBeTruthy();

        const [notification] = await db.select().from(platformNotifications).where(eq(platformNotifications.userId, owner.id));
        expect(notification).toBeTruthy();
        expect(notification!.category).toBe("business");
        expect(notification!.notificationType).toBe("business_announcement_published");
        // entityId must be the REAL business_announcements id -- getAnnouncementDetails
        // looks it up by this id, not by the notification's own id.
        expect(notification!.entityId).toBe(String(announcement.id));
        expect(notification!.entityType).toBe("business_announcement");

        const details = await ownerCaller.notifications.getAnnouncementDetails({ id: Number(notification!.entityId) });
        expect(details.title).toBe("Test-only: new branch opening");
      } finally {
        await db.delete(platformNotifications).where(inArray(platformNotifications.userId, [owner.id, stranger.id]));
        await db.delete(businessAnnouncements).where(eq(businessAnnouncements.businessProfileId, profile.id));
        await db.delete(businessProfiles).where(eq(businessProfiles.id, profile.id));
        await deleteTestOrganization(db, orgId);
        await db.delete(users).where(inArray(users.id, [owner.id, stranger.id]));
      }
    }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts) if this is the first DB-touching test to run

    it("an active organization member can also publish, and every active member (not just the publisher) is notified", async () => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      const suffix = Date.now();
      const [org] = await db.insert(organizations).values({ canonicalName: `Test-only Org ${suffix}`, orgType: "business" } as any).returning();
      const [member] = await db.insert(users).values({ openId: `test-only-announce-member-${suffix}`, name: "Test-only Member" } as any).returning();
      const [otherMember] = await db.insert(users).values({ openId: `test-only-announce-other-${suffix}`, name: "Test-only Other Member" } as any).returning();
      await db.insert(organizationMemberships).values([
        { organizationId: org.id, userId: member.id, role: "editor", status: "active" },
        { organizationId: org.id, userId: otherMember.id, role: "viewer", status: "active" },
      ] as any);
      const [profile] = await db.insert(businessProfiles).values({
        name: `Test-only Org Bank ${suffix}`, slug: `test-only-org-bank-${suffix}`,
        category: "Financial Services", area: "Nairobi", verificationStatus: "verified",
        organizationId: org.id,
      } as any).returning();

      try {
        const memberCaller = appRouter.createCaller(makeUserContext(member.id));
        const announcement = await memberCaller.businesses.publishAnnouncement({
          businessProfileId: profile.id, title: "Test-only: org-wide update", summary: "Test-only summary", content: "Test-only content",
        });

        const notifiedUserIds = (await db.select({ userId: platformNotifications.userId }).from(platformNotifications)
          .where(eq(platformNotifications.entityId, String(announcement.id)))).map((r) => r.userId);
        expect(new Set(notifiedUserIds)).toEqual(new Set([member.id, otherMember.id]));
      } finally {
        await db.delete(platformNotifications).where(inArray(platformNotifications.userId, [member.id, otherMember.id]));
        await db.delete(businessAnnouncements).where(eq(businessAnnouncements.businessProfileId, profile.id));
        await db.delete(businessProfiles).where(eq(businessProfiles.id, profile.id));
        await db.delete(organizationMemberships).where(eq(organizationMemberships.organizationId, org.id));
        await db.delete(organizations).where(eq(organizations.id, org.id));
        await db.delete(users).where(inArray(users.id, [member.id, otherMember.id]));
      }
    });
  });
});
