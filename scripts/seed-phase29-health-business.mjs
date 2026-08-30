/**
 * STALE/NON-FUNCTIONAL (found during the Canonical Organization Architecture
 * write-path audit): uses `.onDuplicateKeyUpdate(...)`, a MySQL-only Drizzle
 * API not available on this project's Postgres/PGlite query builder -- this
 * script throws at the first insert if ever run. Kept on disk for historical
 * reference only, per this project's convention of marking superseded work
 * rather than deleting it -- do not run this script.
 *
 * Phase 29 — Horizontal Knowledge Expansion Seed Script
 * Domains: Healthcare & SHA  |  Business & Trade
 *
 * Populates (using EXACT column names from drizzle/schema.ts):
 *  - taxonomyCategories  (health and business sub-categories)
 *  - ckmOrganisations    (SHA, Ministry of Health, KEMSA)
 *  - ckmLocations        (SHA HQ, SHA Mombasa, SHA Kisumu, BRS Nairobi, KNH)
 *  - ckmContacts         (SHA hotlines, BRS helpline, MOH)
 *  - ckmLaws             (Social Health Insurance Act 2023, Public Health Act,
 *                         Business Registration Service Act 2015, County Govts Act)
 *  - ckmWorkflows × 5    (SHA Registration, SHA Claims, Maternal Health,
 *                         Business Name Registration, Single Business Permit)
 *  - ckmWorkflowSteps    (complete, with docs, fees, timelines, failure modes)
 *  - ckmServices         (SHA self-service, BRS eCitizen)
 *  - ckmLifeEvents       (Expecting a Baby, Health Emergency)
 *  - ckmKnowledgeArticles (SHA citizen rights, maternal health, business compliance)
 *  - ckmOfflinePacks     (ke-health-offline-pack, ke-business-offline-pack)
 *
 * Architecture: ZERO new tables. ZERO new routers. ZERO new UI pages.
 * The existing WorkflowRenderer, KnowledgeBase, and WorkflowDetail render everything.
 *
 * Run: node scripts/seed-phase29-health-business.mjs
 */

import "dotenv/config";
import { createConnection } from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import {
  taxonomyCategories,
  ckmOrganisations,
  ckmLocations,
  ckmContacts,
  ckmLaws,
  ckmWorkflows,
  ckmWorkflowSteps,
  ckmServices,
  ckmLifeEvents,
  ckmKnowledgeArticles,
  ckmOfflinePacks,
} from "../drizzle/schema.js";

// ── DB connection ──────────────────────────────────────────────────────────────
const connection = await createConnection(process.env.DATABASE_URL);
const db = drizzle(connection);

console.log("🚀 Phase 29 — Healthcare & Business seed starting...\n");

// ═════════════════════════════════════════════════════════════════════════════
// 1. TAXONOMY CATEGORIES
// ═════════════════════════════════════════════════════════════════════════════
// Schema: slug, parentSlug, jurisdiction, label, description, icon, colorToken,
//         sortOrder, isPinned, isActive, exampleQuery, journeyDomain
const taxonomyRows = [
  {
    slug: "health",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Health & SHA",
    description: "SHA registration, health insurance, maternal health, and hospital access",
    icon: "heart-pulse",
    colorToken: "red",
    sortOrder: 3,
    isPinned: false,
    isActive: true,
    exampleQuery: "How do I register for SHA health insurance?",
    journeyDomain: "healthcare",
  },
  {
    slug: "health.sha-register",
    parentSlug: "health",
    jurisdiction: "KE",
    label: "Register for SHA",
    description: "Register as an SHA member to access health insurance coverage",
    icon: "shield-check",
    colorToken: "red",
    sortOrder: 1,
    isPinned: false,
    isActive: true,
    exampleQuery: "How do I register for SHA?",
    journeyDomain: "healthcare",
  },
  {
    slug: "health.sha-claims",
    parentSlug: "health",
    jurisdiction: "KE",
    label: "Use SHA at Hospital",
    description: "How to use your SHA card to access subsidised healthcare",
    icon: "hospital",
    colorToken: "red",
    sortOrder: 2,
    isPinned: false,
    isActive: true,
    exampleQuery: "How do I use my SHA card at hospital?",
    journeyDomain: "healthcare",
  },
  {
    slug: "health.maternal",
    parentSlug: "health",
    jurisdiction: "KE",
    label: "Maternal & Antenatal Care",
    description: "Antenatal care, safe delivery, and postnatal services for expectant mothers",
    icon: "baby",
    colorToken: "pink",
    sortOrder: 3,
    isPinned: false,
    isActive: true,
    exampleQuery: "I am pregnant, what health services do I need?",
    journeyDomain: "healthcare",
  },
  {
    slug: "business",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Business & Trade",
    description: "Register a business, get permits, and understand tax obligations in Kenya",
    icon: "briefcase",
    colorToken: "amber",
    sortOrder: 4,
    isPinned: false,
    isActive: true,
    exampleQuery: "How do I register a business in Kenya?",
    journeyDomain: "business",
  },
  {
    slug: "biz-register",
    parentSlug: "business",
    jurisdiction: "KE",
    label: "Register a Business",
    description: "Register a sole proprietorship, partnership, or limited company with BRS",
    icon: "building",
    colorToken: "amber",
    sortOrder: 1,
    isPinned: false,
    isActive: true,
    exampleQuery: "How do I register my business name?",
    journeyDomain: "business",
  },
  {
    slug: "biz-permits",
    parentSlug: "business",
    jurisdiction: "KE",
    label: "Single Business Permit",
    description: "Apply for and renew your county Single Business Permit",
    icon: "file-check",
    colorToken: "amber",
    sortOrder: 2,
    isPinned: false,
    isActive: true,
    exampleQuery: "How do I get a business permit from the county?",
    journeyDomain: "business",
  },
  {
    slug: "biz-tax",
    parentSlug: "business",
    jurisdiction: "KE",
    label: "Business Tax Compliance",
    description: "KRA PIN, VAT, PAYE, and annual return obligations for businesses",
    icon: "receipt",
    colorToken: "amber",
    sortOrder: 3,
    isPinned: false,
    isActive: true,
    exampleQuery: "What taxes does my business need to pay?",
    journeyDomain: "business",
  },
];

for (const row of taxonomyRows) {
  await db
    .insert(taxonomyCategories)
    .values(row)
    .onDuplicateKeyUpdate({ set: { label: row.label, updatedAt: new Date() } });
}
console.log(`✓ Taxonomy: ${taxonomyRows.length} categories seeded`);

// ═════════════════════════════════════════════════════════════════════════════
// 2. ORGANISATIONS
// Schema: slug, jurisdictionCode, name, acronym, orgType, description,
//         registrationNumber, status, website, logoUrl, parentOrganisationId,
//         verificationStatus, lastVerifiedAt, schemaVersion, isActive, metadata
// ═════════════════════════════════════════════════════════════════════════════
const organisations = [
  {
    slug: "social-health-authority",
    jurisdictionCode: "KE",
    name: "Social Health Authority",
    acronym: "SHA",
    orgType: "government",
    description:
      "The Social Health Authority replaced the National Hospital Insurance Fund (NHIF) in 2023 under the Social Health Insurance Act. SHA administers the Social Health Insurance Fund (SHIF), the Primary Healthcare Fund, and the Emergency, Chronic and Critical Illness Fund (ECCIF). All Kenyans are required to register and contribute.",
    website: "https://www.sha.go.ke",
    status: "active",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "ministry-of-health-kenya",
    jurisdictionCode: "KE",
    name: "Ministry of Health",
    acronym: "MOH",
    orgType: "government",
    description:
      "The national ministry responsible for health policy, public health, and oversight of healthcare facilities in Kenya. Manages referral hospitals, community health programmes, and the national immunisation schedule.",
    website: "https://www.health.go.ke",
    status: "active",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "kenya-medical-supplies-authority",
    jurisdictionCode: "KE",
    name: "Kenya Medical Supplies Authority",
    acronym: "KEMSA",
    orgType: "government",
    description:
      "Procures, stores, and distributes medical commodities to public health facilities across Kenya.",
    website: "https://www.kemsa.co.ke",
    status: "active",
    verificationStatus: "verified",
    isActive: true,
  },
];

for (const org of organisations) {
  await db
    .insert(ckmOrganisations)
    .values(org)
    .onDuplicateKeyUpdate({ set: { name: org.name, updatedAt: new Date() } });
}
console.log(`✓ Organisations: ${organisations.length} seeded`);

// ── Fetch org IDs for FK references ──────────────────────────────────────────
const [shaRows] = await connection.execute(
  "SELECT id FROM ckm_organisations WHERE slug = 'social-health-authority' LIMIT 1"
);
const shaOrgId = shaRows[0]?.id ?? null;

const [brsRows] = await connection.execute(
  "SELECT id FROM ckm_organisations WHERE slug = 'business-registration-service' LIMIT 1"
);
const brsOrgId = brsRows[0]?.id ?? null;

const [mohRows] = await connection.execute(
  "SELECT id FROM ckm_organisations WHERE slug = 'ministry-of-health-kenya' LIMIT 1"
);
const mohOrgId = mohRows[0]?.id ?? null;

