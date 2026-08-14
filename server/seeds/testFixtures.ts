import { eq } from "drizzle-orm";
import {
  aggregatePublications,
  consultationQuestions,
  consultations,
  participationResponses,
  responseAnswers,
  responseReceipts,
} from "../../drizzle/schema";

const TEST_PULSE_SLUG = "demo-community-health-access";

/**
 * This fixture exists only for the isolated Vitest/PGlite runtime. It makes no
 * connection to and performs no write against the managed Supabase database.
 */
export async function seedDeterministicTestFixtures(db: any) {
  if (process.env.HAKI_TEST_MODE !== "true") return;

  const [existing] = await db
    .select({ id: consultations.id })
    .from(consultations)
    .where(eq(consultations.slug, TEST_PULSE_SLUG))
    .limit(1);
  if (existing) return;

  const [pulse] = await db.insert(consultations).values({
    creatorId: 1,
    title: "Illustrative community health access pulse",
    slug: TEST_PULSE_SLUG,
    description: "Isolated test fixture for community health access feedback.",
    mode: "community_pulse",
    status: "open",
    minimumAggregationThreshold: 3,
    isAnonymousAllowed: true,
    privacyNoticeText: "Illustrative test-only fixture; no production participant data is used.",
    methodologyNotes: "Deterministic PGlite fixture.",
  }).returning();

  const questions = await db.insert(consultationQuestions).values([
    { consultationId: pulse.id, questionNumber: 1, questionText: "How accessible is primary care?", questionType: "rating_1_5" },
    { consultationId: pulse.id, questionNumber: 2, questionText: "What improvement should come first?", questionType: "text" },
    { consultationId: pulse.id, questionNumber: 3, questionText: "Would you use a local health helpline?", questionType: "yes_no" },
  ]).returning();

  const responses = await db.insert(participationResponses).values([
    { consultationId: pulse.id, isAnonymous: true, consentGiven: true, isIdentityVerified: false },
    { consultationId: pulse.id, isAnonymous: true, consentGiven: true, isIdentityVerified: false },
    { consultationId: pulse.id, isAnonymous: true, consentGiven: true, isIdentityVerified: false },
  ]).returning();

  await db.insert(responseAnswers).values(responses.flatMap((response: { id: number }, index: number) => [
    { responseId: response.id, questionId: questions[0].id, answerText: String(3 + index) },
    { responseId: response.id, questionId: questions[1].id, answerText: ["Clinic hours", "Medicine availability", "Travel distance"][index] },
    { responseId: response.id, questionId: questions[2].id, answerText: index === 1 ? "no" : "yes" },
  ]));

  await db.insert(responseReceipts).values(responses.map((response: { id: number }, index: number) => ({
    responseId: response.id,
    receiptCode: `TEST-PULSE-${index + 1}`,
  })));

  await db.insert(aggregatePublications).values({
    consultationId: pulse.id,
    responseCount: responses.length,
    aggregateJson: {
      dataStatus: "illustrative",
      fixture: "isolated_test_only",
      sampleSize: responses.length,
    },
    methodologyNotes: "Deterministic, test-only aggregate.",
  });

  console.info("[TestFixture] Seeded isolated illustrative Community Pulse contract.");
}
