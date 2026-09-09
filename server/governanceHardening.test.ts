import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { govKnowledgeEdges } from "../drizzle/schema";
import { and, eq } from "drizzle-orm";

function makeAdminContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "admin", openId: `governance-hardening-test-${userId}`, name: "Governance Hardening Test Admin" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `governance-hardening-test-${userId}`, name: "Governance Hardening Test User" } as any,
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

// Deferred Work Audit remediation, Phase 1 — governance.ts's 11 target
// tables were never created (every procedure threw at runtime) and its
// mutations had no authorization at all, on top of unparameterized raw
// SQL on nearly every procedure. This suite proves the real fix: the
// tables exist, every mutation requires admin, and adversarial string
// input round-trips safely instead of being interpolated into SQL.
describe("Governance hardening — authorization", () => {
  it("a non-admin cannot call any governance mutation", async () => {
    const caller = appRouter.createCaller(makeUserContext(970_100_200));
    await expect(caller.governance.createSource({ slug: `t-${Date.now()}`, title: "Test", sourceType: "statute" }))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.governance.upsertVerification({ entityType: "test", entityId: 1, verificationStatus: "verified" }))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.governance.addEdge({ fromEntityType: "test", fromEntityId: 1, toEntityType: "test", toEntityId: 2 }))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.governance.resolveChangeFlag({ flagId: 1, status: "resolved" }))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.governance.getDashboardStats()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("an unauthenticated caller cannot call any governance mutation either", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await expect(caller.governance.createSource({ slug: `t-${Date.now()}`, title: "Test", sourceType: "statute" }))
      .rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.governance.addEdge({ fromEntityType: "test", fromEntityId: 1, toEntityType: "test", toEntityId: 2 }))
      .rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("public reads still work without authentication", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const sources = await caller.governance.listSources({});
    expect(sources.sources).toBeInstanceOf(Array);
    const edges = await caller.governance.getEdges({ entityType: "nonexistent", entityId: 999_999 });
    expect(edges).toEqual([]);
  }, 60000); // first DB-touching test in this file pays the one-time PGlite master-reseed cost (see server/db.ts)
});

describe("Governance hardening — adversarial input is never interpolated into SQL", () => {
  it("a single-quote-laden search string does not break or manipulate the query", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const malicious = "x' OR '1'='1";
    await expect(caller.governance.listSources({ search: malicious })).resolves.toBeDefined();
    await expect(caller.governance.getSource({ slug: malicious })).resolves.toBeUndefined();
  });

  it("an entityType containing SQL metacharacters is treated as inert data, not executed", async () => {
    const adminCaller = appRouter.createCaller(makeAdminContext(970_300_400));
    const malicious = "business'; DROP TABLE gov_sources; --";
    const result = await adminCaller.governance.upsertVerification({
      entityType: malicious, entityId: 1, verificationStatus: "verified",
    });
    expect(result.success).toBe(true);

    // The malicious string round-trips as literal data -- and gov_sources
    // (the table the payload names) is provably still there afterward.
    const stored = await appRouter.createCaller(makePublicContext()).governance.getVerification({ entityType: malicious, entityId: 1 });
    expect(stored?.entityType).toBe(malicious);
    const sourcesStillExist = await appRouter.createCaller(makePublicContext()).governance.listSources({});
    expect(sourcesStillExist.sources).toBeInstanceOf(Array);
  });
});

