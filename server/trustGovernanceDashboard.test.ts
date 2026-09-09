import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { ckmOrganisations, opsEntityStatus, opsQualityScores, opsCitizenExperiences, opsSignals } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// MASTER/10 Track 4.2: proves ops.getTrustGovernanceDashboard performs real
// aggregation (ckm_organisations joined against the reconciled ops_* tables)
// rather than returning the previous hardcoded literal, and that it degrades
// honestly — not by fabricating data — when an organisation has no OPS
// telemetry yet, which is the real state of most production rows today.

function makeContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("ops.getTrustGovernanceDashboard — real aggregation", () => {
  it("joins ckm_organisations with real ops_* telemetry and computes genuine platform/sector/org numbers", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");
    const suffix = Date.now();

    const [orgA] = await db.insert(ckmOrganisations).values({
      slug: `test-trust-org-a-${suffix}`, name: "Test Trust Org A", orgType: "government", jurisdictionCode: "KE",
    }).returning();
    const [orgB] = await db.insert(ckmOrganisations).values({
      slug: `test-trust-org-b-${suffix}`, name: "Test Trust Org B", orgType: "government", jurisdictionCode: "KE",
    }).returning();

    // orgA has full telemetry (high performer); orgB has NO ops rows at all —
    // the sparse-data path this fix must handle honestly.
    await db.insert(opsEntityStatus).values({
      jurisdictionCode: "KE", entityType: "organisation", entityId: orgA.id,
      operationalStatus: "operational", availabilityPct: 92, operationalConfidence: 88,
    });
    await db.insert(opsQualityScores).values({
      jurisdictionCode: "KE", entityType: "organisation", entityId: orgA.id, score: 91,
    });
    await db.insert(opsCitizenExperiences).values({
      jurisdictionCode: "KE", entityType: "organisation", entityId: orgA.id,
      outcomeType: "journey_completed", satisfactionScore: 5, consentGiven: true,
    });
    await db.insert(opsSignals).values({
      jurisdictionCode: "KE", entityType: "organisation", entityId: orgA.id,
      signalType: "outage", severity: "critical", title: "Test critical signal", description: "Test outage description",
    });

    const caller = appRouter.createCaller(makeContext());
    const result = await caller.ops.getTrustGovernanceDashboard({ jurisdictionCode: "KE", sector: "government", limit: 10 });

    // orgB (zero telemetry) must still be counted as a tracked entity, but
    // must NOT contribute a fabricated score/status.
    expect(result.platform.totalEntities).toBeGreaterThanOrEqual(2);

    const sectorRow = result.sectorBreakdown.find(s => s.sector === "government");
    expect(sectorRow).toBeDefined();
    expect(sectorRow!.entityCount).toBeGreaterThanOrEqual(2);

    const topA = result.topOrganisations.find(o => o.entityId === orgA.id);
    expect(topA).toBeDefined();
    expect(topA!.availabilityScore).toBe(91); // real opsQualityScores.score, not fabricated
    expect(topA!.entityName).toBe("Test Trust Org A");

    // orgB must not appear in topOrganisations/bottomOrganisations at all —
    // it has no real score to rank by, and inventing one would violate the
    // no-fabricated-data standard.
    expect(result.topOrganisations.some(o => o.entityId === orgB.id)).toBe(false);
    expect(result.bottomOrganisations.some(o => o.entityId === orgB.id)).toBe(false);

    const signal = result.recentCriticalSignals.find(s => s.title === "Test critical signal");
    expect(signal).toBeDefined();
    expect(signal!.entityName).toBe("Test Trust Org A");

    // No fabricated daily trend — proves this pass didn't invent one.
    expect(result.trend30Days).toEqual([]);

    await db.delete(opsSignals).where(eq(opsSignals.entityId, orgA.id));
    await db.delete(opsCitizenExperiences).where(eq(opsCitizenExperiences.entityId, orgA.id));
    await db.delete(opsQualityScores).where(eq(opsQualityScores.entityId, orgA.id));
    await db.delete(opsEntityStatus).where(eq(opsEntityStatus.entityId, orgA.id));
    await db.delete(ckmOrganisations).where(eq(ckmOrganisations.id, orgA.id));
    await db.delete(ckmOrganisations).where(eq(ckmOrganisations.id, orgB.id));
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("returns the honest empty state when no organisations exist for a jurisdiction, not a fabricated one", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");
    const caller = appRouter.createCaller(makeContext());
    const result = await caller.ops.getTrustGovernanceDashboard({ jurisdictionCode: "ZZ-nonexistent", limit: 10 });
    expect(result.platform.totalEntities).toBe(0);
    expect(result.topOrganisations).toEqual([]);
    expect(result.sectorBreakdown).toEqual([]);
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)
});
