import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";

function makePublicCtx() {
  return {
    user: null,
    req: {
      protocol: "http",
      headers: {},
      get: (header: string) => (header === "host" ? "localhost:3000" : undefined),
    } as any,
    res: {
      cookie: () => {},
      clearCookie: () => {},
    } as any,
  };
}

describe("Platform Execution Layer (PEL)", () => {
  it("executes full pipeline for National ID intent", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.pel.execute({
      query: "I lost my ID card and need a replacement",
      citizenContext: {
        county: "Nairobi",
        language: "en",
        age: 28,
      },
    });

    expect(result).toHaveProperty("executionId");
    expect(["COMPLETED", "PARTIAL"]).toContain(result.status);
    expect(result.context.intentResolution?.status).toBe("resolved");
    expect(result.context.journeyBundle?.steps.length).toBeGreaterThan(0);
    expect(result.context.documentBundle.length).toBeGreaterThan(0);
    expect(result.context.plannedNotifications.length).toBeGreaterThan(0);
    expect(result.context.offlineBundle).toBeDefined();
    expect(result.context.aiGuidance).toBeDefined();
  });

  it("handles ambiguous intent input with disambiguation status", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.pel.execute({
      query: "help me with my life",
    });

    expect(result).toHaveProperty("executionId");
    expect(result.status).toBe("DISAMBIGUATION_REQUIRED");
    expect(result.context.intentResolution?.status).toBe("disambiguation_required");
    expect(result.context.intentResolution?.disambiguationQuestion).toBeDefined();
  });

  it("simulates execution without persisting state", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.pel.simulate({
      query: "How do I register for SHA healthcare?",
      citizenContext: {
        county: "Mombasa",
        age: 35,
        householdSize: 4,
      },
      simulation: true,
    });

    expect(result).toHaveProperty("executionId");
    expect(result.context.inputQuery).toContain("SHA");
    expect(result.context.udreEvaluations.length).toBeGreaterThan(0);
    expect(result.context.udreEvaluations[0].ruleCode).toContain("UDRE-SHA");
  });

  it("resumes an existing execution session", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.pel.resume({
      executionId: "pel-test-session-123",
      stepNumber: 2,
    });

    expect(result).toHaveProperty("executionId");
    expect(result.executionId).toBe("pel-test-session-123");
    expect(result.context).toBeDefined();
  });

  it("exports an offline bundle for an intent", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const offlineBundle = await caller.pel.offline({
      intentSlug: "find-health-support",
      county: "Kisumu",
    });

    expect(offlineBundle).toBeDefined();
    expect(offlineBundle?.intentSlug).toBe("find-health-support");
    expect(offlineBundle?.offlineEmergencyContacts?.length).toBeGreaterThan(0);
  });

  it("validates execution coverage for an intent", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const validation = await caller.pel.validateExecution({
      intentSlug: "access-sha-healthcare",
    });

    expect(validation).toHaveProperty("isValid");
    expect(validation.isValid).toBe(true);
    expect(validation.journeyStepsCount).toBeGreaterThan(0);
  });
});
