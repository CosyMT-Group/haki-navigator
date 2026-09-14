import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { users, emergencyScenarios, incidents } from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `incident-status-test-${userId}`, name: "Incident Status Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Emergency Architecture: updateIncidentStatus -- a real gap found by
// direct browser end-to-end testing (report -> admin acknowledges ->
// admin resolves -> citizen sees "Resolved"). Before this, nothing
// anywhere in the router ever set incidents.acknowledgedAt/resolvedAt/
// closedAt -- updateDimensionStatus only ever touched the dimension row.
// getIncidentTimeline and the citizen-facing status polling both read
// these fields; this is what actually writes them.
describe("Emergency updateIncidentStatus", () => {
  it("moves an incident through reported -> acknowledged -> resolved with real, non-overwritten timestamps, and a stranger cannot", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-is-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const [stranger] = await db.insert(users).values({ openId: `test-only-is-stranger-${Date.now()}`, name: "Test-only Stranger" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const strangerCaller = appRouter.createCaller(makeUserContext(stranger.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "structure_fire")).limit(1);
    if (!scenario) throw new Error("structure_fire scenario fixture unavailable");
    const { incident } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, description: "Test-only incident status fixture -- should never persist",
    });

    try {
      await expect(strangerCaller.emergency.updateIncidentStatus({ incidentId: incident.id, status: "acknowledged" })).rejects.toThrow();

      const acknowledged = await caller.emergency.updateIncidentStatus({ incidentId: incident.id, status: "acknowledged" });
      expect(acknowledged.status).toBe("acknowledged");
      expect(acknowledged.acknowledgedAt).toBeTruthy();
      expect(acknowledged.resolvedAt).toBeFalsy();
      const firstAckAt = acknowledged.acknowledgedAt;

      // Re-acknowledging must never overwrite the original acknowledgment
      // time -- it records the FIRST acknowledgment, not the latest touch.
      await new Promise((r) => setTimeout(r, 20));
      const reAcknowledged = await caller.emergency.updateIncidentStatus({ incidentId: incident.id, status: "acknowledged" });
      expect(reAcknowledged.acknowledgedAt?.getTime?.() ?? reAcknowledged.acknowledgedAt).toEqual(firstAckAt?.getTime?.() ?? firstAckAt);

      const resolved = await caller.emergency.updateIncidentStatus({ incidentId: incident.id, status: "resolved" });
      expect(resolved.status).toBe("resolved");
      expect(resolved.resolvedAt).toBeTruthy();
      expect(resolved.acknowledgedAt).toBeTruthy(); // untouched by the later transition

      const timeline = await caller.emergency.getIncidentTimeline({ incidentId: incident.id });
      const types = timeline.events.map((e) => e.eventType);
      expect(types).toContain("incident_reported");
      expect(types).toContain("incident_acknowledged");
      expect(types).toContain("incident_resolved");
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, stranger.id));
    }
  });

  it("a false_report stamps both resolvedAt and closedAt, matching how the admin UI treats it as a terminal state", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-is-false-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "structure_fire")).limit(1);
    if (!scenario) throw new Error("structure_fire scenario fixture unavailable");
    const { incident } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, description: "Test-only false-report fixture -- should never persist",
    });

    try {
      const updated = await caller.emergency.updateIncidentStatus({ incidentId: incident.id, status: "false_report" });
      expect(updated.status).toBe("false_report");
      expect(updated.resolvedAt).toBeTruthy();
      expect(updated.closedAt).toBeTruthy();
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });
});
