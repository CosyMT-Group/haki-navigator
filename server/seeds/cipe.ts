import { getDb } from "../db";
import { consultations, consultationQuestions } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

export async function seedCipe(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) return;

  console.log("[SeedCipe] Seeding CIPE Public Participation Consultations...");

  const items = [
    {
      title: "Public Memorandum on Division of Revenue Bill 2026",
      slug: "division-of-revenue-bill-2026",
      description: "Parliamentary invitation for written memoranda and citizen views regarding county revenue allocation for FY 2026/2027 under Article 218 of the Constitution of Kenya.",
      mode: "official_consultation",
      status: "open",
      verifiedIssuerName: "National Assembly Departmental Committee on Finance & Planning",
      mandateSource: "Article 118(1)(b) & Article 218, Constitution of Kenya 2010",
      officialMandateUrl: "https://parliament.go.ke",
      collectionWindowStart: new Date("2026-01-01"),
      collectionWindowEnd: new Date("2026-03-31"),
      isAnonymousAllowed: true,
      questions: [
        {
          questionNumber: 1,
          questionText: "Do you support the proposed minimum equitable share allocated to county governments?",
          questionType: "single_choice",
          optionsJson: ["Strongly Support", "Support with Amendments", "Oppose", "Neutral"],
        },
        {
          questionNumber: 2,
          questionText: "What specific sector (e.g., healthcare, agriculture, roads) requires additional fiscal prioritization in your county?",
          questionType: "text",
        },
      ],
    },
    {
      title: "Public Consultation: National Digital Health Insurance Regulations 2026",
      slug: "national-digital-health-insurance-regulations-2026",
      description: "Ministry of Health public participation notice on the operational rules, benefit packages, and primary care provider rates under Social Health Authority (SHA).",
      mode: "official_consultation",
      status: "open",
      verifiedIssuerName: "Ministry of Health & Social Health Authority (SHA)",
      mandateSource: "Social Health Insurance Act 2023 Section 47",
      officialMandateUrl: "https://health.go.ke",
      collectionWindowStart: new Date("2026-01-15"),
      collectionWindowEnd: new Date("2026-04-15"),
      isAnonymousAllowed: true,
      questions: [
        {
          questionNumber: 1,
          questionText: "How satisfied are you with the accessibility of Primary Healthcare (PHC) facilities in your ward?",
          questionType: "rating_1_5",
        },
      ],
    },
  ];

  for (const item of items) {
    const [existing] = await db
      .select()
      .from(consultations)
      .where(eq(consultations.slug, item.slug))
      .limit(1);

    let consultationId = existing?.id;

    if (!existing) {
      const [inserted] = await db
        .insert(consultations)
        .values({
          creatorId: 1,
          title: item.title,
          slug: item.slug,
          description: item.description,
          mode: item.mode,
          status: item.status,
          verifiedIssuerName: item.verifiedIssuerName,
          mandateSource: item.mandateSource,
          officialMandateUrl: item.officialMandateUrl,
          collectionWindowStart: item.collectionWindowStart,
          collectionWindowEnd: item.collectionWindowEnd,
          isAnonymousAllowed: item.isAnonymousAllowed,
        })
        .returning();
      consultationId = inserted?.id;
    }

    if (consultationId) {
      for (const q of item.questions) {
        try {
          const [existingQ] = await db
            .select()
            .from(consultationQuestions)
            .where(
              eq(consultationQuestions.consultationId, consultationId)
            )
            .limit(1);

          if (!existingQ) {
            await db.insert(consultationQuestions).values({
              consultationId,
              questionNumber: q.questionNumber,
              questionText: q.questionText,
              questionType: q.questionType,
              optionsJson: q.optionsJson ?? null,
              isRequired: true,
            });
          }
        } catch (e: any) {
          console.warn("[SeedCipe] Question insert note:", e.message);
        }
      }
    }
  }

  console.log("[SeedCipe] Seeding completed.");
}
