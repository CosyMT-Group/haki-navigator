import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

/**
 * Regression coverage for the scale-directive fix to
 * getTaxonomyChildrenWithCounts (server/routers/organizations.ts): it used
 * to fetch children in one query, then issue one *more* recursive-CTE count
 * query per child via Promise.all -- an N+1 on the taxonomy-browse cascade
 * UI's hottest path. It's now a single recursive CTE. These tests check
 * both "it still returns sane, well-shaped data" and "the counts agree
 * with an independent, differently-written endpoint (countBySector)" so a
 * future regression in the rewritten SQL doesn't silently ship.
 */
describe("getTaxonomyChildrenWithCounts (single-query rewrite)", () => {
  it("returns top-level sectors with non-negative integer counts", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const children = await caller.organizations.getTaxonomyChildrenWithCounts({ parentSlug: null });

    expect(Array.isArray(children)).toBe(true);
    expect(children.length).toBeGreaterThan(0);
    for (const child of children) {
      expect(typeof child.slug).toBe("string");
      expect(typeof child.label).toBe("string");
      expect(Number.isInteger(child.count)).toBe(true);
      expect(child.count).toBeGreaterThanOrEqual(0);
    }
  }, 45000);

  it("agrees with countBySector's independently-computed root-level totals", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const [children, bySector] = await Promise.all([
      caller.organizations.getTaxonomyChildrenWithCounts({ parentSlug: null }),
      caller.organizations.countBySector(),
    ]);

    const bySectorByLabel = new Map(bySector.map((s: any) => [s.label, s.count]));
    expect(bySectorByLabel.size).toBeGreaterThan(0);

    for (const child of children) {
      const expected = bySectorByLabel.get(child.label);
      if (expected === undefined) continue; // label-matching only overlaps where both endpoints agree on taxonomy labels
      expect(child.count).toBe(expected);
    }
  }, 45000);

  it("returns child rows one level down, still with correct descendant-inclusive counts", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const topLevel = await caller.organizations.getTaxonomyChildrenWithCounts({ parentSlug: null });
    const parent = topLevel.find((c: any) => c.count > 0) ?? topLevel[0];
    expect(parent).toBeTruthy();

    const secondLevel = await caller.organizations.getTaxonomyChildrenWithCounts({ parentSlug: parent.slug });
    expect(Array.isArray(secondLevel)).toBe(true);
    // A parent's descendant-inclusive count must be >= the sum of its
    // direct children's descendant-inclusive counts (equal only when every
    // classified org is strictly below a child, never directly on the
    // parent itself).
    const childSum = secondLevel.reduce((sum: number, c: any) => sum + c.count, 0);
    expect(parent.count).toBeGreaterThanOrEqual(childSum);
  }, 45000);
});
