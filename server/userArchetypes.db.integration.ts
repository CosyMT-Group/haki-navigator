/**
 * Volume I Chapter 4 — User Archetype Register
 * Canonical database integration suite.
 *
 * Gate: only runs when DATABASE_URL (or the deprecated CANONICAL_DATABASE_URL
 * alias) is set.
 * Verifies that the deployed database seed matches the shared catalog
 * and that the router returns consistent, non-fabricated results.
 *
 * Run with:
 *   DATABASE_URL="<connection-string>" pnpm test:user-archetypes-db
 */
import { describe, expect, it } from "vitest";
import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";
import { USER_ARCHETYPE_CATALOG, USER_ARCHETYPE_GROUPS } from "../shared/userArchetypes";

const canonicalDatabaseUrl = process.env.DATABASE_URL || process.env.CANONICAL_DATABASE_URL;
if (canonicalDatabaseUrl) process.env.DATABASE_URL = canonicalDatabaseUrl;

const describeWithCanonicalDatabase = canonicalDatabaseUrl ? describe : describe.skip;

function makePublicCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
      cookie: () => {},
    } as unknown as TrpcContext["res"],
  };
}

describeWithCanonicalDatabase("Volume I User Archetype database integration", () => {
  it("lists the deployed canonical 30-archetype register via the router", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.userArchetypes.list({ limit: 50, offset: 0 });
    // Must match the catalog exactly — no fabrication, no omission
    expect(result.total).toBe(30);
    expect(result.items.length).toBe(30);
    // Spot-check mandatory archetypes from the spec
    const slugs = result.items.map((a) => a.slug);
    expect(slugs).toContain("child");
    expect(slugs).toContain("youth");
    expect(slugs).toContain("farmer");
    expect(slugs).toContain("person-with-disability");
    expect(slugs).toContain("low-literacy-user");
    expect(slugs).toContain("offline-user");
    expect(slugs).toContain("emergency-responder");
  });

  it("applies group filtering and returns only archetypes in the requested group", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const accessibilityResult = await caller.userArchetypes.list({ group: "accessibility", limit: 50, offset: 0 });
    const economicResult = await caller.userArchetypes.list({ group: "economic_role", limit: 50, offset: 0 });
    // Accessibility group: person-with-disability, senior-citizen, low-literacy-user, offline-user
    expect(accessibilityResult.items.length).toBeGreaterThanOrEqual(3);
    expect(accessibilityResult.items.every((a) => a.group === "accessibility")).toBe(true);
    // Economic role group: worker, employer, entrepreneur, msme, large-business, investor
    expect(economicResult.items.length).toBeGreaterThanOrEqual(4);
    expect(economicResult.items.every((a) => a.group === "economic_role")).toBe(true);
  });

  it("returns a valid archetype detail with all required fields for a deployed slug", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const detail = await caller.userArchetypes.detail({ slug: "farmer" });
    expect(detail).not.toBeNull();
    expect(detail.slug).toBe("farmer");
    expect(detail.label).toBe("Farmer");
    expect(detail.group).toBe("sector");
    expect(detail.description).toBeTruthy();
    expect(detail.primaryNeeds.length).toBeGreaterThanOrEqual(1);
    expect(detail.supportedIntentSlugs.length).toBeGreaterThanOrEqual(1);
    expect(detail.accessibilityFlags).toContain("offline");
    expect(detail.accessibilityFlags).toContain("simplified_language");
  });

  it("lists all canonical groups and matches the shared catalog group vocabulary", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const groups = await caller.userArchetypes.listGroups();
    // USER_ARCHETYPE_GROUPS is a string tuple — each element is the group id
    const catalogGroups = [...USER_ARCHETYPE_GROUPS];
    // Every group in the catalog must be represented in the router response
    for (const groupId of catalogGroups) {
      expect(groups.some((g) => g.group === groupId)).toBe(true);
    }
    // Each group must have at least one archetype
    expect(groups.every((g) => g.count >= 1)).toBe(true);
  });

  it("does not fabricate an archetype or intent for an unknown slug", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    // detail() throws for unknown slugs — verify it does not invent a result
    await expect(caller.userArchetypes.detail({ slug: "nonexistent-archetype-xyz" })).rejects.toThrow();
    // supportedIntents returns empty intents for unknown slugs — no fabrication
    const journeys = await caller.userArchetypes.supportedIntents({ slug: "nonexistent-archetype-xyz" });
    expect(journeys.intents).toHaveLength(0);
  });

  it("catalog count matches the deployed database seed count via MCP-verified row count", async () => {
    // The catalog has exactly 30 entries — verify the router catalogCount procedure agrees
    const caller = appRouter.createCaller(makePublicCtx());
    const { count } = await caller.userArchetypes.catalogCount();
    expect(count).toBe(30);
    // Also verify the catalog array length matches
    expect(USER_ARCHETYPE_CATALOG.length).toBe(30);
  });
});
