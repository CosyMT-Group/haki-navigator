/**
 * Volume I — Chapters 5 & 6: Test Suite
 *
 * Chapter 5: Universal Interaction Model — interaction capability matrix
 * Chapter 6: Journey Architecture — journey component coverage matrix
 *
 * All tests are fully in-memory — no DB connection required.
 */
import { describe, expect, it } from "vitest";
import {
  INTERACTION_CAPABILITY_MATRIX,
  INTERACTION_CATEGORIES,
  INTERACTION_MODE_STATUSES,
  isInteractionCategory,
  isInteractionModeStatus,
  getCapabilitiesByCategory,
  getCapabilitiesByStatus,
  getCategoryStats,
} from "../shared/interactionCapabilities";
import {
  JOURNEY_COMPONENT_MATRIX,
  JOURNEY_COMPONENT_CATEGORIES,
  JOURNEY_COMPONENT_STATUSES,
  isJourneyComponentCategory,
  isJourneyComponentStatus,
  getComponentsByCategory,
  getComponentsByStatus,
  getJourneyCoverageStats,
  getOverallCoverageScore,
} from "../shared/journeyArchitecture";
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

// ── Chapter 5: Interaction Capability Matrix ──────────────────────────────────

describe("Chapter 5 — interaction capability matrix", () => {
  it("has at least 20 capability entries", () => {
    expect(INTERACTION_CAPABILITY_MATRIX.length).toBeGreaterThanOrEqual(20);
  });

  it("all entry IDs are unique", () => {
    const ids = INTERACTION_CAPABILITY_MATRIX.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("all categories are valid", () => {
    for (const e of INTERACTION_CAPABILITY_MATRIX) {
      expect(INTERACTION_CATEGORIES).toContain(e.category);
    }
  });

  it("all statuses are valid", () => {
    for (const e of INTERACTION_CAPABILITY_MATRIX) {
      expect(INTERACTION_MODE_STATUSES).toContain(e.status);
    }
  });

  it("all entries have non-empty labels and descriptions", () => {
    for (const e of INTERACTION_CAPABILITY_MATRIX) {
      expect(e.label.length).toBeGreaterThan(0);
      expect(e.description.length).toBeGreaterThan(0);
    }
  });

  it("entries with status 'missing' have a gapNote", () => {
    for (const e of INTERACTION_CAPABILITY_MATRIX) {
      if (e.status === "missing") {
        expect(e.gapNote, `${e.id} is missing but has no gapNote`).not.toBeNull();
      }
    }
  });

  it("at least one entry has status 'available'", () => {
    const available = getCapabilitiesByStatus("available");
    expect(available.length).toBeGreaterThan(0);
  });

  it("covers touch_web, search, offline, and accessibility categories", () => {
    const categories = new Set(INTERACTION_CAPABILITY_MATRIX.map((e) => e.category));
    expect(categories.has("touch_web")).toBe(true);
    expect(categories.has("search")).toBe(true);
    expect(categories.has("offline")).toBe(true);
    expect(categories.has("accessibility")).toBe(true);
  });

  it("isInteractionCategory returns true for valid categories", () => {
    expect(isInteractionCategory("touch_web")).toBe(true);
    expect(isInteractionCategory("voice")).toBe(true);
    expect(isInteractionCategory("invalid")).toBe(false);
  });

  it("isInteractionModeStatus returns true for valid statuses", () => {
    expect(isInteractionModeStatus("available")).toBe(true);
    expect(isInteractionModeStatus("missing")).toBe(true);
    expect(isInteractionModeStatus("invalid")).toBe(false);
  });

  it("getCapabilitiesByCategory returns correct subset", () => {
    const offline = getCapabilitiesByCategory("offline");
    expect(offline.length).toBeGreaterThan(0);
    for (const e of offline) {
      expect(e.category).toBe("offline");
    }
  });

  it("getCategoryStats returns counts for all categories", () => {
    const stats = getCategoryStats();
    for (const cat of INTERACTION_CATEGORIES) {
      expect(stats[cat]).toBeDefined();
      expect(typeof stats[cat].available).toBe("number");
    }
  });
});

// ── Chapter 5: tRPC router ────────────────────────────────────────────────────

describe("Chapter 5 — interactionCapabilities router", () => {
  it("list returns all entries", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.interactionCapabilities.list({});
    expect(result.total).toBe(INTERACTION_CAPABILITY_MATRIX.length);
  });

  it("list filters by category", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.interactionCapabilities.list({ category: "search" });
    expect(result.total).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.category).toBe("search");
    }
  });

  it("list filters by status", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.interactionCapabilities.list({ status: "available" });
    for (const item of result.items) {
      expect(item.status).toBe("available");
    }
  });

  it("detail returns correct entry", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.interactionCapabilities.detail({ id: "universal-text-search" });
    expect(result.id).toBe("universal-text-search");
    expect(result.status).toBe("available");
  });

  it("detail throws for unknown id", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(
      caller.interactionCapabilities.detail({ id: "nonexistent-capability" })
    ).rejects.toThrow();
  });

  it("listCategories returns all categories", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.interactionCapabilities.listCategories();
    expect(result.length).toBe(INTERACTION_CATEGORIES.length);
  });

  it("statusSummary counts are consistent with matrix", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.interactionCapabilities.statusSummary();
    const total = result.available + result.partial + result.planned + result.missing;
    expect(total).toBe(result.total);
    expect(result.total).toBe(INTERACTION_CAPABILITY_MATRIX.length);
  });
});

