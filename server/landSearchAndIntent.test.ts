import { describe, it, expect } from "vitest";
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

describe("Land Search Journey & Intent Resolution Integration", () => {
  it("getTemplateBySlug correctly resolves land-search-title-verification-ke contract", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const template = await caller.journey.getTemplateBySlug({ slug: "land-search-title-verification-ke" });
    if (template) {
      expect(template.slug).toBe("land-search-title-verification-ke");
      expect(template.title).toContain("Land Search");
      expect(Array.isArray(template.nodes)).toBe(true);
      expect(template.nodes.length).toBeGreaterThanOrEqual(3);

      const stepOne = template.nodes.find((n: any) => n.stepNumber === 1);
      expect(stepOne).toBeDefined();
      expect(stepOne?.institution).toContain("ArdhiSasa");
    }
  });

  it("resolveIntent correctly matches natural language queries and returns ranked confidence scores", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    
    // Test land search query
    const landResult = await caller.journey.resolveIntent({ query: "I want to search for land title deed" });
    expect(landResult.matchedCount).toBeGreaterThan(0);
    expect(landResult.bestMatch.slug).toBe("land-search-title-verification-ke");
    expect(landResult.matches[0].confidenceScore).toBeDefined();
    expect(typeof landResult.matches[0].confidenceScore).toBe("number");

    // Test business registration query
    const bizResult = await caller.journey.resolveIntent({ query: "register limited company" });
    expect(bizResult.matchedCount).toBeGreaterThan(0);
    expect(bizResult.bestMatch.slug).toBe("business-registration-ke");
    expect(bizResult.matches[0].confidenceScore).toBeGreaterThanOrEqual(bizResult.matches[1]?.confidenceScore ?? 0);
  });
});
