/**
 * STALE/NON-FUNCTIONAL (found during the Canonical Organization Architecture
 * write-path audit): uses `.onDuplicateKeyUpdate(...)`, a MySQL-only Drizzle
 * API. This project's query builder is drizzle-orm/node-postgres (or the
 * PGlite fallback) -- neither exposes that method, so this script throws at
 * the first insert if ever run. Kept on disk for historical reference only,
 * per this project's convention of marking superseded work rather than
 * deleting it -- do not run this script; use scripts/apply-*-migration.ts or
 * server/seeds/*.ts (which use `onConflictDoNothing`/`onConflictDoUpdate`,
 * the real Postgres equivalents) for any future seeding work.
 *
 * seed-ckm-kenya.mjs
 * Seeds the CKM tables with Kenya-specific data:
 * - Jurisdiction
 * - Key Government Organisations (15)
 * - Key Laws (10)
 * - Key Workflows (8)
 * - Life Events (12)
 * - Knowledge Articles (5)
 *
 * Run: node scripts/seed-ckm-kenya.mjs
 */
import { createRequire } from "module";
const require = createRequire(import.meta.url);

// Use the same DB connection as the app
const { db } = await import("../server/db.ts").catch(() => {
  console.error("Could not import server/db.ts — run from project root with tsx or ts-node");
  process.exit(1);
});

const {
  ckmJurisdictions,
  ckmOrganisations,
  ckmLaws,
  ckmWorkflows,
  ckmWorkflowSteps,
  ckmLifeEvents,
  ckmKnowledgeArticles,
} = await import("../drizzle/schema.ts");

// ─── Jurisdiction ─────────────────────────────────────────────────────────────
await db.insert(ckmJurisdictions).values({
  code: "KE",
  name: "Kenya",
  type: "country",
  currencyCode: "KES",
  languageCodes: JSON.stringify(["sw", "en"]),
  capitalCity: "Nairobi",
  isActive: true,
}).onDuplicateKeyUpdate({ set: { name: "Kenya" } });

console.log("✓ Jurisdiction: Kenya");

