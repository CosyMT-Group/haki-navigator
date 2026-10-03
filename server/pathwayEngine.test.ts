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
  it("PROOF 1 -- Road Accident: rescue dimension gets immediate_safety+rescue(+road_traffic_accident_response_pathway since 0087); an added medical dimension independently gets medical_response+ambulance_transport", async () => {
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
      // Migration 0087 added a scenario-scoped road_traffic_accident_response_pathway
      // binding, additive on top of the generic immediate_safety+rescue pair this
      // proof originally verified alone -- same layering discipline as 0085's own
      // PROOF 3 (theft: police_reporting + robbery_response).
      const rescueKeys = await pathwayKeysForDimension(db, rescueDimension.id);
      expect(rescueKeys).toEqual(["immediate_safety", "rescue", "road_traffic_accident_response_pathway"]);

      const medicalDimension = await caller.emergency.addDimension({ subjectId: subject.id, dimensionTypeKey: "medical", severity: "high" });
      const medicalKeys = await pathwayKeysForDimension(db, medicalDimension.id);
      expect(medicalKeys).toEqual(["ambulance_transport", "medical_response"]);

      // Independence: the rescue dimension's own pathways are untouched by
      // the medical dimension's activation (Section 22's parallel-instance
      // property, proven with real data, not just asserted).
      const rescueKeysAfter = await pathwayKeysForDimension(db, rescueDimension.id);
      expect(rescueKeysAfter).toEqual(["immediate_safety", "rescue", "road_traffic_accident_response_pathway"]);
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
      // "theft" now also carries a scenario-scoped binding to robbery_response
      // (migration 0085), layered additively on top of the pre-existing
      // dimension-level police_reporting binding (0055) -- both activate.
      const criminalKeys = await pathwayKeysForDimension(db, criminalDimension.id);
      expect(criminalKeys).toEqual(["police_reporting", "robbery_response"]);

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
      expect(criminalKeysAfter).toEqual(["police_reporting", "robbery_response"]); // unchanged, not duplicated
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

      // An unconfigured scenario key must return an empty preview, never a
      // guessed/fabricated one. Previously used the real "domestic_violence"
      // scenario as the unconfigured example (its dimension type, "gbv", had
      // no pathway binding at all) -- migration 0086 gave it real content,
      // so this now asserts against a scenario key that structurally cannot
      // exist, which is the more durable form of the same guarantee.
      const noPreview = await caller.emergency.previewPathwaysForScenario({ scenarioKey: "test-only-nonexistent-scenario-key" });
      expect(noPreview).toEqual([]);
    } finally {
      await db.delete(users).where(eq(users.id, user.id));
    }
  });
});

