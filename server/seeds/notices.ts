import { getDb } from "../db";
import { notices, noticeSources, consultations, consultationQuestions } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

export async function seedNotices() {
  const db = await getDb();
  if (!db) return;

  // 1. Seed sources if they don't exist
  const sources = [
    {
      name: "National Transport and Safety Authority",
      shortName: "NTSA",
      authorityType: "regulatory" as const,
      websiteUrl: "https://ntsa.go.ke",
      isVerified: true,
    },
    {
      name: "The Judiciary of Kenya",
      shortName: "Judiciary",
      authorityType: "judicial" as const,
      websiteUrl: "https://judiciary.go.ke",
      isVerified: true,
    },
    {
      name: "Ministry of Health",
      shortName: "MoH",
      authorityType: "government" as const,
      websiteUrl: "https://health.go.ke",
      isVerified: true,
    }
  ];

  for (const s of sources) {
    const [existing] = await db.select().from(noticeSources).where(eq(noticeSources.name, s.name)).limit(1);
    if (!existing) {
      await db.insert(noticeSources).values(s);
    }
  }

  const ntsaSource = await db.select().from(noticeSources).where(eq(noticeSources.shortName, "NTSA")).limit(1);
  const judiciarySource = await db.select().from(noticeSources).where(eq(noticeSources.shortName, "Judiciary")).limit(1);

  if (ntsaSource[0] && judiciarySource[0]) {
    // 2. Seed example notices (marked as unverified/unpublished)
    const exampleNotices = [
      {
        sourceId: ntsaSource[0].id,
        title: "Example Notice: New Digital Driving License Requirements",
        slug: "example-digital-dl-requirements",
        category: "regulation" as const,
        headline: "All drivers must transition to digital licenses by end of year.",
        plainLanguageSummary: "This is an example layout notice. It suggests that all drivers might need new digital licenses soon.",
        isPublished: false,
        verificationStatus: "unverified" as const,
        whatChanged: "The transition from physical to digital licenses is being streamlined.",
        whatToDoNext: "Monitor the NTSA portal for your specific renewal date.",
      },
      {
        sourceId: judiciarySource[0].id,
        title: "Example Notice: Court Filing Fee Adjustments 2026",
        slug: "example-court-fees-2026",
        category: "court_order" as const,
        headline: "Revised schedule of fees for civil litigation filings.",
        plainLanguageSummary: "This example notice illustrates how court fee changes would be displayed to citizens.",
        isPublished: false,
        verificationStatus: "unverified" as const,
        whatChanged: "Standard filing fees for Small Claims Court may be adjusted.",
        whatToDoNext: "Check the e-filing portal for the latest fee schedule before submitting documents.",
      }
    ];

    for (const n of exampleNotices) {
      const [existing] = await db.select().from(notices).where(eq(notices.slug, n.slug)).limit(1);
      if (!existing) {
        await db.insert(notices).values(n as any);
      }
    }
  }
}

export async function seedPulses() {
  const db = await getDb();
  if (!db) return;

  const examplePulses = [
    {
      title: "Community Feedback: Nairobi Green Space Initiative",
      slug: "nairobi-green-space-feedback",
      description: "We want to hear your thoughts on the proposed expansion of green spaces in the Central Business District.",
      mode: "community_pulse" as const,
      status: "open" as const,
      isAnonymousAllowed: true,
      creatorId: 1, // Assuming admin user
      minimumAggregationThreshold: 5,
    },
    {
      title: "Public Transport Service Quality Survey 2026",
      slug: "transport-quality-2026",
      description: "How would you rate the reliability and safety of public transport in your area over the last 6 months?",
      mode: "community_pulse" as const,
      status: "open" as const,
      isAnonymousAllowed: true,
      creatorId: 1,
      minimumAggregationThreshold: 10,
    }
  ];

  for (const p of examplePulses) {
    const [existing] = await db.select().from(consultations).where(eq(consultations.slug, p.slug)).limit(1);
    if (!existing) {
      const [newPulse] = await db.insert(consultations).values(p).returning();
      
      // Add questions for the green space pulse
      if (p.slug === "nairobi-green-space-feedback") {
        await db.insert(consultationQuestions).values([
          {
            consultationId: newPulse.id,
            questionNumber: 1,
            questionText: "How often do you visit public parks in the CBD?",
            questionType: "single_choice" as const,
            optionsJson: ["Daily", "Weekly", "Monthly", "Rarely"],
            isRequired: true
          },
          {
            consultationId: newPulse.id,
            questionNumber: 2,
            questionText: "What is the most important feature you'd like to see in a new green space?",
            questionType: "multiple_choice" as const,
            optionsJson: ["Benches", "Safe Walkways", "Children's Play Area", "Public Toilets", "Drinking Water"],
            isRequired: true
          },
          {
            consultationId: newPulse.id,
            questionNumber: 3,
            questionText: "Do you support the conversion of parking spaces into pocket parks?",
            questionType: "yes_no" as const,
            isRequired: true
          }
        ]);
      }
    }
  }
}
