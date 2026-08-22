import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import {
  responseActions, incidents, incidentSubjects, incidentDimensions,
  emergencyScenarios, organizations, capabilities,
} from "../drizzle/schema";
import { eq } from "drizzle-orm";

// Emergency Architecture Phase 5 (migration 0037, restructured 0041):
// ResponseAction -- the link between an incident DIMENSION, the
// organization responding, and the capability it is responding with.
// This table is empty by design in production; these tests insert and
// clean up test-only fixtures, never leaving rows behind.
describe("Emergency Architecture Phase 5 — response action (migrations 0037/0041)", () => {
  async function makeDimension(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, scenarioKey: string) {
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, scenarioKey)).limit(1);
    if (!scenario) throw new Error(`${scenarioKey} scenario fixture unavailable`);
    const [incident] = await db.insert(incidents).values({
      scenarioId: scenario.id,
      description: "Test-only Phase 5 fixture -- should never persist",
    } as any).returning();
    const [subject] = await db.insert(incidentSubjects).values({
      incidentId: incident.id, subjectType: "individual",
    } as any).returning();
    const [dimension] = await db.insert(incidentDimensions).values({
      subjectId: subject.id, dimensionTypeId: scenario.dimensionTypeId,
    } as any).returning();
    return { incident, subject, dimension };
  }

  it("an organization can be assigned a capability response to a dimension, defaulting to status 'assigned'", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const { incident, dimension } = await makeDimension(db, "structure_fire");
    const [org] = await db.insert(organizations).values({
      canonicalName: `Test-only Response Org ${Date.now()}`, orgType: "other",
    } as any).returning();
    const [structuralFire] = await db.select().from(capabilities).where(eq(capabilities.key, "structural_fire_response")).limit(1);
    if (!structuralFire) throw new Error("structural_fire_response capability fixture unavailable");

    try {
      const [action] = await db.insert(responseActions).values({
        dimensionId: dimension.id, organizationId: org.id, capabilityId: structuralFire.id,
      } as any).returning();
      expect(action.status).toBe("assigned");
      expect(action.assignedAt).toBeTruthy();

      await db.delete(responseActions).where(eq(responseActions.id, action.id));
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
    }
  });

  it("the same org+capability cannot be double-assigned to the same dimension while active, but can be reassigned after the prior one completes", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const { incident, dimension } = await makeDimension(db, "medical_emergency");
    const [org] = await db.insert(organizations).values({
      canonicalName: `Test-only Reassign Org ${Date.now()}`, orgType: "other",
    } as any).returning();
    const [traumaCare] = await db.select().from(capabilities).where(eq(capabilities.key, "trauma_care")).limit(1);
    if (!traumaCare) throw new Error("trauma_care capability fixture unavailable");

    try {
      const [first] = await db.insert(responseActions).values({
        dimensionId: dimension.id, organizationId: org.id, capabilityId: traumaCare.id,
      } as any).returning();

      await expect(
        db.insert(responseActions).values({
          dimensionId: dimension.id, organizationId: org.id, capabilityId: traumaCare.id,
        } as any),
      ).rejects.toThrow();

      await db.update(responseActions).set({ status: "completed", completedAt: new Date() }).where(eq(responseActions.id, first.id));

      const [second] = await db.insert(responseActions).values({
        dimensionId: dimension.id, organizationId: org.id, capabilityId: traumaCare.id,
      } as any).returning();
      expect(second.status).toBe("assigned");

      await db.delete(responseActions).where(eq(responseActions.dimensionId, dimension.id));
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
    }
  });

  it("deleting the incident cascades through subject -> dimension -> response actions, but the organization and capability cannot be deleted while referenced", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const { incident, dimension } = await makeDimension(db, "flood");
    const [org] = await db.insert(organizations).values({
      canonicalName: `Test-only Cascade Response Org ${Date.now()}`, orgType: "other",
    } as any).returning();
    const [waterRescue] = await db.select().from(capabilities).where(eq(capabilities.key, "water_rescue")).limit(1);
    if (!waterRescue) throw new Error("water_rescue capability fixture unavailable");

    const [action] = await db.insert(responseActions).values({
      dimensionId: dimension.id, organizationId: org.id, capabilityId: waterRescue.id,
    } as any).returning();

    try {
      await expect(db.delete(organizations).where(eq(organizations.id, org.id))).rejects.toThrow();
      await expect(db.delete(capabilities).where(eq(capabilities.id, waterRescue.id))).rejects.toThrow();

      await db.delete(incidents).where(eq(incidents.id, incident.id));
      const remaining = await db.select().from(responseActions).where(eq(responseActions.id, action.id));
      expect(remaining.length).toBe(0);
    } finally {
      await db.delete(responseActions).where(eq(responseActions.id, action.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
    }
  });
});
