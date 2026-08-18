import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// MASTER/10: the public /phase5/intelligence dashboard previously
// presented an entirely fabricated "Organization & Economic Intelligence"
// suite as verified/live: a semantic-metrics fallback stamped
// dataStatus: "measured" that included a specific fake engagement figure
// (2,150,000 interactions, 99% confidence) attributed to a real, named
// financial institution (KCB); a "Database-backed" county-analytics
// endpoint that was 100% hardcoded with zero DB query, inventing economic
// figures for real Kenyan counties; a fake "AI Semantic Synthesizer" that
// substring-matched keywords and returned canned paragraphs framed as
// "verified telemetry"; and a frontend "Evidence & Provenance
// Verification Registry" tab with static "Confidence: 100%" claims about
// real government/bank sources it never actually queried. Fixed to
// disclose everything as an illustrative example and remove the
// real-company-specific fabrication entirely.
describe("Phase 5 intelligence dashboard honesty", () => {
  it("getSemanticMetrics fallback no longer fabricates a measured metric about a real named company", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const result: any = await caller.phase5Intelligence.getSemanticMetrics();

    const names = result.map((m: any) => m.name).join(" ");
    expect(names).not.toMatch(/KCB/i);
    for (const metric of result) {
      if (metric.dataStatus === "measured") {
        // Only real, DB-sourced rows may claim "measured".
        expect(metric.provenance).not.toBe("illustrative_example");
      }
    }
    expect(result.every((m: any) => m.dataStatus === "illustrative" || m.provenance !== "illustrative_example")).toBe(true);
  });

  it("getCountyAnalytics no longer silently claims to be database-backed while returning zero-query hardcoded data", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const result: any = await caller.phase5Intelligence.getCountyAnalytics({});

    expect(result.dataStatus).toBe("illustrative");
    expect(Array.isArray(result.counties)).toBe(true);
  });

  it("getAiSummary and queryAiQuestion disclose they perform no real analysis", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const summary: any = await caller.phase5Intelligence.getAiSummary({});
    const answer: any = await caller.phase5Intelligence.queryAiQuestion({ question: "test" });

    expect(summary.dataStatus).toBe("illustrative");
    expect(summary.confidenceScore).toBeUndefined();
    expect(answer.dataStatus).toBe("illustrative");
    expect(answer.confidenceScore).toBeUndefined();
  });

  it("the frontend discloses the whole dashboard as an illustrative example and removes fake verified-registry claims", () => {
    const source = projectFile("client", "src", "pages", "Phase5IntelligenceDashboard.tsx");

    expect(source).toContain("Illustrative example — not live or verified data");
    expect(source).not.toMatch(/Verified via direct registry sync/);
    expect(source).not.toMatch(/Confidence: 100%/);
    expect(source).not.toMatch(/Confidence: 99%/);
    expect(source).not.toMatch(/\+5\.2%/);
  });
});