// ── Chapter 6: Journey Component Coverage Matrix ──────────────────────────────

describe("Chapter 6 — journey component coverage matrix", () => {
  it("has at least 20 component entries", () => {
    expect(JOURNEY_COMPONENT_MATRIX.length).toBeGreaterThanOrEqual(20);
  });

  it("all entry IDs are unique", () => {
    const ids = JOURNEY_COMPONENT_MATRIX.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("all categories are valid", () => {
    for (const e of JOURNEY_COMPONENT_MATRIX) {
      expect(JOURNEY_COMPONENT_CATEGORIES).toContain(e.category);
    }
  });

  it("all statuses are valid", () => {
    for (const e of JOURNEY_COMPONENT_MATRIX) {
      expect(JOURNEY_COMPONENT_STATUSES).toContain(e.status);
    }
  });

  it("all entries have non-empty labels and descriptions", () => {
    for (const e of JOURNEY_COMPONENT_MATRIX) {
      expect(e.label.length).toBeGreaterThan(0);
      expect(e.description.length).toBeGreaterThan(0);
    }
  });

  it("entries with status 'missing' have a gapNote", () => {
    for (const e of JOURNEY_COMPONENT_MATRIX) {
      if (e.status === "missing") {
        expect(e.gapNote, `${e.id} is missing but has no gapNote`).not.toBeNull();
      }
    }
  });

  it("covers intent_eligibility, steps_process, and state_resume categories", () => {
    const categories = new Set(JOURNEY_COMPONENT_MATRIX.map((e) => e.category));
    expect(categories.has("intent_eligibility")).toBe(true);
    expect(categories.has("steps_process")).toBe(true);
    expect(categories.has("state_resume")).toBe(true);
  });

  it("isJourneyComponentCategory returns true for valid categories", () => {
    expect(isJourneyComponentCategory("intent_eligibility")).toBe(true);
    expect(isJourneyComponentCategory("offline")).toBe(true);
    expect(isJourneyComponentCategory("invalid")).toBe(false);
  });

  it("isJourneyComponentStatus returns true for valid statuses", () => {
    expect(isJourneyComponentStatus("covered")).toBe(true);
    expect(isJourneyComponentStatus("missing")).toBe(true);
    expect(isJourneyComponentStatus("invalid")).toBe(false);
  });

  it("getComponentsByCategory returns correct subset", () => {
    const steps = getComponentsByCategory("steps_process");
    expect(steps.length).toBeGreaterThan(0);
    for (const e of steps) {
      expect(e.category).toBe("steps_process");
    }
  });

  it("getJourneyCoverageStats returns counts for all categories", () => {
    const stats = getJourneyCoverageStats();
    for (const cat of JOURNEY_COMPONENT_CATEGORIES) {
      expect(stats[cat]).toBeDefined();
      expect(typeof stats[cat].covered).toBe("number");
    }
  });

  it("getOverallCoverageScore returns a valid percentage", () => {
    const score = getOverallCoverageScore();
    expect(score.total).toBe(JOURNEY_COMPONENT_MATRIX.length);
    expect(score.scorePercent).toBeGreaterThanOrEqual(0);
    expect(score.scorePercent).toBeLessThanOrEqual(100);
    expect(score.covered + score.partial + score.missing).toBeLessThanOrEqual(score.total);
  });
});

// ── Chapter 6: tRPC router ────────────────────────────────────────────────────

describe("Chapter 6 — journeyArchitecture router", () => {
  it("list returns all entries", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.journeyArchitecture.list({});
    expect(result.total).toBe(JOURNEY_COMPONENT_MATRIX.length);
  });

  it("list filters by category", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.journeyArchitecture.list({ category: "intent_eligibility" });
    expect(result.total).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.category).toBe("intent_eligibility");
    }
  });

  it("detail returns correct entry", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.journeyArchitecture.detail({ id: "step-by-step-guidance" });
    expect(result.id).toBe("step-by-step-guidance");
    expect(result.status).toBe("covered");
  });

  it("detail throws for unknown id", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(
      caller.journeyArchitecture.detail({ id: "nonexistent-component" })
    ).rejects.toThrow();
  });

  it("listCategories returns all categories", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.journeyArchitecture.listCategories();
    expect(result.length).toBe(JOURNEY_COMPONENT_CATEGORIES.length);
  });

  it("coverageStats returns a valid score", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.journeyArchitecture.coverageStats();
    expect(result.total).toBe(JOURNEY_COMPONENT_MATRIX.length);
    expect(result.scorePercent).toBeGreaterThanOrEqual(0);
    expect(result.scorePercent).toBeLessThanOrEqual(100);
  });
});
