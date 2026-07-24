/**
 * Volume I — Chapters 7 & 8: Test Suite
 *
 * Chapter 7: Navigation Engine — resolution strategy contract
 * Chapter 8: Search Experience — search capability catalog
 *
 * All tests are fully in-memory — no DB connection required.
 */
import { describe, expect, it } from "vitest";
import {
  NAVIGATION_ENGINE_CONTRACT,
  RESOLUTION_STRATEGIES,
  ROUTING_MODES,
  isResolutionStrategy,
  isRoutingMode,
  getContractByStrategy,
  getContractsByMode,
  getNavigationEngineStats,
} from "../shared/navigationEngine";
import {
  SEARCH_CAPABILITY_CATALOG,
  SEARCH_MODALITIES,
  SEARCH_CORPUS_TYPES,
  isSearchModality,
  isSearchCorpusType,
  getCorpusCoverageStats,
  getSearchStats,
} from "../shared/searchExperience";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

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

// ── Chapter 7: Navigation Engine Contract ─────────────────────────────────────

describe("Chapter 7 — navigation engine contract", () => {
  it("has at least 6 contract entries", () => {
    expect(NAVIGATION_ENGINE_CONTRACT.length).toBeGreaterThanOrEqual(6);
  });

  it("all entry IDs are unique", () => {
    const ids = NAVIGATION_ENGINE_CONTRACT.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("all strategies are valid", () => {
    for (const e of NAVIGATION_ENGINE_CONTRACT) {
      expect(RESOLUTION_STRATEGIES).toContain(e.strategy);
    }
  });

  it("all routing modes are valid", () => {
    for (const e of NAVIGATION_ENGINE_CONTRACT) {
      expect(ROUTING_MODES).toContain(e.routingMode);
    }
  });

  it("all entries have non-empty labels and descriptions", () => {
    for (const e of NAVIGATION_ENGINE_CONTRACT) {
      expect(e.label.length).toBeGreaterThan(0);
      expect(e.description.length).toBeGreaterThan(0);
    }
  });

  it("entries with status 'missing' or 'partial' have a gapNote", () => {
    for (const e of NAVIGATION_ENGINE_CONTRACT) {
      if (e.implementationStatus === "missing" || e.implementationStatus === "partial") {
        expect(e.gapNote, `${e.id} is ${e.implementationStatus} but has no gapNote`).not.toBeNull();
      }
    }
  });

  it("emergency_override strategy has emergency routing mode", () => {
    const entry = getContractByStrategy("emergency_override");
    expect(entry).toBeDefined();
    expect(entry!.routingMode).toBe("emergency");
    expect(entry!.offlineBehaviour).toBe("full");
  });

  it("no_match strategy has degraded routing mode", () => {
    const entry = getContractByStrategy("no_match");
    expect(entry).toBeDefined();
    expect(entry!.routingMode).toBe("degraded");
  });

  it("isResolutionStrategy returns true for valid strategies", () => {
    expect(isResolutionStrategy("direct_intent_match")).toBe(true);
    expect(isResolutionStrategy("emergency_override")).toBe(true);
    expect(isResolutionStrategy("invalid")).toBe(false);
  });

  it("isRoutingMode returns true for valid modes", () => {
    expect(isRoutingMode("deterministic")).toBe(true);
    expect(isRoutingMode("emergency")).toBe(true);
    expect(isRoutingMode("invalid")).toBe(false);
  });

  it("getContractsByMode returns correct subset", () => {
    const deterministic = getContractsByMode("deterministic");
    expect(deterministic.length).toBeGreaterThan(0);
    for (const e of deterministic) {
      expect(e.routingMode).toBe("deterministic");
    }
  });

  it("getNavigationEngineStats counts are consistent", () => {
    const stats = getNavigationEngineStats();
    const total = stats.implemented + stats.partial + stats.planned + stats.missing;
    expect(total).toBe(stats.total);
    expect(stats.total).toBe(NAVIGATION_ENGINE_CONTRACT.length);
  });
});

// ── Chapter 7: tRPC router ────────────────────────────────────────────────────

describe("Chapter 7 — navigationEngine router", () => {
  it("list returns all entries", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.navigationEngine.list({});
    expect(result.total).toBe(NAVIGATION_ENGINE_CONTRACT.length);
  });

  it("list filters by routing mode", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.navigationEngine.list({ routingMode: "deterministic" });
    expect(result.total).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.routingMode).toBe("deterministic");
    }
  });

  it("detail returns correct entry", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.navigationEngine.detail({ id: "emergency-override" });
    expect(result.id).toBe("emergency-override");
    expect(result.routingMode).toBe("emergency");
  });

  it("detail throws for unknown id", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(
      caller.navigationEngine.detail({ id: "nonexistent-strategy" })
    ).rejects.toThrow();
  });

  it("listModes returns all routing modes", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.navigationEngine.listModes();
    expect(result.length).toBe(ROUTING_MODES.length);
  });

  it("stats counts are consistent", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.navigationEngine.stats();
    const total = result.implemented + result.partial + result.planned + result.missing;
    expect(total).toBe(result.total);
  });
});

