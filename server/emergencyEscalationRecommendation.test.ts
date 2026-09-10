import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { users, emergencyScenarios, incidents } from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `escalation-rec-test-${userId}`, name: "Escalation Recommendation Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Emergency Architecture, phase 4: getEscalationRecommendation connects
// escalation (migration 0042) to the scenario playbooks' real critical
// questions (server/pathwayEngine/escalationRules.ts) -- advisory only,
// never auto-creates an escalation.
describe("Emergency getEscalationRecommendation", () => {
  it("recommends escalation once a real critical answer matches a rule, with a genuine reason, and never before", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [reporter] = await db.insert(users).values({ openId: `test-only-esc-rec-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));

    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "structure_fire")).limit(1);
    if (!scenario) throw new Error("structure_fire scenario fixture unavailable");
    const { incident, dimension } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, description: "Test-only escalation recommendation fixture -- should never persist",
    });

    try {
      // No answers yet -- never a guessed recommendation.
      const before = await caller.emergency.getEscalationRecommendation({ dimensionId: dimension.id });
      expect(before.recommended).toBe(false);
      expect(before.reasons).toEqual([]);

      // A non-critical answer (nobody trapped) still recommends nothing.
      await caller.emergency.answerQuestion({ dimensionId: dimension.id, questionKey: "fire_anyone_trapped", answerValue: "false" });
      const afterNo = await caller.emergency.getEscalationRecommendation({ dimensionId: dimension.id });
      expect(afterNo.recommended).toBe(false);

      // The real critical answer: someone IS trapped.
      await caller.emergency.answerQuestion({ dimensionId: dimension.id, questionKey: "fire_anyone_trapped", answerValue: "true" });
      const after = await caller.emergency.getEscalationRecommendation({ dimensionId: dimension.id });
      expect(after.recommended).toBe(true);
      expect(after.trigger).toBe("severity_increase");
      expect(after.reasons.some((r) => r.toLowerCase().includes("trapped"))).toBe(true);

      // Never auto-created: no escalation exists purely from answering
      // questions -- a human must still explicitly call escalateDimension.
      const escalation = await caller.emergency.escalateDimension({
        dimensionId: dimension.id, trigger: "severity_increase", reason: after.reasons[0],
      });
      expect(escalation.dimensionId).toBe(dimension.id);
      expect(escalation.status).toBe("pending");
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });
});
