import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { consultations } from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Stage 3 civic-integrity fix: cipe.listConsultations/getCategoryCounts
// previously did `list = [...mappedDbRows, ...SEED_CIPE_CONSULTATIONS]`
// unconditionally -- 8 fabricated consultations (each with a real-sounding
// verifiedIssuerName like "National Assembly Departmental Committee on
// Health" and a fake officialMandateUrl on a real-looking .go.ke domain,
// shareable to WhatsApp/Twitter) were always blended indistinguishably
// into every real consultation list, with zero disclosure. Same anti-
// pattern already fixed once elsewhere in this file
// (cipeDecisionIntelligenceHonesty.test.ts) and once in Business Directory
// search (Stage 1). getCivicAnalytics's platform-wide branch also never
// queried the database at all, always returning hardcoded zeros while
// CipeHub.tsx bypassed even that with literal fabricated numbers
// ("14,250+", "342", "28,900", "84.5%").
describe("CIPE consultation list honesty", () => {
  it("never blends the illustrative seed set into a real consultation list -- only appears when the database is genuinely empty, always marked isDemo", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const marker = `Test-only real consultation ${Date.now()}`;
    const [real] = await db.insert(consultations).values({
      creatorId: 1, title: marker, slug: `test-only-real-consultation-${Date.now()}`,
      mode: "official_consultation", status: "open", category: "Test Category",
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makePublicContext());
      const list: any[] = await caller.cipe.listConsultations({});

      const realEntry = list.find((c) => c.id === real.id);
      expect(realEntry).toBeTruthy();
      expect(realEntry.isDemo).toBeFalsy();
      expect(realEntry.dataStatus).toBe("recorded");

      // Since a real official_consultation row now exists, the fabricated
      // seed entries (ids 101-108) must not appear alongside it.
      const seedEntries = list.filter((c) => typeof c.id === "number" && c.id >= 101 && c.id <= 108);
      expect(seedEntries).toEqual([]);
    } finally {
      await db.delete(consultations).where(eq(consultations.id, real.id));
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("every returned consultation is explicitly marked isDemo:true (illustrative) or isDemo:false (recorded) -- never ambiguous", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const list: any[] = await caller.cipe.listConsultations({});
    for (const item of list) {
      expect(typeof item.isDemo).toBe("boolean");
      expect(["illustrative", "recorded"]).toContain(item.dataStatus);
    }
  });

  it("getCivicAnalytics's platform-wide branch reflects real database state, not hardcoded zeros", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const marker = `Test-only analytics consultation ${Date.now()}`;
    const [real] = await db.insert(consultations).values({
      creatorId: 1, title: marker, slug: `test-only-analytics-consultation-${Date.now()}`,
      mode: "official_consultation", status: "open", memorandaCount: 7,
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makePublicContext());
      const analytics: any = await caller.cipe.getCivicAnalytics(undefined as any);

      expect(analytics.overallStats.totalConsultations).toBeGreaterThanOrEqual(1);
      expect(analytics.overallStats.totalMemoranda).toBeGreaterThanOrEqual(7);
      // Real signal exists, so this must not be the honest-empty-state label.
      expect(analytics.dataStatus).toBe("measured");
    } finally {
      await db.delete(consultations).where(eq(consultations.id, real.id));
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)
});
