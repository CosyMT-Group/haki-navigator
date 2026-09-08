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
const polls = await caller.polls.listPolls({});
console.log(JSON.stringify({
  listCount: polls.length,
  first: polls[0] ? { id: polls[0].id, slug: polls[0].slug, isDemo: polls[0].isDemo, dataStatus: polls[0].dataStatus, totalResponses: polls[0].totalResponses } : null,
}));

if (polls[0]) {
  const analyticsBefore = await caller.polls.getPollAnalytics({ pollId: polls[0].id });
  const submission = await caller.polls.submitResponse({
    pollId: polls[0].id,
    voteId: (polls[0].options[0] as { id: string }).id,
    selectedReasons: [],
    county: "Nairobi",
    enableNotifications: false,
    consentGiven: true,
  });
  const analyticsAfter = await caller.polls.getPollAnalytics({ pollId: polls[0].id });
  console.log(JSON.stringify({
    analyticsBefore: { totalResponses: analyticsBefore.totalResponses, dataStatus: analyticsBefore.dataStatus, methodologyNotes: analyticsBefore.methodologyNotes },
    submission: { success: submission.success, dataStatus: submission.dataStatus, receiptPrefix: submission.receiptId.slice(0, 11) },
    analyticsAfter: { totalResponses: analyticsAfter.totalResponses, distribution: analyticsAfter.distribution, dataStatus: analyticsAfter.dataStatus },
  }));
}
