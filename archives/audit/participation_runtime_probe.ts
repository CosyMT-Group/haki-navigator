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
const pulse = pulses.find((item: any) => item.slug === "demo-community-health-access") ?? pulses[0];
console.log(JSON.stringify({
  openPulseCount: pulses.length,
  pulse: pulse ? { id: pulse.id, slug: pulse.slug, isDemo: pulse.isDemo, responseCount: Number(pulse.responseCount ?? 0) } : null,
}));
if (pulse) {
  const detail = await caller.participation.getPulse({ slug: pulse.slug });
  const aggregate = await caller.participation.getAggregateResults({ consultationId: pulse.id });
  console.log(JSON.stringify({
    questionCount: detail.questions.length,
    aggregate: aggregate ? { responseCount: aggregate.responseCount, dataStatus: (aggregate.aggregateJson as any)?.dataStatus, note: (aggregate.aggregateJson as any)?.note } : null,
  }));
}