// ─── Organisations ────────────────────────────────────────────────────────────
const orgs = [
  {
    slug: "ecitizen",
    jurisdictionCode: "KE",
    name: "eCitizen",
    acronym: "eCitizen",
    orgType: "government",
    description: "Kenya's integrated online government services portal. Apply for IDs, passports, driving licences, birth certificates, and more.",
    website: "https://ecitizen.go.ke",
    status: "active",
    verificationStatus: "verified",
  },
  {
    slug: "national-registration-bureau",
    jurisdictionCode: "KE",
    name: "National Registration Bureau",
    acronym: "NRB",
    orgType: "government",
    description: "Issues national identity cards to Kenyan citizens aged 18 and above.",
    website: "https://immigration.go.ke",
    status: "active",
    verificationStatus: "verified",
  },
  {
    slug: "department-of-immigration",
    jurisdictionCode: "KE",
    name: "Department of Immigration Services",
    acronym: "DIS",
    orgType: "government",
    description: "Issues passports, visas, and manages immigration into and out of Kenya.",
    website: "https://immigration.go.ke",
    status: "active",
    verificationStatus: "verified",
  },
  {
    slug: "kenya-revenue-authority",
    jurisdictionCode: "KE",
    name: "Kenya Revenue Authority",
    acronym: "KRA",
    orgType: "government",
    description: "Collects taxes and issues PIN certificates. All tax-related services including iTax.",
    website: "https://kra.go.ke",
    status: "active",
    verificationStatus: "verified",
  },
  {
    slug: "national-hospital-insurance-fund",
    jurisdictionCode: "KE",
    name: "National Hospital Insurance Fund",
    acronym: "NHIF",
    orgType: "government",
    description: "Provides health insurance to Kenyans. Register, pay contributions, and access benefits.",
    website: "https://nhif.or.ke",
    status: "active",
    verificationStatus: "verified",
  },
  {
    slug: "national-social-security-fund",
    jurisdictionCode: "KE",
    name: "National Social Security Fund",
    acronym: "NSSF",
    orgType: "government",
    description: "Mandatory social security savings scheme for Kenyan employees.",
    website: "https://nssf.or.ke",
    status: "active",
    verificationStatus: "verified",
  },
  {
    slug: "kenya-national-lands-commission",
    jurisdictionCode: "KE",
    name: "National Land Commission",
    acronym: "NLC",
    orgType: "government",
    description: "Manages public land and handles land disputes in Kenya.",
    website: "https://landcommission.go.ke",
    status: "active",
    verificationStatus: "verified",
  },
  {
    slug: "lands-registry",
    jurisdictionCode: "KE",
    name: "Lands Registry",
    acronym: "Lands",
    orgType: "government",
    description: "Handles land title registration, transfers, and searches.",
    website: "https://lands.go.ke",
    status: "active",
    verificationStatus: "verified",
  },
  {
    slug: "kenya-power",
    jurisdictionCode: "KE",
    name: "Kenya Power and Lighting Company",
    acronym: "KPLC",
    orgType: "utility",
    description: "Provides electricity connections and billing services across Kenya.",
    website: "https://kplc.co.ke",
    status: "active",
    verificationStatus: "verified",
  },
  {
    slug: "kenya-police-service",
    jurisdictionCode: "KE",
    name: "Kenya Police Service",
    acronym: "KPS",
    orgType: "police",
    description: "National police service. Report crimes, get police abstracts, and access police stations.",
    website: "https://kenyapolice.go.ke",
    status: "active",
    verificationStatus: "verified",
  },
  {
    slug: "huduma-kenya",
    jurisdictionCode: "KE",
    name: "Huduma Kenya",
    acronym: "Huduma",
    orgType: "huduma",
    description: "One-stop government service centres across Kenya. Access multiple government services in one location.",
    website: "https://hudumakenya.go.ke",
    status: "active",
    verificationStatus: "verified",
  },
  {
    slug: "business-registration-service",
    jurisdictionCode: "KE",
    name: "Business Registration Service",
    acronym: "BRS",
    orgType: "government",
    description: "Registers businesses, companies, and partnerships in Kenya.",
    website: "https://brs.go.ke",
    status: "active",
    verificationStatus: "verified",
  },
  {
    slug: "kenya-medical-practitioners-board",
    jurisdictionCode: "KE",
    name: "Kenya Medical Practitioners and Dentists Council",
    acronym: "KMPDC",
    orgType: "professional",
    description: "Regulates medical practitioners and dentists in Kenya.",
    website: "https://kmpdc.go.ke",
    status: "active",
    verificationStatus: "verified",
  },
  {
    slug: "kenya-law-society",
    jurisdictionCode: "KE",
    name: "Law Society of Kenya",
    acronym: "LSK",
    orgType: "professional",
    description: "Regulates the legal profession in Kenya. Find a lawyer, report misconduct.",
    website: "https://lsk.or.ke",
    status: "active",
    verificationStatus: "verified",
  },
  {
    slug: "kenya-film-classification-board",
    jurisdictionCode: "KE",
    name: "Kenya Film Classification Board",
    acronym: "KFCB",
    orgType: "government",
    description: "Regulates film and media content in Kenya.",
    website: "https://kfcb.go.ke",
    status: "active",
    verificationStatus: "verified",
  },
];

for (const org of orgs) {
  await db.insert(ckmOrganisations).values(org).onDuplicateKeyUpdate({ set: { name: org.name, updatedAt: new Date() } });
}
console.log(`✓ Organisations: ${orgs.length} seeded`);

