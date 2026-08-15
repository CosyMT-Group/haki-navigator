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

describe("additive civic category ribbons", () => {
  it("keeps the default notice query bounded while history mode exposes board metadata", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const defaultItems = await caller.notices.getHomeNotices();
    const historyItems = await caller.notices.getHomeNotices({ includeHistory: true });

    expect(defaultItems.length).toBeLessThanOrEqual(3);
    expect(historyItems.length).toBeGreaterThanOrEqual(defaultItems.length);
    expect(historyItems.every((item: any) => ["notices", "gazette", "ministries", "counties", "agencies", "state_corps"].includes(item.boardCategory))).toBe(true);
    expect(historyItems.every((item: any) => ["active", "inactive", "upcoming"].includes(item.boardStatus))).toBe(true);
  }, 15000);

  it("exposes poll and consultation records for the participation ribbon counts", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const consultations = await caller.cipe.listConsultations({});
    const polls = await caller.polls.listPolls({});

    expect(Array.isArray(consultations)).toBe(true);
    expect(Array.isArray(polls)).toBe(true);
    expect(polls.length).toBeGreaterThanOrEqual(0);
    expect(consultations.length).toBeGreaterThanOrEqual(0);
    expect(polls.every((poll: any) => poll.title && poll.status)).toBe(true);
  }, 15000);
});
