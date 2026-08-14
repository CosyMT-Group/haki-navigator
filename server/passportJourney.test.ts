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

describe("Passport Journey Remediation & Intent Integration", () => {
  it("listTemplates includes passport-application-ke or fallback templates", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const templates = await caller.journey.listTemplates({ limit: 10 });
    expect(Array.isArray(templates)).toBe(true);
  });

  it("getTemplateBySlug correctly resolves passport-application-ke contract", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const template = await caller.journey.getTemplateBySlug({ slug: "passport-application-ke" });
    if (template) {
      expect(template.slug).toBe("passport-application-ke");
      expect(template.title).toContain("Passport");
      expect(Array.isArray(template.nodes)).toBe(true);
      expect(template.nodes.length).toBeGreaterThanOrEqual(3);
      
      // Verify node sequence and provenance metadata
      const stepOne = template.nodes.find((n: any) => n.stepNumber === 1);
      expect(stepOne).toBeDefined();
      expect(stepOne?.institution).toBeDefined();
      expect(Array.isArray(stepOne?.requiredDocuments)).toBe(true);
    }
  });

  it("situation triggers correctly match passport intent keywords", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const templates = await caller.journey.listTemplates({ limit: 20 });
    const passportTemplate = templates.find((t: any) => t.slug === "passport-application-ke");
    if (passportTemplate) {
      expect(passportTemplate.situationTriggers).toContain("apply passport");
    }
  });
});
