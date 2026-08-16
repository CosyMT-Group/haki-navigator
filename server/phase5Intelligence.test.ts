import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";

describe("Phase 5 Organization & Economic Intelligence Backend", () => {
  it("tracks analytics events with provenance and confidence score", async () => {
    const caller = appRouter.createCaller({
      user: { id: 1, role: "admin", openId: "test", name: "Test Admin" },
      req: { cookies: { sessionId: "test-session" } } as any,
      res: {} as any,
    });

    const result = await caller.phase5Intelligence.trackEvent({
      tenantId: "default",
      organizationId: 2,
      eventType: "discover",
      entityType: "organization",
      entityId: 2,
      channel: "web",
      metadata: { query: "KCB Bank Kenya" },
      provenance: "verified_organization_submission",
      confidenceScore: 99,
      idempotencyKey: `test-idemp-${Date.now()}`,
    });

    expect(result.success).toBe(true);
  });

  it("retrieves semantic metrics with measured data status and provenance", async () => {
    const caller = appRouter.createCaller({
      user: { id: 1, role: "admin", openId: "test", name: "Test Admin" },
      req: { cookies: { sessionId: "test-session" } } as any,
      res: {} as any,
    });

    const metrics = await caller.phase5Intelligence.getSemanticMetrics();
    expect(Array.isArray(metrics)).toBe(true);
    expect(metrics.length).toBeGreaterThan(0);
    expect(metrics[0].metricId).toBeDefined();
    expect(metrics[0].dataStatus).toBe("measured");
    expect(metrics[0].provenance).toBeDefined();
  });
});
