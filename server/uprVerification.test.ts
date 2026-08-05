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

describe("Universal Platform Registry (UPR) v1.0 — Architecture Baseline Verification", () => {
  it("confirms frozen governance package compliance prior to UPR execution", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const freezePkg = await caller.acp.getArchitectureFreezePackage();

    expect(freezePkg.architectureVersion).toMatch(/^v1\./);
    expect(freezePkg.baselineTag).toMatch(/^ARCHITECTURE_BASELINE_v1\./);
    expect(freezePkg.status).toMatch(/^ARCHITECTURE_BASELINE_FROZEN_v1\./);

    const verification = await caller.upr.verifyUprBaseline();
    expect(verification.governanceConfirmation.dacVerified).toBe(true);
    expect(verification.governanceConfirmation.picVerified).toBe(true);
    expect(verification.governanceConfirmation.pelVerified).toBe(true);
    expect(verification.governanceConfirmation.clcfVerified).toBe(true);
    expect(verification.governanceConfirmation.ckpVerified).toBe(true);
    expect(verification.governanceConfirmation.pdcVerified).toBe(true);
    expect(verification.governanceConfirmation.pecVerified).toBe(true);
    expect(verification.governanceConfirmation.architectureBaselineVerified).toBe(true);
  });

  it("lists all registered canonical objects and filters by objectType", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const allObjects = await caller.upr.listObjects();

    expect(allObjects.total).toBeGreaterThanOrEqual(10);
    expect(allObjects.objects.length).toBe(allObjects.total);

    const constitutions = await caller.upr.listObjects({ objectType: "Constitution" });
    expect(constitutions.objects.length).toBeGreaterThanOrEqual(3);
    for (const item of constitutions.objects) {
      expect(item.identity.objectType).toBe("Constitution");
    }

    const intents = await caller.upr.listObjects({ objectType: "Intent" });
    expect(intents.objects.length).toBeGreaterThanOrEqual(3);
    for (const item of intents.objects) {
      expect(item.identity.objectType).toBe("Intent");
    }
  });

  it("retrieves canonical objects by immutable slug and UUID", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    
    const bySlug = await caller.upr.getObject({ slug: "intent-national-id" });
    expect(bySlug.found).toBe(true);
    expect(bySlug.entry).not.toBeNull();
    expect(bySlug.entry?.identity.displayName).toBe("National Identity Card Intent (Maisha Namba)");
    expect(bySlug.entry?.ownership.canonicalOwner).toBe("Intent Engine Domain");
    expect(bySlug.entry?.ownership.sourceTable).toBe("human_intents");

    const byUuid = await caller.upr.getObjectById({ registryId: "upr-int-id-001" });
    expect(byUuid.found).toBe(true);
    expect(byUuid.entry?.identity.slug).toBe("intent-national-id");
  });

  it("performs universal search across keywords, aliases, titles, and owners", async () => {
    const caller = appRouter.createCaller(makePublicCtx());

    const searchId = await caller.upr.searchObjects({ query: "maisha" });
    expect(searchId.count).toBeGreaterThan(0);
    expect(searchId.results.map((r) => r.identity.slug)).toContain("intent-national-id");

    const searchPassport = await caller.upr.searchObjects({ query: "immigration" });
    expect(searchPassport.count).toBeGreaterThan(0);
    expect(searchPassport.results.map((r) => r.identity.slug)).toContain("intent-passport");
  });

  it("registers new canonical objects and prevents duplicate slugs or UUIDs", async () => {
    const caller = appRouter.createCaller(makePublicCtx());

    const regResult = await caller.upr.registerObject({
      registryId: "upr-test-kra-001",
      slug: "intent-kra-pin-test",
      objectType: "Intent",
      displayName: "Test KRA PIN Registration Intent",
      description: "Test registration for KRA PIN",
      canonicalOwner: "Intent Engine Domain",
      sourceTable: "human_intents",
      sourceRouter: "humanIntent",
      jurisdiction: "NATIONAL",
      counties: ["All"],
      searchKeywords: ["kra", "pin", "itax"],
      aliases: ["Tax PIN"],
      synonyms: ["kra pin"],
      dependsOn: ["law-cap107"],
      referencedBy: [],
    });

    expect(regResult.success).toBe(true);
    expect(regResult.registeredSlug).toBe("intent-kra-pin-test");

    // Attempt duplicate registration
    const dupResult = await caller.upr.registerObject({
      registryId: "upr-test-kra-002",
      slug: "intent-kra-pin-test",
      objectType: "Intent",
      displayName: "Duplicate Intent",
      description: "Should fail",
      canonicalOwner: "Intent Engine Domain",
      sourceTable: "human_intents",
      sourceRouter: "humanIntent",
      jurisdiction: "NATIONAL",
      counties: ["All"],
      searchKeywords: [],
      aliases: [],
      synonyms: [],
      dependsOn: [],
      referencedBy: [],
    });

    expect(dupResult.success).toBe(false);
    expect(dupResult.message).toContain("Duplicate slug");
  });

  it("audits platform dependency graph and orphan objects in UPR", async () => {
    const caller = appRouter.createCaller(makePublicCtx());

    const depGraph = await caller.upr.getDependencyGraph();
    expect(depGraph.totalNodes).toBeGreaterThanOrEqual(10);
    for (const node of depGraph.nodes) {
      expect(node.slug).toBeDefined();
      expect(node.objectType).toBeDefined();
    }

    const orphans = await caller.upr.findOrphans();
    expect(orphans.orphanCount).toBeDefined();
  });

  it("validates registry integrity and verifies baseline freeze UPR_BASELINE_v1.0", async () => {
    const caller = appRouter.createCaller(makePublicCtx());

    const valReport = await caller.upr.validateRegistry();
    expect(valReport.isValid).toBe(true);
    expect(valReport.duplicateSlugs.length).toBe(0);
    expect(valReport.duplicateUuids.length).toBe(0);
    expect(valReport.brokenReferences.length).toBe(0);

    const pir = await caller.upr.getPlatformImpactReport();
    expect(pir.status).toBe("APPROVED_AND_COMPLIANT");
    expect(pir.dacCompliance).toBe(true);

    const baseline = await caller.upr.verifyUprBaseline();
    expect(baseline.status).toBe("UPR_BASELINE_VERIFIED_AND_FROZEN");
    expect(baseline.baselineTag).toBe("UPR_BASELINE_v1.0");
    expect(baseline.architectureVersion).toBe("v1.0");
  });
});
