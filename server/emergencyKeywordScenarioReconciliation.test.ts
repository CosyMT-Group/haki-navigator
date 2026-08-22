import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { emergencyScenarios } from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// FI-07's emergency fast-path (server/routers/udre.ts) previously matched
// a keyword and returned a bare "/emergency" redirect with no link back to
// the emergency_scenarios taxonomy (migration 0035) -- two independent,
// unreconciled sources of truth for "what counts as an emergency" (a gap
// the production-fit audit named explicitly). This reconciles them without
// giving up FI-07's certified DB-free property: the keyword list itself
// now carries a static scenarioKey, verified here against the real seeded
// scenario rows rather than trusted blindly.
describe("Emergency fast-path reconciled with the emergency_scenarios taxonomy", () => {
  const caller = appRouter.createCaller(makePublicContext());

  it("a keyword with a scenario mapping redirects to /emergency with a scenario query param that resolves to a real, active scenario", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const cases: Array<[query: string, expectedScenarioKey: string]> = [
      ["I need an ambulance, medical emergency", "medical_emergency"],
      ["there is a fire", "structure_fire"],
      ["domestic violence happening now", "domestic_violence"],
      ["child abuse reported", "child_abuse"],
      ["road accident on the highway", "road_traffic_accident"],
    ];

    for (const [query, expectedScenarioKey] of cases) {
      const result: any = await caller.udre.query({ query });
      expect(result.emergencyRedirect?.matched).toBe(true);
      expect(result.emergencyRedirect.scenarioKey).toBe(expectedScenarioKey);
      expect(result.emergencyRedirect.route).toBe(`/emergency?scenario=${expectedScenarioKey}`);

      const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, expectedScenarioKey)).limit(1);
      expect(scenario, `emergency_scenarios has no row for '${expectedScenarioKey}'`).toBeTruthy();
      expect(scenario!.isActive).toBe(true);
    }
  });

  it("a bare emergency number has no scenario to map to and redirects to plain /emergency", async () => {
    const result: any = await caller.udre.query({ query: "999" });
    expect(result.emergencyRedirect?.matched).toBe(true);
    expect(result.emergencyRedirect.scenarioKey).toBeNull();
    expect(result.emergencyRedirect.route).toBe("/emergency");
  });

  it("a non-emergency query is unaffected -- FI-07's core behavior is unchanged", async () => {
    const result: any = await caller.udre.query({ query: "birth certificate application" });
    expect(result.emergencyRedirect).toBeUndefined();
  });
});
