import { getDb } from "../db";
import {
  aggregatePublications,
  consultationQuestions,
  consultations,
  participationResponses,
  responseAnswers,
  responseReceipts,
} from "../../drizzle/schema";
import { eq } from "drizzle-orm";

const DEMO_PULSE_SLUG = "demo-community-health-access";

export async function seedParticipation(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) return;

  const [existing] = await db
    .select()
    .from(consultations)
    .where(eq(consultations.slug, DEMO_PULSE_SLUG))
    .limit(1);

  let consultationId = existing?.id;
  if (!existing) {
    const [created] = await db.insert(consultations).values({
      creatorId: 1,
      title: "Demonstration Community Pulse: Access to Community Health Services",
      slug: DEMO_PULSE_SLUG,
      description: "Illustrative informal feedback flow for testing the Community Pulse experience.",
      mode: "community_pulse",
      isDemo: true,
      status: "open",
      collectionWindowStart: new Date("2026-08-01T00:00:00+03:00"),
      collectionWindowEnd: new Date("2026-12-20T23:59:59+03:00"),
      minimumAggregationThreshold: 3,
      isAnonymousAllowed: true,
      privacyNoticeText: "Demonstration data only. Responses are not an official government consultation or mandate.",
      methodologyNotes: "Illustrative seed data for product demonstration and testing; not a representative sample.",
    }).returning({ id: consultations.id });
    consultationId = created?.id;
  }

  if (!consultationId) return;

  const questions = [
    {
      questionNumber: 1,
      questionText: "How easy is it to find information about local health services?",
      questionType: "rating_1_5",
      optionsJson: null,
      isRequired: true,
    },
    {
      questionNumber: 2,
      questionText: "What would make access easier in your area?",
      questionType: "single_choice",
      optionsJson: ["Clearer opening hours", "Shorter waiting times", "Better transport information", "More language support"],
      isRequired: true,
    },
    {
      questionNumber: 3,
      questionText: "Share one improvement you would like to see.",
      questionType: "text",
      optionsJson: null,
      isRequired: false,
    },
  ];

  const existingQuestions = await db
    .select()
    .from(consultationQuestions)
    .where(eq(consultationQuestions.consultationId, consultationId));
  const questionRows: any[] = [];
  for (const question of questions) {
    const existingQuestion = existingQuestions.find((item: any) => item.questionNumber === question.questionNumber);
    if (existingQuestion) {
      questionRows.push(existingQuestion);
      continue;
    }
    const [createdQuestion] = await db.insert(consultationQuestions).values({
      consultationId,
      ...question,
    }).returning();
    questionRows.push(createdQuestion);
  }

  const [existingResponse] = await db
    .select()
    .from(participationResponses)
    .where(eq(participationResponses.consultationId, consultationId))
    .limit(1);

  if (!existingResponse && questionRows.length >= 3) {
    const demoAnswers = [
      ["4", null],
      [null, ["Shorter waiting times"]],
      ["Demonstration response — not a real citizen submission.", null],
    ];
    const demoResponses = [
      { sessionToken: "demo-pulse-session-001", county: "Nairobi" },
      { sessionToken: "demo-pulse-session-002", county: "Mombasa" },
      { sessionToken: "demo-pulse-session-003", county: "Kisumu" },
    ];

    for (const [index, demoResponse] of demoResponses.entries()) {
      const [response] = await db.insert(participationResponses).values({
        consultationId,
        respondentId: null,
        sessionToken: demoResponse.sessionToken,
        isAnonymous: true,
        consentGiven: true,
        ipHash: `demo-pulse-ip-${index + 1}`,
      }).returning();
      for (const [questionIndex, [answerText, answerChoicesJson]] of demoAnswers.entries()) {
        await db.insert(responseAnswers).values({
          responseId: response.id,
          questionId: questionRows[questionIndex].id,
          answerText,
          answerChoicesJson,
        });
      }
      await db.insert(responseReceipts).values({
        responseId: response.id,
        receiptCode: `DEMO-PULSE-${index + 1}`,
      });
    }

    await db.insert(aggregatePublications).values({
      consultationId,
      responseCount: demoResponses.length,
      aggregateJson: {
        dataStatus: "illustrative",
        note: "Demonstration aggregate only — not a representative sample or official consultation result.",
        questionSummaries: [
          { questionNumber: 1, average: 4 },
          { questionNumber: 2, options: [{ label: "Shorter waiting times", count: 2 }, { label: "Clearer opening hours", count: 1 }] },
        ],
      },
      methodologyNotes: "Illustrative seed data; results must not be interpreted as public opinion or a citizen mandate.",
      publishedBy: 1,
    });
  }

  console.log("[SeedParticipation] Ensured one clearly labelled Community Pulse demonstration flow.");
}