describe("Scenario-specific playbooks (migration 0085)", () => {
  // Each of these scenarios shares the "rescue" (or "criminal_security")
  // dimension type with several others, so a citizen reporting it must get
  // BOTH the pre-existing generic dimension-level pathway(s) from 0055 AND
  // the new scenario-specific one -- additive layering, never a
  // replacement, same discipline PROOF 3 above already re-verifies for
  // theft/robbery.
  const cases: Array<{ scenarioKey: string; expectedPathwayKeys: string[] }> = [
    { scenarioKey: "structure_fire", expectedPathwayKeys: ["fire_response", "immediate_safety", "rescue"] },
    { scenarioKey: "flood", expectedPathwayKeys: ["flood_response", "immediate_safety", "rescue"] },
    { scenarioKey: "gas_leak", expectedPathwayKeys: ["gas_leak_response", "immediate_safety", "rescue"] },
    { scenarioKey: "building_collapse", expectedPathwayKeys: ["building_collapse_response", "immediate_safety", "rescue"] },
    { scenarioKey: "drowning", expectedPathwayKeys: ["drowning_response", "immediate_safety", "rescue"] },
  ];

  for (const { scenarioKey, expectedPathwayKeys } of cases) {
    it(`${scenarioKey}: activates its scenario-specific pathway alongside the generic rescue pathways`, async () => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      const [reporter] = await db.insert(users).values({ openId: `test-only-pw-${scenarioKey}-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
      const caller = appRouter.createCaller(makeUserContext(reporter.id));

      const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, scenarioKey)).limit(1);
      if (!scenario) throw new Error(`${scenarioKey} scenario fixture unavailable`);
      const { incident, dimension } = await caller.emergency.reportIncident({
        scenarioId: scenario.id, description: `Test-only ${scenarioKey} pathway fixture -- should never persist`,
      });

      try {
        const keys = await pathwayKeysForDimension(db, dimension.id);
        expect(keys).toEqual(expectedPathwayKeys.slice().sort());
      } finally {
        await db.delete(incidents).where(eq(incidents.id, incident.id));
        await db.delete(users).where(eq(users.id, reporter.id));
      }
    });
  }

  it("mass_casualty_incident: reportable directly and its dimension-level mass_casualty_response pathway activates", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-pw-masscas-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "mass_casualty_incident")).limit(1);
    if (!scenario) throw new Error("mass_casualty_incident scenario fixture unavailable");
    const { incident, dimension } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, description: "Test-only mass casualty pathway fixture -- should never persist",
    });

    try {
      const keys = await pathwayKeysForDimension(db, dimension.id);
      expect(keys).toEqual(["mass_casualty_response"]);
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  it("mass_casualty dimension can also be added to an already-reported road accident (responder escalating a scene), matching the multi-org acceptance test", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-pw-masscas-add-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "road_traffic_accident")).limit(1);
    if (!scenario) throw new Error("road_traffic_accident scenario fixture unavailable");
    const { incident, subject } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, description: "Test-only road accident escalated to mass casualty -- should never persist",
    });

    try {
      const massCasualtyDimension = await caller.emergency.addDimension({ subjectId: subject.id, dimensionTypeKey: "mass_casualty", severity: "critical" });
      const keys = await pathwayKeysForDimension(db, massCasualtyDimension.id);
      expect(keys).toEqual(["mass_casualty_response"]);
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  it("questions seeded for scenario-specific critical questions are real and retrievable via listQuestions", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [user] = await db.insert(users).values({ openId: `test-only-pw-questions-${Date.now()}`, name: "Test-only User" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(user.id));

    try {
      const allQuestions = await caller.emergency.listQuestions();
      const keys = new Set(allQuestions.map((q: any) => q.key));
      for (const key of [
        "fire_anyone_trapped", "flood_water_rising", "gas_leak_active",
        "collapse_structure_unstable", "crime_offender_present", "drowning_breathing_status",
      ]) {
        expect(keys.has(key)).toBe(true);
      }
      const breathingQuestion = allQuestions.find((q: any) => q.key === "drowning_breathing_status");
      expect(breathingQuestion.answerType).toBe("choice");
      expect(breathingQuestion.choices).toEqual(["Breathing normally", "Breathing abnormally", "Not breathing"]);
    } finally {
      await db.delete(users).where(eq(users.id, user.id));
    }
  });
});

describe("Safety-critical scenario playbooks (migration 0086)", () => {
  // gbv, mental_health, and child_protection had ZERO pathway content
  // before this migration -- each of these scenarios is that dimension's
  // ONLY pathway (not an additive layer on top of a generic fallback,
  // unlike 0085's rescue/criminal_security scenarios).
  const cases: Array<{ scenarioKey: string; expectedPathwayKey: string }> = [
    { scenarioKey: "domestic_violence", expectedPathwayKey: "domestic_violence_response" },
    { scenarioKey: "sexual_assault", expectedPathwayKey: "sexual_assault_response_pathway" },
    { scenarioKey: "femicide", expectedPathwayKey: "femicide_response_pathway" },
    { scenarioKey: "suicide_self_harm", expectedPathwayKey: "suicide_self_harm_response_pathway" },
    { scenarioKey: "mental_health_crisis", expectedPathwayKey: "mental_health_crisis_response_pathway" },
    { scenarioKey: "child_abuse", expectedPathwayKey: "child_abuse_response_pathway" },
    { scenarioKey: "fgm", expectedPathwayKey: "fgm_response_pathway" },
    { scenarioKey: "child_labour", expectedPathwayKey: "child_labour_response_pathway" },
  ];

  for (const { scenarioKey, expectedPathwayKey } of cases) {
    it(`${scenarioKey}: activates its scenario-specific pathway`, async () => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      const [reporter] = await db.insert(users).values({ openId: `test-only-pw-${scenarioKey}-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
      const caller = appRouter.createCaller(makeUserContext(reporter.id));

      const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, scenarioKey)).limit(1);
      if (!scenario) throw new Error(`${scenarioKey} scenario fixture unavailable`);
      const { incident, dimension } = await caller.emergency.reportIncident({
        scenarioId: scenario.id, description: `Test-only ${scenarioKey} pathway fixture -- should never persist`,
      });

      try {
        const keys = await pathwayKeysForDimension(db, dimension.id);
        expect(keys).toEqual([expectedPathwayKey]);
      } finally {
        await db.delete(incidents).where(eq(incidents.id, incident.id));
        await db.delete(users).where(eq(users.id, reporter.id));
      }
    });
  }

  it("suicide_self_harm: the branch-point question is real and its choices are honest (no invented risk scale)", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [user] = await db.insert(users).values({ openId: `test-only-pw-suicide-q-${Date.now()}`, name: "Test-only User" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(user.id));

    try {
      const preview = await caller.emergency.previewPathwaysForScenario({ scenarioKey: "suicide_self_harm" });
      const entry = preview.find((p: any) => p.pathway?.key === "suicide_self_harm_response_pathway");
      expect(entry).toBeTruthy();
      const triageStage = entry!.stages.find((s: any) => s.key === "assess_suicide_risk");
      expect(triageStage?.question?.key).toBe("suicide_has_plan");
      const supportStage = entry!.stages.find((s: any) => s.key === "suicide_crisis_support");
      expect(supportStage?.protocol?.key).toBe("suicide_self_harm_response");
      expect((supportStage!.protocol.stepsJson as any[]).length).toBeGreaterThan(0);
    } finally {
      await db.delete(users).where(eq(users.id, user.id));
    }
  });

  it("fgm: the prevention-vs-aftercare branch question offers real, distinct choices", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [user] = await db.insert(users).values({ openId: `test-only-pw-fgm-q-${Date.now()}`, name: "Test-only User" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(user.id));

    try {
      const allQuestions = await caller.emergency.listQuestions();
      const q = allQuestions.find((qq: any) => qq.key === "fgm_procedure_status");
      expect(q).toBeTruthy();
      expect(q.answerType).toBe("choice");
      expect(q.choices).toEqual(["Trying to prevent it", "At immediate risk, has not happened yet", "Already happened"]);
    } finally {
      await db.delete(users).where(eq(users.id, user.id));
    }
  });
});

