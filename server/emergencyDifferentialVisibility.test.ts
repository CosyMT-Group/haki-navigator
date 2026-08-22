import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import {
  organizations, organizationMemberships, organizationCapabilities, capabilities, users,
  emergencyScenarios, incidents, incidentDimensions,
} from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `diff-vis-test-${userId}`, name: "Differential Visibility Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Emergency Architecture: real per-dimension differential visibility for
// getIncident, the follow-up explicitly deferred since migration 0041.
// No new migration -- built entirely on privacyClassification,
// guardianUserId, response_actions, and organizationMemberships, all of
// which already existed.
describe("Emergency getIncident differential visibility", () => {
  it("a subject's guardian sees that subject's dimensions in full, but not an unrelated subject's sensitive dimension", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-dv-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const [guardianA] = await db.insert(users).values({ openId: `test-only-dv-guardian-a-${Date.now()}`, name: "Test-only Guardian A" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "road_traffic_accident")).limit(1);
    if (!scenario) throw new Error("road_traffic_accident scenario fixture unavailable");

    const { incident, subject: subjectA } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, guardianUserId: guardianA.id, description: "Test-only differential-visibility fixture -- should never persist",
    });
    const subjectB = await caller.emergency.addSubject({ incidentId: incident.id, subjectType: "individual" });
    const dimensionB = await caller.emergency.addDimension({ subjectId: subjectB.id, dimensionTypeKey: "medical", privacyClassification: "sensitive" });

    try {
      const guardianCaller = appRouter.createCaller(makeUserContext(guardianA.id));
      const view = await guardianCaller.emergency.getIncident({ id: incident.id });

      const seenSubjectIds = view.subjects.map((s) => s.id);
      expect(seenSubjectIds).toContain(subjectA.id);
      expect(seenSubjectIds).not.toContain(subjectB.id);

      const seenSubjectA = view.subjects.find((s) => s.id === subjectA.id)!;
      expect(seenSubjectA.dimensions.length).toBeGreaterThan(0);

      // A total stranger with no guardian/responder standing is still forbidden.
      const strangerCaller = appRouter.createCaller(makeUserContext(997_100_100));
      await expect(strangerCaller.emergency.getIncident({ id: incident.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, guardianA.id));
    }
  });

  it("a 'standard' privacy dimension is visible to anyone with any standing on the incident, even on an unrelated subject", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-dv-std-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const [guardianA] = await db.insert(users).values({ openId: `test-only-dv-std-guardian-${Date.now()}`, name: "Test-only Guardian" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "earthquake")).limit(1);
    if (!scenario) throw new Error("earthquake scenario fixture unavailable");

    const { incident, subject: subjectA } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, guardianUserId: guardianA.id, description: "Test-only standard-dimension fixture -- should never persist",
    });
    const subjectB = await caller.emergency.addSubject({ incidentId: incident.id, subjectType: "infrastructure", displayLabel: "Test-only structure" });
    // Default privacyClassification is "standard" when not specified.
    const dimensionB = await caller.emergency.addDimension({ subjectId: subjectB.id, dimensionTypeKey: "rescue" });

    try {
      const guardianCaller = appRouter.createCaller(makeUserContext(guardianA.id));
      const view = await guardianCaller.emergency.getIncident({ id: incident.id });

      const seenSubjectB = view.subjects.find((s) => s.id === subjectB.id);
      expect(seenSubjectB).toBeTruthy();
      expect(seenSubjectB!.dimensions.some((d) => d.id === dimensionB.id)).toBe(true);
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, guardianA.id));
    }
  });

  it("a responder sees only the dimension its organization is actively assigned to, not a sibling sensitive dimension on the same subject", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-dv-resp-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const [responder] = await db.insert(users).values({ openId: `test-only-dv-responder-${Date.now()}`, name: "Test-only Responder" } as any).returning();
    const [org] = await db.insert(organizations).values({ canonicalName: `Test-only Diff-Vis Org ${Date.now()}`, orgType: "other" } as any).returning();
    const [traumaCare] = await db.select().from(capabilities).where(eq(capabilities.key, "trauma_care")).limit(1);
    if (!traumaCare) throw new Error("trauma_care capability fixture unavailable");
    const membership = await db.insert(organizationMemberships).values({ organizationId: org.id, userId: responder.id, role: "editor", status: "active" } as any).returning();
    const claim = await db.insert(organizationCapabilities).values({ organizationId: org.id, capabilityId: traumaCare.id } as any).returning();

    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "physical_assault_or_threat")).limit(1);
    if (!scenario) throw new Error("physical_assault_or_threat scenario fixture unavailable");
    const { incident, subject, dimension: criminalDimension } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, description: "Test-only responder-visibility fixture -- should never persist",
    });
    const medicalDimension = await caller.emergency.addDimension({ subjectId: subject.id, dimensionTypeKey: "medical", privacyClassification: "sensitive" });

    const responderCaller = appRouter.createCaller(makeUserContext(responder.id));
    await responderCaller.emergency.assignResponse({ dimensionId: medicalDimension.id, organizationId: org.id, capabilityKey: "trauma_care" });

    try {
      const view = await responderCaller.emergency.getIncident({ id: incident.id });
      const seenSubject = view.subjects.find((s) => s.id === subject.id);
      expect(seenSubject).toBeTruthy();
      const seenDimensionIds = seenSubject!.dimensions.map((d) => d.id);
      expect(seenDimensionIds).toContain(medicalDimension.id);
      // criminalDimension is the incident's own auto-created 'criminal_security'
      // dimension (from the scenario), not assigned to this responder -- mark
      // it restricted and confirm it never leaks through.
      await db.update(incidentDimensions).set({ privacyClassification: "restricted" }).where(eq(incidentDimensions.id, criminalDimension.id));
      const view2 = await responderCaller.emergency.getIncident({ id: incident.id });
      const seenSubject2 = view2.subjects.find((s) => s.id === subject.id)!;
      expect(seenSubject2.dimensions.map((d) => d.id)).not.toContain(criminalDimension.id);
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(organizationCapabilities).where(eq(organizationCapabilities.id, claim[0]!.id));
      await db.delete(organizationMemberships).where(eq(organizationMemberships.id, membership[0]!.id));
      await db.delete(organizations).where(eq(organizations.id, org.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, responder.id));
    }
  });

  it("the incident owner and an admin still see everything, unfiltered", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-dv-owner-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "flood")).limit(1);
    if (!scenario) throw new Error("flood scenario fixture unavailable");
    const { incident, subject } = await caller.emergency.reportIncident({ scenarioId: scenario.id, description: "Test-only owner-visibility fixture -- should never persist" });
    const restrictedDimension = await caller.emergency.addDimension({ subjectId: subject.id, dimensionTypeKey: "medical", privacyClassification: "restricted" });

    try {
      const ownerView = await caller.emergency.getIncident({ id: incident.id });
      const ownerSeen = ownerView.subjects.find((s) => s.id === subject.id)!;
      expect(ownerSeen.dimensions.map((d) => d.id)).toContain(restrictedDimension.id);

      const [adminUser] = await db.insert(users).values({ openId: `test-only-dv-admin-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
      const adminCaller = appRouter.createCaller(makeUserContext(adminUser.id, "admin"));
      const adminView = await adminCaller.emergency.getIncident({ id: incident.id });
      const adminSeen = adminView.subjects.find((s) => s.id === subject.id)!;
      expect(adminSeen.dimensions.map((d) => d.id)).toContain(restrictedDimension.id);

      await db.delete(users).where(eq(users.id, adminUser.id));
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });
});