describe("Governance hardening — real end-to-end editorial lifecycle", () => {
  it("an admin can move an entity through source, evidence, version, verification, quality, and editorial workflow", async () => {
    const adminCaller = appRouter.createCaller(makeAdminContext(970_500_600));
    const entityType = "test_entity";
    const entityId = Date.now() % 1_000_000;

    const source = await adminCaller.governance.createSource({
      slug: `gov-hardening-source-${Date.now()}`, title: "Test Statute", sourceType: "statute",
    });
    expect(source.success).toBe(true);

    const list = await appRouter.createCaller(makePublicContext()).governance.listSources({ search: "Test Statute" });
    const sourceRow = list.sources.find((s: any) => s.title === "Test Statute");
    expect(sourceRow).toBeDefined();

    const evidence = await adminCaller.governance.addEvidence({
      entityType, entityId, factField: "status", factValue: "active", sourceId: sourceRow!.id,
    });
    expect(evidence.success).toBe(true);

    const version = await adminCaller.governance.createVersion({
      entityType, entityId, snapshotJson: JSON.stringify({ status: "active" }),
    });
    expect(version.success).toBe(true);
    expect(version.versionNumber).toBe(1);

    const published = await adminCaller.governance.publishVersion({ entityType, entityId, versionNumber: version.versionNumber });
    expect(published.success).toBe(true);

    const verified = await adminCaller.governance.upsertVerification({ entityType, entityId, verificationStatus: "verified" });
    expect(verified.success).toBe(true);
    const verification = await appRouter.createCaller(makePublicContext()).governance.getVerification({ entityType, entityId });
    expect(verification?.verificationStatus).toBe("verified");

    const quality = await adminCaller.governance.upsertQualityScore({
      entityType, entityId,
      completenessScore: 90, accuracyScore: 90, consistencyScore: 90, freshnessScore: 90,
      evidenceCoverageScore: 90, verificationScore: 90, relationshipScore: 90,
      languageQualityScore: 90, accessibilityScore: 90, aiReadinessScore: 90, offlineReadinessScore: 90,
    });
    expect(quality.success).toBe(true);
    expect(quality.meetsThreshold).toBe(true);

    const task = await adminCaller.governance.createEditorialTask({ entityType, entityId, taskType: "review" });
    expect(task.success).toBe(true);
    const tasks = await adminCaller.governance.listEditorialTasks({ entityType, entityId });
    expect(tasks.length).toBeGreaterThanOrEqual(1);
    const complete = await adminCaller.governance.completeEditorialTask({ taskId: tasks[0]!.id, notes: "done" });
    expect(complete.success).toBe(true);

    const flag = await adminCaller.governance.createChangeFlag({
      entityType, entityId, flagType: "content_drift", description: "Detected drift",
    });
    expect(flag.success).toBe(true);
    const flags = await adminCaller.governance.listChangeFlags({ entityType, entityId, status: "open" });
    expect(flags.length).toBeGreaterThanOrEqual(1);
    const resolved = await adminCaller.governance.resolveChangeFlag({ flagId: flags[0]!.id, status: "resolved" });
    expect(resolved.success).toBe(true);

    const auditTrail = await adminCaller.governance.listAuditTrail({ entityType, entityId, limit: 20, offset: 0 });
    expect(auditTrail.length).toBeGreaterThanOrEqual(2); // evidence_added + version_created at least

    const stats = await adminCaller.governance.getDashboardStats();
    expect(stats).toBeDefined();
  });

  it("addEdge is idempotent — calling it twice with the same edge never creates a duplicate row", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const adminCaller = appRouter.createCaller(makeAdminContext(970_700_800));
    const fromEntityId = Date.now() % 1_000_000;
    const toEntityId = fromEntityId + 1;

    try {
      await adminCaller.governance.addEdge({ fromEntityType: "test_a", fromEntityId, toEntityType: "test_b", toEntityId });
      await adminCaller.governance.addEdge({ fromEntityType: "test_a", fromEntityId, toEntityType: "test_b", toEntityId });

      const rows = await db.select().from(govKnowledgeEdges).where(and(
        eq(govKnowledgeEdges.fromEntityType, "test_a"), eq(govKnowledgeEdges.fromEntityId, fromEntityId),
        eq(govKnowledgeEdges.toEntityType, "test_b"), eq(govKnowledgeEdges.toEntityId, toEntityId),
      ));
      expect(rows.length).toBe(1);

      const edges = await appRouter.createCaller(makePublicContext()).governance.getEdges({ entityType: "test_a", entityId: fromEntityId });
      expect(edges.length).toBe(1);
    } finally {
      await db.delete(govKnowledgeEdges).where(and(
        eq(govKnowledgeEdges.fromEntityType, "test_a"), eq(govKnowledgeEdges.fromEntityId, fromEntityId),
      ));
    }
  });
});