describe("Medical and rescue scenario playbooks (migration 0087)", () => {
  // Each shares "medical" or "rescue" dimension type with several others
  // already carrying a generic dimension-level binding (medical_response+
  // ambulance_transport, or rescue+immediate_safety from 0055) -- additive
  // layering, same discipline as 0085.
  const cases: Array<{ scenarioKey: string; expectedPathwayKeys: string[] }> = [
    { scenarioKey: "cardiac_arrest", expectedPathwayKeys: ["ambulance_transport", "cardiac_arrest_response", "medical_response"] },
    { scenarioKey: "stroke", expectedPathwayKeys: ["ambulance_transport", "medical_response", "stroke_response_pathway"] },
    { scenarioKey: "poisoning", expectedPathwayKeys: ["ambulance_transport", "medical_response", "poisoning_response_pathway"] },
    { scenarioKey: "overdose", expectedPathwayKeys: ["ambulance_transport", "medical_response", "overdose_response_pathway"] },
    { scenarioKey: "unconscious_collapse", expectedPathwayKeys: ["ambulance_transport", "medical_response", "unconscious_collapse_response"] },
    { scenarioKey: "road_traffic_accident", expectedPathwayKeys: ["immediate_safety", "rescue", "road_traffic_accident_response_pathway"] },
    { scenarioKey: "earthquake", expectedPathwayKeys: ["earthquake_response_pathway", "immediate_safety", "rescue"] },
    { scenarioKey: "explosion", expectedPathwayKeys: ["explosion_response_pathway", "immediate_safety", "rescue"] },
    { scenarioKey: "landslide", expectedPathwayKeys: ["immediate_safety", "landslide_response_pathway", "rescue"] },
  ];

  for (const { scenarioKey, expectedPathwayKeys } of cases) {
    it(`${scenarioKey}: activates its scenario-specific pathway alongside the generic dimension pathways`, async () => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      const [reporter] = await db.insert(users).values({ openId: `test-only-pw-${scenarioKey}-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
      const caller = appRouter.createCaller(makeUserContext(reporter.id));

      const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, scenarioKey)).limit(1);
      if (!scenario) throw new Error(`${scenarioKey} scenario fixture unavailable`);
      const { incident, dimension } = await caller.emergency.reportIncident({
        scenarioId: scenario.id, description: `Test-only ${scenarioKey} pathway fixture -- should never persist`,
      });

      try {
        const keys = await pathwayKeysForDimension(db, dimension.id);
        expect(keys).toEqual(expectedPathwayKeys.slice().sort());
      } finally {
        await db.delete(incidents).where(eq(incidents.id, incident.id));
        await db.delete(users).where(eq(users.id, reporter.id));
      }
    });
  }

  it("cardiac_arrest reuses the existing cpr protocol rather than duplicating it", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [user] = await db.insert(users).values({ openId: `test-only-pw-cardiac-q-${Date.now()}`, name: "Test-only User" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(user.id));

    try {
      const preview = await caller.emergency.previewPathwaysForScenario({ scenarioKey: "cardiac_arrest" });
      const entry = preview.find((p: any) => p.pathway?.key === "cardiac_arrest_response");
      expect(entry).toBeTruthy();
      const actionStage = entry!.stages.find((s: any) => s.key === "cardiac_cpr_and_aed");
      expect(actionStage?.protocol?.key).toBe("cpr");
      expect((actionStage!.protocol.stepsJson as any[]).length).toBeGreaterThan(0);
    } finally {
      await db.delete(users).where(eq(users.id, user.id));
    }
  });

  it("medical_emergency is deliberately left generic -- no scenario-specific pathway was added for it", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-pw-medgen-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "medical_emergency")).limit(1);
    if (!scenario) throw new Error("medical_emergency scenario fixture unavailable");
    const { incident, dimension } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, description: "Test-only medical_emergency genericness fixture -- should never persist",
    });

    try {
      const keys = await pathwayKeysForDimension(db, dimension.id);
      expect(keys).toEqual(["ambulance_transport", "medical_response"]);
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });
});

describe("Criminal security scenario playbooks (migration 0088)", () => {
  // Additive on top of the existing generic police_reporting binding
  // (0055) -- same layering discipline as 0085's PROOF 3 (theft).
  const cases: Array<{ scenarioKey: string; expectedPathwayKey: string }> = [
    { scenarioKey: "abduction_kidnapping", expectedPathwayKey: "abduction_response_pathway" },
    { scenarioKey: "enforced_disappearance", expectedPathwayKey: "enforced_disappearance_response_pathway" },
    { scenarioKey: "extrajudicial_killing", expectedPathwayKey: "extrajudicial_killing_response_pathway" },
    { scenarioKey: "human_trafficking", expectedPathwayKey: "human_trafficking_response_pathway" },
    { scenarioKey: "physical_assault_or_threat", expectedPathwayKey: "physical_assault_response_pathway" },
    { scenarioKey: "torture", expectedPathwayKey: "torture_response_pathway" },
    { scenarioKey: "unlawful_arrest_detention", expectedPathwayKey: "unlawful_arrest_response_pathway" },
  ];

  for (const { scenarioKey, expectedPathwayKey } of cases) {
    it(`${scenarioKey}: activates its scenario-specific pathway alongside the generic police_reporting pathway`, async () => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      const [reporter] = await db.insert(users).values({ openId: `test-only-pw-${scenarioKey}-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
      const caller = appRouter.createCaller(makeUserContext(reporter.id));

      const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, scenarioKey)).limit(1);
      if (!scenario) throw new Error(`${scenarioKey} scenario fixture unavailable`);
      const { incident, dimension } = await caller.emergency.reportIncident({
        scenarioId: scenario.id, description: `Test-only ${scenarioKey} pathway fixture -- should never persist`,
      });

      try {
        const keys = await pathwayKeysForDimension(db, dimension.id);
        expect(keys).toEqual([expectedPathwayKey, "police_reporting"].sort());
      } finally {
        await db.delete(incidents).where(eq(incidents.id, incident.id));
        await db.delete(users).where(eq(users.id, reporter.id));
      }
    });
  }
});

