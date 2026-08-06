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
const pulses = await caller.participation.listOpenPulses();
const pulse = pulses.find((item: any) => item.slug === "demo-community-health-access");
const national = await caller.cipe.getCivicAnalytics();
const scoped = pulse ? await caller.cipe.getCivicAnalytics({ consultationId: pulse.id }) : null;
const decision = pulse ? await caller.cipe.getDecisionIntelligence({ consultationId: pulse.id }) : null;
console.log(JSON.stringify({
  national: {
    dataStatus: national.dataStatus,
    totalParticipants: national.overallStats.totalParticipants,
    geographicRows: national.geographicDistribution.length,
    methodologyNotes: national.methodologyNotes,
  },
  scoped: scoped ? {
    consultationId: pulse?.id,
    dataStatus: scoped.dataStatus,
    totalParticipants: scoped.overallStats.totalParticipants,
    geographicRows: scoped.geographicDistribution.length,
    supportRatio: scoped.overallStats.overallSupportRatioPct,
  } : null,
  decision: decision ? {
    dataStatus: decision.dataStatus,
    status: decision.executiveBrief.status,
    totalParticipants: decision.executiveBrief.totalParticipants,
    summary: decision.executiveBrief.executiveSummaryText,
  } : null,
}));
