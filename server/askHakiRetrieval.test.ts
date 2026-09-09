import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { consultations } from "../drizzle/schema";
import { eq } from "drizzle-orm";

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
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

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
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  // MASTER/10 Track 4.3: previously, any consultationId not present in the
  // small curated SEED_CIPE_CONSULTATIONS array (i.e. any real, database-
  // sourced consultation) silently fell back to SEED_CIPE_CONSULTATIONS[0]
  // — answering the user's question about a completely different,
  // unrelated consultation. This proves that bug is fixed: a real DB
  // consultation is now genuinely looked up and answered about correctly.
  it("answers about the real database consultation, not a random unrelated seed fallback", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const uniqueTitle = `Regression Test Consultation ${Date.now()}`;
    const [inserted] = await db.insert(consultations).values({
      creatorId: 1,
      title: uniqueTitle,
      slug: `regression-test-consultation-${Date.now()}`,
      description: "A uniquely identifiable database-sourced consultation used only for this regression test.",
      mode: "official_consultation",
      status: "open",
      verifiedIssuerName: "Regression Test Authority",
      mandateSource: "Regression Test Mandate Act",
      collectionWindowEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    }).returning();

    const caller = appRouter.createCaller(makePublicContext());
    const result = await caller.cipe.askHakiCipeAssistant({
      consultationId: inserted.id,
      question: "What is this consultation about?",
    });

    // Must reference the real inserted consultation's real title/issuer,
    // never a seed consultation's unrelated one. No LLM is configured in
    // this environment, so this exercises the honest offline fallback path
    // — the answer is built directly from the real consultation record.
    expect(result.answer).toContain(uniqueTitle);
    expect(result.answer).toContain("Regression Test Authority");
    expect(result.retrievalProvenance.dataStatus).toBe("recorded");
    expect(result.retrievalProvenance.internalKnowledgeMatched).toBe(true);
    // No fabricated numeric confidence score.
    expect(result.retrievalProvenance).not.toHaveProperty("confidenceScore");

    await db.delete(consultations).where(eq(consultations.id, inserted.id));
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("throws NOT_FOUND for a consultationId that matches neither the seed set nor the database, instead of silently answering about the wrong consultation", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await expect(
      caller.cipe.askHakiCipeAssistant({ consultationId: 999_999_999, question: "test" })
    ).rejects.toThrow();
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)
});
