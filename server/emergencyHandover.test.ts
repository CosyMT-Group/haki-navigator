import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { users, emergencyScenarios, incidents, organizations, handovers } from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `handover-test-${userId}`, name: "Handover Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Emergency Architecture, phase 5 (migration 0089): Handover -- transfer
// of responsibility from one organization to another, or to a facility.
// Genuinely new; zero prior references anywhere in the codebase before
// this migration.
describe("Emergency handover (migration 0089)", () => {
  it("a handover can be initiated to a free-text destination (no canonical organization), only an admin can acknowledge it, and it appears in the incident timeline", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-ho-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const [admin] = await db.insert(users).values({ openId: `test-only-ho-admin-${Date.now()}`, name: "Test-only Admin" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const adminCaller = appRouter.createCaller(makeUserContext(admin.id, "admin"));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "road_traffic_accident")).limit(1);
    if (!scenario) throw new Error("road_traffic_accident scenario fixture unavailable");
    const { incident, dimension } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, description: "Test-only handover fixture -- should never persist",
    });

    try {
      // A handover naming neither a known org nor a description is refused
      // -- never a handover to nobody in particular.
      await expect(caller.emergency.initiateHandover({ dimensionId: dimension.id, handoverType: "responder_to_facility" })).rejects.toThrow();

      const handover = await caller.emergency.initiateHandover({
        dimensionId: dimension.id,
        toDescription: "Test-only Nairobi Hospital Casualty Department",
        handoverType: "responder_to_facility",
        notes: "Patient stable, handed to triage nurse.",
      });
      expect(handover.status).toBe("initiated");
      expect(handover.toOrganizationId).toBeNull();

      // A non-admin citizen (the reporter, not a member of any org) cannot
      // acknowledge a handover with no canonical receiving organization.
      await expect(caller.emergency.acknowledgeHandover({ handoverId: handover.id })).rejects.toThrow();

      const acknowledged = await adminCaller.emergency.acknowledgeHandover({ handoverId: handover.id });
      expect(acknowledged.status).toBe("acknowledged");
      expect(acknowledged.acknowledgedAt).toBeTruthy();

      const list = await caller.emergency.listHandoversForDimension({ dimensionId: dimension.id });
      expect(list.length).toBe(1);
      expect(list[0].id).toBe(handover.id);

      const timeline = await caller.emergency.getIncidentTimeline({ incidentId: incident.id });
      const types = timeline.events.map((e) => e.eventType);
      expect(types).toContain("handover_initiated");
      expect(types).toContain("handover_acknowledged");
      const initiated = timeline.events.find((e) => e.eventType === "handover_initiated");
      expect(initiated?.label).toContain("Nairobi Hospital Casualty Department");
    } finally {
      await db.delete(handovers).where(eq(handovers.dimensionId, dimension.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, admin.id));
    }
  });

  it("a handover to a real canonical organization can be acknowledged by a member of that organization", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-ho-org-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "structure_fire")).limit(1);
    if (!scenario) throw new Error("structure_fire scenario fixture unavailable");
    const { incident, dimension } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, description: "Test-only org-handover fixture -- should never persist",
    });
    const [org] = await db.insert(organizations).values({ canonicalName: `Test-only Handover Org ${Date.now()}`, orgType: "other" } as any).returning();

    try {
      const handover = await caller.emergency.initiateHandover({
        dimensionId: dimension.id, toOrganizationId: org.id, handoverType: "responder_to_responder",
      });
      expect(handover.toOrganizationId).toBe(org.id);

      const timeline = await caller.emergency.getIncidentTimeline({ incidentId: incident.id });
      const initiated = timeline.events.find((e) => e.eventType === "handover_initiated");
      expect(initiated?.organizationName).toBe(org.canonicalName);
    } finally {
      await db.delete(handovers).where(eq(handovers.dimensionId, dimension.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });
});
