import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { ckmEntityPerformanceRankings, ckmOrganisations } from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Stage 3 civic-integrity fix. Two real bugs found rendered on
// OrganisationProfile.tsx and JourneyView.tsx (high-traffic, real
// citizen-facing pages):
//
// citizen.getEntityRankings previously fell through to a hardcoded list of
// REAL, named Kenyan institutions (Kenyatta National Hospital, University
// of Nairobi, KCB Bank, etc.) whenever ckm_entity_performance_rankings had
// no matching rows (which is the actual current production state -- the
// table is empty) -- each attributed with entirely invented
// avgProcessingTimeHours, satisfactionRate, trustScore, and matchPercentage
// figures, presented as real decision-support intelligence with zero
// disclosure. Even the "real data" branch fabricated badgeTier/trustScore/
// matchPercentage -- none of those columns exist on the real table.
//
// citizen.getServiceFriction returned one hardcoded object (a specific
// 18.5% rejection rate, a specific delay cause, a specific "insider tip")
// unconditionally for every serviceId/serviceSlug, with zero database
// query at all.
describe("Citizen decision-support honesty", () => {
  it("getEntityRankings returns an empty list, not fabricated named institutions, when no real ranking data exists", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const result: any[] = await caller.citizen.getEntityRankings({ category: "HOSPITAL" });

    expect(result).toEqual([]);
    // Explicitly guard against the exact real institution names that were
    // previously fabricated, in case a future edit reintroduces a fallback.
    const names = result.map((r) => r.name);
    expect(names).not.toContain("Kenyatta National Hospital (KNH - Level 6)");
    expect(names).not.toContain("University of Nairobi (UoN)");
    expect(names).not.toContain("KCB Bank Kenya");
  });

  it("getEntityRankings never returns a fabricated badgeTier/trustScore/matchPercentage field, even with real ranking rows", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [org] = await db.insert(ckmOrganisations).values({
      slug: `test-only-ranked-hospital-${Date.now()}`, name: `Test-only Ranked Hospital ${Date.now()}`,
    } as any).returning();
    const [ranking] = await db.insert(ckmEntityPerformanceRankings).values({
      organisationId: org.id, category: "HOSPITAL",
      avgProcessingTimeHours: "2.50", satisfactionRate: "88.00",
      specializations: ["General Medicine"], speedRank: 1, trustRank: 1,
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makePublicContext());
      const result: any[] = await caller.citizen.getEntityRankings({ category: "HOSPITAL" });
      const entry = result.find((r) => r.id === org.id);

      expect(entry).toBeTruthy();
      expect(entry.avgProcessingTimeHours).toBe(2.5);
      expect(entry.satisfactionRate).toBe(88);
      expect(entry.trustRank).toBe(1);
      expect(entry).not.toHaveProperty("badgeTier");
      expect(entry).not.toHaveProperty("trustScore");
      expect(entry).not.toHaveProperty("matchPercentage");
    } finally {
      await db.delete(ckmEntityPerformanceRankings).where(eq(ckmEntityPerformanceRankings.id, ranking.id));
      await db.delete(ckmOrganisations).where(eq(ckmOrganisations.id, org.id));
    }
  });

  it("getServiceFriction returns null (honest 'not yet available'), never a fabricated rejection rate or insider tip", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const result = await caller.citizen.getServiceFriction({ serviceSlug: "any-real-or-fake-service-slug" });
    expect(result).toBeNull();
  });
});
