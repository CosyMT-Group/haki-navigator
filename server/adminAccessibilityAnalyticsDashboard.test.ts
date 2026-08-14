import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function makeContext(userId: number, role: "user" | "admin"): TrpcContext {
  return {
    user: {
      id: userId,
      openId: `admin-accessibility-${role}-${userId}`,
      name: `Admin Accessibility ${role}`,
      email: `admin-accessibility-${role}-${userId}@example.test`,
      role,
    } as any,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("admin accessibility review queue and durable analytics dashboard", () => {
  it("lets an administrator triage a submitted barrier report while rejecting a non-admin review request", async () => {
    const reportOwner = appRouter.createCaller(makeContext(9201, "user"));
    const administrator = appRouter.createCaller(makeContext(9202, "admin"));
    const nonAdmin = appRouter.createCaller(makeContext(9203, "user"));
    const targetReference = `Review queue target ${Date.now()}`;

    await reportOwner.accessibility.submitReport({
      targetType: "digital_service",
      targetId: 0,
      targetReference,
      accessibilityType: "cognitive",
      issueDescription: "The form labels are not clear enough to complete the required task.",
    });

    await expect(nonAdmin.accessibility.adminListReports()).rejects.toMatchObject({ code: "FORBIDDEN" });
    const reports = await administrator.accessibility.adminListReports();
    const report = reports.find((item) => item.targetReference === targetReference);
    expect(report).toBeDefined();

    await administrator.accessibility.adminUpdateReportStatus({ id: report!.id, status: "under_review" });
    const updated = (await administrator.accessibility.adminListReports()).find((item) => item.id === report!.id);
    expect(updated?.status).toBe("under_review");
  });

  it("keeps the review queue searchable and the organization dashboard scoped to durable event provenance", () => {
    const queueSource = fs.readFileSync(path.resolve(process.cwd(), "client/src/pages/AdminAccessibility.tsx"), "utf8");
    const dashboardSource = fs.readFileSync(path.resolve(process.cwd(), "client/src/components/OrganizationAnalyticsDashboard.tsx"), "utf8");
    const adminAnalyticsSource = fs.readFileSync(path.resolve(process.cwd(), "client/src/pages/AdminAnalytics.tsx"), "utf8");

    expect(queueSource).toContain("Search report, service, location, or ID");
    expect(queueSource).toContain("Reported context");
    expect(queueSource).toContain("aria-pressed={statusFilter === value}");
    expect(dashboardSource).toContain("analyticsPersistence");
    expect(dashboardSource).toContain("recordedEventCount");
    expect(dashboardSource).toContain("businessProfileId");
    expect(dashboardSource).toContain("Actionable review");
    expect(adminAnalyticsSource).toContain('value="organizations"');
    expect(adminAnalyticsSource).toContain("OrganizationAnalyticsDashboard");
  });
});