// ─── Laws ─────────────────────────────────────────────────────────────────────
const laws = [
  {
    slug: "constitution-of-kenya-2010",
    jurisdictionCode: "KE",
    title: "Constitution of Kenya 2010",
    citation: "Constitution of Kenya, 2010",
    lawType: "constitution",
    summary: "The supreme law of Kenya. Establishes fundamental rights and freedoms, the structure of government, and the Bill of Rights.",
    status: "active",
    fullTextUrl: "https://kenyalaw.org/kl/index.php?id=398",
    verificationStatus: "verified",
  },
  {
    slug: "registration-of-persons-act",
    jurisdictionCode: "KE",
    title: "Registration of Persons Act",
    citation: "Cap. 107, Laws of Kenya",
    lawType: "act",
    summary: "Provides for the registration of persons in Kenya, including the issuance of national identity cards.",
    status: "active",
    fullTextUrl: "https://kenyalaw.org",
    verificationStatus: "verified",
  },
  {
    slug: "kenya-citizenship-immigration-act",
    jurisdictionCode: "KE",
    title: "Kenya Citizenship and Immigration Act",
    citation: "No. 12 of 2011",
    lawType: "act",
    summary: "Governs citizenship, passports, and immigration into Kenya.",
    status: "active",
    fullTextUrl: "https://kenyalaw.org",
    verificationStatus: "verified",
  },
  {
    slug: "land-registration-act",
    jurisdictionCode: "KE",
    title: "Land Registration Act",
    citation: "No. 3 of 2012",
    lawType: "act",
    summary: "Provides for the registration of land titles and interests in land in Kenya.",
    status: "active",
    fullTextUrl: "https://kenyalaw.org",
    verificationStatus: "verified",
  },
  {
    slug: "national-health-insurance-fund-act",
    jurisdictionCode: "KE",
    title: "National Hospital Insurance Fund Act",
    citation: "Cap. 255, Laws of Kenya",
    lawType: "act",
    summary: "Establishes the NHIF and provides for compulsory health insurance contributions.",
    status: "active",
    fullTextUrl: "https://kenyalaw.org",
    verificationStatus: "verified",
  },
  {
    slug: "employment-act",
    jurisdictionCode: "KE",
    title: "Employment Act",
    citation: "No. 11 of 2007",
    lawType: "act",
    summary: "Governs employment relationships, contracts, termination, and worker rights in Kenya.",
    status: "active",
    fullTextUrl: "https://kenyalaw.org",
    verificationStatus: "verified",
  },
  {
    slug: "companies-act",
    jurisdictionCode: "KE",
    title: "Companies Act",
    citation: "No. 17 of 2015",
    lawType: "act",
    summary: "Governs the incorporation, management, and dissolution of companies in Kenya.",
    status: "active",
    fullTextUrl: "https://kenyalaw.org",
    verificationStatus: "verified",
  },
  {
    slug: "access-to-information-act",
    jurisdictionCode: "KE",
    title: "Access to Information Act",
    citation: "No. 31 of 2016",
    lawType: "act",
    summary: "Gives citizens the right to access information held by public bodies.",
    status: "active",
    fullTextUrl: "https://kenyalaw.org",
    verificationStatus: "verified",
  },
  {
    slug: "data-protection-act",
    jurisdictionCode: "KE",
    title: "Data Protection Act",
    citation: "No. 24 of 2019",
    lawType: "act",
    summary: "Regulates the processing of personal data in Kenya and establishes the Office of the Data Protection Commissioner.",
    status: "active",
    fullTextUrl: "https://kenyalaw.org",
    verificationStatus: "verified",
  },
  {
    slug: "sexual-offences-act",
    jurisdictionCode: "KE",
    title: "Sexual Offences Act",
    citation: "No. 3 of 2006",
    lawType: "act",
    summary: "Defines and criminalises sexual offences in Kenya and provides for the protection of victims.",
    status: "active",
    fullTextUrl: "https://kenyalaw.org",
    verificationStatus: "verified",
  },
];

for (const law of laws) {
  await db.insert(ckmLaws).values(law).onDuplicateKeyUpdate({ set: { title: law.title, updatedAt: new Date() } });
}
console.log(`✓ Laws: ${laws.length} seeded`);

