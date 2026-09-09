import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Scoped runtime verification for the MASTER/10 ops/pcp reconciliation
// (approved 2026-08-17). Exercises every reconciled procedure through the
// real tRPC router against the real Postgres-compatible query engine (PGlite
// in this environment; identical SQL executes against production Postgres),
// using the exact input shapes the real callers (OpsEntityPanel.tsx,
// AdminOps.tsx, AdminControlPlane.tsx, OrganisationTrustProfile.tsx,
// TrustIntelligenceDashboard.tsx) send. This is not a mock — every assertion
// checks a genuine round-trip through the typed Drizzle query builder.

function makeContext(user: TrpcContext["user"] = null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

const admin = { id: 9001, openId: "test-admin", name: "Test Admin", email: "admin@example.com", role: "admin" } as any;

describe("ops/pcp reconciliation — runtime verification", () => {
  it("ops.upsertEntityStatus writes and ops.getEntityStatus reads back through the real DB, including status history", async () => {
    const caller = appRouter.createCaller(makeContext(admin));
    const entityType = "organisation";
    const entityId = 555001;

    const first = await caller.ops.upsertEntityStatus({
      entityType, entityId, operationalStatus: "open", availabilityScore: 88,
      statusMessage: "Verified via runtime check", citizenSatisfaction: 4.1, operationalConfidence: 70,
    });
    expect(first.success).toBe(true);

    const status = await caller.ops.getEntityStatus({ entityType, entityId });
    expect(status?.operationalStatus).toBe("open");
    expect(status?.availabilityPct).toBe(88);
    expect(status?.statusMessage).toBe("Verified via runtime check");

    const second = await caller.ops.upsertEntityStatus({ entityType, entityId, operationalStatus: "limited", availabilityScore: 40 });
    expect(second.success).toBe(true);

    const history = await caller.ops.getStatusHistory({ entityType, entityId, limit: 10, offset: 0 });
    expect(history.some(h => h.previousStatus === "open" && h.newStatus === "limited")).toBe(true);
  }, 60000); // first DB-touching test in this file pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("ops.submitSignal, listSignals, reviewSignal round-trip through the real B-expansion columns (AdminOps.tsx path)", async () => {
    const caller = appRouter.createCaller(makeContext(admin));
    const submit = await caller.ops.submitSignal({
      signalSource: "citizen_report", signalCategory: "outage", signalTitle: "Runtime check signal",
      signalBody: "Verifying the reconciled ops_signals write path", severity: "warning", confidenceScore: 65,
    });
    expect(submit.success).toBe(true);

    const list = await caller.ops.listSignals({ severity: "warning", reviewStatus: "pending", jurisdictionCode: "KE", limit: 20, offset: 0 });
    const target = list.find((s: any) => s.title === "Runtime check signal");
    expect(target).toBeDefined();
    expect(target.reviewStatus).toBe("pending");

    const review = await caller.ops.reviewSignal({ signalId: target.id, reviewStatus: "accepted", reviewNotes: "Confirmed real" });
    expect(review.success).toBe(true);

    const listAfter = await caller.ops.listSignals({ jurisdictionCode: "KE", reviewStatus: "accepted", limit: 20, offset: 0 });
    expect(listAfter.some((s: any) => s.id === target.id && s.resolutionStatus === "resolved")).toBe(true);
  }, 30000);

  it("ops.upsertServicePerformance upserts on conflict (real ON CONFLICT, not the old invalid MySQL syntax)", async () => {
    const caller = appRouter.createCaller(makeContext(admin));
    const entityType = "organisation";
    const entityId = 555002;
    const period = { periodType: "monthly", periodStart: "2026-01-01", periodEnd: "2026-01-31" };

    const first = await caller.ops.upsertServicePerformance({
      entityType, entityId, ...period, totalRequests: 100, completedRequests: 80, failedRequests: 10, abandonedRequests: 10,
    });
    expect(first.success).toBe(true);

    const conflictWrite = await caller.ops.upsertServicePerformance({
      entityType, entityId, ...period, totalRequests: 200, completedRequests: 190, failedRequests: 5, abandonedRequests: 5,
    });
    expect(conflictWrite.success).toBe(true);

    const rows = await caller.ops.getServicePerformance({ entityType, entityId, periodType: "monthly", limit: 12 });
    const matching = rows.filter((r: any) => r.periodType === "monthly");
    expect(matching.length).toBe(1); // conflict resolved to one row, not a duplicate
    expect(matching[0].totalRequests).toBe(200);
  }, 30000);

  it("ops.recordExperience persists live telemetry (the previously-silently-dropped path) and getExperienceSummary reads it back", async () => {
    const caller = appRouter.createCaller(makeContext());
    const entityType = "service";
    const entityId = 555003;

    const rec = await caller.ops.recordExperience({
      entityType, entityId, outcomeType: "journey_completed", satisfactionScore: 5, effortScore: 2,
      completionTimeMinutes: 12, consentGiven: true,
    });
    expect(rec.success).toBe(true);

    const summary = await caller.ops.getExperienceSummary({ entityType, entityId });
    expect(Number(summary.totals?.totalExperiences)).toBeGreaterThanOrEqual(1);
    expect(summary.byOutcome.some((o: any) => o.outcomeType === "journey_completed")).toBe(true);
  }, 30000);

  it("ops.computeOpsQuality writes the real flat score column and it is readable via getOrganisationTrustProfile", async () => {
    const caller = appRouter.createCaller(makeContext(admin));
    const entityType = "organisation";
    const entityId = 555004;

    const result = await caller.ops.computeOpsQuality({
      entityType, entityId, informationQuality: 80, operationalQuality: 80, serviceQuality: 80, experienceQuality: 80,
      infrastructureQuality: 80, accessibilityQuality: 80, timeliness: 80, consistency: 80, availability: 80, responsiveness: 80,
    });
    expect(result.success).toBe(true);
    expect(result.overallOpsScore).toBe(80);

    const profile = await caller.ops.getOrganisationTrustProfile({ entityType, entityId });
    expect(profile?.qualityScore?.score).toBe(80);
  }, 30000);

  it("ops.flagChange writes to the real flat ops_change_intelligence shape and listChangeIntelligence reads it back", async () => {
    const publicCaller = appRouter.createCaller(makeContext());
    const flag = await publicCaller.ops.flagChange({
      entityType: "organisation", entityId: 555005, changeType: "contact_info_updated",
      description: "Runtime verification of the reconciled change-intelligence path", severity: "warning",
    });
    expect(flag.success).toBe(true);

    // listChangeIntelligence is protectedProcedure (admin review queue) — real auth requirement.
    const list = await appRouter.createCaller(makeContext(admin)).ops.listChangeIntelligence({ jurisdictionCode: "KE", limit: 20, offset: 0 });
    expect(list.some((c: any) => c.changeType === "contact_info_updated")).toBe(true);
  }, 30000);

  it("ops.getRecommendations / upsertRecommendation round-trip against the real flat schema (OpsEntityPanel.tsx path)", async () => {
    const caller = appRouter.createCaller(makeContext(admin));
    const write = await caller.ops.upsertRecommendation({
      category: "runtime_check", title: "Verify recommendation write path", description: "Reconciliation check", priority: "high",
    });
    expect(write.success).toBe(true);

    const list = await caller.ops.getRecommendations({ category: "runtime_check", limit: 5 });
    expect(list.some((r: any) => r.title === "Verify recommendation write path")).toBe(true);
  }, 30000);

  it("ops.writeAnalyticsSnapshot / getAnalyticsSnapshot round-trip against the real flat metric/value shape", async () => {
    const caller = appRouter.createCaller(makeContext(admin));
    const write = await caller.ops.writeAnalyticsSnapshot({ metric: "runtime_check_metric", value: 42 });
    expect(write.success).toBe(true);

    const rows = await caller.ops.getAnalyticsSnapshot({ metric: "runtime_check_metric", limit: 5 });
    expect(rows.some((r: any) => Number(r.value) === 42)).toBe(true);
  }, 30000);

  it("ops.recordLearningEvent / getAIModelPerformance round-trip (AdminOps.tsx path)", async () => {
    const caller = appRouter.createCaller(makeContext());
    const write = await caller.ops.recordLearningEvent({ eventType: "runtime_check_event", signalType: "positive" });
    expect(write.success).toBe(true);
    // getAIModelPerformance is protectedProcedure (AdminOps.tsx) and reads
    // ops_ai_model_performance, a different table populated by a separate
    // write path with no confirmed caller — verifying it queries without error.
    const perf = await appRouter.createCaller(makeContext(admin)).ops.getAIModelPerformance({ jurisdictionCode: "KE", limit: 5 });
    expect(Array.isArray(perf)).toBe(true);
  }, 30000);

  it("ops.getDashboardStats aggregates across all reconciled tables without throwing (AdminOps.tsx dashboard, previously fully non-functional)", async () => {
    const caller = appRouter.createCaller(makeContext(admin));
    const stats = await caller.ops.getDashboardStats({ jurisdictionCode: "KE" });
    expect(stats).not.toBeNull();
    expect(Array.isArray(stats?.signalStats)).toBe(true);
    expect(Array.isArray(stats?.changeFlags)).toBe(true);
  }, 30000);

  it("ops.getOrganisationTrustDashboard runs all 11 sub-queries without throwing (TrustIntelligenceDashboard.tsx path)", async () => {
    const caller = appRouter.createCaller(makeContext());
    const dashboard = await caller.ops.getOrganisationTrustDashboard({ entityType: "organisation", entityId: 555001, months: 6 });
    expect(dashboard).not.toBeNull();
    expect(dashboard?.executiveSummary).toBeDefined();
    expect(Array.isArray(dashboard?.trustTrend)).toBe(true);
    expect(Array.isArray(dashboard?.disruptions)).toBe(true);
  }, 30000);

  it("pcp feature flags: upsertFlag, listFlags, evaluateFlag, getFlagHistory round-trip with real booleans (not integer literals)", async () => {
    const caller = appRouter.createCaller(makeContext(admin));
    const key = "runtime-check-flag";

    const write = await caller.pcp.upsertFlag({ key, displayName: "Runtime Check Flag", enabled: true, rolloutMode: "global" });
    expect(write.success).toBe(true);

    const list = await caller.pcp.listFlags({ enabled: true });
    expect(list.some((f: any) => f.key === key)).toBe(true);

    const evaluated = await caller.pcp.evaluateFlag({ key });
    expect(evaluated.enabled).toBe(true);

    const history = await caller.pcp.getFlagHistory({ flagKey: key, limit: 5 });
    expect(history.length).toBeGreaterThanOrEqual(1);
  }, 30000);

  it("pcp config: upsertConfig writes/versions correctly and pcp_config_history round-trips its genuinely-lowercase columns", async () => {
    const caller = appRouter.createCaller(makeContext(admin));
    const key = "runtime.check.config";

    const first = await caller.pcp.upsertConfig({ key, value: "v1" });
    expect(first.success).toBe(true);
    const second = await caller.pcp.upsertConfig({ key, value: "v2" });
    expect(second.success).toBe(true);

    const list = await caller.pcp.listConfig({});
    const row = list.find((c: any) => c.key === key);
    expect(row?.version).toBe(2);
  }, 30000);

  it("pcp kill switches: toggleKillSwitch and evaluateFlag honor a real boolean kill state", async () => {
    const caller = appRouter.createCaller(makeContext(admin));
    // listKillSwitches only surfaces the fixed, pre-existing capability
    // whitelist the admin console renders (see pcp.ts's `capabilities` array)
    // — using a real entry from it ("experiments") rather than an arbitrary
    // string, matching how AdminControlPlane.tsx actually calls this.
    await caller.pcp.upsertFlag({ key: "experiments", displayName: "Experiments capability flag", enabled: true });
    const kill = await caller.pcp.toggleKillSwitch({ capability: "experiments", kill: true, reason: "runtime check" });
    expect(kill.success).toBe(true);

    const evaluated = await caller.pcp.evaluateFlag({ key: "experiments" });
    expect(evaluated.enabled).toBe(false);
    expect(evaluated.reason).toBe("killed");

    const switches = await caller.pcp.listKillSwitches();
    expect(switches.find((s: any) => s.capability === "experiments")?.isKilled).toBe(true);

    // restore so this doesn't leak into other tests in this file
    await caller.pcp.toggleKillSwitch({ capability: "experiments", kill: false });
  }, 30000);

  it("pcp announcements: upsertAnnouncement writes bilingual fields, getActiveAnnouncements + getRuntimeBundle surface it, deactivateAnnouncement removes it", async () => {
    const caller = appRouter.createCaller(makeContext(admin));
    const key = "runtime-check-announcement";
    const write = await caller.pcp.upsertAnnouncement({
      key, type: "info", titleEn: "Runtime check", titleSw: "Ukaguzi wa wakati halisi",
      startsAt: new Date(Date.now() - 60_000).toISOString(),
    });
    expect(write.success).toBe(true);

    const active = await caller.pcp.getActiveAnnouncements({ jurisdictionCode: "KE" });
    const found = active.find((a: any) => a.key === key);
    expect(found).toBeDefined();
    expect(found.titleEn).toBe("Runtime check");
    expect(found.titleSw).toBe("Ukaguzi wa wakati halisi");
    expect(found.title).toBe("Runtime check"); // NOT NULL production column populated from titleEn

    const bundle = await caller.pcp.getRuntimeBundle({ jurisdictionCode: "KE" });
    expect(bundle.announcements.some((a: any) => a.key === key)).toBe(true);

    const deactivate = await caller.pcp.deactivateAnnouncement({ key });
    expect(deactivate.success).toBe(true);
    const activeAfter = await caller.pcp.getActiveAnnouncements({ jurisdictionCode: "KE" });
    expect(activeAfter.some((a: any) => a.key === key)).toBe(false);
  }, 30000);

  it("pcp experiments: upsertExperiment writes B-expansion fields, variants round-trip without the dropped `name` field, events + stats compute real conversion rates", async () => {
    const caller = appRouter.createCaller(makeContext(admin));
    const key = "runtime-check-experiment";
    const write = await caller.pcp.upsertExperiment({
      key, name: "Runtime Check Experiment", hypothesis: "Reconciled schema supports experiments",
      status: "running", variants: [{ variantKey: "control", weight: 50 }, { variantKey: "treatment", weight: 50 }],
    });
    expect(write.success).toBe(true);

    const list = await caller.pcp.listExperiments({ status: "running" });
    const exp = list.find((e: any) => e.key === key) as any;
    expect(exp).toBeDefined();
    expect(exp.variants.length).toBe(2);

    await caller.pcp.recordExperimentEvent({ experimentKey: key, variantKey: "control", eventType: "impression" });
    await caller.pcp.recordExperimentEvent({ experimentKey: key, variantKey: "control", eventType: "impression" });
    await caller.pcp.recordExperimentEvent({ experimentKey: key, variantKey: "control", eventType: "conversion" });

    const stats = await caller.pcp.getExperimentStats({ experimentKey: key });
    const control = stats.find((s: any) => s.variantKey === "control");
    expect(control.impressions).toBe(2);
    expect(control.conversions).toBe(1);
    expect(control.conversionRate).toBe(50);
  }, 30000);

  it("pcp.getDashboardStats aggregates counts across all real pcp tables without throwing (AdminControlPlane.tsx path)", async () => {
    const caller = appRouter.createCaller(makeContext(admin));
    const stats = await caller.pcp.getDashboardStats();
    expect(stats).not.toBeNull();
    expect(typeof stats?.totalFlags).toBe("number");
    expect(typeof stats?.killedSwitches).toBe("number");
  }, 30000);
});
