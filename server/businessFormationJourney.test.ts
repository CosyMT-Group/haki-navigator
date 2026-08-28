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
  it("listEntityTypes returns 10 entries with exactly 2 having hasJourney === true", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const entityTypes = await caller.businessFormation.listEntityTypes();
    // 10, not 9: "Business Name" is modeled as two distinct entity types (sole-trader and
    // business-name-partnership) since they carry different liability/ownership implications
    // under the Business Names Act, even though both register via the same BN2 form.
    expect(entityTypes.length).toBe(10);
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
    expect(result.recommendedKeys.length).toBeGreaterThan(0);
    expect(result.entityTypes.length).toBe(result.recommendedKeys.length);

    for (const entity of result.entityTypes) {
      if (entity.journeyTemplateSlug) {
        const template = await caller.journey.getTemplateBySlug({ slug: entity.journeyTemplateSlug });
        expect(template).toBeTruthy();
        expect(template?.slug).toBe(entity.journeyTemplateSlug);
      }
    }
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
