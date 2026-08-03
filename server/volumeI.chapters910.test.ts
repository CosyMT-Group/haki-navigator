/**
 * Volume I — Chapters 9 & 10: Test Suite
 *
 * Chapter 9: Privacy-First Personal Workspace — data category contract
 * Chapter 10: Adaptive Guidance Model — guidance capability catalog
 *
 * All tests are fully in-memory — no DB connection required.
 */
import { describe, expect, it } from "vitest";
import {
  WORKSPACE_DATA_CATALOG,
  WORKSPACE_DATA_CATEGORIES,
  CONSENT_BASIS_TYPES,
  DATA_RETENTION_POLICIES,
  isWorkspaceDataCategory,
  isConsentBasisType,
  getWorkspaceStats,
} from "../shared/personalWorkspace";
import {
  GUIDANCE_CAPABILITY_CATALOG,
  GUIDANCE_MODES,
  GUIDANCE_TRIGGER_TYPES,
  isGuidanceMode,
  isGuidanceTriggerType,
  getGuidanceStats,
} from "../shared/guidanceModel";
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

// ── Chapter 9: Personal Workspace Contract ────────────────────────────────────

describe("Chapter 9 — personal workspace data catalog", () => {
  it("has at least 8 data category entries", () => {
    expect(WORKSPACE_DATA_CATALOG.length).toBeGreaterThanOrEqual(8);
  });

  it("all entry IDs are unique", () => {
    const ids = WORKSPACE_DATA_CATALOG.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("all categories are valid", () => {
    for (const e of WORKSPACE_DATA_CATALOG) {
      expect(WORKSPACE_DATA_CATEGORIES).toContain(e.category);
    }
  });

  it("all consent basis types are valid", () => {
    for (const e of WORKSPACE_DATA_CATALOG) {
      expect(CONSENT_BASIS_TYPES).toContain(e.consentBasis);
    }
  });

  it("all retention policies are valid", () => {
    for (const e of WORKSPACE_DATA_CATALOG) {
      expect(DATA_RETENTION_POLICIES).toContain(e.retentionPolicy);
    }
  });

  it("entries with status 'partial' have a gapNote", () => {
    for (const e of WORKSPACE_DATA_CATALOG) {
      if (e.implementationStatus === "partial") {
        expect(e.gapNote, `${e.id} is partial but has no gapNote`).not.toBeNull();
      }
    }
  });

  it("consent_records entry is not deletable (immutable)", () => {
    const entry = WORKSPACE_DATA_CATALOG.find((e) => e.id === "consent-records");
    expect(entry).toBeDefined();
    expect(entry!.deletable).toBe(false);
    expect(entry!.retentionPolicy).toBe("permanent");
  });

  it("profile-data entry is exportable and deletable", () => {
    const entry = WORKSPACE_DATA_CATALOG.find((e) => e.id === "profile-data");
    expect(entry).toBeDefined();
    expect(entry!.exportable).toBe(true);
    expect(entry!.deletable).toBe(true);
  });

  it("isWorkspaceDataCategory returns true for valid categories", () => {
    expect(isWorkspaceDataCategory("profile")).toBe(true);
    expect(isWorkspaceDataCategory("household")).toBe(true);
    expect(isWorkspaceDataCategory("invalid")).toBe(false);
  });

  it("isConsentBasisType returns true for valid types", () => {
    expect(isConsentBasisType("explicit_opt_in")).toBe(true);
    expect(isConsentBasisType("functional_necessity")).toBe(true);
    expect(isConsentBasisType("invalid")).toBe(false);
  });

  it("getWorkspaceStats counts are consistent", () => {
    const stats = getWorkspaceStats();
    const total = stats.implemented + stats.partial + stats.planned + stats.missing;
    expect(total).toBe(stats.total);
    expect(stats.total).toBe(WORKSPACE_DATA_CATALOG.length);
    expect(stats.exportableCount).toBeGreaterThan(0);
  });
});

// ── Chapter 9: tRPC router ────────────────────────────────────────────────────

describe("Chapter 9 — personalWorkspace router", () => {
  it("list returns all entries", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.personalWorkspace.list({});
    expect(result.total).toBe(WORKSPACE_DATA_CATALOG.length);
  });

  it("list filters by category", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.personalWorkspace.list({ category: "profile" });
    expect(result.total).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.category).toBe("profile");
    }
  });

  it("list filters exportableOnly", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.personalWorkspace.list({ exportableOnly: true });
    expect(result.total).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.exportable).toBe(true);
    }
  });

  it("detail returns correct entry", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.personalWorkspace.detail({ id: "profile-data" });
    expect(result.id).toBe("profile-data");
    expect(result.exportable).toBe(true);
  });

  it("detail throws for unknown id", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(
      caller.personalWorkspace.detail({ id: "nonexistent-data" })
    ).rejects.toThrow();
  });

  it("stats counts are consistent", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.personalWorkspace.stats();
    const total = result.implemented + result.partial + result.planned + result.missing;
    expect(total).toBe(result.total);
  });
});

