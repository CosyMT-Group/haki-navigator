import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import {
  users, emergencyScenarios, incidents, organizations, capabilities,
  responseActions, institutionalReports, externalReferences,
} from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `incident-timeline-test-${userId}`, name: "Incident Timeline Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Unified incident timeline (Emergency Architecture, phase 3): assembles
// the real, already-existing timestamps scattered across incidents/
// responseActions/institutionalReports/externalReferences into one
// chronological view (Section 12's "Reported -> ... -> Resolved"). No new
// event table -- this proves the assembly itself, and that a timestamp
// never set never produces a fabricated event.
describe("Emergency getIncidentTimeline (Emergency Architecture, unified case timeline)", () => {
  it("assembles real events from incident/responseActions/institutionalReports/externalReferences into one ascending-sorted timeline", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-tl-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "structure_fire")).limit(1);
    if (!scenario) throw new Error("structure_fire scenario fixture unavailable");
    const { incident, dimension } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, description: "Test-only timeline fixture -- should never persist",
    });

    const [org] = await db.insert(organizations).values({ canonicalName: `Test-only Timeline Org ${Date.now()}`, orgType: "other" } as any).returning();
    const [capability] = await db.select().from(capabilities).where(eq(capabilities.key, "structural_fire_response")).limit(1);
    if (!capability) throw new Error("structural_fire_response capability fixture unavailable");

    const t0 = new Date(Date.now() - 60_000);
    const [action] = await db.insert(responseActions).values({
      dimensionId: dimension.id, organizationId: org.id, capabilityId: capability.id, status: "completed",
      assignedAt: t0, dispatchedAt: new Date(t0.getTime() + 5_000), onSceneAt: new Date(t0.getTime() + 10_000), completedAt: new Date(t0.getTime() + 20_000),
    } as any).returning();

    const report = await caller.emergency.createInstitutionalReport({ dimensionId: dimension.id, institutionType: "police", requestedExplicitly: true });
    await db.update(institutionalReports).set({ submittedAt: new Date(t0.getTime() + 25_000) }).where(eq(institutionalReports.id, report.id));
    const [ref] = await db.insert(externalReferences).values({
      institutionalReportId: report.id, authority: "HAKI_POLICE_SIMULATOR", referenceType: "OB_NUMBER",
      referenceValue: "TEST/OB/0001", isOfficial: false, environment: "simulation", issuedAt: new Date(t0.getTime() + 26_000),
    } as any).returning();

    try {
      const timeline = await caller.emergency.getIncidentTimeline({ incidentId: incident.id });
      expect(timeline.incidentId).toBe(incident.id);

      const types = timeline.events.map((e) => e.eventType);
      expect(types).toContain("incident_reported");
      expect(types).toContain("responder_assigned");
      expect(types).toContain("responder_dispatched");
      expect(types).toContain("responder_arrived");
      expect(types).toContain("response_completed");
      expect(types).toContain("institutional_report_drafted");
      expect(types).toContain("institutional_report_submitted");
      expect(types).toContain("official_reference_issued");

      // Never a fabricated event: nothing was acknowledged/resolved/closed
      // on the incident itself, and this report was never acknowledged.
      expect(types).not.toContain("incident_acknowledged");
      expect(types).not.toContain("incident_resolved");
      expect(types).not.toContain("institutional_report_acknowledged");

      const assigned = timeline.events.find((e) => e.eventType === "responder_assigned");
      expect(assigned?.organizationName).toBe(org.canonicalName);

      const refEvent = timeline.events.find((e) => e.eventType === "official_reference_issued");
      expect(refEvent?.label).toContain("SIMULATED");
      expect(refEvent?.label).toContain("TEST/OB/0001");

      // Ascending chronological order.
      const timestamps = timeline.events.map((e) => new Date(e.timestamp).getTime());
      for (let i = 1; i < timestamps.length; i++) expect(timestamps[i]).toBeGreaterThanOrEqual(timestamps[i - 1]);
    } finally {
      await db.delete(externalReferences).where(eq(externalReferences.id, ref.id));
      await db.delete(responseActions).where(eq(responseActions.id, action.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  it("a stranger with no relationship to the incident is forbidden from reading its timeline", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-tl-owner-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const [stranger] = await db.insert(users).values({ openId: `test-only-tl-stranger-${Date.now()}`, name: "Test-only Stranger" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const strangerCaller = appRouter.createCaller(makeUserContext(stranger.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "structure_fire")).limit(1);
    if (!scenario) throw new Error("structure_fire scenario fixture unavailable");
    const { incident } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, description: "Test-only stranger-forbidden timeline fixture -- should never persist",
    });

    try {
      await expect(strangerCaller.emergency.getIncidentTimeline({ incidentId: incident.id })).rejects.toThrow();
      // The owner can, of course.
      const timeline = await caller.emergency.getIncidentTimeline({ incidentId: incident.id });
      expect(timeline.incidentId).toBe(incident.id);
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, stranger.id));
    }
  });
});
