import { describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import fs from "node:fs";
import path from "node:path";
import { appRouter } from "./routers";
import { getDb } from "./db";
import { accessibilityReports, businessAnnouncements, businessProfiles, organizationAnnouncementEvents } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";

function makeContext(userId: number): TrpcContext {
  return {
    user: {
      id: userId,
      openId: `durable-accessibility-${userId}`,
      name: `Durable Accessibility ${userId}`,
      email: `durable-accessibility-${userId}@example.test`,
      role: "user",
    } as any,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("durable organization analytics and accessibility reporting", () => {
  it("writes organization announcement events to the isolated database and reports durable analytics", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable for durable analytics regression");
    const sessionToken = `durable-event-${Date.now()}`;
    const caller = appRouter.createCaller(makeContext(8101));
    const [profile] = await db.select().from(businessProfiles).limit(1);
    if (!profile) throw new Error("Organization profile fixture unavailable");
    const [announcement] = await db.insert(businessAnnouncements).values({
      businessProfileId: profile.id,
      businessName: profile.name,
      title: `Durable analytics announcement ${Date.now()}`,
      summary: "Canonical test announcement.",
      content: "Canonical test announcement content.",
    }).returning();

    const write = await caller.notifications.trackAnnouncementEvent({
      announcementId: announcement.id,
      eventType: "view",
      sessionToken,
    });
    const persisted = await db
      .select()
      .from(organizationAnnouncementEvents)
      .where(eq(organizationAnnouncementEvents.sessionToken, sessionToken));
    const analytics = await caller.notifications.getOrganizationAnalytics({ businessProfileId: profile.id });

    expect(write.persistence).toBe("durable");
    expect(persisted).toHaveLength(1);
    expect(persisted[0]?.announcementId).toBe(announcement.id);
    expect(analytics.analyticsPersistence).toBe("durable");
    expect(analytics.analyticsDataSource).toBe("organization_announcement_events");
  }, 60000); // first DB-touching test in this file pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("stores an authenticated barrier report with a validated target reference", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable for accessibility report regression");
    const userId = 8102;
    const targetReference = `Accessibility page /navigate ${Date.now()}`;
    const caller = appRouter.createCaller(makeContext(userId));

    // targetId is intentionally omitted (MASTER/10 Track 5.4) — no lookup UI
    // exists to resolve a real record ID from targetReference, and the
    // procedure must never substitute a fake placeholder for a missing one.
    await caller.accessibility.submitReport({
      targetType: "digital_service",
      targetReference,
      accessibilityType: "visual",
      issueDescription: "The required controls do not expose a readable accessible name.",
      suggestedImprovement: "Provide a concise accessible label for each control.",
    });

    const reports = await db
      .select()
      .from(accessibilityReports)
      .where(and(eq(accessibilityReports.userId, userId), eq(accessibilityReports.targetReference, targetReference)));

    expect(reports).toHaveLength(1);
    expect(reports[0]?.status).toBe("reported");
    expect(reports[0]?.accessibilityType).toBe("visual");
    // Must be genuinely absent, never a fabricated placeholder like 0.
    expect(reports[0]?.targetId).toBeNull();
  });

  it("keeps the barrier-report interface sign-in-aware and accessible", () => {
    const source = fs.readFileSync(path.resolve(process.cwd(), "client/src/pages/AccessibilityHub.tsx"), "utf8");

    expect(source).toContain("Sign in to report");
    expect(source).toContain("accessibility-barrier-report-form");
    expect(source).toContain("aria-expanded={isReportFormOpen}");
    expect(source).toContain("targetReference");
    expect(source).toContain('role="status"');
    expect(source).toContain("Submitting your report");
    // MASTER/10 Track 5.4: must never send a fabricated placeholder targetId.
    expect(source).not.toContain("targetId: 0");
  });
});
