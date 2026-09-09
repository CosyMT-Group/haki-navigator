import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import {
  organizations, capabilities, organizationCapabilities, organizationMemberships, users,
  emergencyScenarios, emergencyDimensionTypes, incidents, incidentSubjects, incidentDimensions,
  responseActions,
} from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `incident-subject-test-${userId}`, name: "Incident Subject Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Migration 0041: IncidentSubject / IncidentDimension. Closes the four
// Final Fit Test criteria the production-fit audit failed over "one
// incident, multiple subjects" and "one subject, multiple independently-
// closable dimensions." response_actions now attaches to a dimension, not
// the whole incident (see emergencyResponseAction.test.ts and
// emergencyRouterIntegration.test.ts for that side of the coverage).
describe("Emergency incident subject/dimension model (migration 0041)", () => {
  it("one incident can hold multiple individual subjects (six-victim road accident)", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-multisubject-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();

    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const { incident, subject: firstSubject } = await caller.emergency.reportIncident({
      scenarioId: (await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "road_traffic_accident")).limit(1))[0]!.id,
      description: "Test-only multi-subject fixture -- should never persist",
    });

    try {
      const extraSubjects = [];
      for (let i = 0; i < 5; i++) {
        extraSubjects.push(await caller.emergency.addSubject({ incidentId: incident.id, subjectType: "individual", identificationStatus: "unidentified" }));
      }
      const allSubjects = await db.select().from(incidentSubjects).where(eq(incidentSubjects.incidentId, incident.id));
      expect(allSubjects.length).toBe(6); // the auto-created one + 5 more
      expect(new Set(allSubjects.map((s) => s.id)).size).toBe(6);
      expect(allSubjects.map((s) => s.id)).toContain(firstSubject.id);
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("one subject can hold multiple independently-closable dimensions (stabbing: medical + criminal_security)", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-multidim-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "physical_assault_or_threat")).limit(1);
    if (!scenario) throw new Error("physical_assault_or_threat scenario fixture unavailable");
    const { incident, subject, dimension: criminalDimension } = await caller.emergency.reportIncident({
      scenarioId: scenario.id,
      description: "Test-only multi-dimension fixture -- should never persist",
    });

    try {
      const medicalDimension = await caller.emergency.addDimension({ subjectId: subject.id, dimensionTypeKey: "medical", severity: "high" });
      expect(medicalDimension.id).not.toBe(criminalDimension.id);

      const closedMedical = await caller.emergency.updateDimensionStatus({ dimensionId: medicalDimension.id, status: "resolved" });
      expect(closedMedical.status).toBe("resolved");
      expect(closedMedical.closedAt).toBeTruthy();

      // Closing one dimension does not affect the sibling dimension.
      const [stillOpenCriminal] = await db.select().from(incidentDimensions).where(eq(incidentDimensions.id, criminalDimension.id)).limit(1);
      expect(stillOpenCriminal!.status).toBe("open");
      expect(stillOpenCriminal!.closedAt).toBeNull();
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("a population subject can be created with an estimated count (flood)", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-population-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "flood")).limit(1);
    if (!scenario) throw new Error("flood scenario fixture unavailable");
    const { incident } = await caller.emergency.reportIncident({ scenarioId: scenario.id, description: "Test-only population fixture -- should never persist" });

    try {
      const populationSubject = await caller.emergency.addSubject({
        incidentId: incident.id, subjectType: "population", estimatedCount: 40, displayLabel: "Test-only Kibera Zone 3 residents",
      });
      expect(populationSubject.subjectType).toBe("population");
      expect(populationSubject.estimatedCount).toBe(40);
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("a subject cannot hold two simultaneous active dimensions of the same type, but can reopen one after closure", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [incident] = await db.insert(incidents).values({
      scenarioId: (await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "medical_emergency")).limit(1))[0]!.id,
      description: "Test-only duplicate-dimension fixture -- should never persist",
    } as any).returning();
    const [subject] = await db.insert(incidentSubjects).values({ incidentId: incident.id, subjectType: "individual" } as any).returning();
    const [medical] = await db.select().from(emergencyDimensionTypes).where(eq(emergencyDimensionTypes.key, "medical")).limit(1);
    if (!medical) throw new Error("medical dimension fixture unavailable");

    try {
      const [first] = await db.insert(incidentDimensions).values({ subjectId: subject.id, dimensionTypeId: medical.id } as any).returning();

      await expect(
        db.insert(incidentDimensions).values({ subjectId: subject.id, dimensionTypeId: medical.id } as any),
      ).rejects.toThrow();

      await db.update(incidentDimensions).set({ status: "closed", closedAt: new Date() }).where(eq(incidentDimensions.id, first.id));

      const [reopened] = await db.insert(incidentDimensions).values({ subjectId: subject.id, dimensionTypeId: medical.id } as any).returning();
      expect(reopened.status).toBe("open");
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
    }
  });

  it("deleting an incident cascades through its subjects to their dimensions", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [incident] = await db.insert(incidents).values({
      scenarioId: (await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "earthquake")).limit(1))[0]!.id,
      description: "Test-only cascade fixture -- should never persist",
    } as any).returning();
    const [subject] = await db.insert(incidentSubjects).values({ incidentId: incident.id, subjectType: "infrastructure", displayLabel: "Test-only structure" } as any).returning();
    const [rescue] = await db.select().from(emergencyDimensionTypes).where(eq(emergencyDimensionTypes.key, "rescue")).limit(1);
    if (!rescue) throw new Error("rescue dimension fixture unavailable");
    const [dimension] = await db.insert(incidentDimensions).values({ subjectId: subject.id, dimensionTypeId: rescue.id } as any).returning();

    await db.delete(incidents).where(eq(incidents.id, incident.id));

    const remainingSubjects = await db.select().from(incidentSubjects).where(eq(incidentSubjects.id, subject.id));
    const remainingDimensions = await db.select().from(incidentDimensions).where(eq(incidentDimensions.id, dimension.id));
    expect(remainingSubjects.length).toBe(0);
    expect(remainingDimensions.length).toBe(0);
  });

  it("a stranger cannot add a subject or dimension; the incident's reporter, an admin, and an active responder org member all can", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [reporter] = await db.insert(users).values({ openId: `test-only-auth-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const [responder] = await db.insert(users).values({ openId: `test-only-auth-responder-${Date.now()}`, name: "Test-only Responder" } as any).returning();
    const [org] = await db.insert(organizations).values({ canonicalName: `Test-only Auth Org ${Date.now()}`, orgType: "other" } as any).returning();
    const [traumaCare] = await db.select().from(capabilities).where(eq(capabilities.key, "trauma_care")).limit(1);
    if (!traumaCare) throw new Error("trauma_care capability fixture unavailable");

    const reporterCaller = appRouter.createCaller(makeUserContext(reporter.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "medical_emergency")).limit(1);
    if (!scenario) throw new Error("medical_emergency scenario fixture unavailable");
    const { incident, subject, dimension } = await reporterCaller.emergency.reportIncident({ scenarioId: scenario.id, description: "Test-only auth fixture -- should never persist" });

    const membership = await db.insert(organizationMemberships).values({ organizationId: org.id, userId: responder.id, role: "editor", status: "active" } as any).returning();
    const claim = await db.insert(organizationCapabilities).values({ organizationId: org.id, capabilityId: traumaCare.id } as any).returning();

    try {
      const strangerCaller = appRouter.createCaller(makeUserContext(991_900_100));
      await expect(strangerCaller.emergency.addSubject({ incidentId: incident.id, subjectType: "individual" })).rejects.toMatchObject({ code: "FORBIDDEN" });

      // The owner (reporter) can.
      const ownerSubject = await reporterCaller.emergency.addSubject({ incidentId: incident.id, subjectType: "individual" });
      expect(ownerSubject.incidentId).toBe(incident.id);

      // An admin can.
      const adminCaller = appRouter.createCaller(makeUserContext(991_900_101, "admin"));
      const adminSubject = await adminCaller.emergency.addSubject({ incidentId: incident.id, subjectType: "individual" });
      expect(adminSubject.incidentId).toBe(incident.id);

      // Before the org has a response_action on this incident, its member cannot manage it.
      const responderCaller = appRouter.createCaller(makeUserContext(responder.id));
      await expect(responderCaller.emergency.addSubject({ incidentId: incident.id, subjectType: "individual" })).rejects.toMatchObject({ code: "FORBIDDEN" });

      // Once the org is actually responding to this incident's dimension, its member can.
      await responderCaller.emergency.assignResponse({ dimensionId: dimension.id, organizationId: org.id, capabilityKey: "trauma_care" });
      const responderSubject = await responderCaller.emergency.addSubject({ incidentId: incident.id, subjectType: "individual" });
      expect(responderSubject.incidentId).toBe(incident.id);
    } finally {
      await db.delete(responseActions).where(eq(responseActions.dimensionId, dimension.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(organizationCapabilities).where(eq(organizationCapabilities.id, claim[0]!.id));
      await db.delete(organizationMemberships).where(eq(organizationMemberships.id, membership[0]!.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, responder.id));
    }
  });

  // Backs the admin console's "Update identification" action (client/src/
  // pages/AdminEmergency.tsx) -- the honest path from "unidentified" to
  // "identified" as a real name/detail becomes known.
  it("updateSubject lets the incident owner or admin change identification status and display label; a stranger cannot", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-updatesubject-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "missing_person")).limit(1);
    if (!scenario) throw new Error("missing_person scenario fixture unavailable");
    const { incident, subject } = await caller.emergency.reportIncident({ scenarioId: scenario.id, subjectType: "individual", description: "Test-only update-subject fixture" });
    expect(subject.identificationStatus).toBe("unidentified");

    try {
      const strangerCaller = appRouter.createCaller(makeUserContext(991_950_150));
      await expect(strangerCaller.emergency.updateSubject({ subjectId: subject.id, identificationStatus: "identified" }))
        .rejects.toMatchObject({ code: "FORBIDDEN" });

      const updated = await caller.emergency.updateSubject({ subjectId: subject.id, identificationStatus: "identified", displayLabel: "Test-only Real Name" });
      expect(updated.identificationStatus).toBe("identified");
      expect(updated.displayLabel).toBe("Test-only Real Name");
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)
});
