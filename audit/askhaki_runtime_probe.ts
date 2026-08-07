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
const result = await caller.situation.matchSituation({
  situationText: "What rights and protections does the Constitution of Kenya provide to citizens?",
});
console.log(JSON.stringify({
  internalKnowledgeSufficient: result.internalKnowledgeSufficient,
  internalArticleCount: result.internalKnowledgeArticles.length,
  matchedTemplateCount: result.matchedTemplates.length,
  searchedOnline: result.searchedOnline,
  turnType: result.turnType,
  fallbackNotice: result.fallbackNotice,
  confidence: result.confidence,
}));
