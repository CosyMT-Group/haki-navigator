import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function makeAdminContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "admin", openId: `udre-hardening-test-${userId}`, name: "UDRE Hardening Test Admin" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `udre-hardening-test-${userId}`, name: "UDRE Hardening Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Deferred Work Audit remediation, Phase 2 — udre.ts was built against a
// SQLite/libSQL driver API ((db as any).get/.all/.run) that does not exist
// on this app's real Postgres client; every call silently no-opped instead
// of throwing, so the actual decision engine has never evaluated a real
// rule against a real database. This suite proves the real fix: rule
// authoring requires admin, and — the part that matters most — a rule
// created through the real API is actually stored, actually loaded, and
// actually evaluated correctly by executeDecision, not silently dropped.
describe("UDRE hardening — authorization", () => {
  it("a non-admin cannot author decisions, rules, conditions, or actions", async () => {
    const caller = appRouter.createCaller(makeUserContext(980_100_200));
    await expect(caller.udre.createDecision({ slug: `t-${Date.now()}`, name: "Test", category: "eligibility" }))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.udre.createRule({ decisionSlug: "x", slug: `t-${Date.now()}`, name: "Test" }))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.udre.addCondition({ ruleSlug: "x", inputSlug: "citizen.age", operator: "gte", value: 18 }))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.udre.addAction({ ruleSlug: "x", actionType: "return_eligibility" }))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.udre.getDashboardStats({})).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("an unauthenticated caller cannot author rules either", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await expect(caller.udre.createDecision({ slug: `t-${Date.now()}`, name: "Test", category: "eligibility" }))
      .rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("public citizens can still execute decisions and search — no auth required for the citizen-facing engine", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const result = await caller.udre.execute({ decisionSlug: "nonexistent-decision", context: {} });
    expect(result.decisionSlug).toBe("nonexistent-decision");
    expect(result.confidenceScore).toBe(0);
    const list = await caller.udre.listDecisions({});
    expect(list).toBeInstanceOf(Array);
  });
});

