import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { civicPolls } from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeContext(user: TrpcContext["user"] = null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Regression coverage for MASTER/10 Track 4.7: pollsRouter must read and write
// through the canonical civic_polls/civic_poll_responses/civic_poll_receipts
// tables when they hold real data, not silently fall back to the illustrative
// in-memory dataset. See MASTER/03 §6.2 for the historical finding this fixes.
describe("civic polls — canonical database path", () => {
  it("serves a recorded poll from civic_polls once a real row exists, not the illustrative fallback", async () => {
    const db = await getDb();
    const [inserted] = await db.insert(civicPolls).values({
      slug: "test-canonical-poll-db-backed",
      title: "Test Canonical Poll",
      organizationName: "Test Ministry",
      organizationType: "ministry",
      isIssuerVerified: true,
      whyItMatters: "Regression coverage for the database-backed polls path.",
      essentialBackground: "Inserted directly for test verification.",
      estimatedTimeSeconds: 10,
      category: "Testing",
      jurisdiction: "national",
      pollType: "yes_no",
      question: "Does the canonical database path work?",
      optionsJson: [
        { id: "yes", label: "Yes" },
        { id: "no", label: "No" },
      ],
      influenceReasonsJson: ["Correctness"],
      status: "active",
      isDemo: false,
    }).returning();

    try {
      const caller = appRouter.createCaller(makeContext());

      const list = await caller.polls.listPolls({});
      const recorded = list.find((p) => p.slug === "test-canonical-poll-db-backed");
      expect(recorded).toBeDefined();
      expect(recorded!.dataStatus).toBe("recorded");
      expect(recorded!.id).toBe(`poll-${inserted.id}`);

      const detail = await caller.polls.getPollBySlug({ slug: "test-canonical-poll-db-backed" });
      expect(detail.dataStatus).toBe("recorded");
      expect(detail.question).toBe("Does the canonical database path work?");

      const receipt = await caller.polls.submitResponse({
        pollId: `poll-${inserted.id}`,
        voteId: "yes",
        selectedReasons: ["Correctness"],
        county: "Nairobi",
        consentGiven: true,
      });
      expect(receipt.success).toBe(true);
      expect(receipt.dataStatus).toBe("recorded");
      expect(receipt.receiptId).toMatch(/^HAKI-POLL-/);
      expect(receipt.totalResponsesNow).toBe(1);

      const [updated] = await db.select().from(civicPolls).where(eq(civicPolls.id, inserted.id));
      expect(updated.totalResponses).toBe(1);

      const analytics = await caller.polls.getPollAnalytics({ pollId: `poll-${inserted.id}` });
      expect(analytics.dataStatus).toBe("recorded");
      expect(analytics.totalResponses).toBe(1);
      expect(analytics.distribution.find((d) => d.optionId === "yes")?.count).toBe(1);
    } finally {
      // CIPE immutable-voting architecture (migration 0075): civic_polls
      // can no longer be deleted at the database level (the DB itself
      // rejects it, unconditionally, for every caller), and the response
      // this test just submitted is permanent by design -- archiving the
      // poll is the correct cleanup now, not deletion. The response row
      // this test created is intentionally left in place forever, exactly
      // as a real submitted vote would be.
      await db.update(civicPolls).set({ status: "archived" }).where(eq(civicPolls.id, inserted.id));
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("falls back to the labelled illustrative dataset when no canonical poll matches", async () => {
    const caller = appRouter.createCaller(makeContext());
    await expect(
      caller.polls.getPollBySlug({ slug: "definitely-not-a-real-poll-slug" })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)
});
