import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import {
  users, emergencyScenarios, incidents, incidentSubjects, incidentDimensions,
  pathwayInstances, stageInstances, pathways, pathwayStages, questions,
} from "../drizzle/schema";
import { eq, inArray } from "drizzle-orm";
import { evaluateCondition } from "./pathwayEngine/evaluateCondition";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `pathway-engine-test-${userId}`, name: "Pathway Engine Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

async function pathwayKeysForDimension(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, dimensionId: number): Promise<string[]> {
  const instances = await db.select().from(pathwayInstances).where(eq(pathwayInstances.dimensionId, dimensionId));
  if (instances.length === 0) return [];
  const pathwayIds = instances.map((pi) => pi.pathwayId);
  const rows = await db.select().from(pathways).where(inArray(pathways.id, pathwayIds));
  return rows.map((p) => p.key).sort();
}

describe("evaluateCondition", () => {
  it("isMinor conditions", () => {
    expect(evaluateCondition("isMinor=true", { isMinor: true })).toBe(true);
    expect(evaluateCondition("isMinor=true", { isMinor: false })).toBe(false);
    expect(evaluateCondition("isMinor=true", {})).toBe(false);
  });

  it("severity conditions", () => {
    expect(evaluateCondition("severity=critical", { severity: "critical" })).toBe(true);
    expect(evaluateCondition("severity=critical", { severity: "low" })).toBe(false);
  });

  it("question-answer conditions", () => {
    expect(evaluateCondition("is_anyone_unconscious=true", { answers: { is_anyone_unconscious: "true" } })).toBe(true);
    expect(evaluateCondition("is_anyone_unconscious=true", { answers: { is_anyone_unconscious: "false" } })).toBe(false);
    expect(evaluateCondition("is_anyone_unconscious=true", {})).toBe(false);
  });

  it("empty/null condition is always active; malformed condition never throws and defaults false", () => {
    expect(evaluateCondition(null, {})).toBe(true);
    expect(evaluateCondition("", {})).toBe(true);
    expect(evaluateCondition("not_a_real_condition", {})).toBe(false);
    expect(() => evaluateCondition("a=b=c", {})).not.toThrow();
  });
});