describe("UDRE hardening — the real decision engine, end to end", () => {
  it("a rule authored through the real API is actually evaluated: conditions gate actions correctly", async () => {
    const admin = appRouter.createCaller(makeAdminContext(980_300_400));
    const suffix = Date.now();
    const decisionSlug = `test-decision-${suffix}`;
    const eligibleRuleSlug = `test-rule-eligible-${suffix}`;
    const ineligibleRuleSlug = `test-rule-ineligible-${suffix}`;

    const decision = await admin.udre.createDecision({
      slug: decisionSlug, name: "Test Age Eligibility", category: "eligibility",
    });
    expect(decision.success).toBe(true);

    // Rule 1: citizen.age >= 18 -> eligible
    const rule1 = await admin.udre.createRule({ decisionSlug, slug: eligibleRuleSlug, name: "Adult eligible", priority: 10 });
    expect(rule1.success).toBe(true);
    await admin.udre.addCondition({ ruleSlug: eligibleRuleSlug, inputSlug: "citizen.age", operator: "gte", value: 18 });
    await admin.udre.addAction({ ruleSlug: eligibleRuleSlug, actionType: "return_eligibility", parameters: { eligible: true, reason: "Adult" } });

    // Rule 2: citizen.age < 18 -> not eligible
    const rule2 = await admin.udre.createRule({ decisionSlug, slug: ineligibleRuleSlug, name: "Minor ineligible", priority: 20 });
    expect(rule2.success).toBe(true);
    await admin.udre.addCondition({ ruleSlug: ineligibleRuleSlug, inputSlug: "citizen.age", operator: "lt", value: 18 });
    await admin.udre.addAction({ ruleSlug: ineligibleRuleSlug, actionType: "return_eligibility", parameters: { eligible: false, reason: "Minor" } });

    const publicCaller = appRouter.createCaller(makePublicContext());

    const adultResult = await publicCaller.udre.execute({ decisionSlug, context: { citizenProfile: { age: 25 } } });
    const adultRule = adultResult.rulesEvaluated.find(r => r.ruleSlug === eligibleRuleSlug);
    expect(adultRule?.matched).toBe(true);
    expect(adultResult.outputSummary.eligible).toBe(true);
    expect(adultResult.confidenceScore).toBeGreaterThan(0);

    const minorResult = await publicCaller.udre.execute({ decisionSlug, context: { citizenProfile: { age: 12 } } });
    const minorRule = minorResult.rulesEvaluated.find(r => r.ruleSlug === ineligibleRuleSlug);
    expect(minorRule?.matched).toBe(true);
    expect(minorResult.outputSummary.eligible).toBe(false);

    // testRule (admin-only dry run) agrees with the real execution above.
    const dryRun = await admin.udre.testRule({ ruleSlug: eligibleRuleSlug, inputFixture: { citizenProfile: { age: 30 } } });
    expect(dryRun.ruleResult?.matched).toBe(true);

    // getDecision surfaces both rules for admin/editorial review.
    const decisionDetail = await publicCaller.udre.getDecision({ slug: decisionSlug });
    expect(decisionDetail?.rules.length).toBe(2);
  });

  it("execution is durably recorded when a sessionHash is supplied, and readable via admin execution history", async () => {
    const admin = appRouter.createCaller(makeAdminContext(980_500_600));
    const publicCaller = appRouter.createCaller(makePublicContext());
    const suffix = Date.now();
    const decisionSlug = `test-decision-history-${suffix}`;
    const sessionHash = `test-session-${suffix}`;

    await admin.udre.createDecision({ slug: decisionSlug, name: "History Test", category: "routing" });

    await publicCaller.udre.execute({ decisionSlug, context: {}, sessionHash });

    const history = await admin.udre.getExecutionHistory({ decisionSlug, limit: 10 });
    expect(history.some((h: any) => h.decisionSlug === decisionSlug)).toBe(true);
  });

  it("emergency routing and journey plans return real rows once seeded, not silent nulls", async () => {
    const db = await (await import("./db")).getDb();
    if (!db) throw new Error("Database unavailable");
    const { udreEmergencyRules, udreJourneyPlans, udreJourneySteps } = await import("../drizzle/schema");
    const suffix = Date.now();

    const [rule] = await db.insert(udreEmergencyRules).values({
      emergencyType: `test_type_${suffix}`, jurisdictionCode: "KE", priority: 1,
      immediateActions: ["Call 999"], primaryContacts: [{ name: "Test", number: "999", type: "police", isOfflineAvailable: true }],
    }).returning();

    const [plan] = await db.insert(udreJourneyPlans).values({ slug: `test-plan-${suffix}`, name: "Test Plan" }).returning();
    await db.insert(udreJourneySteps).values({ journeyPlanId: plan!.id, stepOrder: 1, stepType: "decision", name: "Step 1" });

    const publicCaller = appRouter.createCaller(makePublicContext());
    const emergencyResult = await publicCaller.udre.executeEmergency({ emergencyType: `test_type_${suffix}`, jurisdictionCode: "KE" });
    expect(emergencyResult).not.toBeNull();
    expect((emergencyResult as any).immediateActions).toEqual(["Call 999"]);

    const journeyResult = await publicCaller.udre.getJourneyPlan({ slug: `test-plan-${suffix}` });
    expect(journeyResult?.steps.length).toBe(1);

    const { eq } = await import("drizzle-orm");
    await db.delete(udreJourneySteps).where(eq(udreJourneySteps.journeyPlanId, plan!.id));
    await db.delete(udreJourneyPlans).where(eq(udreJourneyPlans.id, plan!.id));
    await db.delete(udreEmergencyRules).where(eq(udreEmergencyRules.id, rule!.id));
  });
});