// ═════════════════════════════════════════════════════════════════════════════
// 3. LOCATIONS
// Schema: slug, jurisdictionCode, name, locationType, addressStreet, addressCity,
//         addressCounty, addressCountry, lat, lng, administrativeArea,
//         openingHoursJson, accessibilityJson, operationalInsightsJson,
//         isEmergencyAccessible, organisationId, googleMapsUrl, offlineDirections,
//         verificationStatus, lastVerifiedAt, schemaVersion, isActive, metadata
// ═════════════════════════════════════════════════════════════════════════════
const locations = [
  {
    slug: "sha-hq-nairobi",
    jurisdictionCode: "KE",
    name: "SHA Headquarters — Nairobi",
    locationType: "office",
    addressStreet: "Upper Hill, Hospital Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    addressCountry: "Kenya",
    lat: "-1.2921",
    lng: "36.8219",
    openingHoursJson: {
      monday: "8:00 AM – 5:00 PM",
      tuesday: "8:00 AM – 5:00 PM",
      wednesday: "8:00 AM – 5:00 PM",
      thursday: "8:00 AM – 5:00 PM",
      friday: "8:00 AM – 5:00 PM",
      saturday: "Closed",
      sunday: "Closed",
    },
    operationalInsightsJson: {
      bestTimeToVisit: "7–9 AM (before peak hours)",
      averageWaitMinutes: 45,
      peakHours: "10 AM – 2 PM",
      tips: [
        "Bring original National ID and KRA PIN certificate",
        "Self-registration is faster via sha.go.ke or M-Pesa",
      ],
    },
    isEmergencyAccessible: false,
    organisationId: shaOrgId,
    googleMapsUrl: "https://maps.google.com/?q=Social+Health+Authority+Nairobi",
    offlineDirections:
      "Upper Hill area, Hospital Road. Take any matatu to Upper Hill stage, then walk 5 minutes towards Kenyatta National Hospital.",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "sha-mombasa",
    jurisdictionCode: "KE",
    name: "SHA Regional Office — Mombasa",
    locationType: "office",
    addressStreet: "Nkrumah Road",
    addressCity: "Mombasa",
    addressCounty: "Mombasa",
    addressCountry: "Kenya",
    openingHoursJson: {
      monday: "8:00 AM – 5:00 PM",
      tuesday: "8:00 AM – 5:00 PM",
      wednesday: "8:00 AM – 5:00 PM",
      thursday: "8:00 AM – 5:00 PM",
      friday: "8:00 AM – 5:00 PM",
      saturday: "Closed",
      sunday: "Closed",
    },
    operationalInsightsJson: {
      bestTimeToVisit: "8–10 AM",
      averageWaitMinutes: 30,
      peakHours: "11 AM – 1 PM",
    },
    isEmergencyAccessible: false,
    organisationId: shaOrgId,
    googleMapsUrl: "https://maps.google.com/?q=SHA+Mombasa+Regional+Office",
    offlineDirections: "Nkrumah Road, Mombasa CBD. Near the Mombasa Law Courts.",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "sha-kisumu",
    jurisdictionCode: "KE",
    name: "SHA Regional Office — Kisumu",
    locationType: "office",
    addressStreet: "Oginga Odinga Street",
    addressCity: "Kisumu",
    addressCounty: "Kisumu",
    addressCountry: "Kenya",
    openingHoursJson: {
      monday: "8:00 AM – 5:00 PM",
      tuesday: "8:00 AM – 5:00 PM",
      wednesday: "8:00 AM – 5:00 PM",
      thursday: "8:00 AM – 5:00 PM",
      friday: "8:00 AM – 5:00 PM",
      saturday: "Closed",
      sunday: "Closed",
    },
    operationalInsightsJson: {
      bestTimeToVisit: "8–10 AM",
      averageWaitMinutes: 25,
    },
    isEmergencyAccessible: false,
    organisationId: shaOrgId,
    googleMapsUrl: "https://maps.google.com/?q=SHA+Kisumu+Regional+Office",
    offlineDirections: "Oginga Odinga Street, Kisumu CBD.",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "brs-nairobi-hq",
    jurisdictionCode: "KE",
    name: "Business Registration Service — Nairobi HQ",
    locationType: "office",
    addressStreet: "Sheria House, Harambee Avenue",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    addressCountry: "Kenya",
    lat: "-1.2864",
    lng: "36.8172",
    openingHoursJson: {
      monday: "8:00 AM – 5:00 PM",
      tuesday: "8:00 AM – 5:00 PM",
      wednesday: "8:00 AM – 5:00 PM",
      thursday: "8:00 AM – 5:00 PM",
      friday: "8:00 AM – 5:00 PM",
      saturday: "Closed",
      sunday: "Closed",
    },
    operationalInsightsJson: {
      bestTimeToVisit: "7–9 AM",
      averageWaitMinutes: 60,
      peakHours: "10 AM – 2 PM",
      tips: [
        "Most services are now available online at ecitizen.go.ke",
        "Bring certified copies of all documents",
      ],
    },
    isEmergencyAccessible: false,
    organisationId: brsOrgId,
    googleMapsUrl: "https://maps.google.com/?q=Business+Registration+Service+Nairobi",
    offlineDirections: "Sheria House, Harambee Avenue, Nairobi CBD. Near the Supreme Court.",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "kenyatta-national-hospital",
    jurisdictionCode: "KE",
    name: "Kenyatta National Hospital",
    locationType: "hospital",
    addressStreet: "Hospital Road, Upper Hill",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    addressCountry: "Kenya",
    lat: "-1.3005",
    lng: "36.8073",
    openingHoursJson: { allDays: "24 hours / 7 days" },
    operationalInsightsJson: {
      bestTimeToVisit: "6–8 AM for outpatient",
      averageWaitMinutes: 120,
      peakHours: "9 AM – 3 PM",
      tips: [
        "Bring your SHA card and National ID",
        "Emergency department is open 24/7",
        "Outpatient registration opens at 7:30 AM",
      ],
    },
    isEmergencyAccessible: true,
    organisationId: mohOrgId,
    googleMapsUrl: "https://maps.google.com/?q=Kenyatta+National+Hospital+Nairobi",
    offlineDirections: "Upper Hill, off Hospital Road. Take any matatu to Upper Hill stage.",
    verificationStatus: "verified",
    isActive: true,
  },
];

for (const loc of locations) {
  await db
    .insert(ckmLocations)
    .values(loc)
    .onDuplicateKeyUpdate({ set: { name: loc.name, updatedAt: new Date() } });
}
console.log(`✓ Locations: ${locations.length} seeded`);

// ═════════════════════════════════════════════════════════════════════════════
// 4. CONTACTS
// Schema: jurisdictionCode, contactType, value, label, isTollFree, isEmergency,
//         operatingHours, responseStatus, isPreferred, lastConfirmedAt,
//         verifiedBy, organisationId, locationId, verificationStatus,
//         schemaVersion, isActive, metadata
// ═════════════════════════════════════════════════════════════════════════════
const contacts = [
  {
    jurisdictionCode: "KE",
    contactType: "phone",
    value: "0800 720 601",
    label: "SHA Toll-Free Helpline",
    isTollFree: true,
    isEmergency: false,
    operatingHours: "Monday–Friday, 8:00 AM – 5:00 PM",
    responseStatus: "live",
    isPreferred: true,
    verifiedBy: "SHA Kenya Official Website — verified December 2024",
    organisationId: shaOrgId,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    jurisdictionCode: "KE",
    contactType: "website",
    value: "https://www.sha.go.ke",
    label: "SHA Self-Service Portal",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "Online 24/7",
    responseStatus: "live",
    isPreferred: true,
    verifiedBy: "SHA Kenya Official Website — verified December 2024",
    organisationId: shaOrgId,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    jurisdictionCode: "KE",
    contactType: "sms",
    value: "200222",
    label: "SHA M-Pesa Paybill (Monthly Contributions)",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "24/7 via M-Pesa",
    responseStatus: "live",
    isPreferred: true,
    verifiedBy: "SHA Kenya Official Website — verified December 2024",
    organisationId: shaOrgId,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    jurisdictionCode: "KE",
    contactType: "phone",
    value: "0800 720 469",
    label: "BRS / KRA Helpline",
    isTollFree: true,
    isEmergency: false,
    operatingHours: "Monday–Friday, 8:00 AM – 5:00 PM",
    responseStatus: "live",
    isPreferred: true,
    verifiedBy: "KRA Official Website — verified November 2024",
    organisationId: brsOrgId,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    jurisdictionCode: "KE",
    contactType: "website",
    value: "https://www.ecitizen.go.ke",
    label: "eCitizen Portal (BRS Business Registration)",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "Online 24/7",
    responseStatus: "live",
    isPreferred: true,
    verifiedBy: "eCitizen Kenya Official Website — verified November 2024",
    organisationId: brsOrgId,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    jurisdictionCode: "KE",
    contactType: "phone",
    value: "+254 20 2717077",
    label: "Ministry of Health — Main Line",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "Monday–Friday, 8:00 AM – 5:00 PM",
    responseStatus: "live",
    isPreferred: false,
    verifiedBy: "Ministry of Health Kenya Official Website — verified December 2024",
    organisationId: mohOrgId,
    verificationStatus: "verified",
    isActive: true,
  },
];

for (const contact of contacts) {
  await db
    .insert(ckmContacts)
    .values(contact)
    .onDuplicateKeyUpdate({ set: { label: contact.label, updatedAt: new Date() } });
}
console.log(`✓ Contacts: ${contacts.length} seeded`);

