import { getDb } from "../db";
import { notices, noticeSources } from "../../drizzle/schema";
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
