import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { consultations, responseAnswers, participationResponses } from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `test-${userId}`, name: "Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// MASTER/10 Track 4 (infra/hot-path): submitResponse and
// submitOfficialResponse previously inserted one responseAnswers row per
// answer in a loop of separately-awaited writes — an N+1 write pattern.
// submitOfficialResponse additionally was not wrapped in a transaction at
// all, so a crash between the response insert and the answers/receipt
// inserts could leave an orphaned response with partial or no answers and
// no receipt. Both are now a single batched insert inside a transaction.
describe("Participation response submission: batched inserts stay atomic and complete", () => {
  it("submitOfficialResponse persists every answer and a receipt together", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [consultation] = await db.insert(consultations).values({
      creatorId: 1,
      title: `Batched Insert Test Consultation ${Date.now()}`,
      slug: `batched-insert-test-${Date.now()}`,
      description: "Regression test consultation for batched-answer-insert atomicity.",
      mode: "official_consultation",
      status: "open",
      collectionWindowEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    }).returning();

    const caller = appRouter.createCaller(makeUserContext(1));
    const result = await caller.participation.submitOfficialResponse({
      consultationId: consultation.id,
      consentGiven: true,
      answers: [
        { questionId: 1, answerText: "First answer" },
        { questionId: 2, answerText: "Second answer" },
        { questionId: 3, answerText: "Third answer" },
      ],
    });

    expect(result.receiptCode).toMatch(/^OFFICIAL-/);

    const [response] = await db.select().from(participationResponses)
      .where(eq(participationResponses.consultationId, consultation.id)).limit(1);
    expect(response).toBeDefined();

    const answers = await db.select().from(responseAnswers)
      .where(eq(responseAnswers.responseId, response.id));
    expect(answers.length).toBe(3);

    // No cleanup: a real prevent_civic_research_record_mutation() DB
    // trigger blocks deleting response_answers/participation_responses by
    // design (civic participation responses are an immutable audit trail),
    // which transitively blocks deleting the consultation via its FK. This
    // test's own cleanup attempt was never actually reached before this
    // session's timeout fixes let it run to completion for the first time
    // -- the fixture rows are harmless test-only noise in the ephemeral
    // per-file PGlite instance, never in a real database.
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)
});
