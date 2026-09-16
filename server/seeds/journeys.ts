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
  relatedFormCodes?: string[];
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
      estimatedDays: 1,
      complexity: "moderate",
      tags: ["brs", "business", "ecitizen", "kra", "sole-trader"],
      isActive: true,
      lastVerifiedAt: new Date(),
      verifiedBy: "Business Registration Service",
      nodes: [
        {
          stepNumber: 1,
          title: "Choose preferred business names",
          description: "Provide three to five preferred business names in order of priority for review in the BRS eCitizen service.",
          institution: "Business Registration Service (BRS)",
          institutionType: "government",
          requiredDocuments: [],
          fees: [],
          estimatedDays: 0,
          officeAddress: "eCitizen BRS Online Portal",
          officeHours: "24/7 Portal",
          tips: ["Use the names in the order you prefer them to be reviewed."],
          sourceName: "Business Registration Service FAQs",
          sourceUrl: "https://brs.go.ke/wp-content/uploads/2024/05/FAQs.pdf",
        },
        {
          stepNumber: 2,
          title: "Complete and sign the generated business-name application",
          description: "Fill the information requested by BRS, download the auto-generated registration form, sign it, scan it, and upload it through the official service.",
          institution: "BRS eCitizen Portal",
          institutionType: "government",
          // The registration form is generated by BRS during this step, not something
          // a founder gathers beforehand -- it doesn't belong in a prerequisite list.
          requiredDocuments: [],
          fees: [],
          estimatedDays: 0,
          officeAddress: "BRS Online Portal / Sheria House",
          officeHours: "24/7 Portal",
          tips: ["Ensure your KRA PIN matches your eCitizen profile."],
          sourceName: "Business Registration Service FAQs",
          sourceUrl: "https://brs.go.ke/wp-content/uploads/2024/05/FAQs.pdf",
          relatedFormCodes: ["BN2"],
        },
        {
          stepNumber: 3,
          title: "Submit, pay, and obtain the official outcome",
          description: "Submit the application and complete the official payment prompt. The BRS fee schedule identifies the registration fee and certificate outcome.",
          institution: "BRS Portal",
          institutionType: "government",
          requiredDocuments: ["Approved eCitizen Application"],
          fees: [{ label: "Business-name registration", amount: "950", currency: "KES" }],
          estimatedDays: 1,
          officeAddress: "eCitizen BRS Dashboard",
          officeHours: "24/7 Access",
          tips: ["Use the official service to view and download any available output."],
          sourceName: "Business Registration Service fee schedule",
          sourceUrl: "https://brs.go.ke/fee-schedule-companies-registry/",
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
      verifiedBy: "Business Registration Service",
      nodes: [
        {
          stepNumber: 1,
          title: "Choose preferred company names",
          description: "Provide three to five preferred company names in order of priority for review in the BRS eCitizen service.",
          institution: "Business Registration Service (BRS)",
          institutionType: "government",
          requiredDocuments: [],
          fees: [],
          estimatedDays: 0,
          officeAddress: "eCitizen BRS Portal",
          officeHours: "24/7 Portal Access",
          tips: ["Use the names in the order you prefer them to be reviewed."],
          sourceName: "Business Registration Service FAQs",
          sourceUrl: "https://brs.go.ke/wp-content/uploads/2024/05/FAQs.pdf",
        },
        {
          stepNumber: 2,
          title: "Complete company, director, shareholder and shareholding details",
          description: "Fill the company details, director and shareholder details, and shareholding details required by the BRS service. Download, sign, scan, and upload the generated forms before submission.",
          institution: "BRS eCitizen Portal",
          institutionType: "government",
          // "Auto-generated forms" are produced by BRS during this step, not
          // something a founder gathers beforehand -- only the photograph is.
          requiredDocuments: ["Recent coloured passport photograph"],
          fees: [],
          estimatedDays: 0,
          officeAddress: "eCitizen Portal / Sheria House",
          officeHours: "24/7 Access",
          tips: ["Verify the information provided before you submit it."],
          sourceName: "Business Registration Service FAQs",
          sourceUrl: "https://brs.go.ke/wp-content/uploads/2024/05/FAQs.pdf",
          relatedFormCodes: ["CR1", "CR2", "CR8"],
        },
        {
          stepNumber: 3,
          title: "Submit, pay, and obtain the official outcome",
          description: "Submit the application and complete the official payment prompt. The BRS fee schedule identifies the private-company registration fee, certificate outcome, and published processing time.",
          institution: "Registrar of Companies",
          institutionType: "government",
          // "Approved Incorporation Submission" is this step's own outcome, not a
          // prerequisite document to gather in advance.
          requiredDocuments: [],
          fees: [{ label: "Private limited company registration", amount: "10650", currency: "KES" }],
          estimatedDays: 5,
          officeAddress: "eCitizen Dashboard",
          officeHours: "24/7 Access",
          tips: ["Use the official service to view and download any available output."],
          sourceName: "Business Registration Service fee schedule",
          sourceUrl: "https://brs.go.ke/fee-schedule-companies-registry/",
        }
      ],
    },
    {
      slug: "passport-application-ke",
      title: "Kenyan e-Passport Application & Issuance",
      domain: "government",
      situationTriggers: ["apply passport", "renew passport", "epassport", "nyayo house booking", "travel document", "lost passport", "damaged passport"],
      description: "Official guide for applying, renewing, or replacing a Kenyan East African biometric e-Passport via eCitizen, completing biometrics capture, and collecting the travel document.",
      jurisdiction: "KE",
      estimatedDays: 14,
      complexity: "moderate",
      tags: ["passport", "immigration", "ecitizen", "nyayo-house", "travel"],
      isActive: true,
      lastVerifiedAt: new Date(),
      verifiedBy: "Directorate of Immigration Services 2026",
      nodes: [
        {
          stepNumber: 1,
          title: "1. Choose Application Category & Variant",
          description: "Select your passport category: First-time adult, Minor, Renewal/Replacement, Lost passport, Mutilated passport, or Name change. Review special document prerequisites.",
          institution: "Directorate of Immigration Services",
          institutionType: "government",
          requiredDocuments: ["National ID Card", "Birth Certificate", "Previous Passport (if renewal/replacement)"],
          fees: [],
          estimatedDays: 1,
          officeAddress: "Online eCitizen Portal",
          officeHours: "24/7 Access",
          tips: ["Ensure your personal details match your civil records exactly."],
          sourceName: "Directorate of Immigration Services Charter",
          sourceUrl: "https://immigration.go.ke",
        },
        {
          stepNumber: 2,
          title: "2. Prepare Required Documents & Verification",
          description: "Gather original civil documents, photocopies, passport photos, recommender details, and police abstract/affidavit (if lost or damaged).",
          institution: "Immigration Document Desk",
          institutionType: "government",
          requiredDocuments: ["Original National ID & Copy", "Original Birth Certificate & Copy", "Recommender form signed", "Police Abstract (for lost passports)"],
          fees: [],
          estimatedDays: 2,
          officeAddress: "Document Preparation Guidance",
          officeHours: "N/A",
          tips: ["Do not skip photocopies; missing copies cause queue delays."],
          sourceName: "Immigration Application Requirements",
          sourceUrl: "https://immigration.go.ke/application-requirements/",
        },
        {
          stepNumber: 3,
          title: "3. Apply via Official eCitizen Portal",
          description: "Log into eCitizen (ecitizen.go.ke), navigate to Directorate of Immigration and Citizen Services, select 'Passport Application', and complete Form 19 online.",
          institution: "eCitizen Portal",
          institutionType: "government",
          requiredDocuments: ["eCitizen Account Login", "Scanned Civil Documents"],
          fees: [],
          estimatedDays: 1,
          officeAddress: "https://immigration.ecitizen.go.ke",
          officeHours: "24/7 Portal",
          tips: ["Use official eCitizen links only. Beware of unofficial agents."],
          sourceName: "eCitizen Portal",
          sourceUrl: "https://immigration.ecitizen.go.ke/index.php?id=4",
        },
        {
          stepNumber: 4,
          title: "4. Review, Confirm, and Pay Official Fees",
          description: "Verify name spellings, booklet series, and pickup station. Pay prescribed fees via M-Pesa, Airtel Money, or bank channels. Note: DIS and eCitizen fee schedules may vary; verify on the payment screen.",
          institution: "eCitizen Payment Gateway",
          institutionType: "government",
          requiredDocuments: ["Generated eCitizen Invoice Number"],
          fees: [
            { label: "Ordinary A Series (34 Pages - 5 Years)", amount: "7550", currency: "KES" },
            { label: "Ordinary B Series (50 Pages - 5 Years)", amount: "9550", currency: "KES" },
            { label: "Ordinary C Series (66 Pages - 10 Years)", amount: "12050", currency: "KES" },
            { label: "Lost / Mutilated Passport Replacement", amount: "20050", currency: "KES" }
          ],
          estimatedDays: 1,
          officeAddress: "Online Mobile Money / Bank Gateway",
          officeHours: "24/7 Transactions",
          tips: ["Check official screen for live fee updates before confirming payment."],
          sourceName: "Directorate of Immigration Types and Fees",
          sourceUrl: "https://immigration.go.ke/type-and-fees/",
        },
        {
          stepNumber: 5,
          title: "5. Download and Print Application Form & Receipts",
          description: "Download the completed application form and payment invoices/receipts. Print hardcopies, sign and date where required, and keep digital backups.",
          institution: "eCitizen Dashboard",
          institutionType: "government",
          requiredDocuments: ["Printed Form 19", "Payment Invoices / Receipts (2-3 copies)"],
          fees: [],
          estimatedDays: 1,
          officeAddress: "Digital Download",
          officeHours: "24/7 Access",
          tips: ["Physical printing of invoices and forms is mandatory for appointment check-in."],
          sourceName: "Immigration Services Charter",
          sourceUrl: "https://immigration.go.ke",
        },
        {
          stepNumber: 6,
          title: "6. Attend In-Person Appointment & Submission",
          description: "Appear in person at your selected immigration appointment centre (Nyayo House Nairobi, Uhuru na Kazi Mombasa, Kisumu, Nakuru, Eldoret, Kisii, Embu, or Bungoma).",
          institution: "Directorate of Immigration Services Station",
          institutionType: "government",
          requiredDocuments: ["Printed Form 19", "Payment Receipts", "Original National ID & Copy", "Original Birth Certificate"],
          fees: [],
          estimatedDays: 7,
          officeAddress: "Nyayo House, Uhuru Highway, Nairobi (or Regional County Offices)",
          officeHours: "Mon-Fri 8:00 AM - 4:00 PM",
          bestTimeToVisit: "7:30 AM - 9:00 AM",
          peakHours: "11:00 AM - 2:00 PM",
          tips: ["Personal appearance is strictly required; online submission alone does not complete the process."],
          sourceName: "Directorate Submission & Biometrics Guide",
          sourceUrl: "https://immigration.go.ke/requirements-for-lost-passports/",
        },
        {
          stepNumber: 7,
          title: "7. Biometric Enrolment",
          description: "Complete fingerprinting, digital photograph, and signature capture at the immigration counter.",
          institution: "Immigration Biometrics Enrolment Hall",
          institutionType: "government",
          requiredDocuments: ["Appointment Slip", "Original National ID"],
          fees: [],
          estimatedDays: 1,
          officeAddress: "Nyayo House / Regional Biometrics Station",
          officeHours: "Mon-Fri 8:00 AM - 4:00 PM",
          tips: ["Follow biometric officer instructions carefully."],
          sourceName: "Immigration Biometrics Desk",
          sourceUrl: "https://immigration.go.ke",
        },
        {
          stepNumber: 8,
          title: "8. Wait for Processing & Track Status",
          description: "Monitor processing status via eCitizen or SMS. Minimum processing guidance: at least 10 working days for first-time applicants, 5 working days for renewals after physical submission.",
          institution: "Immigration Processing Unit",
          institutionType: "government",
          requiredDocuments: ["Application Tracking Number"],
          fees: [],
          estimatedDays: 10,
          officeAddress: "Online Tracking Portal",
          officeHours: "24/7 Status Check",
          tips: ["Do not book travel tickets until passport is in hand."],
          sourceName: "eCitizen Passport Status Tracker",
          sourceUrl: "https://immigration.ecitizen.go.ke",
        },
        {
          stepNumber: 9,
          title: "9. Receive Ready Notification",
          description: "Receive official SMS notification when passport is printed and ready for collection.",
          institution: "Immigration Dispatch Centre",
          institutionType: "government",
          requiredDocuments: ["SMS Notification"],
          fees: [],
          estimatedDays: 1,
          officeAddress: "SMS / Portal Notification",
          officeHours: "N/A",
          tips: ["Keep your phone active and accessible."],
          sourceName: "Immigration Dispatch",
          sourceUrl: "https://immigration.go.ke",
        },
        {
          stepNumber: 10,
          title: "10. Collect e-Passport",
          description: "Return to the issuance centre to collect your passport. Present original ID, old passport (for renewals), and receipts. Verify all personal details before leaving.",
          institution: "Passport Collection Counter",
          institutionType: "government",
          requiredDocuments: ["Original National ID", "Old Passport (for renewal)", "Payment Receipts", "Collection SMS"],
          fees: [],
          estimatedDays: 14,
          officeAddress: "Nyayo House / Regional Issuance Desk",
          officeHours: "Mon-Fri 8:00 AM - 4:00 PM",
          tips: ["Verify name spelling, date of birth, and expiry date immediately at the counter."],
          sourceName: "Passport Collection Guidelines",
          sourceUrl: "https://immigration.go.ke/passport-delivery/",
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
            relatedFormCodes: node.relatedFormCodes ?? null,
          });
        } else if (node.relatedFormCodes) {
          // Existing rows are otherwise left untouched (seed is upsert-only, not sync), but
          // relatedFormCodes is new — backfill it onto already-seeded nodes so previously
          // deployed environments pick it up without a full re-seed.
          await db
            .update(journeyNodes)
            .set({ relatedFormCodes: node.relatedFormCodes })
            .where(eq(journeyNodes.id, existingNode.id));
        }
      }
    }
  }

  console.log("[SeedJourneys] Seeding completed.");
}