// ─── Life Events ──────────────────────────────────────────────────────────────
const lifeEvents = [
  { slug: "turning-18", jurisdictionCode: "KE", name: "Turning 18", description: "Register for your national ID, register to vote, and access adult services.", urgency: "within_90_days", isActive: true },
  { slug: "birth-of-child", jurisdictionCode: "KE", name: "Birth of a Child", description: "Register the birth, get a birth certificate, and enrol in NHIF.", urgency: "within_30_days", isActive: true },
  { slug: "death-in-family", jurisdictionCode: "KE", name: "Death in the Family", description: "Get a death certificate, handle estate matters, and access survivor benefits.", urgency: "immediate", isActive: true },
  { slug: "getting-married", jurisdictionCode: "KE", name: "Getting Married", description: "Register your marriage, update documents, and understand legal rights.", urgency: "anytime", isActive: true },
  { slug: "starting-a-business", jurisdictionCode: "KE", name: "Starting a Business", description: "Register your business, get a PIN, and understand tax obligations.", urgency: "anytime", isActive: true },
  { slug: "buying-land", jurisdictionCode: "KE", name: "Buying Land or Property", description: "Search the title, conduct due diligence, and transfer ownership.", urgency: "anytime", isActive: true },
  { slug: "losing-job", jurisdictionCode: "KE", name: "Losing Your Job", description: "Access NSSF benefits, understand your rights, and find new employment support.", urgency: "within_30_days", isActive: true },
  { slug: "going-to-court", jurisdictionCode: "KE", name: "Going to Court", description: "Understand court procedures, find legal aid, and prepare your case.", urgency: "immediate", isActive: true },
  { slug: "applying-for-passport", jurisdictionCode: "KE", name: "Applying for a Passport", description: "Apply for or renew your Kenyan passport via eCitizen.", urgency: "within_90_days", isActive: true },
  { slug: "lost-id-card", jurisdictionCode: "KE", name: "Lost or Stolen ID Card", description: "Report the loss, get a police abstract, and apply for a replacement.", urgency: "within_30_days", isActive: true },
  { slug: "medical-emergency", jurisdictionCode: "KE", name: "Medical Emergency", description: "Access emergency healthcare, understand NHIF coverage, and find hospitals.", urgency: "immediate", isActive: true },
  { slug: "domestic-violence", jurisdictionCode: "KE", name: "Experiencing Domestic Violence", description: "Access emergency support, legal protection orders, and safe shelters.", urgency: "immediate", isActive: true },
];

for (const le of lifeEvents) {
  await db.insert(ckmLifeEvents).values(le).onDuplicateKeyUpdate({ set: { name: le.name, updatedAt: new Date() } });
}
console.log(`✓ Life Events: ${lifeEvents.length} seeded`);

