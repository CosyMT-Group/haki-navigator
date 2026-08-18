/**
 * Volume I — Chapter 4: User Archetype Test Suite
 *
 * Canonical test boundary: verifies the archetype catalog structure,
 * count invariant (exactly 30), group coverage, accessibility flags,
 * and tRPC router procedures.
 *
 * The catalog unit tests are fully in-memory — no DB connection required.
 * The router tests (MASTER/10 Track 4.4, since this router became database-
 * first) run against the real seeded PGlite database in this environment —
 * see the final describe block for a test that specifically proves the
 * router reads from the database rather than coincidentally matching the
 * in-memory fallback.
 */
import { describe, expect, it } from "vitest";
import {
  USER_ARCHETYPE_CATALOG,
  USER_ARCHETYPE_GROUPS,
  USER_ARCHETYPE_ACCESSIBILITY_FLAGS,
  isUserArchetypeSlug,
  isUserArchetypeGroup,
  isUserArchetypeAccessibilityFlag,
  archetypeSupportedIntents,
} from "../shared/userArchetypes";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { userArchetypes } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// ── Test helpers ──────────────────────────────────────────────────────────────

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

// ── Catalog unit tests ────────────────────────────────────────────────────────

describe("userArchetypes catalog", () => {
  it("contains exactly 30 archetypes", () => {
    expect(USER_ARCHETYPE_CATALOG.length).toBe(30);
  });

  it("all slugs are unique", () => {
    const slugs = USER_ARCHETYPE_CATALOG.map(([slug]) => slug);
    const unique = new Set(slugs);
    expect(unique.size).toBe(30);
  });

  it("all slugs are non-empty strings", () => {
    for (const [slug] of USER_ARCHETYPE_CATALOG) {
      expect(typeof slug).toBe("string");
      expect(slug.length).toBeGreaterThan(0);
    }
  });

  it("all groups are valid UserArchetypeGroup values", () => {
    for (const [, , group] of USER_ARCHETYPE_CATALOG) {
      expect(USER_ARCHETYPE_GROUPS).toContain(group);
    }
  });

  it("all accessibility flags are valid UserArchetypeAccessibilityFlag values", () => {
    for (const [, , , , , , , , flags] of USER_ARCHETYPE_CATALOG) {
      for (const flag of flags as readonly string[]) {
        expect(USER_ARCHETYPE_ACCESSIBILITY_FLAGS).toContain(flag);
      }
    }
  });

  it("all archetypes have at least one supported intent slug", () => {
    for (const [slug, , , , , , , , , intents] of USER_ARCHETYPE_CATALOG) {
      expect(
        (intents as readonly string[]).length,
        `${slug} must have at least one supported intent`
      ).toBeGreaterThan(0);
    }
  });

  it("all archetypes have at least one primary need", () => {
    for (const [slug, , , , needs] of USER_ARCHETYPE_CATALOG) {
      expect(
        (needs as readonly string[]).length,
        `${slug} must have at least one primary need`
      ).toBeGreaterThan(0);
    }
  });

  it("covers all 7 archetype groups", () => {
    const presentGroups = new Set(USER_ARCHETYPE_CATALOG.map(([, , g]) => g));
    for (const group of USER_ARCHETYPE_GROUPS) {
      expect(presentGroups.has(group), `Group "${group}" must be represented`).toBe(true);
    }
  });

  it("isUserArchetypeSlug returns true for valid slugs", () => {
    expect(isUserArchetypeSlug("child")).toBe(true);
    expect(isUserArchetypeSlug("emergency-responder")).toBe(true);
    expect(isUserArchetypeSlug("unknown-slug")).toBe(false);
  });

  it("isUserArchetypeGroup returns true for valid groups", () => {
    expect(isUserArchetypeGroup("life_stage")).toBe(true);
    expect(isUserArchetypeGroup("accessibility")).toBe(true);
    expect(isUserArchetypeGroup("invalid")).toBe(false);
  });

  it("isUserArchetypeAccessibilityFlag returns true for valid flags", () => {
    expect(isUserArchetypeAccessibilityFlag("screen_reader")).toBe(true);
    expect(isUserArchetypeAccessibilityFlag("offline")).toBe(true);
    expect(isUserArchetypeAccessibilityFlag("invalid_flag")).toBe(false);
  });

  it("archetypeSupportedIntents returns empty array for unknown slug", () => {
    expect(archetypeSupportedIntents("not-a-slug")).toEqual([]);
  });

  it("archetypeSupportedIntents returns intents for known slug", () => {
    const intents = archetypeSupportedIntents("child");
    expect(Array.isArray(intents)).toBe(true);
    expect(intents.length).toBeGreaterThan(0);
  });

  it("accessibility archetypes include expected accessibility flags", () => {
    const pwdEntry = USER_ARCHETYPE_CATALOG.find(([slug]) => slug === "person-with-disability");
    expect(pwdEntry).toBeDefined();
    const flags = pwdEntry![8] as readonly string[];
    expect(flags).toContain("screen_reader");
    expect(flags).toContain("large_text");
  });

  it("offline-user archetype has offline accessibility flag", () => {
    const entry = USER_ARCHETYPE_CATALOG.find(([slug]) => slug === "offline-user");
    expect(entry).toBeDefined();
    const flags = entry![8] as readonly string[];
    expect(flags).toContain("offline");
  });
});

