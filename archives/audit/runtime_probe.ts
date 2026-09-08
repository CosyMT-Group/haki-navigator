import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";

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

async function capture<T>(name: string, fn: () => Promise<T>) {
  try {
    const value = await fn();
    const summary = Array.isArray(value)
      ? { kind: "array", count: value.length, sample: value.slice(0, 2) }
      : value && typeof value === "object"
        ? { kind: "object", keys: Object.keys(value as Record<string, unknown>), sample: value }
        : { kind: typeof value, value };
    console.log(JSON.stringify({ name, ok: true, summary }));
  } catch (error) {
    console.log(JSON.stringify({
      name,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    }));
  }
}

const caller = appRouter.createCaller(makePublicCtx());

await capture("polls.listPolls", () => caller.polls.listPolls({}));
await capture("polls.getPollBySlug", () => caller.polls.getPollBySlug({ slug: "finance-bill-2026-digital-tax" }));
await capture("polls.getPollAnalytics", () => caller.polls.getPollAnalytics({ pollId: "poll-001" }));
await capture("cipe.listConsultations", () => caller.cipe.listConsultations({}));
await capture("cipe.getConsultationBySlug", () => caller.cipe.getConsultationBySlug({ slug: "national-finance-bill-2026-2027" }));
await capture("cipe.getCivicAnalytics", () => caller.cipe.getCivicAnalytics({}));
await capture("participation.listOpenPulses", () => caller.participation.listOpenPulses());
await capture("notices.listNotices", () => caller.notices.listNotices({ page: 1, limit: 5 }));
await capture("notices.getUnreadCount", () => caller.notices.getUnreadCount());
await capture("notifications.getUnreadCounts", () => caller.notifications.getUnreadCounts());
await capture("humanIntent.resolveText", () => caller.humanIntent.resolveText({ query: "I need help understanding public participation" }));