// ── Chapter 10: Guidance Model Catalog ───────────────────────────────────────

describe("Chapter 10 — guidance model catalog", () => {
  it("has at least 8 guidance capability entries", () => {
    expect(GUIDANCE_CAPABILITY_CATALOG.length).toBeGreaterThanOrEqual(8);
  });

  it("all entry IDs are unique", () => {
    const ids = GUIDANCE_CAPABILITY_CATALOG.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("all modes are valid", () => {
    for (const e of GUIDANCE_CAPABILITY_CATALOG) {
      expect(GUIDANCE_MODES).toContain(e.mode);
    }
  });

  it("all trigger types in entries are valid", () => {
    for (const e of GUIDANCE_CAPABILITY_CATALOG) {
      for (const tt of e.triggerTypes) {
        expect(GUIDANCE_TRIGGER_TYPES).toContain(tt);
      }
    }
  });

  it("entries with status 'missing' have a gapNote", () => {
    for (const e of GUIDANCE_CAPABILITY_CATALOG) {
      if (e.implementationStatus === "missing") {
        expect(e.gapNote, `${e.id} is missing but has no gapNote`).not.toBeNull();
      }
    }
  });

  it("ai-conversation has a professional advice disclaimer", () => {
    const entry = GUIDANCE_CAPABILITY_CATALOG.find((e) => e.id === "ai-conversation");
    expect(entry).toBeDefined();
    expect(entry!.professionalAdviceDisclaimer).toBe(true);
    expect(entry!.privacyNote).not.toBeNull();
  });

  it("emergency-signpost is implemented and offline-available", () => {
    const entry = GUIDANCE_CAPABILITY_CATALOG.find((e) => e.id === "emergency-signpost");
    expect(entry).toBeDefined();
    expect(entry!.implementationStatus).toBe("implemented");
    expect(entry!.offlineBehaviour).toBe("full");
  });

  it("isGuidanceMode returns true for valid modes", () => {
    expect(isGuidanceMode("contextual_tooltip")).toBe(true);
    expect(isGuidanceMode("ai_conversation")).toBe(true);
    expect(isGuidanceMode("invalid")).toBe(false);
  });

  it("isGuidanceTriggerType returns true for valid types", () => {
    expect(isGuidanceTriggerType("user_initiated")).toBe(true);
    expect(isGuidanceTriggerType("emergency_signal")).toBe(true);
    expect(isGuidanceTriggerType("invalid")).toBe(false);
  });

  it("getGuidanceStats counts are consistent", () => {
    const stats = getGuidanceStats();
    const total = stats.implemented + stats.partial + stats.planned + stats.missing;
    expect(total).toBe(stats.total);
    expect(stats.total).toBe(GUIDANCE_CAPABILITY_CATALOG.length);
  });
});

// ── Chapter 10: tRPC router ───────────────────────────────────────────────────

describe("Chapter 10 — guidanceModel router", () => {
  it("list returns all entries", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.guidanceModel.list({});
    expect(result.total).toBe(GUIDANCE_CAPABILITY_CATALOG.length);
  });

  it("list filters by mode", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.guidanceModel.list({ mode: "emergency_signpost" });
    expect(result.total).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.mode).toBe("emergency_signpost");
    }
  });

  it("list filters withDisclaimerOnly", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.guidanceModel.list({ withDisclaimerOnly: true });
    expect(result.total).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.professionalAdviceDisclaimer).toBe(true);
    }
  });

  it("detail returns correct entry", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.guidanceModel.detail({ id: "emergency-signpost" });
    expect(result.id).toBe("emergency-signpost");
    expect(result.implementationStatus).toBe("implemented");
  });

  it("detail throws for unknown id", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(
      caller.guidanceModel.detail({ id: "nonexistent-guidance" })
    ).rejects.toThrow();
  });

  it("listModes returns all guidance modes", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.guidanceModel.listModes();
    expect(result.length).toBe(GUIDANCE_MODES.length);
  });

  it("stats counts are consistent", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.guidanceModel.stats();
    const total = result.implemented + result.partial + result.planned + result.missing;
    expect(total).toBe(result.total);
  });
});