describe("Pathway / Protocol / Checklist layer (migration 0055) -- Design Gate proof scenarios", () => {
  it("PROOF 1 -- Road Accident: rescue dimension gets immediate_safety+rescue; an added medical dimension independently gets medical_response+ambulance_transport", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-pw-accident-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "road_traffic_accident")).limit(1);
    if (!scenario) throw new Error("road_traffic_accident scenario fixture unavailable");
    const { incident, subject, dimension: rescueDimension } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, description: "Test-only road accident fixture -- should never persist",
    });

    try {
      const rescueKeys = await pathwayKeysForDimension(db, rescueDimension.id);
      expect(rescueKeys).toEqual(["immediate_safety", "rescue"]);

      const medicalDimension = await caller.emergency.addDimension({ subjectId: subject.id, dimensionTypeKey: "medical", severity: "high" });
      const medicalKeys = await pathwayKeysForDimension(db, medicalDimension.id);
      expect(medicalKeys).toEqual(["ambulance_transport", "medical_response"]);

      // Independence: the rescue dimension's own pathways are untouched by
      // the medical dimension's activation (Section 22's parallel-instance
      // property, proven with real data, not just asserted).
      const rescueKeysAfter = await pathwayKeysForDimension(db, rescueDimension.id);
      expect(rescueKeysAfter).toEqual(["immediate_safety", "rescue"]);
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  it("PROOF 2 -- Missing Child: missing_person_search always activates; child_protection activates only when isMinor=true", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporterMinor] = await db.insert(users).values({ openId: `test-only-pw-minor-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const [reporterAdult] = await db.insert(users).values({ openId: `test-only-pw-adult-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const callerMinor = appRouter.createCaller(makeUserContext(reporterMinor.id));
    const callerAdult = appRouter.createCaller(makeUserContext(reporterAdult.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "missing_person")).limit(1);
    if (!scenario) throw new Error("missing_person scenario fixture unavailable");

    const minorReport = await callerMinor.emergency.reportIncident({ scenarioId: scenario.id, isMinor: true, description: "Test-only missing child fixture -- should never persist" });
    const adultReport = await callerAdult.emergency.reportIncident({ scenarioId: scenario.id, isMinor: false, description: "Test-only missing adult fixture -- should never persist" });

    try {
      const minorKeys = await pathwayKeysForDimension(db, minorReport.dimension.id);
      expect(minorKeys).toEqual(["child_protection", "missing_person_search"]);

      const adultKeys = await pathwayKeysForDimension(db, adultReport.dimension.id);
      expect(adultKeys).toEqual(["missing_person_search"]);
    } finally {
      await db.delete(incidents).where(inArray(incidents.id, [minorReport.incident.id, adultReport.incident.id]));
      await db.delete(users).where(inArray(users.id, [reporterMinor.id, reporterAdult.id]));
    }
  });

  it("PROOF 3 -- Theft + Stabbing: police_reporting on the criminal dimension and medical_response/ambulance_transport on the medical dimension run independently, alongside (not instead of) the existing institutional_reports flow", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-pw-theftstab-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "theft")).limit(1);
    if (!scenario) throw new Error("theft scenario fixture unavailable");
    const { incident, subject, dimension: criminalDimension } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, description: "Test-only theft+stabbing pathway fixture -- should never persist",
    });

    try {
      const criminalKeys = await pathwayKeysForDimension(db, criminalDimension.id);
      expect(criminalKeys).toEqual(["police_reporting"]);

      const medicalDimension = await caller.emergency.addDimension({ subjectId: subject.id, dimensionTypeKey: "medical", severity: "critical" });
      const medicalKeys = await pathwayKeysForDimension(db, medicalDimension.id);
      expect(medicalKeys).toEqual(["ambulance_transport", "medical_response"]);

      // This pass adds a pathway WRAPPER around institutional reporting --
      // it must not replace or duplicate it. Task 7's own flow still works
      // unchanged on the same dimension.
      const report = await caller.emergency.createInstitutionalReport({
        dimensionId: criminalDimension.id, institutionType: "police", requestedExplicitly: true,
      });
      expect(report.dimensionId).toBe(criminalDimension.id);
      const criminalKeysAfter = await pathwayKeysForDimension(db, criminalDimension.id);
      expect(criminalKeysAfter).toEqual(["police_reporting"]); // unchanged, not duplicated
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  it("Question branching: answering is_anyone_unconscious advances medical_response's triage stage to apply_first_aid", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-pw-question-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "medical_emergency")).limit(1);
    if (!scenario) throw new Error("medical_emergency scenario fixture unavailable");
    const { incident, dimension } = await caller.emergency.reportIncident({ scenarioId: scenario.id, description: "Test-only question-branching fixture -- should never persist" });

    try {
      const before = await caller.emergency.listPathwaysForDimension({ dimensionId: dimension.id });
      const medicalInstance = before.find((pi: any) => pi.pathway?.key === "medical_response");
      expect(medicalInstance).toBeTruthy();
      const triageStage = medicalInstance!.stages.find((s: any) => s.status === "active");
      expect(triageStage).toBeTruthy();

      await caller.emergency.answerQuestion({ dimensionId: dimension.id, questionKey: "is_anyone_unconscious", answerValue: "true" });
      const advanced = await caller.emergency.advanceStage({ stageInstanceId: triageStage!.id, status: "completed" });
      expect((advanced as any).status).toBe("active"); // the newly-started apply_first_aid stage instance

      const [nextStage] = await db.select().from(pathwayStages).where(eq(pathwayStages.id, (advanced as any).stageId));
      expect(nextStage.key).toBe("apply_first_aid");
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  it("previewPathwaysForScenario: shows real, backend-sourced content for a scenario with no incident/dimension required, and nothing for an unconfigured scenario", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [user] = await db.insert(users).values({ openId: `test-only-pw-preview-${Date.now()}`, name: "Test-only User" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(user.id));

    try {
      const preview = await caller.emergency.previewPathwaysForScenario({ scenarioKey: "medical_emergency" });
      expect(preview.length).toBeGreaterThan(0);
      const medicalEntry = preview.find((p: any) => p.pathway?.key === "medical_response");
      expect(medicalEntry).toBeTruthy();
      const triageStage = medicalEntry!.stages.find((s: any) => s.key === "triage");
      expect(triageStage?.question?.key).toBe("is_anyone_unconscious");
      const firstAidStage = medicalEntry!.stages.find((s: any) => s.key === "apply_first_aid");
      expect(firstAidStage?.protocol?.key).toBe("severe_bleeding");
      expect((firstAidStage!.protocol.stepsJson as any[]).length).toBeGreaterThan(0);

      const searchEntry = preview.find((p: any) => p.pathway?.key === "missing_person_search");
      // medical_emergency's dimension type is "medical", not "missing_person"
      expect(searchEntry).toBeUndefined();

      // An unconfigured scenario (its dimension type, "gbv", has no real
      // pathway binding seeded) must return an empty preview, never a
      // guessed/fabricated one.
      const noPreview = await caller.emergency.previewPathwaysForScenario({ scenarioKey: "domestic_violence" });
      expect(noPreview).toEqual([]);
    } finally {
      await db.delete(users).where(eq(users.id, user.id));
    }
  });
});
