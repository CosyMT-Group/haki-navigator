import { officialForms } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import { getDb } from "../db";

interface SeedForm {
  formCode: string;
  title: string;
  purpose: string;
  issuingOrganisationSlug?: string;
  applicableEntityTypes: string[];
  applicableJourneySlugs: string[];
  officialUrl: string;
  sourceUrl: string;
  sourceName: string;
}

const FORMS: SeedForm[] = [
  {
    formCode: "BN2",
    title: "Business Name Registration Statement",
    purpose:
      "The form used to register a business name for a sole proprietorship or partnership, stating the proposed business name, nature of business, physical address, and owner details.",
    applicableEntityTypes: ["sole-trader", "business-name-partnership"],
    applicableJourneySlugs: ["business-registration-sole-trader"],
    officialUrl: "https://brs.ecitizen.go.ke",
    sourceUrl: "https://brs.go.ke",
    sourceName: "Business Registration Service",
  },
  {
    formCode: "CR1",
    title: "Application for Registration of a Company",
    purpose:
      "The primary incorporation form for a limited company, capturing the proposed company name, registered office, share capital, and director details.",
    applicableEntityTypes: ["private-limited-company", "public-limited-company"],
    applicableJourneySlugs: ["business-registration-ke"],
    officialUrl: "https://brs.ecitizen.go.ke",
    sourceUrl: "https://brs.go.ke",
    sourceName: "Business Registration Service / Registrar of Companies",
  },
  {
    formCode: "CR2",
    title: "Notice of Registered Office Address",
    purpose:
      "Notifies the Registrar of Companies of the physical registered office address of a company being incorporated.",
    applicableEntityTypes: ["private-limited-company", "public-limited-company"],
    applicableJourneySlugs: ["business-registration-ke"],
    officialUrl: "https://brs.ecitizen.go.ke",
    sourceUrl: "https://brs.go.ke",
    sourceName: "Business Registration Service / Registrar of Companies",
  },
  {
    formCode: "CR8",
    title: "Notice of Directors' Residential Address",
    purpose:
      "Records the residential addresses of each director of a company being incorporated, as required under the Companies Act 2015.",
    applicableEntityTypes: ["private-limited-company", "public-limited-company"],
    applicableJourneySlugs: ["business-registration-ke"],
    officialUrl: "https://brs.ecitizen.go.ke",
    sourceUrl: "https://brs.go.ke",
    sourceName: "Business Registration Service / Registrar of Companies",
  },
];

export async function seedOfficialForms(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) return;

  console.log("[SeedOfficialForms] Seeding canonical official form knowledge objects...");

  for (const form of FORMS) {
    const [existing] = await db
      .select()
      .from(officialForms)
      .where(eq(officialForms.formCode, form.formCode))
      .limit(1);

    if (!existing) {
      await db.insert(officialForms).values({
        formCode: form.formCode,
        title: form.title,
        purpose: form.purpose,
        issuingOrganisationSlug: form.issuingOrganisationSlug ?? null,
        applicableEntityTypes: form.applicableEntityTypes,
        applicableJourneySlugs: form.applicableJourneySlugs,
        officialUrl: form.officialUrl,
        sourceUrl: form.sourceUrl,
        sourceName: form.sourceName,
        verificationTier: "verified",
        isActive: true,
      });
    } else {
      await db
        .update(officialForms)
        .set({
          title: form.title,
          purpose: form.purpose,
          applicableEntityTypes: form.applicableEntityTypes,
          applicableJourneySlugs: form.applicableJourneySlugs,
          officialUrl: form.officialUrl,
          sourceUrl: form.sourceUrl,
          sourceName: form.sourceName,
          updatedAt: new Date(),
        })
        .where(eq(officialForms.id, existing.id));
    }
  }

  console.log("[SeedOfficialForms] Seeding completed.");
}
