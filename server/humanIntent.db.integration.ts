import { describe, expect, it } from "vitest";
import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";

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

describeWithCanonicalDatabase("Volume I Human Intent database integration", () => {
  it("lists the deployed active vocabulary and applies category filtering", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const allIntents = await caller.humanIntent.list({ jurisdiction: "KE", limit: 60 });
    const healthIntents = await caller.humanIntent.list({ jurisdiction: "KE", category: "health", limit: 60 });

    expect(allIntents.length).toBeGreaterThanOrEqual(24);
    expect(allIntents.some((intent: any) => intent.slug === "find-health-support")).toBe(true);
    expect(allIntents.some((intent: any) => intent.slug === "recover-from-an-emergency")).toBe(true);
    expect(allIntents.some((intent: any) => intent.slug === "save-or-resume-progress")).toBe(true);
    expect(healthIntents.length).toBeGreaterThanOrEqual(2);
    expect(healthIntents.every((intent: any) => intent.category === "health")).toBe(true);
  });

  it("returns the configured target mappings for a deployed intent detail", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const detail = await caller.humanIntent.getBySlug({ slug: "find-health-support" });

    expect(detail).not.toBeNull();
    expect(detail?.intent.slug).toBe("find-health-support");
    expect(detail?.intent.coverageStatus).toBe("configured");
    expect(detail?.mappings).toHaveLength(7);
    expect(detail?.mappings.map((mapping: any) => mapping.targetType)).toEqual([
      "journey",
      "organization",
      "knowledge",
      "document",
      "location",
      "service",
      "regulation",
    ]);
    expect(detail?.mappings.every((mapping: any) => mapping.coverageStatus === "configured" && mapping.isRequired)).toBe(true);
  });

  it("reports a verified configured gap instead of fabricating a nearby location result", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const resolution = await caller.humanIntent.resolve({
      slug: "find-nearby-support",
      jurisdiction: "KE",
      targetTypes: ["location"],
      limitPerType: 4,
    });

    expect(resolution.unavailable).toBe(false);
    expect(resolution.intent?.slug).toBe("find-nearby-support");
    expect(resolution.targets).toHaveLength(1);
    expect(resolution.targets[0]).toMatchObject({
      targetType: "location",
      state: "configured_gap",
      results: [],
    });
    expect(resolution.targets[0].message).toMatch(/no verified canonical records currently match/i);
  });

  it("does not invent an intent or target response for an unknown slug", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const resolution = await caller.humanIntent.resolve({
      slug: "nonexistent-intent-for-non-fabrication-test",
      jurisdiction: "KE",
      limitPerType: 4,
    });

    expect(resolution).toEqual({ intent: null, targets: [], unavailable: false });
  });
});
