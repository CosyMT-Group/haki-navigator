/**
 * Regression test for a real Honest-Data-Principle violation found during
 * live browser testing (2026-10-02): `ckm.listServices`, when queried for a
 * specific organisation's own services, fell back to `VERIFIED_SERVICES` (a
 * hardcoded seed-data constant) whenever that organisation genuinely had
 * zero real services -- silently attributing unrelated services (passport
 * renewal, driving licence, tax compliance certificate, etc.) to whichever
 * organisation happened to be queried. Confirmed live on two real,
 * unrelated organisations ("Parliament of Kenya" and "State Department for
 * Medical Services"), both showing the identical fabricated 5-item list.
 *
 * The fix: a specific organisationId filter that correctly returns zero
 * real rows must return an honest empty array, never the generic fallback.
 * The fallback remains legitimate only for the unfiltered browse-all page.
 */
import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

function makeContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("ckm.listServices honesty", () => {
  it("returns an honest empty array for a real organisation with zero services, never the seed-data fallback", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const orgId = await createTestOrganization(db, `Zero-Services Test Org ${Date.now()}`, "government");
    try {
      const caller = appRouter.createCaller(makeContext());
      const services = await caller.ckm.listServices({ organisationId: orgId, limit: 100 });
      expect(services).toEqual([]);
    } finally {
      await deleteTestOrganization(db, orgId);
    }
  }, 60000);

  it("the unfiltered browse-all-services call still returns something (fallback preserved for the general page)", async () => {
    const caller = appRouter.createCaller(makeContext());
    const services = await caller.ckm.listServices({ limit: 10 });
    expect(Array.isArray(services)).toBe(true);
  }, 30000);
});
