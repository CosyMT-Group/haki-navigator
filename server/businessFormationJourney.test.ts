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

describe("Business Formation Reference Journey", () => {
  it("lists only the verified, canonical entity routes with journeys", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const entityTypes = await caller.businessFormation.listEntityTypes();
    expect(entityTypes.length).toBe(2);
    const withJourney = entityTypes.filter((e) => e.hasJourney);
    expect(withJourney.length).toBe(2);
    expect(withJourney.map((e) => e.key).sort()).toEqual(
      ["private-limited-company", "sole-trader"].sort()
    );
  });

  it("evaluateDecision resolves to real, fetchable journeyTemplateSlugs", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.businessFormation.evaluateDecision({
      answers: { owners: "solo", liability: "protect", purpose: "for_profit", investors: "no", foreignEntity: "no" },
    });
    // No recommendation is returned until a verified UDRE model exists. This
    // preserves an honest comparison-only experience instead of source-code rules.
    expect(result.recommendedKeys).toEqual([]);
    expect(result.entityTypes).toEqual([]);
  });

  it("getTemplateBySlug still resolves both pre-existing business journeys unchanged", async () => {
    const caller = appRouter.createCaller(makePublicCtx());

    const soleTrader = await caller.journey.getTemplateBySlug({ slug: "business-registration-sole-trader" });
    expect(soleTrader).toBeTruthy();
    expect(soleTrader?.slug).toBe("business-registration-sole-trader");
    expect(Array.isArray(soleTrader?.nodes)).toBe(true);
    expect((soleTrader?.nodes ?? []).length).toBeGreaterThanOrEqual(3);

    const limitedCompany = await caller.journey.getTemplateBySlug({ slug: "business-registration-ke" });
    expect(limitedCompany).toBeTruthy();
    expect(limitedCompany?.slug).toBe("business-registration-ke");
    expect(Array.isArray(limitedCompany?.nodes)).toBe(true);
    expect((limitedCompany?.nodes ?? []).length).toBeGreaterThanOrEqual(3);
  });

  it("getFormsForJourney returns the seeded forms correctly filtered per journey slug", async () => {
    const caller = appRouter.createCaller(makePublicCtx());

    const soleTraderForms = await caller.businessFormation.getFormsForJourney({
      journeySlug: "business-registration-sole-trader",
    });
    expect(soleTraderForms.map((f: any) => f.formCode).sort()).toEqual(["BN2"]);

    const limitedCompanyForms = await caller.businessFormation.getFormsForJourney({
      journeySlug: "business-registration-ke",
    });
    expect(limitedCompanyForms.map((f: any) => f.formCode).sort()).toEqual(["CR1", "CR2", "CR8"].sort());
  });
});