describe("Structured operational location (migration 0085)", () => {
  it("reportIncident persists structured location fields and stamps locationCapturedAt only when some location signal is present", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-loc-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "structure_fire")).limit(1);
    if (!scenario) throw new Error("structure_fire scenario fixture unavailable");

    const withLocation = await caller.emergency.reportIncident({
      scenarioId: scenario.id,
      description: "Test-only structured location fixture -- should never persist",
      county: "Nairobi", subCounty: "Westlands", ward: "Parklands", landmark: "Near the bridge after the Shell station",
      locationConfidence: "described", locationSource: "manual",
    });
    const withoutLocation = await caller.emergency.reportIncident({
      scenarioId: scenario.id,
      description: "Test-only no-location fixture -- should never persist",
    });

    try {
      expect(withLocation.incident.county).toBe("Nairobi");
      expect(withLocation.incident.landmark).toBe("Near the bridge after the Shell station");
      expect(withLocation.incident.locationConfidence).toBe("described");
      expect(withLocation.incident.locationCapturedAt).toBeTruthy();

      expect(withoutLocation.incident.county).toBeFalsy();
      expect(withoutLocation.incident.locationCapturedAt).toBeFalsy();
    } finally {
      await db.delete(incidents).where(inArray(incidents.id, [withLocation.incident.id, withoutLocation.incident.id]));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });
});