// ── tRPC router tests ─────────────────────────────────────────────────────────

describe("userArchetypes router", () => {
  it("catalogCount returns valid=true and count=30", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.userArchetypes.catalogCount();
    expect(result.count).toBe(30);
    expect(result.expected).toBe(30);
    expect(result.valid).toBe(true);
  });

  it("list returns all 30 archetypes by default", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.userArchetypes.list({});
    expect(result.total).toBe(30);
    expect(result.items.length).toBe(30);
  });

  it("list filters by group correctly", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.userArchetypes.list({ group: "accessibility" });
    expect(result.total).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.group).toBe("accessibility");
    }
  });

  it("list respects limit and offset", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const page1 = await caller.userArchetypes.list({ limit: 5, offset: 0 });
    const page2 = await caller.userArchetypes.list({ limit: 5, offset: 5 });
    expect(page1.items.length).toBe(5);
    expect(page2.items.length).toBe(5);
    expect(page1.items[0].slug).not.toBe(page2.items[0].slug);
  });

  it("detail returns correct archetype for known slug", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.userArchetypes.detail({ slug: "farmer" });
    expect(result.slug).toBe("farmer");
    expect(result.label).toBe("Farmer");
    expect(result.group).toBe("sector");
  });

  it("detail throws for unknown slug", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(
      caller.userArchetypes.detail({ slug: "nonexistent-archetype" })
    ).rejects.toThrow();
  });

  it("listGroups returns all 7 groups", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.userArchetypes.listGroups();
    expect(result.length).toBe(USER_ARCHETYPE_GROUPS.length);
    for (const group of result) {
      expect(group.count).toBeGreaterThan(0);
    }
  });

  it("supportedIntents returns intents for valid slug", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.userArchetypes.supportedIntents({ slug: "lawyer" });
    expect(result.slug).toBe("lawyer");
    expect(result.intents.length).toBeGreaterThan(0);
  });

  it("supportedIntents returns empty array for invalid slug", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.userArchetypes.supportedIntents({ slug: "not-valid" });
    expect(result.intents).toEqual([]);
  });
});

// MASTER/10 Track 4.4: proves the router genuinely reads from user_archetypes
// rather than only coincidentally matching the in-memory register (every
// test above would still pass if the DB wiring were silently a no-op).
describe("userArchetypes router — database-first proof", () => {
  it("surfaces a row inserted directly into user_archetypes that was never in the in-memory catalog", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");
    const slug = `test-db-only-archetype-${Date.now()}`;

    await db.insert(userArchetypes).values({
      slug, label: "Test DB-Only Archetype", group: "civic",
      description: "Exists only in the database, never in shared/userArchetypes.ts.",
      primaryNeeds: ["test need"], primaryCapabilities: ["test capability"],
      constraints: [], preferredInteractions: [], accessibilityFlags: [],
      supportedIntentSlugs: ["participate-in-community"],
    });

    // Proves this cannot be the in-memory fallback: that array has no such slug.
    expect(isUserArchetypeSlug(slug)).toBe(false);

    const caller = appRouter.createCaller(makePublicCtx());
    const detail = await caller.userArchetypes.detail({ slug });
    expect(detail.label).toBe("Test DB-Only Archetype");

    const listResult = await caller.userArchetypes.list({ group: "civic", limit: 50 });
    expect(listResult.items.some((a) => a.slug === slug)).toBe(true);

    const intents = await caller.userArchetypes.supportedIntents({ slug });
    expect(intents.intents).toEqual(["participate-in-community"]);

    await db.delete(userArchetypes).where(eq(userArchetypes.slug, slug));
  }, 30000);
});
