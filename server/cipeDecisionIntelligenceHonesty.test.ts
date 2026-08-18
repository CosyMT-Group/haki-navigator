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

// MASTER/10: cipe.getDecisionIntelligence's national (no consultationId)
// branch previously returned a ~260-line hand-authored dataset — 14,250
// "verified responses", specific county-by-county support percentages,
// attributed citizen quotes with mention counts, fact-checked
// "misconceptions", and predictive policy-acceptance modeling — labeled
// "Verified & Cryptographically Stamped" and "Live (Updated 5 mins ago)",
// with zero real cross-consultation analytics pipeline behind any of it.
// This is rendered on the public /cipe hub's "Civic Decision Intelligence"
// tab, reachable by any visitor including policymakers. Fixed to disclose
// dataStatus: "illustrative" and expose real platform-wide counts
// separately instead of blending them into the fabricated narrative.
describe("CIPE national decision intelligence honesty", () => {
  it("labels the national brief as illustrative and exposes real counts separately, never claiming verified/live status", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const result: any = await caller.cipe.getDecisionIntelligence();

    expect(result.dataStatus).toBe("illustrative");
    expect(result.realActivity).toBeDefined();
    expect(typeof result.realActivity.totalParticipants).toBe("number");
    expect(typeof result.realActivity.totalMemoranda).toBe("number");
    expect(result.executiveBrief.status).not.toMatch(/Verified & Cryptographically Stamped/i);
    expect(result.confidenceEngine.dataFreshness).not.toMatch(/^Live/i);
  });

  it("the frontend renders a prominent illustrative-data disclosure banner and a real (non-fake) export action", () => {
    const source = projectFile("client", "src", "components", "CipeDecisionIntelligence.tsx");

    expect(source).toContain("Illustrative example — not live or verified data");
    expect(source).toContain("isIllustrative");
    expect(source).not.toMatch(/Exporting Decision Package in/);
    expect(source).toContain("createObjectURL");
  });
});
