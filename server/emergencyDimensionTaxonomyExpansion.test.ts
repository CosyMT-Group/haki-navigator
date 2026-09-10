import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { emergencyDimensionTypes, emergencyScenarios } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// Emergency Architecture: dimension taxonomy expansion (migration 0039).
// Closes the audit's named gap ("6 of 14 required domains covered") by
// adding the missing dimension types and re-pointing the scenarios whose
// original 0035 assignment was a genuine approximation, not by fabricating
// new scenario rows for dimensions that don't have real backing yet.
describe("Emergency dimension taxonomy expansion (migration 0039)", () => {
  it("the twelve new dimension types are seeded, active, and distinct from the original six", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const rows = await db.select().from(emergencyDimensionTypes);
    const keys = rows.map((r) => r.key);
    const newDimensions = [
      "trauma_injury", "criminal_security", "missing_person", "child_protection",
      "gbv", "disaster_environment", "infrastructure", "mental_health",
      "public_health", "mass_casualty", "remote_wilderness", "other",
    ];
    for (const key of newDimensions) expect(keys).toContain(key);
    expect(new Set(keys).size).toBe(keys.length); // no duplicate keys introduced
    expect(rows.every((r) => r.isActive)).toBe(true);
  });

  it("scenarios that were genuine approximations now resolve to their precise dimension", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const dimensionRows = await db.select().from(emergencyDimensionTypes);
    const dimensionById = new Map(dimensionRows.map((d) => [d.id, d.key]));

    const repointed: Record<string, string> = {
      missing_person: "missing_person",
      child_abuse: "child_protection", child_labour: "child_protection", fgm: "child_protection",
      domestic_violence: "gbv", sexual_assault: "gbv", femicide: "gbv",
      unlawful_arrest_detention: "criminal_security", abduction_kidnapping: "criminal_security",
      torture: "criminal_security", enforced_disappearance: "criminal_security",
      extrajudicial_killing: "criminal_security", physical_assault_or_threat: "criminal_security",
      human_trafficking: "criminal_security",
      mental_health_crisis: "mental_health", suicide_self_harm: "mental_health",
    };
    for (const [scenarioKey, expectedDimension] of Object.entries(repointed)) {
      const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, scenarioKey)).limit(1);
      expect(scenario, `scenario '${scenarioKey}' fixture unavailable`).toBeTruthy();
      expect(dimensionById.get(scenario!.dimensionTypeId), `scenario '${scenarioKey}'`).toBe(expectedDimension);
    }
  });

  it("scenarios that were already correctly classified were left untouched", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const dimensionRows = await db.select().from(emergencyDimensionTypes);
    const dimensionById = new Map(dimensionRows.map((d) => [d.id, d.key]));

    const unchanged: Record<string, string> = {
      structure_fire: "rescue", road_traffic_accident: "rescue", earthquake: "rescue",
      cardiac_arrest: "medical", poisoning: "medical", medical_emergency: "medical",
    };
    for (const [scenarioKey, expectedDimension] of Object.entries(unchanged)) {
      const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, scenarioKey)).limit(1);
      expect(scenario, `scenario '${scenarioKey}' fixture unavailable`).toBeTruthy();
      expect(dimensionById.get(scenario!.dimensionTypeId), `scenario '${scenarioKey}'`).toBe(expectedDimension);
    }
  });

  it("newly added dimensions with no real scenario backing yet are honestly seeded with zero scenarios, not fabricated ones", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const dimensionRows = await db.select().from(emergencyDimensionTypes);
    const dimensionByKey = new Map(dimensionRows.map((d) => [d.key, d.id]));
    const scenarios = await db.select().from(emergencyScenarios);

    // mass_casualty gained its first real scenario, mass_casualty_incident,
    // in migration 0085 -- a genuine addition (matches the emergency
    // spec's own Mass Casualty test scenario), not a fabrication, so it is
    // no longer expected to be at zero. The rest remain honestly empty.
    for (const key of ["trauma_injury", "disaster_environment", "infrastructure", "public_health", "remote_wilderness", "other"]) {
      const dimensionId = dimensionByKey.get(key);
      expect(dimensionId, `dimension '${key}' fixture unavailable`).toBeDefined();
      const count = scenarios.filter((s) => s.dimensionTypeId === dimensionId).length;
      expect(count, `dimension '${key}' should have 0 scenarios, not a fabricated one`).toBe(0);
    }

    const massCasualtyId = dimensionByKey.get("mass_casualty");
    expect(massCasualtyId, "dimension 'mass_casualty' fixture unavailable").toBeDefined();
    const massCasualtyScenarios = scenarios.filter((s) => s.dimensionTypeId === massCasualtyId);
    expect(massCasualtyScenarios.map((s) => s.key)).toEqual(["mass_casualty_incident"]);
  });
});