// ── Chapter 8: Search Experience Catalog ─────────────────────────────────────

describe("Chapter 8 — search experience catalog", () => {
  it("has at least 10 capability entries", () => {
    expect(SEARCH_CAPABILITY_CATALOG.length).toBeGreaterThanOrEqual(10);
  });

  it("all entry IDs are unique", () => {
    const ids = SEARCH_CAPABILITY_CATALOG.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("all modalities are valid", () => {
    for (const e of SEARCH_CAPABILITY_CATALOG) {
      expect(SEARCH_MODALITIES).toContain(e.modality);
    }
  });

  it("all corpus types in entries are valid", () => {
    for (const e of SEARCH_CAPABILITY_CATALOG) {
      for (const ct of e.corpusCoverage) {
        expect(SEARCH_CORPUS_TYPES).toContain(ct);
      }
    }
  });

  it("all entries have non-empty labels and descriptions", () => {
    for (const e of SEARCH_CAPABILITY_CATALOG) {
      expect(e.label.length).toBeGreaterThan(0);
      expect(e.description.length).toBeGreaterThan(0);
    }
  });

  it("entries with status 'missing' have a gapNote", () => {
    for (const e of SEARCH_CAPABILITY_CATALOG) {
      if (e.implementationStatus === "missing") {
        expect(e.gapNote, `${e.id} is missing but has no gapNote`).not.toBeNull();
      }
    }
  });

  it("universal-text-search is implemented", () => {
    const entry = SEARCH_CAPABILITY_CATALOG.find((e) => e.id === "universal-text-search");
    expect(entry).toBeDefined();
    expect(entry!.implementationStatus).toBe("implemented");
  });

  it("voice-search has a privacy note", () => {
    const entry = SEARCH_CAPABILITY_CATALOG.find((e) => e.id === "voice-search");
    expect(entry).toBeDefined();
    expect(entry!.privacyNote).not.toBeNull();
  });

  it("isSearchModality returns true for valid modalities", () => {
    expect(isSearchModality("text")).toBe(true);
    expect(isSearchModality("voice")).toBe(true);
    expect(isSearchModality("invalid")).toBe(false);
  });

  it("isSearchCorpusType returns true for valid corpus types", () => {
    expect(isSearchCorpusType("workflows")).toBe(true);
    expect(isSearchCorpusType("notices")).toBe(true);
    expect(isSearchCorpusType("invalid")).toBe(false);
  });

  it("getCorpusCoverageStats returns counts for all corpus types", () => {
    const stats = getCorpusCoverageStats();
    for (const ct of SEARCH_CORPUS_TYPES) {
      expect(stats[ct]).toBeDefined();
      expect(typeof stats[ct].implemented).toBe("number");
    }
  });

  it("getSearchStats counts are consistent", () => {
    const stats = getSearchStats();
    const total = stats.implemented + stats.partial + stats.planned + stats.missing;
    expect(total).toBe(stats.total);
    expect(stats.total).toBe(SEARCH_CAPABILITY_CATALOG.length);
  });
});

// ── Chapter 8: tRPC router ────────────────────────────────────────────────────

describe("Chapter 8 — searchExperience router", () => {
  it("list returns all entries", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.searchExperience.list({});
    expect(result.total).toBe(SEARCH_CAPABILITY_CATALOG.length);
  });

  it("list filters by modality", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.searchExperience.list({ modality: "text" });
    expect(result.total).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.modality).toBe("text");
    }
  });

  it("list filters by corpus type", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.searchExperience.list({ corpusType: "workflows" });
    expect(result.total).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.corpusCoverage).toContain("workflows");
    }
  });

  it("detail returns correct entry", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.searchExperience.detail({ id: "universal-text-search" });
    expect(result.id).toBe("universal-text-search");
    expect(result.implementationStatus).toBe("implemented");
  });

  it("detail throws for unknown id", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(
      caller.searchExperience.detail({ id: "nonexistent-search" })
    ).rejects.toThrow();
  });

  it("listModalities returns all modalities", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.searchExperience.listModalities();
    expect(result.length).toBe(SEARCH_MODALITIES.length);
  });

  it("corpusCoverage returns all corpus types", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.searchExperience.corpusCoverage();
    expect(result.length).toBe(SEARCH_CORPUS_TYPES.length);
  });

  it("stats counts are consistent", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.searchExperience.stats();
    const total = result.implemented + result.partial + result.planned + result.missing;
    expect(total).toBe(result.total);
  });
});
