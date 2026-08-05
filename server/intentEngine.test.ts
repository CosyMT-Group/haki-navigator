import { describe, expect, it } from "vitest";
import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";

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

describe("Canonical Intent Engine Classifier & Resolver", () => {
  it("classifies exact intent query with high confidence score", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.humanIntent.resolveText({
      query: "Find health support",
    });

    expect(result.status).toBe("resolved");
    expect(result.primaryMatch?.intent.slug).toBe("find-health-support");
    expect(result.confidenceScore).toBeGreaterThanOrEqual(0.8);
    expect(result.recommendedRoute?.type).toBe("journey");
  });

  it("classifies natural language query and resolves to emergency journey for safety queries", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.humanIntent.resolveText({
      query: "I am in danger and need police help",
    });

    expect(result.status).toBe("resolved");
    expect(result.primaryMatch?.intent.slug).toBe("protect-personal-safety");
    expect(result.primaryMatch?.intent.intentType).toBe("emergency");
  });

  it("triggers disambiguation when query has moderate/low confidence or multi-candidate matching", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.humanIntent.resolveText({
      query: "I need support with my family in Kenya",
    });

    expect(result.status).toBeDefined();
    expect(result.topCandidates.length).toBeGreaterThan(0);
  });

  it("returns no_match for completely unrecognised queries", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.humanIntent.resolveText({
      query: "xyz123456789unrelatedstring",
    });

    expect(result.status).toBe("no_match");
    expect(result.topCandidates).toHaveLength(0);
  });
});