// ═════════════════════════════════════════════════════════════════════════════
// 5. LAWS
// Schema: slug, jurisdictionCode, title, citation, lawType, effectiveDate,
//         status, summary, fullTextUrl, verificationStatus, lastVerifiedAt,
//         schemaVersion, isActive, metadata
// ═════════════════════════════════════════════════════════════════════════════
const laws = [
  {
    slug: "social-health-insurance-act-2023",
    jurisdictionCode: "KE",
    title: "Social Health Insurance Act, 2023",
    citation: "No. 16 of 2023",
    lawType: "act",
    effectiveDate: "2023-10-19",
    status: "active",
    summary:
      "Establishes the Social Health Authority (SHA) and the three Social health insurance funds: the Social Health Insurance Fund (SHIF), the Primary Healthcare Fund, and the Emergency, Chronic and Critical Illness Fund (ECCIF). Replaces the National Hospital Insurance Fund Act. Mandates universal health coverage contributions for all Kenyans.",
    fullTextUrl:
      "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/2023/No.16of2023.pdf",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "public-health-act-cap-242",
    jurisdictionCode: "KE",
    title: "Public Health Act",
    citation: "Cap. 242, Laws of Kenya",
    lawType: "act",
    status: "active",
    summary:
      "Provides for the prevention, control, and suppression of diseases and other matters relating to public health in Kenya. Governs quarantine, food safety, environmental health, and the powers of public health officers.",
    fullTextUrl: "https://kenyalaw.org",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "business-registration-service-act-2015",
    jurisdictionCode: "KE",
    title: "Business Registration Service Act, 2015",
    citation: "No. 15 of 2015",
    lawType: "act",
    effectiveDate: "2015-01-01",
    status: "active",
    summary:
      "Establishes the Business Registration Service (BRS) as the body responsible for the registration of businesses, companies, partnerships, and other legal entities in Kenya.",
    fullTextUrl: "https://kenyalaw.org",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "county-governments-act-2012",
    jurisdictionCode: "KE",
    title: "County Governments Act, 2012",
    citation: "No. 17 of 2012",
    lawType: "act",
    effectiveDate: "2012-08-24",
    status: "active",
    summary:
      "Establishes the framework for county governments in Kenya. County governments are empowered to issue Single Business Permits (SBPs) and enforce local trade regulations.",
    fullTextUrl: "https://kenyalaw.org",
    verificationStatus: "verified",
    isActive: true,
  },
];

for (const law of laws) {
  await db
    .insert(ckmLaws)
    .values(law)
    .onDuplicateKeyUpdate({ set: { title: law.title, updatedAt: new Date() } });
}
console.log(`✓ Laws: ${laws.length} seeded`);