// Emergency redesign (2026-10-03): closes the citizen-facing widget-coverage
// gap this session found -- the backend playbooks above (0086/0088) were
// already proven to activate post-report (via reportIncident), but nothing
// proved the PRE-report preview path (previewPathwaysForScenario) -- what
// CriminalSecurityGuidedWorkflow/ChildProtectionGuidedWorkflow actually call
// -- surfaces the same real content before a citizen has reported anything.
describe("Pre-report scenario preview for the newly-widget-covered scenarios", () => {
  const scenarioKeys = [
    "physical_assault_or_threat", "abduction_kidnapping", "human_trafficking",
    "unlawful_arrest_detention", "torture", "enforced_disappearance", "extrajudicial_killing",
    "child_abuse", "fgm", "child_labour",
  ];

  for (const scenarioKey of scenarioKeys) {
    it(`${scenarioKey}: previewPathwaysForScenario returns real, non-empty pathway content`, async () => {
      const caller = appRouter.createCaller(makeUserContext(1));
      const preview = await caller.emergency.previewPathwaysForScenario({ scenarioKey });
      expect(preview.length).toBeGreaterThan(0);
      const stages = preview.flatMap((p: any) => p.stages);
      // Real content means at least one stage carries a protocol, checklist,
      // or question -- an activation with zero of these would be a pathway
      // that exists but says nothing, indistinguishable from the generic
      // fallback the widget would otherwise show.
      const hasRealContent = stages.some((s: any) => s.protocol || s.checklist || s.question);
      expect(hasRealContent).toBe(true);
    });
  }

  it("a scenario with no real pathway content honestly returns an empty array, never a guessed one", async () => {
    const caller = appRouter.createCaller(makeUserContext(1));
    const preview = await caller.emergency.previewPathwaysForScenario({ scenarioKey: "not-a-real-scenario-key" });
    expect(preview).toEqual([]);
  });
});

describe("previewRespondersForScenario -- real Facilities data (replaces the hardcoded hospital lists this session removed)", () => {
  it("a scenario whose dimension type matches a real pilot organization's capability returns that organization, never a fabricated one", async () => {
    const caller = appRouter.createCaller(makeUserContext(1));
    const responders = await caller.emergency.previewRespondersForScenario({ scenarioKey: "structure_fire" });
    expect(responders.length).toBeGreaterThan(0);
    for (const r of responders) {
      expect(r.canonicalName).toBeTruthy();
      expect(r.capabilityKey).toBeTruthy();
      expect(r.verificationStatus).toBeTruthy();
    }
  });

  it("a scenario with no real capability-matched organization honestly returns an empty array (true for most criminal_security scenarios today -- no governance-onboarded org claims a criminal_security-domain capability yet)", async () => {
    const caller = appRouter.createCaller(makeUserContext(1));
    const responders = await caller.emergency.previewRespondersForScenario({ scenarioKey: "torture" });
    expect(responders).toEqual([]);
  });

  it("an unknown scenario key honestly returns an empty array, never throws or guesses", async () => {
    const caller = appRouter.createCaller(makeUserContext(1));
    const responders = await caller.emergency.previewRespondersForScenario({ scenarioKey: "not-a-real-scenario-key" });
    expect(responders).toEqual([]);
  });
});
