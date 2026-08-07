import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";

function makePublicCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

const caller = appRouter.createCaller(makePublicCtx());
const consultations = await caller.cipe.listConsultations({});
const consultation = consultations.find((item: any) => item.slug === "national-finance-bill-2026-2027") ?? consultations[0];
const response = await caller.cipe.askHakiCipeAssistant({
  consultationId: consultation.id,
  question: "What is the purpose of this consultation and what should I verify before participating?",
});
console.log(JSON.stringify({
  consultationSlug: consultation.slug,
  dataStatus: response.retrievalProvenance.dataStatus,
  internalKnowledgeMatched: response.retrievalProvenance.internalKnowledgeMatched,
  searchedOnline: response.retrievalProvenance.searchedOnline,
  sourceCount: response.retrievalProvenance.sourcesUsed.length,
  confidenceScore: response.retrievalProvenance.confidenceScore,
  answerPreview: response.answer.slice(0, 160),
}));