// ═════════════════════════════════════════════════════════════════════════════
// 6. WORKFLOWS
// Schema: slug, jurisdictionCode, title, situation, purpose, eligibility,
//         estimatedDays, expectedOutputs, citizenRights, citizenObligations,
//         warnings, dos, donts, completionCriteria, officialFeesJson,
//         riskIndicators, successIndicators, faqs, sourceReferences,
//         offlineAvailable, trackingSupported, notificationSupported,
//         taxonomyCategorySlug, domainTag, verificationStatus, lastVerifiedAt,
//         schemaVersion, isActive, metadata
// ═════════════════════════════════════════════════════════════════════════════
const workflows = [
  // ── HEALTH 1: SHA Registration ──────────────────────────────────────────
  {
    slug: "ke-sha-registration",
    jurisdictionCode: "KE",
    title: "Register for SHA (Social Health Authority)",
    situation:
      "I need to register for health insurance in Kenya so that I and my family can access affordable healthcare.",
    purpose:
      "Register as a member of the Social Health Authority (SHA) to access the Social Health Insurance Fund (SHIF), Primary Healthcare Fund, and Emergency, Chronic and Critical Illness Fund (ECCIF).",
    eligibility:
      "All Kenyan citizens and legal residents. Employed persons are registered by their employer. Self-employed and informal sector workers register independently.",
    estimatedDays: 3,
    expectedOutputs: [
      "SHA Member Number",
      "SHA Digital Card (accessible via SHA app or sha.go.ke)",
      "Active health insurance coverage for you and registered dependants",
    ],
    citizenRights:
      "Every Kenyan has the right to the highest attainable standard of health (Article 43, Constitution of Kenya 2010). SHA membership is mandatory and universal. You cannot be denied registration. Dependants (spouse and children under 25) are covered under your membership at no extra cost.",
    citizenObligations:
      "Pay monthly contributions on time. Update your details when they change. Register all dependants accurately.",
    warnings: [
      "The old NHIF Paybill (200999) is no longer valid. Use SHA Paybill 200222.",
      "Coverage may be suspended if contributions lapse for 3 or more consecutive months.",
      "Registering with incorrect personal details can delay access to benefits.",
    ],
    dos: [
      "Register online at sha.go.ke or via the SHA app — fastest method",
      "Register your spouse and children as dependants immediately after your own registration",
      "Set up a standing order on M-Pesa to pay contributions automatically on the 1st of each month",
      "Keep your SHA member number safe — you will need it at every hospital visit",
    ],
    donts: [
      "Do not use the old NHIF Paybill 200999 — payments will not be credited",
      "Do not register with someone else's National ID details",
      "Do not wait until you are sick to register — there is a waiting period before benefits activate",
    ],
    completionCriteria:
      "SHA member number issued, first contribution paid, dependants registered, SHA card accessible.",
    officialFeesJson: [
      { label: "Registration", amount: "Free", currency: "KES" },
      { label: "Monthly contribution — employed (2.75% of gross salary)", amount: "Varies", currency: "KES" },
      { label: "Monthly contribution — self-employed / informal sector (minimum)", amount: "500", currency: "KES" },
    ],
    riskIndicators: [
      "Contribution lapses of 3+ months may require arrears payment",
      "Unregistered dependants will not be covered in emergencies",
    ],
    successIndicators: [
      "SHA member number received",
      "First contribution confirmed via M-Pesa message",
      "SHA card visible on sha.go.ke or SHA app",
    ],
    faqs: [
      { q: "Is SHA the same as NHIF?", a: "No. SHA replaced NHIF in 2023. All former NHIF members were automatically migrated to SHA." },
      { q: "How much do I pay per month?", a: "Employed persons pay 2.75% of gross salary (deducted by employer). Self-employed pay a minimum of KES 500/month." },
      { q: "When does coverage start?", a: "Coverage activates after 2 months of continuous contributions for non-emergency services. Emergency services are covered immediately after registration." },
      { q: "Can I register my family?", a: "Yes. Your spouse and children under 25 are covered under your membership at no extra cost. Register them at any SHA office or online." },
    ],
    sourceReferences: [
      { title: "SHA Official Website", url: "https://www.sha.go.ke" },
      { title: "Social Health Insurance Act, 2023", url: "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/2023/No.16of2023.pdf" },
    ],
    offlineAvailable: true,
    trackingSupported: true,
    notificationSupported: true,
    taxonomyCategorySlug: "health.sha-register",
    domainTag: "healthcare",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2024-12-01"),
    isActive: true,
  },

  // ── HEALTH 2: SHA Claims ─────────────────────────────────────────────────
  {
    slug: "ke-sha-claims",
    jurisdictionCode: "KE",
    title: "Make a SHA Health Insurance Claim",
    situation:
      "I was admitted to hospital or received treatment and I need to use my SHA health insurance to cover the costs.",
    purpose:
      "Use your SHA membership to access subsidised or fully covered healthcare at accredited public and private facilities.",
    eligibility:
      "Active SHA member with up-to-date contributions. Dependants registered under the member's account.",
    estimatedDays: 1,
    expectedOutputs: [
      "Hospital bill settled or reduced by SHA",
      "SHA claim reference number",
    ],
    citizenRights:
      "As an SHA member, you have the right to access healthcare at any SHA-accredited facility without paying the full cost. You cannot be denied emergency care regardless of contribution status.",
    citizenObligations:
      "Present your SHA card and National ID at the facility. Ensure your contributions are up to date before non-emergency admission.",
    warnings: [
      "SHA only covers treatment at accredited facilities. Confirm accreditation before admission.",
      "Some services (e.g. cosmetic procedures) are not covered by SHA.",
      "If your contributions are in arrears, you may need to pay outstanding amounts before accessing non-emergency benefits.",
    ],
    dos: [
      "Always carry your SHA card and National ID when visiting a hospital",
      "Check if the facility is SHA-accredited at sha.go.ke before admission",
      "For emergencies, go to the nearest hospital — SHA covers emergency care regardless of accreditation status",
    ],
    donts: [
      "Do not pay for services that SHA should cover without first presenting your SHA card",
      "Do not share your SHA card with non-dependants",
    ],
    completionCriteria:
      "SHA claim submitted, hospital bill settled or reduced, claim reference number received.",
    officialFeesJson: [
      { label: "Co-payment (some services)", amount: "Varies by service and facility", currency: "KES" },
    ],
    faqs: [
      { q: "Which hospitals accept SHA?", a: "All public hospitals and many accredited private facilities. Check the full list at sha.go.ke/accredited-facilities." },
      { q: "What does SHA cover?", a: "Inpatient and outpatient services at accredited facilities, maternity, emergency care, chronic disease management, and primary healthcare." },
      { q: "What if the hospital says SHA is not working?", a: "Call SHA on 0800 720 601 immediately. Do not pay out of pocket without first escalating to SHA." },
    ],
    sourceReferences: [
      { title: "SHA Official Website", url: "https://www.sha.go.ke" },
    ],
    offlineAvailable: true,
    trackingSupported: true,
    notificationSupported: true,
    taxonomyCategorySlug: "health.sha-claims",
    domainTag: "healthcare",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2024-12-01"),
    isActive: true,
  },

  // ── HEALTH 3: Maternal Health ────────────────────────────────────────────
  {
    slug: "ke-maternal-health",
    jurisdictionCode: "KE",
    title: "Access Maternal Health Services in Kenya",
    situation:
      "I am pregnant or have just given birth and I need to access antenatal, delivery, and postnatal healthcare services.",
    purpose:
      "Guide expectant mothers through the full maternal health journey: antenatal registration, SHA coverage, safe delivery at an accredited facility, and postnatal care.",
    eligibility:
      "All pregnant women in Kenya. SHA membership is strongly recommended but emergency delivery care cannot be denied.",
    estimatedDays: 270,
    expectedOutputs: [
      "Antenatal Care (ANC) card",
      "Safe delivery at an accredited facility",
      "Birth notification for birth certificate registration",
      "Postnatal care for mother and newborn",
    ],
    citizenRights:
      "Every woman has the right to the highest attainable standard of reproductive health (Article 43, Constitution of Kenya 2010). Maternity services are free at all Level 4, 5, and 6 public hospitals. Emergency obstetric care cannot be denied regardless of ability to pay.",
    citizenObligations:
      "Attend all scheduled antenatal visits (minimum 8 visits recommended by WHO). Register the birth within 6 months.",
    warnings: [
      "Maternity is free at public hospitals but you may be charged for some medications or consumables.",
      "Register the birth within 6 months to avoid a late registration fee.",
      "Ensure your SHA membership is active before your due date for private facility coverage.",
    ],
    dos: [
      "Register for antenatal care as early as possible — ideally before 12 weeks",
      "Attend all 8 recommended antenatal visits",
      "Deliver at a health facility — not at home — for safety",
      "Register the birth within 6 months to get a free birth certificate",
    ],
    donts: [
      "Do not delay seeking care if you experience danger signs: heavy bleeding, severe headache, blurred vision, reduced fetal movement",
      "Do not deliver at home without a skilled birth attendant",
    ],
    completionCriteria:
      "Antenatal care completed, safe delivery at facility, birth notification issued, postnatal visits completed.",
    officialFeesJson: [
      { label: "Maternity at public Level 4–6 hospital", amount: "Free", currency: "KES" },
      { label: "Maternity at private SHA-accredited facility", amount: "Covered by SHA (co-payment may apply)", currency: "KES" },
    ],
    faqs: [
      { q: "Is maternity free in Kenya?", a: "Yes. Maternity services are free at all public hospitals (Level 4 and above). You may be charged for some medications." },
      { q: "How many antenatal visits should I attend?", a: "The WHO recommends at least 8 antenatal visits. The first visit should be before 12 weeks of pregnancy." },
      { q: "What documents do I need for delivery?", a: "National ID, SHA card (if a member), and your ANC card from previous visits." },
    ],
    sourceReferences: [
      { title: "Ministry of Health Kenya — Maternal Health", url: "https://www.health.go.ke" },
      { title: "SHA Official Website", url: "https://www.sha.go.ke" },
    ],
    offlineAvailable: true,
    trackingSupported: true,
    notificationSupported: true,
    taxonomyCategorySlug: "health.maternal",
    domainTag: "healthcare",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2024-12-01"),
    isActive: true,
  },

  // ── BUSINESS 1: Business Name Registration ───────────────────────────────
  {
    slug: "ke-business-name-registration",
    jurisdictionCode: "KE",
    title: "Register a Business Name in Kenya",
    situation:
      "I want to start a business and need to officially register it with the government so I can operate legally.",
    purpose:
      "Register a sole proprietorship, partnership, or limited company with the Business Registration Service (BRS) via the eCitizen portal.",
    eligibility:
      "Any Kenyan citizen or legal resident aged 18 and above. Foreign nationals require additional documentation.",
    estimatedDays: 14,
    expectedOutputs: [
      "Certificate of Registration (sole proprietorship / partnership)",
      "Certificate of Incorporation (limited company)",
      "Business Registration Number",
    ],
    citizenRights:
      "Every person has the right to economic activity and to carry on any business (Article 46, Constitution of Kenya 2010). You have the right to be informed of the reason for any rejection of your application.",
    citizenObligations:
      "File annual returns. Renew the Single Business Permit every year. Comply with all applicable tax obligations.",
    warnings: [
      "Operating a business without registration is an offence under the Business Names Act.",
      "A sole proprietorship does not create a separate legal entity — you are personally liable for all business debts.",
      "A limited company requires at least one director and one shareholder.",
    ],
    dos: [
      "Search for name availability before applying — save time by having 3 alternative names ready",
      "Use a dedicated business email address — all official correspondence will be sent there",
      "Get a business KRA PIN immediately after registration — required for tax compliance and opening a bank account",
      "Apply for a Single Business Permit from your county government within 30 days of registration",
    ],
    donts: [
      "Do not use a business name that is too similar to an already registered business",
      "Do not use your personal KRA PIN for business transactions — get a separate business PIN",
      "Do not operate without a Single Business Permit — county enforcement officers can close your business",
    ],
    completionCriteria:
      "Certificate of Registration or Incorporation received, business KRA PIN obtained, Single Business Permit applied for.",
    officialFeesJson: [
      { label: "Business name search", amount: "150", currency: "KES" },
      { label: "Sole proprietorship / partnership registration", amount: "950", currency: "KES" },
      { label: "Limited company registration", amount: "10,650", currency: "KES" },
    ],
    riskIndicators: [
      "Name rejection if too similar to existing registered name",
      "Document rejection if scans are unclear or details are incorrect",
    ],
    successIndicators: [
      "Certificate of Registration or Incorporation issued",
      "Business PIN registered on iTax",
      "Single Business Permit applied for",
    ],
    faqs: [
      { q: "What is the difference between a sole proprietorship and a limited company?", a: "A sole proprietorship is owned by one person who is personally liable for all debts. A limited company is a separate legal entity — shareholders are only liable up to the value of their shares." },
      { q: "How long does registration take?", a: "Online registration via eCitizen typically takes 3–7 business days." },
      { q: "Do I need a lawyer to register a company?", a: "No. You can register directly on eCitizen without a lawyer. However, for complex company structures, legal advice is recommended." },
    ],
    sourceReferences: [
      { title: "Business Registration Service Kenya", url: "https://brs.go.ke" },
      { title: "eCitizen Portal", url: "https://ecitizen.go.ke" },
    ],
    offlineAvailable: false,
    trackingSupported: true,
    notificationSupported: true,
    taxonomyCategorySlug: "biz-register",
    domainTag: "business",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2024-11-15"),
    isActive: true,
  },

  // ── BUSINESS 2: Single Business Permit ──────────────────────────────────
  {
    slug: "ke-single-business-permit",
    jurisdictionCode: "KE",
    title: "Apply for a Single Business Permit (SBP)",
    situation:
      "I have registered my business and now need a permit from the county government to operate legally at my business premises.",
    purpose:
      "Obtain a Single Business Permit (SBP) from the county government, which consolidates all local business licences into one annual permit.",
    eligibility:
      "Any registered business operating within a Kenyan county. The business must have a physical premises address.",
    estimatedDays: 14,
    expectedOutputs: [
      "Single Business Permit certificate",
      "Annual permit valid for the calendar year",
    ],
    citizenRights:
      "You have the right to be given a clear reason for any rejection of your permit application. You may appeal a rejection to the County Appeals Board.",
    citizenObligations:
      "Renew the permit every year before 31 March. Display the permit at your business premises at all times.",
    warnings: [
      "Operating without a valid SBP is an offence. County enforcement officers can close your business and impose fines.",
      "Permit fees vary by county and business type. Check your specific county's fee schedule.",
      "Some business types (e.g. food handling, healthcare) require additional sector-specific licences in addition to the SBP.",
    ],
    dos: [
      "Apply for the SBP within 30 days of starting business operations",
      "Renew every year before 31 March to avoid penalties",
      "Display the permit prominently at your business premises",
      "Check if your business type requires additional licences (e.g. food handling certificate, fire safety certificate)",
    ],
    donts: [
      "Do not operate without a valid SBP",
      "Do not use a permit issued for a different premises address",
    ],
    completionCriteria:
      "Single Business Permit issued, displayed at premises, renewal reminder set for next year.",
    officialFeesJson: [
      { label: "Single Business Permit (varies by county and business type)", amount: "5,000 – 50,000", currency: "KES", note: "Exact amount depends on county, business category, and floor area." },
    ],
    faqs: [
      { q: "Where do I apply for a Single Business Permit?", a: "At your county government's revenue office. Many counties allow online applications via their county portal or eCitizen." },
      { q: "When must I renew my permit?", a: "Every year. The renewal deadline is 31 March. Late renewal attracts a penalty." },
      { q: "What documents do I need?", a: "Certificate of Registration, KRA PIN certificate, National ID, and proof of premises (lease agreement or ownership documents)." },
    ],
    sourceReferences: [
      { title: "County Governments Act, 2012", url: "https://kenyalaw.org" },
    ],
    offlineAvailable: false,
    trackingSupported: true,
    notificationSupported: true,
    taxonomyCategorySlug: "biz-permits",
    domainTag: "business",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2024-11-15"),
    isActive: true,
  },
];

