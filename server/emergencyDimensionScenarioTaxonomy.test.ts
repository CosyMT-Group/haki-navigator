import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { emergencyDimensionTypes, emergencyScenarios } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// Emergency Architecture Phase 3 (migration 0035): EmergencyDimensionType /
// EmergencyScenario. Scenario seed values are drawn from the existing,
// already-approved EMERGENCY_KEYWORDS list in server/routers/udre.ts (FI-07,
// certified 2026-07-18), not invented. These tests exercise the structural
// guarantees the migration encodes against whatever database this run
// resolves to (production or the PGlite fallback, which applies the same
// migration file).
describe("Emergency Architecture Phase 3 — dimension/scenario taxonomy (migration 0035)", () => {
  it("the original six domain-group dimension types are seeded and active", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const rows = await db.select().from(emergencyDimensionTypes);
    const keys = rows.map((r) => r.key);
    for (const expected of ["legal", "medical", "rescue", "safeguarding", "shelter", "transport"]) {
      expect(keys).toContain(expected);
    }
    expect(rows.every((r) => r.isActive)).toBe(true);
  });

  it("every seeded scenario resolves to a real, active dimension type it was intended for", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const dimensionRows = await db.select().from(emergencyDimensionTypes);
    const dimensionById = new Map(dimensionRows.map((d) => [d.id, d.key]));

    const scenarios = await db.select().from(emergencyScenarios);
    expect(scenarios.length).toBeGreaterThanOrEqual(30);

    // Re-pointed to more precise dimensions by migration 0039 -- see
    // emergencyDimensionTaxonomyExpansion.test.ts for the full picture.
    const expectedDimension: Record<string, string> = {
      structure_fire: "rescue", road_traffic_accident: "rescue", earthquake: "rescue",
      cardiac_arrest: "medical", poisoning: "medical",
      mental_health_crisis: "mental_health",
      domestic_violence: "gbv", fgm: "child_protection", missing_person: "missing_person",
    };
    for (const s of scenarios) {
      const dimensionKey = dimensionById.get(s.dimensionTypeId);
      expect(dimensionKey).toBeDefined();
      if (expectedDimension[s.key]) {
        expect(dimensionKey).toBe(expectedDimension[s.key]);
      }
    }
  });

  it("a dimension type with scenarios attached cannot be deleted (ON DELETE RESTRICT)", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [medical] = await db.select().from(emergencyDimensionTypes).where(eq(emergencyDimensionTypes.key, "medical")).limit(1);
    if (!medical) throw new Error("medical dimension fixture unavailable");

    await expect(db.delete(emergencyDimensionTypes).where(eq(emergencyDimensionTypes.id, medical.id))).rejects.toThrow();
  });
});
