import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("Phase 8 Ask HAKI retrieval", () => {
  it("retrieves verified CKM context before reporting online fallback", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const result = await caller.situation.matchSituation({
      situationText: "What rights and protections does the Constitution of Kenya provide to citizens?",
    });

    expect(result.internalKnowledgeSufficient).toBe(true);
    expect(result.internalKnowledgeArticles.length).toBeGreaterThan(0);
    expect(result.searchedOnline).toBe(false);
    expect(result.fallbackNotice).toBeNull();
  }, 20000);

  it("keeps CIPE assistant provenance internal-first and honest for illustrative context", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const consultations = await caller.cipe.listConsultations({});
    const consultation = consultations.find((item: any) => item.slug === "national-finance-bill-2026-2027") ?? consultations[0];
    expect(consultation).toBeDefined();

    const result = await caller.cipe.askHakiCipeAssistant({
      consultationId: consultation.id,
      question: "What should I verify before participating?",
    });

    expect(result.retrievalProvenance.searchedOnline).toBe(false);
    expect(result.retrievalProvenance.sourcesUsed.length).toBeGreaterThan(0);
    if (result.retrievalProvenance.dataStatus === "illustrative") {
      expect(result.retrievalProvenance.internalKnowledgeMatched).toBe(false);
      expect(result.answer).toContain("illustrative");
    }
  }, 20000);
});