// Insert workflows and collect IDs
const workflowIds = {};
for (const wf of workflows) {
  await db
    .insert(ckmWorkflows)
    .values(wf)
    .onDuplicateKeyUpdate({ set: { title: wf.title, updatedAt: new Date() } });

  const [rows] = await connection.execute(
    "SELECT id FROM ckm_workflows WHERE slug = ? LIMIT 1",
    [wf.slug]
  );
  workflowIds[wf.slug] = rows[0]?.id ?? null;
}
console.log(`✓ Workflows: ${workflows.length} seeded`);

// ═════════════════════════════════════════════════════════════════════════════
// 7. WORKFLOW STEPS
// Schema: workflowId, title, description, stepOrder, isMandatory, actionType,
//         timeEstimate, institution, requiredDocumentsJson, feesJson,
//         commonFailures, officialUrl, provenanceSource, lastVerifiedAt
// ═════════════════════════════════════════════════════════════════════════════

async function insertStep(workflowSlug, step) {
  const wfId = workflowIds[workflowSlug];
  if (!wfId) {
    console.warn(`  ⚠ Workflow ID not found for slug: ${workflowSlug}`);
    return;
  }
  // Steps have no unique slug — use INSERT IGNORE to avoid duplicates on re-run
  await connection.execute(
    `INSERT IGNORE INTO ckm_workflow_steps
      (workflowId, title, description, stepOrder, isMandatory, actionType,
       timeEstimate, institution, requiredDocumentsJson, feesJson,
       commonFailures, officialUrl, provenanceSource, lastVerifiedAt,
       createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      wfId,
      step.title,
      step.description,
      step.stepOrder,
      step.isMandatory ? 1 : 0,
      step.actionType,
      step.timeEstimate ?? null,
      step.institution ?? null,
      JSON.stringify(step.requiredDocumentsJson ?? []),
      JSON.stringify(step.feesJson ?? []),
      JSON.stringify(step.commonFailures ?? []),
      step.officialUrl ?? null,
      step.provenanceSource ?? null,
      step.lastVerifiedAt ?? null,
    ]
  );
}

// ── SHA Registration Steps ───────────────────────────────────────────────────
await insertStep("ke-sha-registration", {
  stepOrder: 1,
  title: "Register Online via SHA Portal or App",
  description:
    "Create your SHA account and register as a member at sha.go.ke or via the SHA mobile app. You will need your National ID number and KRA PIN. Employed persons are registered automatically by their employer — confirm with your HR department.",
  isMandatory: true,
  actionType: "online",
  timeEstimate: "30 minutes",
  institution: "Social Health Authority (SHA)",
  requiredDocumentsJson: [
    "National ID (number only — no physical copy needed for online registration)",
    "KRA PIN",
    "Active phone number",
    "Email address",
  ],
  feesJson: [{ label: "Registration", amount: "Free", currency: "KES" }],
  commonFailures: [
    "Name mismatch between National ID and KRA PIN — ensure details match exactly",
    "Phone number already registered — use a different number or call SHA helpline",
    "KRA PIN not found — ensure your PIN is active at itax.kra.go.ke before registering",
  ],
  officialUrl: "https://www.sha.go.ke",
  provenanceSource: "SHA Kenya Official Website — verified December 2024",
  lastVerifiedAt: new Date("2024-12-01"),
});

await insertStep("ke-sha-registration", {
  stepOrder: 2,
  title: "Register Your Dependants",
  description:
    "After registering yourself, add your spouse and children (under 25) as dependants. They will be covered under your membership at no extra cost. Log in to sha.go.ke, go to 'My Dependants', and add each family member's details.",
  isMandatory: false,
  actionType: "online",
  timeEstimate: "15 minutes per dependant",
  institution: "Social Health Authority (SHA)",
  requiredDocumentsJson: [
    "Dependant's National ID (for adults)",
    "Dependant's birth certificate (for children under 18)",
    "Your SHA member number",
  ],
  feesJson: [{ label: "Dependant registration", amount: "Free", currency: "KES" }],
  commonFailures: [
    "Child's birth certificate not yet obtained — register the birth first",
    "Spouse's National ID details do not match SHA records — verify at IPRS",
  ],
  officialUrl: "https://www.sha.go.ke",
  provenanceSource: "SHA Kenya Official Website — verified December 2024",
  lastVerifiedAt: new Date("2024-12-01"),
});

await insertStep("ke-sha-registration", {
  stepOrder: 3,
  title: "Pay Your First Monthly Contribution via M-Pesa",
  description:
    "Pay your first SHA contribution to activate your coverage. Use M-Pesa Paybill 200222 with your SHA member number as the account number. Self-employed and informal sector workers pay a minimum of KES 500/month.",
  isMandatory: true,
  actionType: "pay",
  timeEstimate: "5 minutes",
  institution: "SHA via M-Pesa",
  requiredDocumentsJson: [
    "SHA member number (account number for M-Pesa)",
    "M-Pesa registered phone",
  ],
  feesJson: [
    { label: "Self-employed / informal sector (minimum monthly contribution)", amount: "500", currency: "KES" },
    { label: "Employed (deducted from salary)", amount: "2.75% of gross salary", currency: "KES" },
  ],
  commonFailures: [
    "Using old NHIF Paybill 200999 — payments will not be credited. Use SHA Paybill 200222.",
    "Wrong account number — use your SHA member number, not your National ID number",
    "Payment not reflecting after 24 hours — call SHA on 0800 720 601 with your M-Pesa transaction code",
  ],
  officialUrl: "https://www.sha.go.ke",
  provenanceSource: "SHA Kenya Official Website — verified December 2024",
  lastVerifiedAt: new Date("2024-12-01"),
});

await insertStep("ke-sha-registration", {
  stepOrder: 4,
  title: "Download Your SHA Digital Card",
  description:
    "Access your SHA digital membership card via the SHA app or sha.go.ke. You can show this card at any SHA-accredited hospital. A physical card can also be collected from any SHA office.",
  isMandatory: false,
  actionType: "download",
  timeEstimate: "5 minutes",
  institution: "Social Health Authority (SHA)",
  requiredDocumentsJson: ["SHA member number", "SHA app or sha.go.ke login"],
  feesJson: [{ label: "Digital card", amount: "Free", currency: "KES" }],
  commonFailures: [
    "App not available on older Android versions — use sha.go.ke instead",
  ],
  officialUrl: "https://www.sha.go.ke",
  provenanceSource: "SHA Kenya Official Website — verified December 2024",
  lastVerifiedAt: new Date("2024-12-01"),
});
console.log("  ✓ SHA Registration: 4 steps");

// ── SHA Claims Steps ─────────────────────────────────────────────────────────
await insertStep("ke-sha-claims", {
  stepOrder: 1,
  title: "Confirm the Facility is SHA-Accredited",
  description:
    "Before seeking non-emergency treatment, confirm that the hospital or clinic is accredited by SHA. Check the list at sha.go.ke/accredited-facilities or call SHA on 0800 720 601. All public hospitals are automatically accredited.",
  isMandatory: true,
  actionType: "online",
  timeEstimate: "5 minutes",
  institution: "SHA (verification step)",
  requiredDocumentsJson: ["Hospital name or location"],
  feesJson: [],
  commonFailures: [
    "Attending a non-accredited private facility — SHA will not cover the cost",
  ],
  officialUrl: "https://www.sha.go.ke",
  provenanceSource: "SHA Kenya Official Website — verified December 2024",
  lastVerifiedAt: new Date("2024-12-01"),
});

await insertStep("ke-sha-claims", {
  stepOrder: 2,
  title: "Present SHA Card and National ID at the Hospital",
  description:
    "At the hospital reception, present your SHA digital or physical card and your National ID. The hospital will verify your membership status and active contributions online.",
  isMandatory: true,
  actionType: "attend",
  timeEstimate: "15 minutes",
  institution: "SHA-accredited hospital or clinic",
  requiredDocumentsJson: [
    "SHA card (digital or physical)",
    "National ID",
    "Dependant's ID or birth certificate (for dependant claims)",
  ],
  feesJson: [
    { label: "Co-payment (some services)", amount: "Varies", currency: "KES" },
  ],
  commonFailures: [
    "Contributions in arrears — SHA may require payment of outstanding contributions before non-emergency treatment",
    "Dependant not registered on SHA account — register dependants before the visit",
    "Hospital system offline — ask the hospital to process manually and follow up with SHA",
  ],
  officialUrl: "https://www.sha.go.ke",
  provenanceSource: "SHA Kenya Official Website — verified December 2024",
  lastVerifiedAt: new Date("2024-12-01"),
});

await insertStep("ke-sha-claims", {
  stepOrder: 3,
  title: "Receive Treatment and Confirm Claim",
  description:
    "Receive your treatment. The hospital will submit the claim to SHA on your behalf. You will receive an SMS confirmation of the claim. If you are asked to pay for services that SHA should cover, call SHA on 0800 720 601 immediately.",
  isMandatory: true,
  actionType: "attend",
  timeEstimate: "Depends on treatment",
  institution: "SHA-accredited hospital",
  requiredDocumentsJson: ["SHA card", "National ID"],
  feesJson: [],
  commonFailures: [
    "Hospital claims SHA is not working — call SHA on 0800 720 601 immediately. Do not pay out of pocket without escalating.",
    "Claim rejected due to service not covered — ask for a written explanation and appeal if necessary",
  ],
  officialUrl: "https://www.sha.go.ke",
  provenanceSource: "SHA Kenya Official Website — verified December 2024",
  lastVerifiedAt: new Date("2024-12-01"),
});
console.log("  ✓ SHA Claims: 3 steps");

// ── Maternal Health Steps ────────────────────────────────────────────────────
await insertStep("ke-maternal-health", {
  stepOrder: 1,
  title: "Register for Antenatal Care (ANC) — First Visit",
  description:
    "Visit your nearest public health facility or SHA-accredited clinic as early as possible in your pregnancy (ideally before 12 weeks). Register for antenatal care, receive your ANC card, and have your first health assessment.",
  isMandatory: true,
  actionType: "attend",
  timeEstimate: "Half day",
  institution: "Public health facility or SHA-accredited clinic",
  requiredDocumentsJson: ["National ID", "SHA card (if a member)"],
  feesJson: [{ label: "ANC at public facility", amount: "Free", currency: "KES" }],
  commonFailures: [
    "Delaying first ANC visit — register before 12 weeks for best outcomes",
    "Not bringing National ID — required for registration",
  ],
  officialUrl: "https://www.health.go.ke",
  provenanceSource: "Ministry of Health Kenya — verified December 2024",
  lastVerifiedAt: new Date("2024-12-01"),
});

await insertStep("ke-maternal-health", {
  stepOrder: 2,
  title: "Attend All Scheduled Antenatal Visits (Minimum 8)",
  description:
    "Attend all scheduled antenatal visits as directed by your health provider. The WHO recommends at least 8 visits during pregnancy. Each visit includes monitoring of fetal growth, blood pressure, and screening for complications.",
  isMandatory: true,
  actionType: "attend",
  timeEstimate: "2–3 hours per visit",
  institution: "Public health facility or SHA-accredited clinic",
  requiredDocumentsJson: ["ANC card", "National ID", "SHA card"],
  feesJson: [{ label: "ANC visits at public facility", amount: "Free", currency: "KES" }],
  commonFailures: [
    "Missing visits — each visit screens for different complications at different gestational ages",
    "Not reporting danger signs: heavy bleeding, severe headache, blurred vision, reduced fetal movement — seek emergency care immediately",
  ],
  officialUrl: "https://www.health.go.ke",
  provenanceSource: "Ministry of Health Kenya — verified December 2024",
  lastVerifiedAt: new Date("2024-12-01"),
});

await insertStep("ke-maternal-health", {
  stepOrder: 3,
  title: "Deliver at a Health Facility",
  description:
    "Deliver your baby at a public hospital or SHA-accredited private facility. Maternity services are free at all public Level 4, 5, and 6 hospitals. After delivery, obtain a birth notification form — required to register the birth and get a birth certificate.",
  isMandatory: true,
  actionType: "attend",
  timeEstimate: "1–3 days",
  institution: "Public hospital (Level 4 and above) or SHA-accredited facility",
  requiredDocumentsJson: ["ANC card", "National ID", "SHA card (if a member)"],
  feesJson: [{ label: "Delivery at public Level 4–6 hospital", amount: "Free", currency: "KES" }],
  commonFailures: [
    "Delivering at home without a skilled birth attendant — high risk of complications",
    "Not obtaining birth notification form before leaving hospital — required for birth certificate",
  ],
  officialUrl: "https://www.health.go.ke",
  provenanceSource: "Ministry of Health Kenya — verified December 2024",
  lastVerifiedAt: new Date("2024-12-01"),
});

await insertStep("ke-maternal-health", {
  stepOrder: 4,
  title: "Attend Postnatal Care Visits",
  description:
    "After delivery, attend postnatal care visits for both mother and baby. The recommended schedule is: within 24 hours of delivery, at 3 days, at 1 week, and at 6 weeks. The 6-week visit includes the first immunisations for the baby.",
  isMandatory: false,
  actionType: "attend",
  timeEstimate: "2 hours per visit",
  institution: "Public health facility or SHA-accredited clinic",
  requiredDocumentsJson: [
    "Mother's National ID",
    "Baby's birth notification or birth certificate",
    "SHA card",
  ],
  feesJson: [{ label: "Postnatal care at public facility", amount: "Free", currency: "KES" }],
  commonFailures: [
    "Missing the 6-week visit — first immunisations are given at this visit",
  ],
  officialUrl: "https://www.health.go.ke",
  provenanceSource: "Ministry of Health Kenya — verified December 2024",
  lastVerifiedAt: new Date("2024-12-01"),
});
console.log("  ✓ Maternal Health: 4 steps");

// ── Business Name Registration Steps ────────────────────────────────────────
await insertStep("ke-business-name-registration", {
  stepOrder: 1,
  title: "Choose Your Business Structure",
  description:
    "Decide on the legal structure of your business: Sole Proprietorship (simplest, one owner, personal liability), Partnership (2+ people sharing profits and liability), or Limited Company (separate legal entity, limited liability, more credibility with banks and clients).",
  isMandatory: true,
  actionType: "online",
  timeEstimate: "1 day (research and decision)",
  institution: "Self (research step)",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: [
    "Choosing a sole proprietorship when you need limited liability — consider a limited company for higher-risk businesses",
    "Starting a partnership without a written partnership agreement — disputes are common without a formal agreement",
  ],
  officialUrl: "https://brs.go.ke",
  provenanceSource: "Business Registration Service Kenya — verified November 2024",
  lastVerifiedAt: new Date("2024-11-15"),
});

await insertStep("ke-business-name-registration", {
  stepOrder: 2,
  title: "Search and Reserve a Business Name on eCitizen",
  description:
    "Log in to eCitizen (ecitizen.go.ke), navigate to Business Registration Service, and search for your preferred business name. If available, reserve it. Have 3 alternative names ready in case your first choice is taken.",
  isMandatory: true,
  actionType: "online",
  timeEstimate: "1 hour",
  institution: "Business Registration Service (BRS) via eCitizen",
  requiredDocumentsJson: ["National ID number", "eCitizen account"],
  feesJson: [{ label: "Business name search fee", amount: "150", currency: "KES" }],
  commonFailures: [
    "Choosing a name too similar to an existing registered business — BRS will reject it",
    "Not having alternative names ready — the search process must be repeated if first choice is taken",
  ],
  officialUrl: "https://www.ecitizen.go.ke",
  provenanceSource: "Business Registration Service Kenya — verified November 2024",
  lastVerifiedAt: new Date("2024-11-15"),
});

await insertStep("ke-business-name-registration", {
  stepOrder: 3,
  title: "Complete Registration Application on eCitizen",
  description:
    "Complete the full registration application on eCitizen. Upload all required documents as clear scans or photos. Pay the registration fee online via M-Pesa, debit card, or bank transfer.",
  isMandatory: true,
  actionType: "online",
  timeEstimate: "2–3 hours",
  institution: "Business Registration Service (BRS) via eCitizen",
  requiredDocumentsJson: [
    "National ID (all directors / partners / owners)",
    "KRA PIN certificate (all directors / partners / owners)",
    "Passport photos (all directors / partners / owners)",
    "Memorandum and Articles of Association (limited companies only)",
    "Proof of business address (utility bill or lease agreement)",
  ],
  feesJson: [
    { label: "Sole proprietorship / partnership registration", amount: "950", currency: "KES" },
    { label: "Limited company registration", amount: "10,650", currency: "KES" },
  ],
  commonFailures: [
    "Uploading blurry or low-resolution document scans — BRS will reject the application",
    "Incorrect director details — names must match National ID exactly",
    "KRA PIN not active — ensure all directors have active PINs before applying",
  ],
  officialUrl: "https://www.ecitizen.go.ke",
  provenanceSource: "Business Registration Service Kenya — verified November 2024",
  lastVerifiedAt: new Date("2024-11-15"),
});

await insertStep("ke-business-name-registration", {
  stepOrder: 4,
  title: "Register for a Business KRA PIN on iTax",
  description:
    "After receiving your Certificate of Registration or Incorporation, register your business for a KRA PIN on the iTax portal. This is mandatory for opening a business bank account, filing tax returns, applying for government tenders, and issuing ETR receipts.",
  isMandatory: true,
  actionType: "online",
  timeEstimate: "1–3 days",
  institution: "Kenya Revenue Authority (KRA) — iTax Portal",
  requiredDocumentsJson: [
    "Certificate of Registration or Incorporation",
    "Director/Owner National ID (certified copy)",
    "Director/Owner personal KRA PIN",
    "Business physical address (county and sub-county)",
    "Dedicated business email address",
    "Business phone number",
  ],
  feesJson: [{ label: "Business KRA PIN registration", amount: "Free", currency: "KES" }],
  commonFailures: [
    "Email already in use — use a dedicated business email, not a personal one already registered on iTax",
    "Director PIN not found — ensure your personal KRA PIN is active before registering the business PIN",
    "System timeout — use Chrome browser, clear cache, and avoid peak hours (9 AM–12 PM)",
  ],
  officialUrl: "https://itax.kra.go.ke",
  provenanceSource: "Kenya Revenue Authority — verified November 2024",
  lastVerifiedAt: new Date("2024-11-15"),
});

await insertStep("ke-business-name-registration", {
  stepOrder: 5,
  title: "Apply for a Single Business Permit from the County Government",
  description:
    "Apply for a Single Business Permit (SBP) from your county government. This is required to operate legally within the county. Most counties allow online application via their county portal or eCitizen. The permit must be renewed every year before 31 March.",
  isMandatory: true,
  actionType: "submit",
  timeEstimate: "7–14 days",
  institution: "County Government Revenue Office",
  requiredDocumentsJson: [
    "Certificate of Registration or Incorporation",
    "KRA PIN certificate",
    "National ID",
    "Premises lease agreement or ownership documents",
  ],
  feesJson: [
    { label: "Single Business Permit (varies by county and business type)", amount: "5,000 – 50,000", currency: "KES" },
  ],
  commonFailures: [
    "Operating without a permit — county enforcement officers can close your business and impose fines",
    "Permit not renewed annually — late renewal attracts a penalty",
  ],
  officialUrl: "https://www.ecitizen.go.ke",
  provenanceSource: "County Governments Act, 2012 — verified November 2024",
  lastVerifiedAt: new Date("2024-11-15"),
});
console.log("  ✓ Business Name Registration: 5 steps");

// ── Single Business Permit Steps ─────────────────────────────────────────────
await insertStep("ke-single-business-permit", {
  stepOrder: 1,
  title: "Gather Required Documents",
  description:
    "Collect all documents required for the Single Business Permit application: Certificate of Registration or Incorporation, KRA PIN certificate, National ID, and proof of premises (lease agreement or ownership documents).",
  isMandatory: true,
  actionType: "submit",
  timeEstimate: "1 day",
  institution: "Self (preparation step)",
  requiredDocumentsJson: [
    "Certificate of Registration or Incorporation",
    "KRA PIN certificate",
    "National ID",
    "Premises lease agreement or title deed",
  ],
  feesJson: [],
  commonFailures: [
    "Expired Certificate of Registration — renew at BRS before applying",
    "Lease agreement not in the business name — may require a letter from the landlord",
  ],
  officialUrl: "https://www.ecitizen.go.ke",
  provenanceSource: "County Governments Act, 2012 — verified November 2024",
  lastVerifiedAt: new Date("2024-11-15"),
});

await insertStep("ke-single-business-permit", {
  stepOrder: 2,
  title: "Submit Application at County Revenue Office or Online",
  description:
    "Submit your SBP application at your county government's revenue office or online via the county portal or eCitizen. Fill in the application form, attach all required documents, and pay the permit fee. Keep the payment receipt.",
  isMandatory: true,
  actionType: "submit",
  timeEstimate: "Half day",
  institution: "County Government Revenue Office",
  requiredDocumentsJson: [
    "Completed SBP application form",
    "Certificate of Registration",
    "KRA PIN certificate",
    "National ID",
    "Premises lease agreement",
  ],
  feesJson: [
    { label: "Single Business Permit fee (varies by county and business type)", amount: "5,000 – 50,000", currency: "KES" },
  ],
  commonFailures: [
    "Incomplete application form — all fields must be filled",
    "Wrong county office — apply at the county where your premises are located",
  ],
  officialUrl: "https://www.ecitizen.go.ke",
  provenanceSource: "County Governments Act, 2012 — verified November 2024",
  lastVerifiedAt: new Date("2024-11-15"),
});

await insertStep("ke-single-business-permit", {
  stepOrder: 3,
  title: "Await Inspection (if required)",
  description:
    "Some business types (e.g. food handling, healthcare, entertainment) require a premises inspection by county officers before the permit is issued. The inspection checks for compliance with health, safety, and zoning regulations.",
  isMandatory: false,
  actionType: "wait",
  timeEstimate: "3–7 days",
  institution: "County Government Inspectorate",
  requiredDocumentsJson: ["Payment receipt", "Application reference number"],
  feesJson: [],
  commonFailures: [
    "Premises not meeting health or safety standards — address issues before inspection",
    "Not being present during inspection — ensure someone is available at the premises",
  ],
  officialUrl: "https://www.ecitizen.go.ke",
  provenanceSource: "County Governments Act, 2012 — verified November 2024",
  lastVerifiedAt: new Date("2024-11-15"),
});

await insertStep("ke-single-business-permit", {
  stepOrder: 4,
  title: "Collect Permit and Display at Premises",
  description:
    "Collect your Single Business Permit from the county revenue office or download it from the county portal. Display the permit prominently at your business premises at all times. Set a reminder to renew before 31 March each year.",
  isMandatory: true,
  actionType: "attend",
  timeEstimate: "1 hour",
  institution: "County Government Revenue Office",
  requiredDocumentsJson: ["Payment receipt", "Application reference number", "National ID"],
  feesJson: [],
  commonFailures: [
    "Not displaying permit — county enforcement officers can issue a fine",
    "Forgetting to renew — late renewal attracts a penalty",
  ],
  officialUrl: "https://www.ecitizen.go.ke",
  provenanceSource: "County Governments Act, 2012 — verified November 2024",
  lastVerifiedAt: new Date("2024-11-15"),
});
console.log("  ✓ Single Business Permit: 4 steps");

// ═════════════════════════════════════════════════════════════════════════════
// 8. SERVICES
// Schema: slug, jurisdictionCode, name, description, serviceType, availability,
//         organisationId, workflowId, verificationStatus, lastVerifiedAt,
//         schemaVersion, isActive, metadata
// ═════════════════════════════════════════════════════════════════════════════
const services = [
  {
    slug: "sha-self-service-portal",
    jurisdictionCode: "KE",
    name: "SHA Self-Service Portal",
    description:
      "Online portal for SHA registration, contribution payments, dependant management, and card download.",
    serviceType: "healthcare",
    availability: "available",
    organisationId: shaOrgId,
    workflowId: workflowIds["ke-sha-registration"],
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "brs-ecitizen-registration",
    jurisdictionCode: "KE",
    name: "BRS Business Registration via eCitizen",
    description:
      "Online business registration service for sole proprietorships, partnerships, and limited companies via the eCitizen portal.",
    serviceType: "administrative",
    availability: "available",
    organisationId: brsOrgId,
    workflowId: workflowIds["ke-business-name-registration"],
    verificationStatus: "verified",
    isActive: true,
  },
];

for (const svc of services) {
  await db
    .insert(ckmServices)
    .values(svc)
    .onDuplicateKeyUpdate({ set: { name: svc.name, updatedAt: new Date() } });
}
console.log(`✓ Services: ${services.length} seeded`);

// ═════════════════════════════════════════════════════════════════════════════
// 9. LIFE EVENTS
// Schema: slug, jurisdictionCode, name, description, urgency, icon,
//         relatedWorkflowIds, schemaVersion, isActive, metadata
// ═════════════════════════════════════════════════════════════════════════════
const lifeEvents = [
  {
    slug: "expecting-a-baby",
    jurisdictionCode: "KE",
    name: "Expecting a Baby",
    description:
      "Register for antenatal care, ensure SHA coverage, plan for safe delivery, and prepare for birth registration.",
    urgency: "within_30_days",
    icon: "baby",
    relatedWorkflowIds: [workflowIds["ke-maternal-health"], workflowIds["ke-sha-registration"]].filter(Boolean),
    isActive: true,
  },
  {
    slug: "health-emergency",
    jurisdictionCode: "KE",
    name: "Health Emergency",
    description:
      "Access emergency healthcare, understand SHA coverage, and find the nearest hospital.",
    urgency: "immediate",
    icon: "siren",
    relatedWorkflowIds: [workflowIds["ke-sha-claims"]].filter(Boolean),
    isActive: true,
  },
];

for (const le of lifeEvents) {
  await db
    .insert(ckmLifeEvents)
    .values(le)
    .onDuplicateKeyUpdate({ set: { name: le.name, updatedAt: new Date() } });
}
console.log(`✓ Life Events: ${lifeEvents.length} seeded`);

// ═════════════════════════════════════════════════════════════════════════════
// 10. KNOWLEDGE ARTICLES
// Schema: slug, jurisdictionCode, title, summary, body, plainLanguageVersion,
//         faqs, relatedLawIds, relatedWorkflowIds, relatedOrganisationIds,
//         mediaUrls, downloadUrls, verificationStatus, lastVerifiedAt,
//         schemaVersion, isActive, metadata
// ═════════════════════════════════════════════════════════════════════════════
const articles = [
  {
    slug: "sha-citizen-rights-guide",
    jurisdictionCode: "KE",
    title: "Your Rights Under SHA: A Citizen's Guide",
    summary:
      "What SHA covers, your rights as a member, how to escalate if a hospital refuses your SHA card, and how to report SHA fraud.",
    body: `The Social Health Authority (SHA) replaced NHIF in 2023 under the Social Health Insurance Act (No. 16 of 2023). Every Kenyan is entitled to health coverage.

## What SHA Covers
- **Social Health Insurance Fund (SHIF)**: Inpatient and outpatient services at accredited facilities.
- **Primary Healthcare Fund**: Community health services, preventive care, and primary healthcare.
- **Emergency, Chronic and Critical Illness Fund (ECCIF)**: Emergency care, chronic disease management (e.g. cancer, diabetes, kidney disease), and critical illness treatment.

## Your Rights as an SHA Member
1. **Right to access healthcare**: You cannot be denied emergency care regardless of contribution status.
2. **Right to information**: You have the right to know what SHA covers and what is excluded.
3. **Right to appeal**: If a claim is rejected, you have the right to appeal to SHA within 30 days.
4. **Right to confidentiality**: Your health information is protected under the Data Protection Act.

## If a Hospital Refuses Your SHA Card
1. Ask the hospital to show you the reason for refusal in writing.
2. Call SHA immediately on **0800 720 601** (toll-free).
3. Do not pay out of pocket without first escalating to SHA.
4. If the issue is not resolved, escalate to the SHA complaints portal at sha.go.ke.

## How to Report SHA Fraud
If you suspect fraud (e.g. claims made in your name without your knowledge), report to:
- SHA Fraud Hotline: **0800 720 601**
- Email: info@sha.go.ke
- Online: sha.go.ke/report-fraud`,
    plainLanguageVersion:
      "SHA is your health insurance. You pay every month and SHA pays your hospital bills. If a hospital says SHA is not working, call 0800 720 601 immediately. Do not pay without calling first.",
    faqs: [
      { q: "Is SHA the same as NHIF?", a: "No. SHA replaced NHIF in 2023. All former NHIF members were automatically migrated to SHA." },
      { q: "What if I cannot afford the monthly contribution?", a: "The government provides subsidies for vulnerable populations. Contact your nearest SHA office or community health worker for assistance." },
    ],
    relatedWorkflowIds: [workflowIds["ke-sha-registration"], workflowIds["ke-sha-claims"]].filter(Boolean),
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "maternal-health-guide-kenya",
    jurisdictionCode: "KE",
    title: "Maternal Health in Kenya: A Complete Guide for Expectant Mothers",
    summary:
      "Everything you need to know about antenatal care, safe delivery, postnatal care, and your rights as an expectant mother in Kenya.",
    body: `Kenya has made significant progress in maternal health, but complications during pregnancy and childbirth remain a leading cause of death for women of reproductive age.

## Your Rights as an Expectant Mother
- **Free maternity**: Maternity services are free at all public hospitals (Level 4 and above).
- **Emergency care cannot be denied**: No hospital can refuse emergency obstetric care regardless of ability to pay.
- **Respectful maternity care**: You have the right to be treated with dignity and respect during labour and delivery.

## Antenatal Care (ANC) Schedule
The WHO recommends at least **8 antenatal visits**:
- **Visit 1**: Before 12 weeks — registration, blood tests, blood pressure, weight
- **Visit 2**: 20 weeks — fetal growth assessment, anomaly screening
- **Visit 3**: 26 weeks — blood pressure, iron supplementation review
- **Visit 4**: 30 weeks — fetal position, blood pressure
- **Visit 5**: 34 weeks — birth plan discussion
- **Visit 6**: 36 weeks — fetal position, delivery preparation
- **Visit 7**: 38 weeks — final checks
- **Visit 8**: 40 weeks — delivery planning

## Danger Signs — Seek Emergency Care Immediately
- Heavy vaginal bleeding
- Severe headache or blurred vision
- Severe abdominal pain
- Reduced or absent fetal movement after 28 weeks
- Swelling of face, hands, or feet
- High fever

## After Delivery
1. Obtain a **birth notification form** from the hospital — required for birth certificate registration.
2. Attend postnatal visits at 24 hours, 3 days, 1 week, and 6 weeks.
3. Bring your baby for the **6-week immunisation** visit.
4. Register the birth within **6 months** to avoid a late registration fee.`,
    plainLanguageVersion:
      "Go to the hospital as soon as you know you are pregnant. Attend all 8 check-up visits. Deliver at a hospital — it is free at public hospitals. After delivery, get the birth notification form and register the baby within 6 months.",
    faqs: [
      { q: "Is maternity care free in Kenya?", a: "Yes. Maternity services are free at all public hospitals (Level 4 and above). You may be charged for some medications." },
      { q: "What documents do I need for delivery?", a: "National ID, SHA card (if a member), and your ANC card from previous visits." },
    ],
    relatedWorkflowIds: [workflowIds["ke-maternal-health"]].filter(Boolean),
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "business-compliance-guide-kenya",
    jurisdictionCode: "KE",
    title: "Business Compliance in Kenya: What Every Business Owner Must Know",
    summary:
      "Tax obligations, annual returns, permit renewal, and how to stay compliant as a business owner in Kenya.",
    body: `Starting a business is just the beginning. Staying compliant with Kenya's legal and tax requirements is essential to avoid fines, penalties, and business closure.

## Annual Compliance Checklist

### 1. Business Registration Renewal
- **Sole proprietorships and partnerships**: File annual returns with BRS at brs.go.ke. Fee: KES 950.
- **Limited companies**: File annual returns with BRS. Fee varies by share capital.
- **Deadline**: Within 42 days of the anniversary of incorporation.

### 2. Single Business Permit Renewal
- Renew your Single Business Permit from your county government every year.
- **Deadline**: 31 March each year.
- Late renewal attracts a penalty (varies by county).

### 3. Tax Obligations
- **KRA PIN**: Ensure your business KRA PIN is active and your iTax account is accessible.
- **Tax returns**: File annual income tax returns by 30 June each year.
- **VAT**: If your annual turnover exceeds KES 5 million, register for VAT and file monthly returns.
- **PAYE**: If you have employees, deduct PAYE from salaries and remit to KRA by the 9th of each month.
- **Turnover Tax**: If your annual turnover is between KES 1 million and KES 50 million, you may qualify for the simplified Turnover Tax regime.

### 4. NSSF and SHA Contributions
- If you have employees, deduct NSSF contributions (KES 200/month per employee) and remit to NSSF.
- Deduct SHA contributions (2.75% of gross salary) and remit to SHA.

## Common Compliance Mistakes
1. **Not filing nil returns**: Even if you have no income, file a nil return to avoid penalties.
2. **Not renewing the SBP**: County enforcement officers can close your business.
3. **Using personal PIN for business**: Always use the business KRA PIN for business transactions.
4. **Not keeping records**: The law requires you to keep financial records for at least 5 years.

## Where to Get Help
- **KRA**: itax.kra.go.ke or call 0800 720 469
- **BRS**: brs.go.ke or Huduma Centre
- **County Revenue Office**: For SBP renewal`,
    plainLanguageVersion:
      "Every year: renew your business permit before 31 March, file your tax return before 30 June, and file annual returns with BRS. Always use your business KRA PIN, not your personal one.",
    faqs: [
      { q: "What happens if I do not file a tax return?", a: "KRA will impose a late filing penalty of KES 2,000 per month for individuals and KES 20,000 per month for companies." },
      { q: "Do I need to register for VAT?", a: "Only if your annual turnover exceeds KES 5 million. Below that threshold, VAT registration is optional." },
    ],
    relatedWorkflowIds: [workflowIds["ke-business-name-registration"], workflowIds["ke-single-business-permit"]].filter(Boolean),
    verificationStatus: "verified",
    isActive: true,
  },
];

for (const article of articles) {
  await db
    .insert(ckmKnowledgeArticles)
    .values(article)
    .onDuplicateKeyUpdate({ set: { title: article.title, updatedAt: new Date() } });
}
console.log(`✓ Knowledge Articles: ${articles.length} seeded`);

// ═════════════════════════════════════════════════════════════════════════════
// 11. OFFLINE PACKS
// Schema: version, jurisdictionCode, sizeKb, includedWorkflowIds,
//         includedEmergencyIds, includedContactIds, generatedAt, expiresAt,
//         schemaVersion, isActive, metadata
// ═════════════════════════════════════════════════════════════════════════════
const expiresAt = new Date();
expiresAt.setFullYear(expiresAt.getFullYear() + 1);

const healthWfIds = [
  workflowIds["ke-sha-registration"],
  workflowIds["ke-sha-claims"],
  workflowIds["ke-maternal-health"],
].filter(Boolean);

const bizWfIds = [
  workflowIds["ke-business-name-registration"],
  workflowIds["ke-single-business-permit"],
].filter(Boolean);

const offlinePacks = [
  {
    version: "1.0.0",
    jurisdictionCode: "KE",
    sizeKb: 280,
    includedWorkflowIds: healthWfIds,
    includedEmergencyIds: [],
    includedContactIds: [],
    generatedAt: new Date(),
    expiresAt,
    isActive: true,
    metadata: {
      name: "ke-health-offline-pack",
      label: "Kenya Health & SHA Offline Pack",
      description:
        "Offline access to SHA registration, SHA claims, and maternal health workflows for Kenya.",
      domain: "healthcare",
    },
  },
  {
    version: "1.0.0",
    jurisdictionCode: "KE",
    sizeKb: 180,
    includedWorkflowIds: bizWfIds,
    includedEmergencyIds: [],
    includedContactIds: [],
    generatedAt: new Date(),
    expiresAt,
    isActive: true,
    metadata: {
      name: "ke-business-offline-pack",
      label: "Kenya Business & Trade Offline Pack",
      description:
        "Offline access to business name registration and Single Business Permit workflows for Kenya.",
      domain: "business",
    },
  },
];

for (const pack of offlinePacks) {
  await db.insert(ckmOfflinePacks).values(pack);
}
console.log(`✓ Offline Packs: ${offlinePacks.length} seeded`);

// ═════════════════════════════════════════════════════════════════════════════
// DONE
// ═════════════════════════════════════════════════════════════════════════════
await connection.end();

console.log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║  Phase 29 — Healthcare & Business Knowledge Population COMPLETE             ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  Healthcare (SHA) Domain:                                                   ║
║    3 Organisations  |  5 Locations  |  6 Contacts  |  4 Laws               ║
║    3 Workflows      |  11 Steps     |  2 Services  |  2 Life Events         ║
║    3 Knowledge Articles             |  2 Offline Packs                      ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  Business & Trade Domain:                                                   ║
║    BRS (existing org)  |  1 Location  |  2 Contacts                        ║
║    2 Workflows         |  9 Steps     |  1 Service                         ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  Taxonomy: 8 new categories (health + business trees)                      ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  Architecture: ZERO new tables. ZERO new routers. ZERO new UI pages.       ║
║  WorkflowRenderer, KnowledgeBase, WorkflowDetail render everything.        ║
╚══════════════════════════════════════════════════════════════════════════════╝
`);
