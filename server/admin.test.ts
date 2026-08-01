import { describe, it, expect, vi, beforeEach } from "vitest";
import { getStaleness, getDaysSince } from "./routers/admin";

// ─── Unit tests for staleness helpers ─────────────────────────────────────────
describe("getStaleness", () => {
  it("returns 'fresh' for a date 30 days ago", () => {
    const d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    expect(getStaleness(d)).toBe("fresh");
  });

  it("returns 'fresh' for a date 89 days ago", () => {
    const d = new Date(Date.now() - 89 * 24 * 60 * 60 * 1000);
    expect(getStaleness(d)).toBe("fresh");
  });

  it("returns 'aging' for a date 90 days ago", () => {
    const d = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    expect(getStaleness(d)).toBe("aging");
  });

  it("returns 'aging' for a date 179 days ago", () => {
    const d = new Date(Date.now() - 179 * 24 * 60 * 60 * 1000);
    expect(getStaleness(d)).toBe("aging");
  });

  it("returns 'stale' for a date 180 days ago", () => {
    const d = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);
    expect(getStaleness(d)).toBe("stale");
  });

  it("returns 'stale' for a date 364 days ago", () => {
    const d = new Date(Date.now() - 364 * 24 * 60 * 60 * 1000);
    expect(getStaleness(d)).toBe("stale");
  });

  it("returns 'critical' for a date 365 days ago", () => {
    const d = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
    expect(getStaleness(d)).toBe("critical");
  });

  it("returns 'critical' for a date 2 years ago", () => {
    const d = new Date(Date.now() - 730 * 24 * 60 * 60 * 1000);
    expect(getStaleness(d)).toBe("critical");
  });

  it("returns 'critical' for null", () => {
    expect(getStaleness(null)).toBe("critical");
  });
});

describe("getDaysSince", () => {
  it("returns 0 for today", () => {
    const d = new Date();
    expect(getDaysSince(d)).toBe(0);
  });

  it("returns 30 for 30 days ago", () => {
    const d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    expect(getDaysSince(d)).toBe(30);
  });

  it("returns 9999 for null", () => {
    expect(getDaysSince(null)).toBe(9999);
  });

  it("returns correct days for 365 days ago", () => {
    const d = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
    expect(getDaysSince(d)).toBe(365);
  });
});

// ─── Boundary tests ────────────────────────────────────────────────────────────
describe("staleness boundary conditions", () => {
  it("transitions correctly at the 90-day boundary", () => {
    const justUnder = new Date(Date.now() - 89 * 24 * 60 * 60 * 1000);
    const exactly = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    expect(getStaleness(justUnder)).toBe("fresh");
    expect(getStaleness(exactly)).toBe("aging");
  });

  it("transitions correctly at the 180-day boundary", () => {
    const justUnder = new Date(Date.now() - 179 * 24 * 60 * 60 * 1000);
    const exactly = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);
    expect(getStaleness(justUnder)).toBe("aging");
    expect(getStaleness(exactly)).toBe("stale");
  });

  it("transitions correctly at the 365-day boundary", () => {
    const justUnder = new Date(Date.now() - 364 * 24 * 60 * 60 * 1000);
    const exactly = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
    expect(getStaleness(justUnder)).toBe("stale");
    expect(getStaleness(exactly)).toBe("critical");
  });
});

// ─── Priority mapping tests ────────────────────────────────────────────────────
describe("staleness to priority mapping", () => {
  it("critical staleness maps to critical priority", () => {
    const d = new Date(Date.now() - 400 * 24 * 60 * 60 * 1000);
    const staleness = getStaleness(d);
    const priority = staleness === "critical" ? "critical" : staleness === "stale" ? "high" : "medium";
    expect(priority).toBe("critical");
  });

  it("stale staleness maps to high priority", () => {
    const d = new Date(Date.now() - 200 * 24 * 60 * 60 * 1000);
    const staleness = getStaleness(d);
    const priority = staleness === "critical" ? "critical" : staleness === "stale" ? "high" : "medium";
    expect(priority).toBe("high");
  });

  it("aging staleness maps to medium priority", () => {
    const d = new Date(Date.now() - 120 * 24 * 60 * 60 * 1000);
    const staleness = getStaleness(d);
    const priority = staleness === "critical" ? "critical" : staleness === "stale" ? "high" : "medium";
    expect(priority).toBe("medium");
  });
});
