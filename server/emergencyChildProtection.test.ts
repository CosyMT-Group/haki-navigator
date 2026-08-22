import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { users, emergencyScenarios, emergencyDimensionTypes, incidents, incidentSubjects, publicAlerts } from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `child-protection-test-${userId}`, name: "Child Protection Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Emergency Architecture: Child Protection cross-cutting fields (migration
// 0049). Proves child status applies to any subject regardless of
// scenario/dimension, a represented guardian gets real incident-management
// standing, and public alerts are refused specifically for GBV dimensions
// -- not a blanket ban on anything touching a minor.
describe("Emergency child protection (migration 0049)", () => {
  it("a subject can be flagged isMinor with a guardian on any scenario, not just missing-person", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-cp-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const [guardian] = await db.insert(users).values({ openId: `test-only-cp-guardian-${Date.now()}`, name: "Test-only Guardian" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "cardiac_arrest")).limit(1);
    if (!scenario) throw new Error("cardiac_arrest scenario fixture unavailable");

    const { incident, subject } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, isMinor: true, guardianUserId: guardian.id, description: "Test-only child protection fixture -- should never persist",
    });

    try {
      expect(subject.isMinor).toBe(true);
      expect(subject.guardianUserId).toBe(guardian.id);

      // The guardian was never the reporter, yet has real standing on this
      // medical-scenario incident -- child status is cross-cutting, not
      // confined to missing-person cases.
      const guardianCaller = appRouter.createCaller(makeUserContext(guardian.id));
      const addedSubject = await guardianCaller.emergency.addSubject({ incidentId: incident.id, subjectType: "individual" });
      expect(addedSubject.incidentId).toBe(incident.id);

      const strangerCaller = appRouter.createCaller(makeUserContext(996_100_100));
      await expect(strangerCaller.emergency.addSubject({ incidentId: incident.id, subjectType: "individual" }))
        .rejects.toMatchObject({ code: "FORBIDDEN" });
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, guardian.id));
    }
  });

  it("a public alert is refused for a GBV dimension, but allowed for a missing-person dimension", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-cp-gbv-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));

    const [gbvScenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "domestic_violence")).limit(1);
    if (!gbvScenario) throw new Error("domestic_violence scenario fixture unavailable");
    const gbvReport = await caller.emergency.reportIncident({ scenarioId: gbvScenario.id, description: "Test-only GBV fixture -- should never persist" });

    const [missingScenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "missing_person")).limit(1);
    if (!missingScenario) throw new Error("missing_person scenario fixture unavailable");
    const missingReport = await caller.emergency.reportIncident({ scenarioId: missingScenario.id, description: "Test-only missing-person fixture -- should never persist" });

    let missingAlert: Awaited<ReturnType<typeof caller.emergency.draftPublicAlert>> | undefined;
    try {
      await expect(caller.emergency.draftPublicAlert({
        incidentId: gbvReport.incident.id, dimensionId: gbvReport.dimension.id, title: "Test-only", message: "Test-only",
      })).rejects.toMatchObject({ code: "FORBIDDEN" });

      missingAlert = await caller.emergency.draftPublicAlert({
        incidentId: missingReport.incident.id, dimensionId: missingReport.dimension.id, title: "Test-only missing child alert", message: "Test-only: last seen near the market",
      });
      expect(missingAlert.status).toBe("draft");
    } finally {
      if (missingAlert) await db.delete(publicAlerts).where(eq(publicAlerts.id, missingAlert.id));
      await db.delete(incidents).where(eq(incidents.id, gbvReport.incident.id));
      await db.delete(incidents).where(eq(incidents.id, missingReport.incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  it("approving a public alert re-checks the GBV rule at publish time too (defense in depth)", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-cp-defense-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const [gbvScenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "sexual_assault")).limit(1);
    if (!gbvScenario) throw new Error("sexual_assault scenario fixture unavailable");
    const { incident } = await caller.emergency.reportIncident({ scenarioId: gbvScenario.id, description: "Test-only defense-in-depth fixture -- should never persist" });

    const [gbvDimensionType] = await db.select().from(emergencyDimensionTypes).where(eq(emergencyDimensionTypes.key, "gbv")).limit(1);
    if (!gbvDimensionType) throw new Error("gbv dimension type fixture unavailable");

    // Bypass the router's draft-time check by inserting directly, to prove
    // the publish-time check is a real, independent second gate -- not the
    // only thing standing between a GBV case and a public alert.
    const [alert] = await db.insert(publicAlerts).values({
      incidentId: incident.id, dimensionTypeId: gbvDimensionType.id, title: "Test-only", message: "Test-only", createdByUserId: reporter.id,
    } as any).returning();

    const [adminUser] = await db.insert(users).values({ openId: `test-only-cp-admin-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
    const adminCaller = appRouter.createCaller(makeUserContext(adminUser.id, "admin"));

    try {
      await expect(adminCaller.emergency.approvePublicAlert({ alertId: alert.id, expiresAt: new Date(Date.now() + 60_000) }))
        .rejects.toMatchObject({ code: "FORBIDDEN" });

      const [stillDraft] = await db.select().from(publicAlerts).where(eq(publicAlerts.id, alert.id)).limit(1);
      expect(stillDraft!.status).toBe("draft");
    } finally {
      await db.delete(publicAlerts).where(eq(publicAlerts.id, alert.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, adminUser.id));
    }
  });
});