// ─── Knowledge Articles ───────────────────────────────────────────────────────
const articles = [
  {
    slug: "your-rights-when-arrested",
    jurisdictionCode: "KE",
    title: "Your Rights When Arrested in Kenya",
    summary: "What the police can and cannot do. Your right to silence, legal representation, and bail.",
    body: `Under Article 49 of the Constitution of Kenya 2010, when you are arrested you have the right to:\n\n1. Be informed promptly of the reason for your arrest in a language you understand.\n2. Remain silent. You do not have to answer any questions.\n3. Communicate with an advocate and other persons whose assistance is necessary.\n4. Not be compelled to make any confession or admission.\n5. Be held separately from convicted persons.\n6. Be brought before a court as soon as reasonably possible, and not later than 24 hours after arrest.\n7. Be released on bond or bail on reasonable conditions pending a charge or trial.\n\nIf any of these rights are violated, you can apply to the High Court for enforcement of your rights.`,
    plainLanguageVersion: "If police arrest you: stay calm, ask why you are being arrested, say you want a lawyer, do not sign anything, and you must be taken to court within 24 hours.",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "how-to-get-national-id",
    jurisdictionCode: "KE",
    title: "How to Get Your National ID Card in Kenya",
    summary: "Step-by-step guide to applying for your first national ID card when you turn 18.",
    body: `Every Kenyan citizen aged 18 and above is entitled to a national identity card.\n\n**Who Can Apply**\n- Kenyan citizens aged 18 and above\n- You must apply within 90 days of turning 18\n\n**Documents Required**\n- Birth certificate (original)\n- School leaving certificate or KCPE/KCSE certificate\n- Parent's or guardian's ID (if under 21)\n\n**Process**\n1. Go to your nearest Chief's office or Huduma Centre\n2. Fill in Form FS1\n3. Submit documents and have your fingerprints taken\n4. Wait 2–4 weeks for processing\n5. Collect your ID from the issuing office\n\n**Cost**: Free of charge\n\n**Online Option**: You can now initiate the process via eCitizen at ecitizen.go.ke`,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "understanding-land-title-deed",
    jurisdictionCode: "KE",
    title: "Understanding Land Title Deeds in Kenya",
    summary: "The difference between freehold and leasehold, how to do a title search, and red flags to watch for.",
    body: `A title deed is the legal document that proves ownership of land in Kenya.\n\n**Types of Title Deeds**\n- **Freehold (Absolute Ownership)**: You own the land forever.\n- **Leasehold**: You own the right to use the land for a fixed period (e.g., 99 years).\n\n**How to Do a Title Search**\n1. Visit the Lands Registry in the county where the land is located\n2. Pay the search fee (approx. KES 500)\n3. Provide the title number\n4. Receive a search certificate showing the current registered owner and any encumbrances\n\n**Red Flags**\n- Land with multiple owners listed\n- Land under caution or injunction\n- Seller cannot produce original title deed\n- Price far below market rate\n\n**Always use a licensed advocate for land transactions.**`,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "nhif-how-to-use",
    jurisdictionCode: "KE",
    title: "How to Use Your NHIF Card in Kenya",
    summary: "How to register, pay contributions, and access NHIF benefits at hospitals.",
    body: `NHIF (National Hospital Insurance Fund) provides health insurance to Kenyans.\n\n**Who Must Register**\n- All employed Kenyans (deducted from salary)\n- Self-employed and informal sector workers (voluntary)\n\n**Monthly Contributions**\n- Employed: Graduated scale based on salary (KES 150–1,700)\n- Self-employed: KES 500/month\n\n**How to Register**\n1. Visit any NHIF office or register online at nhif.or.ke\n2. Fill in the registration form\n3. Receive your NHIF card\n\n**How to Use at Hospital**\n1. Present your NHIF card at the reception\n2. NHIF covers inpatient treatment at accredited facilities\n3. Some outpatient services are also covered\n\n**Check Your Status**: Dial *155# on any network`,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "starting-business-kenya",
    jurisdictionCode: "KE",
    title: "Starting a Business in Kenya: A Complete Guide",
    summary: "How to register a business, get a PIN, and understand your tax obligations.",
    body: `Starting a business in Kenya involves several registration steps.\n\n**Step 1: Choose a Business Structure**\n- Sole Proprietorship (simplest, one owner)\n- Partnership (2+ people)\n- Limited Company (separate legal entity)\n\n**Step 2: Register the Business Name**\n- Visit brs.go.ke or a Huduma Centre\n- Search for name availability\n- Pay KES 950 for registration\n- Receive a Certificate of Registration\n\n**Step 3: Get a KRA PIN**\n- Register at itax.kra.go.ke\n- Free of charge\n- Required for all tax transactions\n\n**Step 4: Register for Taxes**\n- VAT (if turnover > KES 5M/year)\n- PAYE (if you have employees)\n- Turnover Tax (if turnover KES 1M–50M/year)\n\n**Step 5: Get a Business Permit**\n- Apply at your County Government offices\n- Required annually\n- Cost varies by county and business type`,
    verificationStatus: "verified",
    isActive: true,
  },
];

for (const article of articles) {
  await db.insert(ckmKnowledgeArticles).values(article).onDuplicateKeyUpdate({ set: { title: article.title, updatedAt: new Date() } });
}
console.log(`✓ Knowledge Articles: ${articles.length} seeded`);

console.log("\n✅ CKM Kenya seed complete.");
