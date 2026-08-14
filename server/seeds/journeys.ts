import { journeyTemplates, journeyNodes } from "../../drizzle/schema";
import { eq, and } from "drizzle-orm";
import { getDb } from "../db";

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
  peakHours?: string;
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
    {
      slug: "business-registration-ke",
      title: "Limited Company & Corporate Business Registration (BRS)",
      domain: "business",
      situationTriggers: ["register limited company", "incorporation", "company registration", "brs corporate", "memorandum articles"],
      description: "Official procedure for registering a private limited company under the Companies Act via the eCitizen Business Registration Service (BRS) portal.",
      jurisdiction: "KE",
      estimatedDays: 5,
      complexity: "moderate",
      tags: ["company", "brs", "incorporation", "limited-company", "business"],
      isActive: true,
      lastVerifiedAt: new Date(),
      verifiedBy: "Business Registration Service 2026",
      nodes: [
        {
          stepNumber: 1,
          title: "Company Name Reservation",
          description: "Submit proposed company names ending with 'Limited' or 'LTD' via eCitizen BRS for approval and reservation.",
          institution: "Business Registration Service (BRS)",
          institutionType: "government",
          requiredDocuments: ["Director National ID / Passport", "KRA PIN"],
          fees: [{ label: "Company Name Search & Reservation", amount: "150", currency: "KES" }],
          estimatedDays: 1,
          officeAddress: "eCitizen BRS Portal",
          officeHours: "24/7 Portal Access",
          tips: ["Ensure name uniqueness and avoid restricted words without approval."],
          sourceName: "Companies Act Guidelines",
          sourceUrl: "https://brs.go.ke",
        },
        {
          stepNumber: 2,
          title: "Complete Statement of Nominal Capital & CR1/CR2/CR8 Forms",
          description: "Fill online incorporation forms including CR1 (Application for Incorporation), CR2 (Notice of Residential Address), CR8 (Notice of Directors' Residential Address), and Memorandum of Association.",
          institution: "BRS eCitizen Portal",
          institutionType: "government",
          requiredDocuments: ["Director National IDs", "KRA PINs", "Passport Photos", "Signed Articles of Association"],
          fees: [{ label: "Incorporation Filing Fee", amount: "10000", currency: "KES" }],
          estimatedDays: 3,
          officeAddress: "eCitizen Portal / Sheria House",
          officeHours: "24/7 Access",
          tips: ["All directors must sign incorporation documents digitally or via uploaded scans."],
          sourceName: "Registrar of Companies Charter",
          sourceUrl: "https://brs.go.ke",
        },
        {
          stepNumber: 3,
          title: "Certificate of Incorporation & KRA PIN Issuance",
          description: "Receive the official Certificate of Incorporation and company KRA PIN automatically generated upon registrar approval.",
          institution: "Registrar of Companies",
          institutionType: "government",
          requiredDocuments: ["Approved Incorporation Submission"],
          fees: [{ label: "Certificate Issuance", amount: "0", currency: "KES" }],
          estimatedDays: 5,
          officeAddress: "eCitizen Dashboard",
          officeHours: "24/7 Access",
          tips: ["Download certified copies for corporate bank account opening."],
          sourceName: "Companies Registry",
          sourceUrl: "https://brs.go.ke",
        }
      ],
    },
    {
      slug: "passport-application-ke",
      title: "Kenyan e-Passport Application & Issuance",
      domain: "government",
      situationTriggers: ["apply passport", "renew passport", "epassport", "nyayo house booking", "travel document"],
      description: "Official guide for applying for a Kenyan East African biometric e-Passport via eCitizen, completing biometrics capture, and collecting the travel document.",
      jurisdiction: "KE",
      estimatedDays: 14,
      complexity: "moderate",
      tags: ["passport", "immigration", "ecitizen", "nyayo-house", "travel"],
      isActive: true,
      lastVerifiedAt: new Date(),
      verifiedBy: "Directorate of Immigration and Citizen Services 2026",
      nodes: [
        {
          stepNumber: 1,
          title: "Initiate Application on eCitizen",
          description: "Log into eCitizen, navigate to Directorate of Immigration and Citizen Services, and select 'Passport Application'. Complete the questionnaire and select booklet type (32-page, 48-page, or 64-page).",
          institution: "eCitizen Portal / Immigration Services",
          institutionType: "government",
          requiredDocuments: ["Original National ID card", "Copy of Birth Certificate", "Recommender signature/details", "Old passport (for renewals)"],
          fees: [
            { label: "32-Page (A series - 5 Years)", amount: "4500", currency: "KES" },
            { label: "48-Page (B series - 5 Years)", amount: "6000", currency: "KES" },
            { label: "48-Page (C series - 10 Years)", amount: "7500", currency: "KES" }
          ],
          estimatedDays: 1,
          officeAddress: "Online eCitizen Portal",
          officeHours: "24/7 Portal Access",
          tips: ["Ensure your recommender is a known Kenyan professional, religious leader, or civil servant."],
          sourceName: "Directorate of Immigration Services Charter",
          sourceUrl: "https://immigration.go.ke",
        },
        {
          stepNumber: 2,
          title: "Pay Application Fee via eCitizen",
          description: "Pay the prescribed booklet fee via M-Pesa, Airtel Money, or approved bank channels linked to eCitizen. Download and print the eCitizen payment receipt and application form.",
          institution: "eCitizen Payment Gateway",
          institutionType: "government",
          requiredDocuments: ["Generated eCitizen Invoice Number"],
          fees: [{ label: "Booklet Fee", amount: "4500", currency: "KES" }],
          estimatedDays: 1,
          officeAddress: "Online Portal / Mobile Money",
          officeHours: "24/7 Transactions",
          tips: ["Keep your payment confirmation SMS reference safe."],
          sourceName: "eCitizen Payment Guide",
          sourceUrl: "https://ecitizen.go.ke",
        },
        {
          stepNumber: 3,
          title: "Biometrics Capture at Nyayo House or Regional Hub",
          description: "Book an appointment and present yourself at Nyayo House (Nairobi) or regional immigration offices (Mombasa, Kisumu, Nakuru, Eldoret, Kisii, Embu, Garissa) for fingerprinting, digital photograph, and signature capture.",
          institution: "Directorate of Immigration Services (Nyayo House / Regional Office)",
          institutionType: "government",
          requiredDocuments: ["Printed Passport Application Form", "eCitizen Payment Receipt", "Original National ID & Copy", "Original Birth Certificate & Copy"],
          fees: [{ label: "Biometric Capture", amount: "0", currency: "KES" }],
          estimatedDays: 7,
          officeAddress: "Nyayo House, Uhuru Highway, Nairobi (or Regional County Offices)",
          officeHours: "Mon-Fri 8:00 AM - 4:00 PM",
          bestTimeToVisit: "7:30 AM - 9:00 AM",
          peakHours: "11:00 AM - 2:00 PM",
          tips: ["Dress formally. Arrive early for queue management."],
          sourceName: "Immigration Operations Desk",
          sourceUrl: "https://immigration.go.ke",
        },
        {
          stepNumber: 4,
          title: "Collect e-Passport",
          description: "Wait for SMS notification confirming passport production (typically 10-14 working days). Present your old passport (for renewals) and identification at the collection counter.",
          institution: "Immigration Collection Counter",
          institutionType: "government",
          requiredDocuments: ["Original National ID", "Old Passport (for renewal)", "Collection SMS notification"],
          fees: [{ label: "Passport Issuance", amount: "0", currency: "KES" }],
          estimatedDays: 14,
          officeAddress: "Nyayo House / Regional Immigration Office",
          officeHours: "Mon-Fri 8:00 AM - 4:00 PM",
          tips: ["Verify all personal details (name spellings, DOB) before leaving the counter."],
          sourceName: "Immigration Services Charter",
          sourceUrl: "https://immigration.go.ke",
        }
      ],
    },
    {
      slug: "land-search-title-verification-ke",
      title: "Land Search & Title Deed Verification (ArdhiSasa)",
      domain: "housing",
      situationTriggers: ["land search", "title deed", "verify land ownership", "ardhisasa", "parcel search"],
      description: "Official procedure for conducting an official land search and verifying parcel ownership through the Ministry of Lands ArdhiSasa digital portal.",
      jurisdiction: "KE",
      estimatedDays: 3,
      complexity: "moderate",
      tags: ["land", "ardhisasa", "title-deed", "housing", "property"],
      isActive: true,
      lastVerifiedAt: new Date(),
      verifiedBy: "Ministry of Lands and Physical Planning 2026",
      nodes: [
        {
          stepNumber: 1,
          title: "Create or Access ArdhiSasa Account",
          description: "Log into the official Ministry of Lands ArdhiSasa portal using your National ID and registered phone number. Ensure your user wallet is credited.",
          institution: "ArdhiSasa Portal / Ministry of Lands",
          institutionType: "government",
          requiredDocuments: ["National ID", "KRA PIN", "Registered Mobile Number"],
          fees: [{ label: "Portal Account Setup", amount: "0", currency: "KES" }],
          estimatedDays: 1,
          officeAddress: "Online ArdhiSasa Portal",
          officeHours: "24/7 Portal Access",
          tips: ["Ensure account ownership matches the ID used for payment."],
          sourceName: "Ministry of Lands ArdhiSasa Guidelines",
          sourceUrl: "https://ardhisasa.lands.go.ke",
        },
        {
          stepNumber: 2,
          title: "Submit Land Search Application (Parcel Number)",
          description: "Navigate to 'Services' -> 'Land Administration' -> 'Search'. Enter the exact parcel number (e.g. Nairobi/Block X/123) or title number and select 'Official Search'.",
          institution: "Ministry of Lands Registry",
          institutionType: "government",
          requiredDocuments: ["Exact Land Parcel / Title Number", "Applicant ID details"],
          fees: [{ label: "Official Land Search Fee", amount: "500", currency: "KES" }],
          estimatedDays: 1,
          officeAddress: "ArdhiSasa Online Service",
          officeHours: "24/7 Service",
          tips: ["Double-check parcel registration numbers to avoid searching the wrong property."],
          sourceName: "Land Registration Act",
          sourceUrl: "https://lands.go.ke",
        },
        {
          stepNumber: 3,
          title: "Pay Search Fee via ArdhiSasa Wallet / Mobile Money",
          description: "Pay the prescribed search fee (KES 500) via M-Pesa or funded ArdhiSasa wallet. Submit the request upon successful payment confirmation.",
          institution: "ArdhiSasa Payment Gateway",
          institutionType: "government",
          requiredDocuments: ["M-Pesa / Wallet Transaction Code"],
          fees: [{ label: "Search Fee Payment", amount: "500", currency: "KES" }],
          estimatedDays: 1,
          officeAddress: "Online Portal",
          officeHours: "24/7 Transactions",
          tips: ["Keep the transaction receipt number for reference."],
          sourceName: "Ministry of Lands Financial Guidelines",
          sourceUrl: "https://ardhisasa.lands.go.ke",
        },
        {
          stepNumber: 4,
          title: "Download Certified Land Search Report",
          description: "Once processed by the registrar (usually 24-48 hours), download the official certified search certificate showing registered owner, encumbrances, cautions, and easements.",
          institution: "Lands Registry Records",
          institutionType: "government",
          requiredDocuments: ["Approved ArdhiSasa Application Reference"],
          fees: [{ label: "Certificate Download", amount: "0", currency: "KES" }],
          estimatedDays: 3,
          officeAddress: "ArdhiSasa User Dashboard",
          officeHours: "24/7 Digital Access",
          tips: ["Always verify official search certificates before releasing any land purchase deposit."],
          sourceName: "Land Registration Regulations",
          sourceUrl: "https://lands.go.ke",
        }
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
            and(
              eq(journeyNodes.templateId, templateId),
              eq(journeyNodes.stepNumber, node.stepNumber)
            )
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
