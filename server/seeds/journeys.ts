import { getDb } from "../db";
import { journeyTemplates, journeyNodes } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

interface SeedNode {
  stepNumber: number;
  title: string;
  description: string;
  institution: string;
  institutionType: string;
  requiredDocuments: string[];
  fees: { label: string; amount: string; currency: string }[];
  estimatedDays: number;
  officeAddress?: string;
  officeHours?: string;
  phoneNumber?: string;
  tips?: string[];
  sourceName?: string;
  sourceUrl?: string;
  bestTimeToVisit?: string;
}

export async function seedJourneys(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) return;

  console.log("[SeedJourneys] Seeding canonical Kenyan public journey templates...");

  const templates: Array<{
    slug: string;
    title: string;
    domain: string;
    situationTriggers: string[];
    description: string;
    jurisdiction: string;
    estimatedDays: number;
    complexity: string;
    tags: string[];
    isActive: boolean;
    lastVerifiedAt: Date;
    verifiedBy: string;
    nodes: SeedNode[];
  }> = [
    {
      slug: "report-a-crime",
      title: "Report a Crime to Kenya Police",
      domain: "legal",
      situationTriggers: ["report crime", "stolen items", "police OB", "police station", "robbery", "assault"],
      description: "Complete structured process for reporting a crime or incident to Kenya Police Service, obtaining an OB (Occurrence Book) number, and preserving evidence.",
      jurisdiction: "KE",
      estimatedDays: 1,
      complexity: "simple",
      tags: ["police", "crime", "legal", "safety", "ob-number"],
      isActive: true,
      lastVerifiedAt: new Date(),
      verifiedBy: "National Police Service Guidelines 2026",
      nodes: [
        {
          stepNumber: 1,
          title: "Immediate Safety & Emergency Assistance",
          description: "Ensure you and your family are in a secure location. If in immediate danger, dial 999 or 112 hotline.",
          institution: "National Police Service Hotline (999/112)",
          institutionType: "emergency",
          requiredDocuments: ["National ID (if available)"],
          fees: [{ label: "Filing OB", amount: "0", currency: "KES" }],
          estimatedDays: 1,
          officeAddress: "Nearest Police Station / Post",
          officeHours: "24/7 Operations",
          phoneNumber: "999 / 112",
          tips: ["Do not leave an active crime scene if it is safe to wait for officers."],
          sourceName: "Kenya Police Service Charter",
          sourceUrl: "https://nationalpolice.go.ke",
        },
        {
          stepNumber: 2,
          title: "Visit Nearest Police Station & Request OB Number",
          description: "Report the incident to the duty desk officer. Ensure your statement is recorded accurately in the Occurrence Book (OB) and demand your OB Number slip.",
          institution: "Sub-County Police Station",
          institutionType: "government",
          requiredDocuments: ["National ID or Alien Card", "Evidence photos/documents"],
          fees: [{ label: "OB Issuance", amount: "0", currency: "KES" }],
          estimatedDays: 1,
          officeAddress: "County Police Headquarters / Sub-County Station",
          officeHours: "24/7 Desk",
          phoneNumber: "020 341411",
          tips: ["OB registration is completely FREE by law. Never pay desk fees for an OB number."],
          sourceName: "National Police Service Act",
          sourceUrl: "https://nationalpolice.go.ke",
        },
        {
          stepNumber: 3,
          title: "Provide Detailed Statement & Evidence",
          description: "Work with the assigned Directorate of Criminal Investigations (DCI) officer to record your detailed statement (P3 Form for assault cases).",
          institution: "DCI Crime Branch",
          institutionType: "government",
          requiredDocuments: ["OB Number Slip", "Medical P3 Form (if physical injury)", "CCTV/Photos"],
          fees: [{ label: "P3 Examination", amount: "0", currency: "KES" }],
          estimatedDays: 2,
          officeAddress: "DCI Sub-County Desk",
          officeHours: "Mon-Fri 8:00 AM - 5:00 PM",
          tips: ["Keep duplicate copies of all statements signed."],
          sourceName: "DCI Kenya Operational Standards",
          sourceUrl: "https://dci.go.ke",
        },
        {
          stepNumber: 4,
          title: "Track Investigation & Obtain Abstract",
          description: "Follow up with the investigating officer using your OB number. Request an official Police Abstract for insurance or document replacement.",
          institution: "Police Station Records Desk",
          institutionType: "government",
          requiredDocuments: ["OB Number", "National ID"],
          fees: [{ label: "Official Police Abstract", amount: "0", currency: "KES" }],
          estimatedDays: 3,
          officeAddress: "Station Records Office",
          officeHours: "Mon-Fri 8:00 AM - 4:00 PM",
          tips: ["Police abstracts are issued free of charge."],
          sourceName: "Kenya Police Charter",
          sourceUrl: "https://nationalpolice.go.ke",
        },
      ],
    },
    {
      slug: "replace-lost-id",
      title: "Replace Lost National ID Card",
      domain: "government",
      situationTriggers: ["lost ID", "replace ID", "kenyan ID card", "huduma center ID"],
      description: "Step-by-step procedure for replacing a lost or damaged Kenyan National Identity Card (NRB Form 116) at Huduma Kenya Centers.",
      jurisdiction: "KE",
      estimatedDays: 14,
      complexity: "moderate",
      tags: ["id-card", "huduma", "ecitizen", "nrb"],
      isActive: true,
      lastVerifiedAt: new Date(),
      verifiedBy: "National Registration Bureau 2026",
      nodes: [
        {
          stepNumber: 1,
          title: "Obtain Police Abstract for Lost ID",
          description: "Report the lost ID card at the nearest police station and get an official Police Abstract stamped by the Station Commander.",
          institution: "Kenya Police Station",
          institutionType: "government",
          requiredDocuments: ["ID number (if remembered)", "Birth Certificate copy"],
          fees: [{ label: "Abstract Fee", amount: "0", currency: "KES" }],
          estimatedDays: 1,
          officeAddress: "Local Police Station Desk",
          officeHours: "24/7 Desk",
          tips: ["Know your 8-digit ID number to speed up record lookup."],
          sourceName: "National Registration Bureau",
          sourceUrl: "https://hudumakenya.go.ke",
        },
        {
          stepNumber: 2,
          title: "Apply on eCitizen & Pay Application Fee",
          description: "Log into eCitizen portal under National Registration Bureau, select 'Duplicate ID Application', fill Form NRB 116, and pay KES 1,000.",
          institution: "eCitizen Portal / Huduma Center",
          institutionType: "government",
          requiredDocuments: ["Police Abstract", "Copy of Lost ID or Birth Certificate"],
          fees: [{ label: "Replacement Fee", amount: "1000", currency: "KES" }],
          estimatedDays: 1,
          officeAddress: "Online eCitizen / Huduma Center NRB Desk",
          officeHours: "24/7 Portal",
          tips: ["Save your M-Pesa transaction reference and eCitizen receipt."],
          sourceName: "Huduma Kenya NRB Desk",
          sourceUrl: "https://ecitizen.go.ke",
        },
        {
          stepNumber: 3,
          title: "Biometrics Capture at Huduma Center",
          description: "Visit your chosen Huduma Center or Sub-County Registrar office for fingerprint scanning and photo capture.",
          institution: "Huduma Kenya Center / NRB Office",
          institutionType: "government",
          requiredDocuments: ["eCitizen Payment Receipt", "Police Abstract", "Original Birth Certificate"],
          fees: [{ label: "Biometric Processing", amount: "0", currency: "KES" }],
          estimatedDays: 1,
          officeAddress: "Huduma Center NRB Biometrics Counter",
          officeHours: "Mon-Fri 8:00 AM - 5:00 PM",
          bestTimeToVisit: "7:30 AM - 9:00 AM",
          tips: ["Visit early in the morning to avoid long queues."],
          sourceName: "Huduma Kenya Service Charter",
          sourceUrl: "https://hudumakenya.go.ke",
        },
        {
          stepNumber: 4,
          title: "Collect New National ID Card",
          description: "Receive SMS notification when your card is ready (usually 10-14 business days). Present your waiting slip at Huduma Center.",
          institution: "Huduma Center Collection Desk",
          institutionType: "government",
          requiredDocuments: ["Waiting Slip (NRB Form 116)", "Police Abstract"],
          fees: [{ label: "Collection Fee", amount: "0", currency: "KES" }],
          estimatedDays: 14,
          officeAddress: "Huduma Center Collection Counter",
          officeHours: "Mon-Fri 8:00 AM - 5:00 PM",
          tips: ["Track status online via eCitizen before visiting."],
          sourceName: "National Registration Bureau",
          sourceUrl: "https://hudumakenya.go.ke",
        },
      ],
    },
    {
      slug: "business-registration-sole-trader",
      title: "Register a Sole Trader Business in Kenya",
      domain: "business",
      situationTriggers: ["start business", "business name", "sole proprietor", "register business"],
      description: "Comprehensive guide to registering a business name and sole proprietorship under the Business Registration Service (BRS) via eCitizen.",
      jurisdiction: "KE",
      estimatedDays: 7,
      complexity: "moderate",
      tags: ["brs", "business", "ecitizen", "kra", "sole-trader"],
      isActive: true,
      lastVerifiedAt: new Date(),
      verifiedBy: "Business Registration Service 2026",
      nodes: [
        {
          stepNumber: 1,
          title: "Name Search & Reservation",
          description: "Search proposed business names on eCitizen BRS portal to ensure availability and reserve your preferred name.",
          institution: "Business Registration Service (BRS)",
          institutionType: "government",
          requiredDocuments: ["National ID", "KRA PIN"],
          fees: [{ label: "Name Search Fee", amount: "150", currency: "KES" }],
          estimatedDays: 1,
          officeAddress: "eCitizen BRS Online Portal",
          officeHours: "24/7 Portal",
          tips: ["Propose 3 distinct names in order of preference."],
          sourceName: "Business Registration Service Charter",
          sourceUrl: "https://brs.go.ke",
        },
        {
          stepNumber: 2,
          title: "Fill Business Name Registration (Form BN2)",
          description: "Complete Form BN2 online, providing business physical address, nature of business, and owner details.",
          institution: "BRS eCitizen Portal",
          institutionType: "government",
          requiredDocuments: ["National ID Card", "Passport Photograph", "KRA PIN Certificate"],
          fees: [{ label: "BN2 Registration Fee", amount: "850", currency: "KES" }],
          estimatedDays: 3,
          officeAddress: "BRS Online Portal / Sheria House",
          officeHours: "24/7 Portal",
          tips: ["Ensure your KRA PIN matches your eCitizen profile."],
          sourceName: "Registration of Business Names Act",
          sourceUrl: "https://brs.go.ke",
        },
        {
          stepNumber: 3,
          title: "Download Business Registration Certificate",
          description: "Upon approval by the Registrar of Companies, download your official Certificate of Registration (Form BN3).",
          institution: "BRS Portal",
          institutionType: "government",
          requiredDocuments: ["Approved eCitizen Application"],
          fees: [{ label: "Certificate Issuance", amount: "0", currency: "KES" }],
          estimatedDays: 2,
          officeAddress: "eCitizen BRS Dashboard",
          officeHours: "24/7 Access",
          tips: ["Print colored hardcopies for bank account opening."],
          sourceName: "BRS Guidelines",
          sourceUrl: "https://brs.go.ke",
        },
      ],
    },
  ];

  for (const t of templates) {
    const [existing] = await db
      .select()
      .from(journeyTemplates)
      .where(eq(journeyTemplates.slug, t.slug))
      .limit(1);

    let templateId = existing?.id;

    if (!existing) {
      const [inserted] = await db
        .insert(journeyTemplates)
        .values({
          slug: t.slug,
          title: t.title,
          domain: t.domain,
          situationTriggers: t.situationTriggers,
          description: t.description,
          jurisdiction: t.jurisdiction,
          estimatedDays: t.estimatedDays,
          complexity: t.complexity,
          tags: t.tags,
          isActive: t.isActive,
          lastVerifiedAt: t.lastVerifiedAt,
          verifiedBy: t.verifiedBy,
        })
        .returning();
      templateId = inserted?.id;
    }

    if (templateId) {
      for (const node of t.nodes) {
        const [existingNode] = await db
          .select()
          .from(journeyNodes)
          .where(
            eq(journeyNodes.templateId, templateId)
          )
          .limit(1);

        if (!existingNode) {
          await db.insert(journeyNodes).values({
            templateId,
            stepNumber: node.stepNumber,
            title: node.title,
            description: node.description,
            institution: node.institution,
            institutionType: node.institutionType,
            requiredDocuments: node.requiredDocuments,
            fees: node.fees,
            estimatedDays: node.estimatedDays,
            officeAddress: node.officeAddress ?? null,
            officeHours: node.officeHours ?? null,
            phoneNumber: node.phoneNumber ?? null,
            bestTimeToVisit: node.bestTimeToVisit ?? null,
            tips: node.tips ?? [],
            sourceName: node.sourceName ?? null,
            sourceUrl: node.sourceUrl ?? null,
          });
        }
      }
    }
  }

  console.log("[SeedJourneys] Seeding completed.");
}
