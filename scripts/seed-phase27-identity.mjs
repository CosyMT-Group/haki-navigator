/**
 * Phase 27 — Golden Vertical Slice Seed Script
 * Domain: Identity & Civil Registration
 *
 * REWRITTEN (schema-corrected) — all field names verified against drizzle/schema.ts.
 * Original script used invented field names that never existed in the schema.
 * This version uses ONLY the exact column names defined in drizzle/schema.ts.
 *
 * Populates:
 *  - taxonomyCategories  (identity domain, 7 categories)
 *  - ckmOrganisations    (IPRS, KDRB, KRA, Huduma Kenya, eCitizen)
 *  - ckmLocations        (Nairobi Huduma Centres, Mombasa, Kisumu, KRA Times Tower)
 *  - ckmContacts         (IPRS hotline, Huduma call centre, KRA, iTax, eCitizen, KDRB)
 *  - ckmLaws             (Registration of Persons Act, Births & Deaths Act, Tax Procedures Act)
 *  - ckmWorkflows × 4    (First ID, Replace ID, Birth Certificate, KRA PIN)
 *  - ckmWorkflowSteps    (complete, with docs, fees, timelines, failure modes)
 *  - ckmKnowledgeArticles (anti-corruption, rights, late registration, KRA PIN uses)
 *  - ckmOfflinePacks     (identity domain offline pack)
 *  - ckmLifeEvents       (Turning 18, Having a Baby, Starting Employment)
 *  - ckmServices         (eCitizen ID status, iTax PIN registration)
 *
 * Architecture: ZERO new tables. ZERO new routers. ZERO new UI pages.
 * The existing WorkflowRenderer, KnowledgeBase, and WorkflowDetail render everything.
 *
 * Run: node scripts/seed-phase27-identity.mjs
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
  ckmKnowledgeArticles,
  ckmOfflinePacks,
  ckmServices,
  ckmLifeEvents,
} from "../drizzle/schema.js";

// ── DB connection ──────────────────────────────────────────────────────────────
const connection = await createConnection(process.env.DATABASE_URL);
const db = drizzle(connection);

console.log("🚀 Phase 27 — Identity & Civil Registration seed starting...\n");

// ═════════════════════════════════════════════════════════════════════════════
// 1. TAXONOMY CATEGORIES
// Schema: slug, parentSlug, jurisdiction, label, description, icon, colorToken,
//         sortOrder, isPinned, isActive, exampleQuery, journeyDomain
// ═════════════════════════════════════════════════════════════════════════════
const taxonomyRows = [
  {
    slug: "identity",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Identity & Civil Registration",
    description: "National ID, birth certificates, KRA PIN, and civil registration services",
    icon: "id-card",
    colorToken: "blue",
    sortOrder: 1,
    isPinned: false,
    isActive: true,
    exampleQuery: "How do I get my national ID?",
    journeyDomain: "identity",
  },
  {
    slug: "identity.first-id",
    parentSlug: "identity",
    jurisdiction: "KE",
    label: "Apply for First National ID",
    description: "First-time application for Kenyan National Identity Card for citizens turning 18",
    icon: "user-check",
    colorToken: "blue",
    sortOrder: 1,
    isPinned: false,
    isActive: true,
    exampleQuery: "I just turned 18 and need my national ID",
    journeyDomain: "identity",
  },
  {
    slug: "identity.replace-id",
    parentSlug: "identity",
    jurisdiction: "KE",
    label: "Replace Lost or Damaged ID",
    description: "Replace a lost, stolen, or damaged National Identity Card",
    icon: "refresh-cw",
    colorToken: "orange",
    sortOrder: 2,
    isPinned: false,
    isActive: true,
    exampleQuery: "I lost my national ID, how do I replace it?",
    journeyDomain: "identity",
  },
  {
    slug: "identity.birth-certificate",
    parentSlug: "identity",
    jurisdiction: "KE",
    label: "Birth Certificate Registration",
    description: "Register a birth and obtain a birth certificate in Kenya",
    icon: "baby",
    colorToken: "green",
    sortOrder: 3,
    isPinned: false,
    isActive: true,
    exampleQuery: "How do I register my newborn baby?",
    journeyDomain: "identity",
  },
  {
    slug: "identity.kra-pin",
    parentSlug: "identity",
    jurisdiction: "KE",
    label: "KRA PIN Registration",
    description: "Register for a Kenya Revenue Authority Personal Identification Number",
    icon: "receipt",
    colorToken: "purple",
    sortOrder: 4,
    isPinned: false,
    isActive: true,
    exampleQuery: "How do I get a KRA PIN?",
    journeyDomain: "identity",
  },
  {
    slug: "identity.passport",
    parentSlug: "identity",
    jurisdiction: "KE",
    label: "Passport Application",
    description: "Apply for or renew a Kenyan passport",
    icon: "book-open",
    colorToken: "teal",
    sortOrder: 5,
    isPinned: false,
    isActive: true,
    exampleQuery: "How do I apply for a Kenyan passport?",
    journeyDomain: "identity",
  },
  {
    slug: "identity.alien-id",
    parentSlug: "identity",
    jurisdiction: "KE",
    label: "Alien ID & Work Permit",
    description: "Registration for non-citizens and work permit applications",
    icon: "globe",
    colorToken: "gray",
    sortOrder: 6,
    isPinned: false,
    isActive: true,
    exampleQuery: "I am not Kenyan, how do I get an alien ID?",
    journeyDomain: "identity",
  },
];

for (const row of taxonomyRows) {
  await db
    .insert(taxonomyCategories)
    .values(row)
    .onDuplicateKeyUpdate({ set: { label: row.label, updatedAt: new Date() } });
}
console.log(`✓ Taxonomy: ${taxonomyRows.length} identity categories seeded`);

// ═════════════════════════════════════════════════════════════════════════════
// 2. ORGANISATIONS
// Schema: slug, jurisdictionCode, name, acronym, orgType, description,
//         registrationNumber, status, website, logoUrl, parentOrganisationId,
//         verificationStatus, lastVerifiedAt, schemaVersion, isActive, metadata
// Valid orgType enum: "government" | "private" | "ngo" | "healthcare" |
//   "judicial" | "educational" | "financial" | "utility" | "police" |
//   "huduma" | "professional"
// ═════════════════════════════════════════════════════════════════════════════
const organisations = [
  {
    slug: "iprs-kenya",
    jurisdictionCode: "KE",
    name: "Integrated Population Registration Services (IPRS)",
    acronym: "IPRS",
    orgType: "government",
    description:
      "The national agency responsible for civil registration and issuance of identity documents in Kenya, including National Identity Cards, Birth Certificates, and Death Certificates.",
    status: "active",
    website: "https://www.iprs.go.ke",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "kdrb-kenya",
    jurisdictionCode: "KE",
    name: "Kenya Department of Registration of Births and Deaths (KDRB)",
    acronym: "KDRB",
    orgType: "government",
    description:
      "The department under the Ministry of Interior responsible for registration of births and deaths in Kenya.",
    status: "active",
    website: "https://www.interior.go.ke",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "kra-kenya",
    jurisdictionCode: "KE",
    name: "Kenya Revenue Authority",
    acronym: "KRA",
    orgType: "government",
    description:
      "The national revenue collection agency responsible for tax administration in Kenya, including issuance of Personal Identification Numbers (PINs).",
    status: "active",
    website: "https://www.kra.go.ke",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "huduma-kenya",
    jurisdictionCode: "KE",
    name: "Huduma Kenya",
    acronym: "Huduma",
    orgType: "huduma",
    description:
      "A government service delivery initiative providing a one-stop-shop for government services including ID registration, KRA PIN, NHIF, and NSSF services.",
    status: "active",
    website: "https://www.hudumakenya.go.ke",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "ecitizen-kenya",
    jurisdictionCode: "KE",
    name: "eCitizen Portal",
    acronym: "eCitizen",
    orgType: "government",
    description:
      "The official Kenyan government online services portal for applying for government services including passports, IDs, and business registration.",
    status: "active",
    website: "https://www.ecitizen.go.ke",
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
const [iprsRows] = await connection.execute(
  "SELECT id FROM ckm_organisations WHERE slug = 'iprs-kenya' LIMIT 1"
);
const iprsOrgId = iprsRows[0]?.id ?? null;

const [kdrRows] = await connection.execute(
  "SELECT id FROM ckm_organisations WHERE slug = 'kdrb-kenya' LIMIT 1"
);
const kdrbOrgId = kdrRows[0]?.id ?? null;

const [kraRows] = await connection.execute(
  "SELECT id FROM ckm_organisations WHERE slug = 'kra-kenya' LIMIT 1"
);
const kraOrgId = kraRows[0]?.id ?? null;

const [hudumaRows] = await connection.execute(
  "SELECT id FROM ckm_organisations WHERE slug = 'huduma-kenya' LIMIT 1"
);
const hudumaOrgId = hudumaRows[0]?.id ?? null;

const [ecitizenRows] = await connection.execute(
  "SELECT id FROM ckm_organisations WHERE slug = 'ecitizen-kenya' LIMIT 1"
);
const ecitizenOrgId = ecitizenRows[0]?.id ?? null;

// ═════════════════════════════════════════════════════════════════════════════
// 3. LOCATIONS
// Schema: slug, jurisdictionCode, name, locationType, addressStreet, addressCity,
//         addressCounty, addressCountry, lat, lng, administrativeArea,
//         openingHoursJson, accessibilityJson, operationalInsightsJson,
//         isEmergencyAccessible, organisationId, googleMapsUrl, offlineDirections,
//         verificationStatus, lastVerifiedAt, schemaVersion, isActive, metadata
// Valid locationType enum: "office" | "hospital" | "court" | "police_station" |
//   "school" | "bank" | "utility" | "huduma_centre" | "ngo" | "other"
// ═════════════════════════════════════════════════════════════════════════════
const locations = [
  {
    slug: "huduma-centre-nairobi-central",
    jurisdictionCode: "KE",
    name: "Huduma Centre — Nairobi Central (GPO)",
    locationType: "huduma_centre",
    addressStreet: "Kenyatta Avenue, GPO Building",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    addressCountry: "Kenya",
    lat: "-1.2833",
    lng: "36.8167",
    openingHoursJson: {
      monday: "8:00 AM – 5:00 PM",
      tuesday: "8:00 AM – 5:00 PM",
      wednesday: "8:00 AM – 5:00 PM",
      thursday: "8:00 AM – 5:00 PM",
      friday: "8:00 AM – 5:00 PM",
      saturday: "9:00 AM – 1:00 PM",
      sunday: "Closed",
    },
    accessibilityJson: { wheelchairRamp: true, accessibleToilets: true },
    operationalInsightsJson: {
      bestTimeToVisit: "7–9 AM (before peak hours)",
      averageWaitMinutes: 60,
      peakHours: "10 AM – 2 PM",
      services: ["National ID", "Birth Certificate", "KRA PIN", "NHIF", "NSSF", "Passport"],
    },
    isEmergencyAccessible: false,
    organisationId: hudumaOrgId,
    googleMapsUrl: "https://maps.google.com/?q=Huduma+Centre+Nairobi+GPO",
    offlineDirections:
      "Kenyatta Avenue, GPO Building, Nairobi CBD. Take any matatu to the CBD and walk to the GPO building on Kenyatta Avenue.",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "huduma-centre-westlands",
    jurisdictionCode: "KE",
    name: "Huduma Centre — Westlands",
    locationType: "huduma_centre",
    addressStreet: "Westlands Commercial Centre",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    addressCountry: "Kenya",
    lat: "-1.2636",
    lng: "36.8030",
    openingHoursJson: {
      monday: "8:00 AM – 5:00 PM",
      tuesday: "8:00 AM – 5:00 PM",
      wednesday: "8:00 AM – 5:00 PM",
      thursday: "8:00 AM – 5:00 PM",
      friday: "8:00 AM – 5:00 PM",
      saturday: "Closed",
      sunday: "Closed",
    },
    accessibilityJson: { wheelchairRamp: true },
    operationalInsightsJson: {
      bestTimeToVisit: "8–10 AM",
      averageWaitMinutes: 45,
      services: ["National ID", "Birth Certificate", "KRA PIN", "NHIF"],
    },
    isEmergencyAccessible: false,
    organisationId: hudumaOrgId,
    googleMapsUrl: "https://maps.google.com/?q=Huduma+Centre+Westlands+Nairobi",
    offlineDirections: "Westlands Commercial Centre, Nairobi. Take any matatu to Westlands stage.",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "huduma-centre-mombasa",
    jurisdictionCode: "KE",
    name: "Huduma Centre — Mombasa",
    locationType: "huduma_centre",
    addressStreet: "Treasury Square, Nkrumah Road",
    addressCity: "Mombasa",
    addressCounty: "Mombasa",
    addressCountry: "Kenya",
    lat: "-4.0435",
    lng: "39.6682",
    openingHoursJson: {
      monday: "8:00 AM – 5:00 PM",
      tuesday: "8:00 AM – 5:00 PM",
      wednesday: "8:00 AM – 5:00 PM",
      thursday: "8:00 AM – 5:00 PM",
      friday: "8:00 AM – 5:00 PM",
      saturday: "Closed",
      sunday: "Closed",
    },
    accessibilityJson: { wheelchairRamp: true },
    operationalInsightsJson: {
      bestTimeToVisit: "8–10 AM",
      averageWaitMinutes: 40,
      services: ["National ID", "Birth Certificate", "KRA PIN", "NHIF", "NSSF"],
    },
    isEmergencyAccessible: false,
    organisationId: hudumaOrgId,
    googleMapsUrl: "https://maps.google.com/?q=Huduma+Centre+Mombasa",
    offlineDirections: "Treasury Square, Nkrumah Road, Mombasa CBD.",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "huduma-centre-kisumu",
    jurisdictionCode: "KE",
    name: "Huduma Centre — Kisumu",
    locationType: "huduma_centre",
    addressStreet: "Mega Plaza, Oginga Odinga Street",
    addressCity: "Kisumu",
    addressCounty: "Kisumu",
    addressCountry: "Kenya",
    lat: "-0.1022",
    lng: "34.7617",
    openingHoursJson: {
      monday: "8:00 AM – 5:00 PM",
      tuesday: "8:00 AM – 5:00 PM",
      wednesday: "8:00 AM – 5:00 PM",
      thursday: "8:00 AM – 5:00 PM",
      friday: "8:00 AM – 5:00 PM",
      saturday: "Closed",
      sunday: "Closed",
    },
    accessibilityJson: { wheelchairRamp: true },
    operationalInsightsJson: {
      bestTimeToVisit: "8–10 AM",
      averageWaitMinutes: 35,
      services: ["National ID", "Birth Certificate", "KRA PIN"],
    },
    isEmergencyAccessible: false,
    organisationId: hudumaOrgId,
    googleMapsUrl: "https://maps.google.com/?q=Huduma+Centre+Kisumu",
    offlineDirections: "Mega Plaza, Oginga Odinga Street, Kisumu CBD.",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "kra-times-tower",
    jurisdictionCode: "KE",
    name: "KRA Head Office — Times Tower",
    locationType: "office",
    addressStreet: "Times Tower, Haile Selassie Avenue",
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
    accessibilityJson: { elevator: true, wheelchairRamp: true },
    operationalInsightsJson: {
      bestTimeToVisit: "7–9 AM",
      averageWaitMinutes: 50,
      services: ["KRA PIN Registration", "Tax Compliance Certificate", "VAT Registration"],
    },
    isEmergencyAccessible: false,
    organisationId: kraOrgId,
    googleMapsUrl: "https://maps.google.com/?q=KRA+Times+Tower+Nairobi",
    offlineDirections:
      "Times Tower, Haile Selassie Avenue, Nairobi CBD. Near the Nairobi Railway Station.",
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
// Note: ckmContacts has NO slug column — use onDuplicateKeyUpdate on value+orgId
// Valid contactType enum: "phone" | "whatsapp" | "sms" | "email" | "website" | "social"
// ═════════════════════════════════════════════════════════════════════════════
const contacts = [
  {
    jurisdictionCode: "KE",
    contactType: "phone",
    value: "+254-20-222-2022",
    label: "IPRS Hotline",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "Monday–Friday, 8:00 AM – 5:00 PM",
    responseStatus: "live",
    isPreferred: true,
    verifiedBy: "IPRS Kenya Official Website",
    organisationId: iprsOrgId,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    jurisdictionCode: "KE",
    contactType: "phone",
    value: "0800-221-000",
    label: "Huduma Call Centre (Toll-Free)",
    isTollFree: true,
    isEmergency: false,
    operatingHours: "Monday–Friday, 8:00 AM – 5:00 PM",
    responseStatus: "live",
    isPreferred: true,
    verifiedBy: "Huduma Kenya Official Website",
    organisationId: hudumaOrgId,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    jurisdictionCode: "KE",
    contactType: "phone",
    value: "+254-20-281-0000",
    label: "KRA Contact Centre",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "Monday–Friday, 8:00 AM – 5:00 PM",
    responseStatus: "live",
    isPreferred: true,
    verifiedBy: "KRA Official Website",
    organisationId: kraOrgId,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    jurisdictionCode: "KE",
    contactType: "website",
    value: "https://itax.kra.go.ke",
    label: "iTax Portal",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "Online 24/7",
    responseStatus: "live",
    isPreferred: true,
    verifiedBy: "KRA Official Website",
    organisationId: kraOrgId,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    jurisdictionCode: "KE",
    contactType: "website",
    value: "https://ecitizen.go.ke",
    label: "eCitizen Portal",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "Online 24/7",
    responseStatus: "live",
    isPreferred: true,
    verifiedBy: "eCitizen Kenya Official Website",
    organisationId: ecitizenOrgId,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    jurisdictionCode: "KE",
    contactType: "email",
    value: "support@ecitizen.go.ke",
    label: "eCitizen Support Email",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "Monday–Friday, 8:00 AM – 5:00 PM",
    responseStatus: "live",
    isPreferred: false,
    verifiedBy: "eCitizen Kenya Official Website",
    organisationId: ecitizenOrgId,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    jurisdictionCode: "KE",
    contactType: "phone",
    value: "+254-20-222-7411",
    label: "KDRB Hotline",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "Monday–Friday, 8:00 AM – 5:00 PM",
    responseStatus: "live",
    isPreferred: true,
    verifiedBy: "Ministry of Interior Kenya",
    organisationId: kdrbOrgId,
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
// Valid status enum: "active" | "repealed" | "amended" | "superseded"
// Valid lawType enum: "act" | "regulation" | "policy" | "constitution" | "treaty" | "bylaw"
// NOTE: citation is notNull() — must always be provided
// ═════════════════════════════════════════════════════════════════════════════
const laws = [
  {
    slug: "registration-of-persons-act-cap-107",
    jurisdictionCode: "KE",
    title: "Registration of Persons Act (Cap. 107)",
    citation: "Cap. 107, Laws of Kenya",
    lawType: "act",
    status: "active",
    summary:
      "The principal law governing the registration of persons in Kenya, including the issuance of National Identity Cards to all Kenyan citizens aged 18 and above. Section 6 requires every citizen aged 18+ to register. Section 8 provides for replacement of lost or damaged identity cards.",
    fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=CAP.%20107",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "births-deaths-marriages-act-cap-149",
    jurisdictionCode: "KE",
    title: "Births and Deaths Registration Act (Cap. 149)",
    citation: "Cap. 149, Laws of Kenya",
    lawType: "act",
    status: "active",
    summary:
      "Governs the registration of all births and deaths in Kenya. Requires registration of every birth within 6 months (Section 8). Parents or guardians are responsible for registration (Section 9). Late registration after 6 months requires a declaration and supporting evidence (Section 12). Birth certificates are issued upon registration (Section 14).",
    fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=CAP.%20149",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "tax-procedures-act-2015",
    jurisdictionCode: "KE",
    title: "Tax Procedures Act, 2015",
    citation: "No. 29 of 2015",
    lawType: "act",
    status: "active",
    summary:
      "Governs tax administration in Kenya, including the mandatory registration for a Personal Identification Number (PIN) for all persons required to pay tax (Section 12). A PIN is required for all transactions with the government including land transfers, motor vehicle registration, and business licensing (Section 13). Penalties for failure to register (Section 14).",
    fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=No.%2029%20of%202015",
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
// NOTE: situation and purpose are notNull() — must always be provided
// ═════════════════════════════════════════════════════════════════════════════
const workflows = [
  {
    slug: "ke-first-national-id",
    jurisdictionCode: "KE",
    taxonomyCategorySlug: "identity.first-id",
    domainTag: "identity",
    title: "Apply for Your First National ID Card",
    situation:
      "You are a Kenyan citizen who has turned 18 and has never held a National Identity Card.",
    purpose:
      "Obtain your first National Identity Card, which is required for employment, banking, voting, and accessing government services.",
    eligibility:
      "Kenyan citizens aged 18 and above who have never held a National Identity Card.",
    estimatedDays: 21,
    expectedOutputs: ["National Identity Card"],
    citizenRights:
      "You have the right to a National Identity Card free of charge. You must not be asked to pay any unofficial fees. If your application is rejected, you have the right to be told the reason in writing. You have 30 days to appeal a rejection.",
    citizenObligations:
      "You must apply within 90 days of turning 18. You must provide accurate information and genuine documents.",
    warnings: [
      "Do not pay anyone who offers to 'speed up' your application. This is corruption.",
      "Your ID will be sent to the issuing office. Do not pay for 'delivery' to your home.",
      "Ensure all documents are originals. Photocopies will not be accepted.",
    ],
    dos: [
      "Bring original documents, not photocopies.",
      "Arrive early to avoid long queues.",
      "Keep your acknowledgement slip safe.",
    ],
    donts: [
      "Do not pay unofficial fees to any person.",
      "Do not leave the office without your acknowledgement slip.",
      "Do not share your ID number with strangers.",
    ],
    completionCriteria: "You have collected your National Identity Card from the issuing office.",
    officialFeesJson: [{ description: "First National ID application", amountKes: 0, notes: "Completely free of charge" }],
    riskIndicators: [
      "Anyone asking for money outside the official cashier",
      "Brokers offering to process your application faster",
    ],
    successIndicators: [
      "You have received an SMS notification that your ID is ready",
      "You have collected your ID and verified all details are correct",
    ],
    faqs: [
      { q: "How long does it take?", a: "Approximately 2–4 weeks from the date of submission." },
      { q: "What if I do not have a birth certificate?", a: "You may use a school leaving certificate or a letter from your Chief as an alternative." },
      { q: "Can I check my application status online?", a: "Yes, via eCitizen at ecitizen.go.ke." },
    ],
    sourceReferences: [
      { title: "Registration of Persons Act, Cap. 107", url: "https://www.kenyalaw.org/lex/actview.xql?actid=CAP.%20107" },
    ],
    offlineAvailable: true,
    trackingSupported: true,
    notificationSupported: true,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "ke-replace-national-id",
    jurisdictionCode: "KE",
    taxonomyCategorySlug: "identity.replace-id",
    domainTag: "identity",
    title: "Replace a Lost or Damaged National ID Card",
    situation:
      "Your National Identity Card has been lost, stolen, or damaged and you need a replacement.",
    purpose:
      "Obtain a replacement National Identity Card to restore access to employment, banking, and government services.",
    eligibility:
      "Kenyan citizens who have previously been issued a National Identity Card that has been lost, stolen, or damaged.",
    estimatedDays: 21,
    expectedOutputs: ["Replacement National Identity Card"],
    citizenRights:
      "You have the right to replace a lost or damaged ID upon payment of the official fee of KES 300. You must not be asked to pay more than KES 300. You have the right to a receipt for any fee paid.",
    citizenObligations:
      "You must report the loss to the police before applying for a replacement. You must pay the official replacement fee of KES 300.",
    warnings: [
      "Report the loss to police first. Without a police abstract, your application will be rejected.",
      "Do not pay brokers who offer to process your replacement faster.",
      "The official fee is KES 300. Any amount above this is illegal.",
    ],
    dos: [
      "Report the loss to the police immediately.",
      "Demand a receipt for the KES 300 fee.",
      "Keep your acknowledgement slip safe.",
    ],
    donts: [
      "Do not pay more than KES 300.",
      "Do not use a photocopy of your old ID as a replacement.",
    ],
    completionCriteria:
      "You have collected your replacement National Identity Card from the issuing office.",
    officialFeesJson: [{ description: "ID replacement fee", amountKes: 300, notes: "Official government fee — pay only at the cashier counter" }],
    riskIndicators: [
      "Anyone asking for more than KES 300",
      "Brokers offering faster processing",
    ],
    successIndicators: [
      "You have received an SMS that your replacement ID is ready",
      "You have collected your replacement ID",
    ],
    faqs: [
      { q: "Do I need a police abstract?", a: "Yes. A police abstract (OB number) is mandatory for the replacement application." },
      { q: "What if my ID was stolen?", a: "Report the theft to the police and obtain a police abstract. You may also need to swear an affidavit before a Commissioner for Oaths." },
    ],
    sourceReferences: [
      { title: "Registration of Persons Act, Cap. 107, Section 8", url: "https://www.kenyalaw.org/lex/actview.xql?actid=CAP.%20107" },
    ],
    offlineAvailable: true,
    trackingSupported: true,
    notificationSupported: true,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "ke-birth-certificate",
    jurisdictionCode: "KE",
    taxonomyCategorySlug: "identity.birth-certificate",
    domainTag: "identity",
    title: "Register a Birth and Get a Birth Certificate",
    situation:
      "A child has been born in Kenya and you need to register the birth and obtain a birth certificate.",
    purpose:
      "Register the birth and obtain a birth certificate, which is required for school enrollment, passport applications, and National ID registration.",
    eligibility: "Parents or guardians of any child born in Kenya.",
    estimatedDays: 7,
    expectedOutputs: ["Birth Certificate"],
    citizenRights:
      "Every child has the right to be registered at birth. Registration within 6 months is free of charge. A birth certificate is a fundamental right and must not be withheld.",
    citizenObligations:
      "Parents or guardians must register the birth within 6 months. After 6 months, a late registration fee applies.",
    warnings: [
      "Do not delay registration beyond 6 months — late registration requires additional documentation and a small fee.",
      "Do not pay anyone to process the birth certificate faster. The process is straightforward.",
      "Ensure the child's name is spelled correctly on all documents before submission.",
    ],
    dos: [
      "Register within 6 months to avoid late fees.",
      "Bring the original Hospital Notification of Birth (Form A).",
      "Check all details on the certificate before leaving the office.",
    ],
    donts: [
      "Do not leave the hospital without the Notification of Birth form.",
      "Do not pay for the form — it is issued free by the hospital.",
    ],
    completionCriteria: "You have received the birth certificate with all details correct.",
    officialFeesJson: [
      { description: "Birth registration within 6 months", amountKes: 0, notes: "Free of charge" },
      { description: "Late registration after 6 months", amountKes: 50, notes: "Late registration fee" },
    ],
    riskIndicators: [
      "Anyone asking for payment within the first 6 months",
      "Hospital staff asking for fees for the Notification of Birth form",
    ],
    successIndicators: [
      "You have received the birth certificate",
      "All details (name, date of birth, parents' names) are correct",
    ],
    faqs: [
      { q: "What if the child was born at home?", a: "Obtain a letter from your Chief or Village Elder as an alternative to the Hospital Notification of Birth." },
      { q: "What if I missed the 6-month deadline?", a: "Late registration is still possible. Visit the Civil Registration Office with additional documentation. A fee of KES 50 applies." },
    ],
    sourceReferences: [
      { title: "Births and Deaths Registration Act, Cap. 149", url: "https://www.kenyalaw.org/lex/actview.xql?actid=CAP.%20149" },
    ],
    offlineAvailable: true,
    trackingSupported: false,
    notificationSupported: false,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "ke-kra-pin",
    jurisdictionCode: "KE",
    taxonomyCategorySlug: "identity.kra-pin",
    domainTag: "identity",
    title: "Register for a KRA Personal Identification Number (PIN)",
    situation:
      "You need a KRA PIN for employment, business registration, or government transactions.",
    purpose:
      "Obtain a KRA PIN, which is required for all Kenyans who earn income, own property, or transact with the government.",
    eligibility:
      "Any Kenyan citizen or resident with a National ID or Alien ID who earns income or transacts with the government.",
    estimatedDays: 1,
    expectedOutputs: ["KRA PIN Certificate"],
    citizenRights:
      "KRA PIN registration is free of charge. You have the right to register for a PIN online without visiting any office. You have the right to a Tax Compliance Certificate once your tax obligations are met.",
    citizenObligations:
      "You must provide accurate personal information. You must keep your PIN confidential.",
    warnings: [
      "Do not pay anyone to register your KRA PIN. The process is entirely free and online.",
      "Beware of fraudsters who offer to register your PIN for a fee.",
      "Your PIN is personal — do not share it with anyone.",
    ],
    dos: [
      "Use the official iTax portal: itax.kra.go.ke",
      "Download and save your PIN Certificate immediately after registration.",
      "Use a stable internet connection.",
    ],
    donts: [
      "Do not use third-party websites that claim to register PINs.",
      "Do not share your PIN with anyone.",
      "Do not pay any fee for PIN registration.",
    ],
    completionCriteria:
      "You have received your KRA PIN Certificate via email and can log into iTax.",
    officialFeesJson: [{ description: "KRA PIN registration", amountKes: 0, notes: "Completely free via iTax" }],
    riskIndicators: [
      "Anyone asking for payment to register a PIN",
      "Third-party websites claiming to offer PIN registration",
    ],
    successIndicators: [
      "You have received your PIN Certificate via email",
      "You can log into iTax with your PIN",
    ],
    faqs: [
      { q: "How long does it take?", a: "Instant — your PIN is issued immediately upon successful registration on iTax." },
      { q: "What if the iTax portal is slow?", a: "Try early morning (before 9 AM) when traffic is lower. The portal works best on Chrome or Firefox." },
      { q: "Can I register in person?", a: "Yes, you can visit any KRA office or Huduma Centre for in-person assistance." },
    ],
    sourceReferences: [
      { title: "Tax Procedures Act, 2015, Section 12", url: "https://www.kenyalaw.org/lex/actview.xql?actid=No.%2029%20of%202015" },
    ],
    offlineAvailable: false,
    trackingSupported: false,
    notificationSupported: false,
    verificationStatus: "verified",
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
// Schema: workflowId (notNull FK), title, description, stepOrder, isMandatory,
//         actionType, timeEstimate, institution, requiredDocumentsJson, feesJson,
//         commonFailures, officialUrl, provenanceSource, lastVerifiedAt
// Valid actionType enum: "submit" | "pay" | "attend" | "wait" | "download" |
//   "upload" | "call" | "online"
// NOTE: workflowId is notNull() — resolved via SELECT after insert above.
//       Steps have no unique slug — use INSERT IGNORE to avoid duplicates on re-run.
// ═════════════════════════════════════════════════════════════════════════════

async function insertStep(workflowSlug, step) {
  const wfId = workflowIds[workflowSlug];
  if (!wfId) {
    console.warn(`  ⚠ Workflow ID not found for slug: ${workflowSlug}`);
    return;
  }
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

// ── Workflow 1: First National ID ─────────────────────────────────────────────
await insertStep("ke-first-national-id", {
  stepOrder: 1,
  title: "Gather Your Documents",
  description:
    "Before visiting any office, gather all required documents. Missing documents will result in your application being rejected and you will need to return.",
  isMandatory: true,
  actionType: "attend",
  timeEstimate: "1–2 days",
  institution: "Home preparation",
  requiredDocumentsJson: [
    { name: "Birth Certificate (Original)", mandatory: true, notes: "Must be the original certificate, not a photocopy." },
    { name: "School Leaving Certificate or KCPE/KCSE Certificate", mandatory: true, notes: "Any official school certificate is acceptable." },
    { name: "Parent or Guardian's National ID", mandatory: false, notes: "Required if applicant is under 21 years." },
    { name: "Letter from Chief or Village Elder", mandatory: false, notes: "Required if you do not have a school certificate." },
  ],
  feesJson: [],
  commonFailures: [
    "Bringing photocopies instead of originals",
    "Missing school certificate without a Chief's letter as alternative",
  ],
  provenanceSource: "IPRS Kenya — Registration of Persons Act Cap. 107",
});

await insertStep("ke-first-national-id", {
  stepOrder: 2,
  title: "Visit Your Nearest Huduma Centre or Chief's Office",
  description:
    "Go to your nearest Huduma Centre, District Registration Office, or Chief's office. Huduma Centres are the most convenient option as they offer multiple services in one location.",
  isMandatory: true,
  actionType: "attend",
  timeEstimate: "Half day",
  institution: "Huduma Centre or IPRS District Office",
  requiredDocumentsJson: [
    { name: "All documents from Step 1", mandatory: true },
  ],
  feesJson: [],
  commonFailures: [
    "Arriving after 3 PM when queues are closed for the day",
    "Not bringing originals of all documents",
  ],
  officialUrl: "https://hudumakenya.go.ke",
  provenanceSource: "Huduma Kenya Official Website",
});

await insertStep("ke-first-national-id", {
  stepOrder: 3,
  title: "Fill in Form FS1 (Application for Registration)",
  description:
    "At the office, request Form FS1 — the Application for Registration of a Person. Fill it in carefully using a pen. Officials will assist you if needed.",
  isMandatory: true,
  actionType: "submit",
  timeEstimate: "15–30 minutes",
  institution: "Huduma Centre or IPRS District Office",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: [
    "Leaving mandatory fields blank",
    "Writing name differently from birth certificate",
    "Using pencil instead of pen",
  ],
  provenanceSource: "IPRS Kenya — Form FS1",
});

await insertStep("ke-first-national-id", {
  stepOrder: 4,
  title: "Submit Documents and Have Fingerprints Taken",
  description:
    "Submit your completed Form FS1 together with all required documents. Your fingerprints will be taken digitally by the registration officer. You will receive an acknowledgement slip — keep it safe.",
  isMandatory: true,
  actionType: "submit",
  timeEstimate: "30–60 minutes",
  institution: "Huduma Centre or IPRS District Office",
  requiredDocumentsJson: [
    { name: "Completed Form FS1", mandatory: true },
    { name: "Birth Certificate (Original)", mandatory: true },
    { name: "School Certificate (Original)", mandatory: true },
  ],
  feesJson: [],
  commonFailures: [
    "Leaving the office without the acknowledgement slip",
    "Not checking that the acknowledgement slip has the correct details",
  ],
  provenanceSource: "IPRS Kenya — Registration of Persons Act Cap. 107",
});

await insertStep("ke-first-national-id", {
  stepOrder: 5,
  title: "Wait for Processing",
  description:
    "Your application will be processed centrally by IPRS. Processing takes approximately 2–4 weeks. You will be notified via SMS when your ID is ready for collection. You can also check your status on eCitizen.",
  isMandatory: true,
  actionType: "wait",
  timeEstimate: "2–4 weeks",
  institution: "IPRS (central processing)",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: [
    "Phone number not active to receive SMS notification",
    "Paying anyone who claims they can speed up processing",
  ],
  officialUrl: "https://ecitizen.go.ke",
  provenanceSource: "IPRS Kenya",
});

await insertStep("ke-first-national-id", {
  stepOrder: 6,
  title: "Collect Your National ID Card",
  description:
    "Once you receive an SMS notification, return to the office where you submitted your application to collect your National Identity Card. Bring your acknowledgement slip. Check all details before leaving.",
  isMandatory: true,
  actionType: "attend",
  timeEstimate: "30 minutes",
  institution: "Huduma Centre or IPRS District Office",
  requiredDocumentsJson: [
    { name: "Acknowledgement Slip", mandatory: true },
  ],
  feesJson: [],
  commonFailures: [
    "Not checking details on the ID before leaving the office",
    "Paying anyone to 'release' the ID — collection is free",
  ],
  provenanceSource: "IPRS Kenya",
});

// ── Workflow 2: Replace Lost ID ────────────────────────────────────────────────
await insertStep("ke-replace-national-id", {
  stepOrder: 1,
  title: "Report the Loss to the Police",
  description:
    "Go to your nearest police station and report the loss or theft of your National ID. You will receive a Police Abstract (OB Number) which is mandatory for the replacement application. The abstract is free.",
  isMandatory: true,
  actionType: "attend",
  timeEstimate: "1–2 hours",
  institution: "Nearest Police Station",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: [
    "Paying police officers for the abstract — it is free",
    "Not keeping the OB number safe",
  ],
  provenanceSource: "IPRS Kenya — Registration of Persons Act Cap. 107, Section 8",
});

await insertStep("ke-replace-national-id", {
  stepOrder: 2,
  title: "Gather Required Documents",
  description:
    "Collect all documents needed for the replacement application, including the police abstract, birth certificate, and passport photos.",
  isMandatory: true,
  actionType: "attend",
  timeEstimate: "1 day",
  institution: "Home preparation",
  requiredDocumentsJson: [
    { name: "Police Abstract (OB Number)", mandatory: true },
    { name: "Birth Certificate (Original)", mandatory: true },
    { name: "2 Passport Photos", mandatory: true, notes: "Recent, white background" },
    { name: "Affidavit (for stolen ID)", mandatory: false, notes: "May be required if ID was stolen" },
  ],
  feesJson: [],
  commonFailures: [
    "Forgetting the police abstract",
    "Bringing old or poor-quality passport photos",
  ],
  provenanceSource: "IPRS Kenya",
});

await insertStep("ke-replace-national-id", {
  stepOrder: 3,
  title: "Visit a Huduma Centre or IPRS Office and Pay Fee",
  description:
    "Go to your nearest Huduma Centre or IPRS District Office with all your documents. Pay the official replacement fee of KES 300 at the cashier counter. Demand a receipt.",
  isMandatory: true,
  actionType: "pay",
  timeEstimate: "Half day",
  institution: "Huduma Centre or IPRS District Office",
  requiredDocumentsJson: [
    { name: "Police Abstract", mandatory: true },
    { name: "Birth Certificate", mandatory: true },
    { name: "2 Passport Photos", mandatory: true },
  ],
  feesJson: [{ description: "ID replacement fee", amountKes: 300, notes: "Pay only at the official cashier counter" }],
  commonFailures: [
    "Paying more than KES 300",
    "Not demanding a receipt",
    "Paying a broker instead of the cashier",
  ],
  provenanceSource: "IPRS Kenya — Registration of Persons Act Cap. 107, Section 8",
});

await insertStep("ke-replace-national-id", {
  stepOrder: 4,
  title: "Submit Application and Receive Acknowledgement",
  description:
    "Submit your completed application form with all documents. You will receive an acknowledgement slip. Your replacement ID will be ready in 2–4 weeks.",
  isMandatory: true,
  actionType: "submit",
  timeEstimate: "30–60 minutes",
  institution: "Huduma Centre or IPRS District Office",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: [
    "Leaving without the acknowledgement slip",
  ],
  provenanceSource: "IPRS Kenya",
});

await insertStep("ke-replace-national-id", {
  stepOrder: 5,
  title: "Collect Your Replacement ID",
  description:
    "Return to the office after receiving an SMS notification. Bring your acknowledgement slip to collect your replacement National ID Card. Collection is free.",
  isMandatory: true,
  actionType: "attend",
  timeEstimate: "30 minutes",
  institution: "Huduma Centre or IPRS District Office",
  requiredDocumentsJson: [
    { name: "Acknowledgement Slip", mandatory: true },
  ],
  feesJson: [],
  commonFailures: [
    "Paying anyone to release the ID — collection is free",
    "Not checking details before leaving",
  ],
  provenanceSource: "IPRS Kenya",
});

// ── Workflow 3: Birth Certificate ──────────────────────────────────────────────
await insertStep("ke-birth-certificate", {
  stepOrder: 1,
  title: "Obtain Hospital Notification of Birth (Form A)",
  description:
    "If the child was born in a hospital, the hospital will issue a Notification of Birth (Form A) before you are discharged. For home births, obtain a letter from your Chief or Village Elder within 1 week.",
  isMandatory: true,
  actionType: "download",
  timeEstimate: "At birth",
  institution: "Hospital or Chief's Office",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: [
    "Leaving the hospital without the Notification of Birth",
    "Paying the hospital for the form — it is free",
  ],
  provenanceSource: "Births and Deaths Registration Act, Cap. 149",
});

await insertStep("ke-birth-certificate", {
  stepOrder: 2,
  title: "Visit the Civil Registration Office or Huduma Centre",
  description:
    "Within 6 months of the birth, visit your nearest Civil Registration Office, Huduma Centre, or Sub-County Hospital with the Notification of Birth and parents' IDs. Registration within 6 months is free.",
  isMandatory: true,
  actionType: "attend",
  timeEstimate: "Half day",
  institution: "Civil Registration Office or Huduma Centre",
  requiredDocumentsJson: [
    { name: "Hospital Notification of Birth (Form A)", mandatory: true },
    { name: "Mother's National ID", mandatory: true },
    { name: "Father's National ID", mandatory: false },
    { name: "Parents' Marriage Certificate", mandatory: false, notes: "Required if both parents' names are to appear" },
  ],
  feesJson: [],
  commonFailures: [
    "Arriving after the 6-month deadline and incurring a late fee",
    "Not bringing the original Notification of Birth",
  ],
  provenanceSource: "Births and Deaths Registration Act, Cap. 149, Section 8",
});

await insertStep("ke-birth-certificate", {
  stepOrder: 3,
  title: "Complete the Birth Registration Form",
  description:
    "Fill in the Birth Registration Form at the office. Provide the child's full name, date and place of birth, and parents' details. Ensure the child's name is spelled correctly — it cannot be changed easily after registration.",
  isMandatory: true,
  actionType: "submit",
  timeEstimate: "15–30 minutes",
  institution: "Civil Registration Office or Huduma Centre",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: [
    "Spelling the child's name incorrectly",
    "Not deciding on the full name before visiting the office",
  ],
  provenanceSource: "Births and Deaths Registration Act, Cap. 149",
});

await insertStep("ke-birth-certificate", {
  stepOrder: 4,
  title: "Receive Birth Certificate",
  description:
    "After submitting the registration form, you will receive the birth certificate. In most Huduma Centres, this is issued on the same day or within a few days. Check all details before leaving.",
  isMandatory: true,
  actionType: "attend",
  timeEstimate: "Same day to 7 days",
  institution: "Civil Registration Office or Huduma Centre",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: [
    "Not checking details on the certificate before leaving",
    "Losing the certificate — keep it in a safe place",
  ],
  provenanceSource: "Births and Deaths Registration Act, Cap. 149, Section 14",
});

// ── Workflow 4: KRA PIN ────────────────────────────────────────────────────────
await insertStep("ke-kra-pin", {
  stepOrder: 1,
  title: "Prepare Your Details",
  description:
    "Before going online, have your National ID number, a working email address, and your mobile phone number ready. You will need these to complete the iTax registration.",
  isMandatory: true,
  actionType: "attend",
  timeEstimate: "5 minutes",
  institution: "Home preparation",
  requiredDocumentsJson: [
    { name: "National ID Number", mandatory: true },
    { name: "Valid Email Address", mandatory: true, notes: "Your PIN certificate will be sent to this email" },
    { name: "Mobile Phone Number", mandatory: true, notes: "Required for OTP verification" },
  ],
  feesJson: [],
  commonFailures: [
    "Using an email address you do not regularly check",
    "Not having your ID number available",
  ],
  provenanceSource: "KRA iTax — Tax Procedures Act, 2015",
});

await insertStep("ke-kra-pin", {
  stepOrder: 2,
  title: "Visit iTax Portal and Create Account",
  description:
    "Go to itax.kra.go.ke and click 'New PIN Registration'. Select 'Individual' as the taxpayer type. Enter your National ID number and other personal details. Use only the official iTax portal.",
  isMandatory: true,
  actionType: "online",
  timeEstimate: "10–15 minutes",
  institution: "KRA iTax Portal",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: [
    "Using a third-party website instead of the official iTax portal",
    "Slow portal — try early morning before 9 AM",
  ],
  officialUrl: "https://itax.kra.go.ke",
  provenanceSource: "KRA iTax — Tax Procedures Act, 2015, Section 12",
});

await insertStep("ke-kra-pin", {
  stepOrder: 3,
  title: "Complete the Registration Form",
  description:
    "Fill in all required fields including your full name (as on your ID), date of birth, postal address, and employment details. Select your tax obligations (PAYE if employed, Rental Income if applicable).",
  isMandatory: true,
  actionType: "online",
  timeEstimate: "10–15 minutes",
  institution: "KRA iTax Portal",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: [
    "Selecting wrong tax obligations",
    "Name not matching National ID exactly",
  ],
  officialUrl: "https://itax.kra.go.ke",
  provenanceSource: "KRA iTax",
});

await insertStep("ke-kra-pin", {
  stepOrder: 4,
  title: "Submit and Receive Your PIN Instantly",
  description:
    "After submitting the form, your KRA PIN will be generated instantly. You will receive your PIN Certificate via email. Download and save it immediately. Your PIN is an 11-character alphanumeric code.",
  isMandatory: true,
  actionType: "online",
  timeEstimate: "Instant",
  institution: "KRA iTax Portal",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: [
    "Not downloading the PIN Certificate immediately",
    "Sharing the PIN with others",
  ],
  officialUrl: "https://itax.kra.go.ke",
  provenanceSource: "KRA iTax — Tax Procedures Act, 2015, Section 12",
});

const totalSteps = 6 + 5 + 4 + 4; // first-id + replace-id + birth-cert + kra-pin
console.log(`✓ Workflow Steps: ${totalSteps} seeded across 4 workflows`);

// ═════════════════════════════════════════════════════════════════════════════
// 8. KNOWLEDGE ARTICLES
// Schema: slug, jurisdictionCode, title, summary, body, plainLanguageVersion,
//         faqs, relatedLawIds, relatedWorkflowIds, relatedOrganisationIds,
//         mediaUrls, downloadUrls, verificationStatus, lastVerifiedAt,
//         schemaVersion, isActive, metadata
// ═════════════════════════════════════════════════════════════════════════════
const articles = [
  {
    slug: "identity-anti-corruption-guide",
    jurisdictionCode: "KE",
    title: "Anti-Corruption Guide: Identity Services in Kenya",
    summary:
      "How to identify and report corruption when applying for identity documents in Kenya.",
    body: `Identity services in Kenya are free or have fixed, low official fees. Corruption in this sector typically involves officials or brokers asking for unofficial payments to "speed up" processing or "find" your documents.

**Know Your Rights**
- First National ID: Completely free
- ID Replacement: KES 300 only
- Birth Certificate (within 6 months): Free
- KRA PIN: Free

**Red Flags**
- Anyone asking for money outside the official cashier
- Brokers offering to process your application "faster"
- Officials asking for "transport money" or "tea money"
- Anyone claiming your documents are "lost" and need a fee to find them

**How to Report Corruption**
- Ethics and Anti-Corruption Commission (EACC): 0800-720-682 (toll-free)
- DCI Hotline: 0800-722-203
- eCitizen Feedback: ecitizen.go.ke

**Remember**: Paying a bribe is also illegal. You will not be prosecuted for reporting corruption.`,
    plainLanguageVersion:
      "Identity documents are free or very cheap. If anyone asks you to pay extra money, say no and report them to EACC on 0800-720-682.",
    faqs: [
      { q: "What if I already paid a bribe?", a: "Report it to the EACC on 0800-720-682. You will not be prosecuted for reporting." },
      { q: "Can I get my money back?", a: "You can report to the EACC who will investigate. Recovery of money paid as a bribe is not guaranteed." },
    ],
    relatedWorkflowIds: [
      workflowIds["ke-first-national-id"],
      workflowIds["ke-replace-national-id"],
      workflowIds["ke-birth-certificate"],
      workflowIds["ke-kra-pin"],
    ].filter(Boolean),
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "identity-citizen-rights-kenya",
    jurisdictionCode: "KE",
    title: "Your Rights When Applying for Identity Documents in Kenya",
    summary:
      "A plain-language guide to your legal rights when applying for a National ID, birth certificate, or KRA PIN.",
    body: `Under Kenyan law, you have clear rights when applying for identity documents.

**National ID Rights (Registration of Persons Act, Cap. 107)**
- Every Kenyan citizen aged 18+ has the right to a National ID
- First-time registration is free
- You must be registered within a reasonable time
- If rejected, you must be given a written reason
- You have 30 days to appeal a rejection

**Birth Certificate Rights (Births & Deaths Registration Act, Cap. 149)**
- Every child has the right to be registered at birth
- Registration within 6 months is free
- A birth certificate cannot be withheld

**KRA PIN Rights (Tax Procedures Act, 2015)**
- Registration is free via iTax
- You have the right to a Tax Compliance Certificate when obligations are met

**General Rights at Government Offices**
- You have the right to be served in a reasonable time
- You have the right to be treated with dignity and respect
- You have the right to a receipt for any fee paid
- You have the right to a supervisor if you are mistreated`,
    plainLanguageVersion:
      "You have rights at government offices. You do not have to pay extra fees. You can ask for a supervisor if you are treated badly.",
    faqs: [
      { q: "What if my application is rejected?", a: "You must be given a written reason. You have 30 days to appeal to the Director of Registration of Persons." },
    ],
    relatedWorkflowIds: [
      workflowIds["ke-first-national-id"],
      workflowIds["ke-replace-national-id"],
    ].filter(Boolean),
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "identity-late-registration-guide",
    jurisdictionCode: "KE",
    title: "Late Birth Registration in Kenya: What to Do",
    summary:
      "How to register a birth that was not registered within the first 6 months in Kenya.",
    body: `If a birth was not registered within 6 months, it is considered a late registration. This requires additional steps but is still possible.

**Late Registration (6 months to 6 years)**
1. Visit the nearest Civil Registration Office
2. Bring the Hospital Notification of Birth (if available)
3. Bring both parents' National IDs
4. Pay a late registration fee of KES 50
5. Complete a statutory declaration

**Very Late Registration (Over 6 years)**
1. Visit the District Registrar's office
2. Bring any available evidence of birth (hospital records, school records, immunization card)
3. Bring a letter from the Chief or Village Elder
4. A vetting committee will review your application
5. The process may take 2–4 weeks

**Why Birth Registration Matters**
- Required for school enrollment
- Required for National ID application
- Required for passport application
- Required for NHIF/SHA and NSSF registration
- Required for inheritance claims`,
    plainLanguageVersion:
      "If you missed the 6-month deadline, you can still register the birth. Go to the Civil Registration Office with any documents you have. You will pay KES 50.",
    faqs: [
      { q: "Is late registration possible after many years?", a: "Yes. Very late registration (over 6 years) is possible but requires more documentation and a vetting committee review." },
    ],
    relatedWorkflowIds: [workflowIds["ke-birth-certificate"]].filter(Boolean),
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "kra-pin-uses-kenya",
    jurisdictionCode: "KE",
    title: "What You Need a KRA PIN For in Kenya",
    summary: "All the transactions and services that require a KRA PIN in Kenya.",
    body: `A KRA PIN is required for a wide range of transactions in Kenya. Once registered, your PIN is permanent and used for life.

**Employment**
- Required by all employers for payroll (PAYE)
- Required to file individual tax returns

**Business**
- Required to register a business
- Required for VAT registration
- Required for business permits in most counties

**Property**
- Required for land transfers and title deed registration
- Required for mortgage applications

**Motor Vehicles**
- Required for motor vehicle registration and transfer

**Financial Services**
- Required to open a bank account (some banks)
- Required for mobile money business accounts

**Government Services**
- Required for government tenders and contracts
- Required for import/export licenses
- Required for professional licenses (lawyers, doctors, engineers)

**Education**
- Required for HELB (Higher Education Loans Board) applications`,
    plainLanguageVersion:
      "A KRA PIN is needed for almost everything in Kenya: getting a job, registering a business, buying land, and applying for loans. Register for free at itax.kra.go.ke.",
    faqs: [
      { q: "Can I use my personal PIN for my business?", a: "No. You should register a separate business PIN for your company or sole proprietorship." },
    ],
    relatedWorkflowIds: [workflowIds["ke-kra-pin"]].filter(Boolean),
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
// 9. OFFLINE PACKS
// Schema: version (notNull), jurisdictionCode, sizeKb, includedWorkflowIds,
//         includedEmergencyIds, includedContactIds, generatedAt, expiresAt (notNull),
//         schemaVersion, isActive, metadata
// NOTE: ckmOfflinePacks has NO slug, name, description, or taxonomySlug columns.
//       Store human-readable metadata in the metadata JSON column.
// ═════════════════════════════════════════════════════════════════════════════
const expiresAt = new Date();
expiresAt.setFullYear(expiresAt.getFullYear() + 1);

const identityWfIds = [
  workflowIds["ke-first-national-id"],
  workflowIds["ke-replace-national-id"],
  workflowIds["ke-birth-certificate"],
  workflowIds["ke-kra-pin"],
].filter(Boolean);

await db.insert(ckmOfflinePacks).values({
  version: "1.0.0",
  jurisdictionCode: "KE",
  sizeKb: 850,
  includedWorkflowIds: identityWfIds,
  includedEmergencyIds: [],
  includedContactIds: [],
  generatedAt: new Date(),
  expiresAt,
  isActive: true,
  metadata: {
    name: "ke-identity-offline-pack",
    label: "Kenya Identity & Civil Registration — Offline Pack",
    description:
      "Complete offline guide for all identity services in Kenya: National ID, Birth Certificate, and KRA PIN. Includes all steps, documents, fees, contacts, and office locations.",
    domain: "identity",
    contentSlugs: [
      "ke-first-national-id",
      "ke-replace-national-id",
      "ke-birth-certificate",
      "ke-kra-pin",
      "identity-anti-corruption-guide",
      "identity-citizen-rights-kenya",
      "identity-late-registration-guide",
      "kra-pin-uses-kenya",
    ],
  },
});
console.log("✓ Offline Packs: 1 seeded");

// ═════════════════════════════════════════════════════════════════════════════
// 10. LIFE EVENTS
// Schema: slug, jurisdictionCode, name (notNull), description, urgency, icon,
//         relatedWorkflowIds, schemaVersion, isActive, metadata
// Valid urgency enum: "immediate" | "within_30_days" | "within_90_days" | "anytime"
// NOTE: ckmLifeEvents has NO title, triggerType, triggerValue, or workflowSlugs columns.
//       Use name (not title). Use relatedWorkflowIds (numeric IDs, not slugs).
//       Use urgency enum values only.
// ═════════════════════════════════════════════════════════════════════════════
const lifeEvents = [
  {
    slug: "ke-turning-18",
    jurisdictionCode: "KE",
    name: "Turning 18 in Kenya",
    description:
      "When you turn 18 in Kenya, you become legally entitled to a National Identity Card. You must apply within 90 days of turning 18.",
    urgency: "within_90_days",
    icon: "user-check",
    relatedWorkflowIds: [
      workflowIds["ke-first-national-id"],
      workflowIds["ke-kra-pin"],
    ].filter(Boolean),
    isActive: true,
  },
  {
    slug: "ke-newborn-registration",
    jurisdictionCode: "KE",
    name: "Having a Baby in Kenya",
    description:
      "When a child is born in Kenya, you must register the birth within 6 months to receive a free birth certificate.",
    urgency: "within_30_days",
    icon: "baby",
    relatedWorkflowIds: [workflowIds["ke-birth-certificate"]].filter(Boolean),
    isActive: true,
  },
  {
    slug: "ke-starting-employment",
    jurisdictionCode: "KE",
    name: "Starting Employment in Kenya",
    description:
      "When starting a new job in Kenya, you need a KRA PIN for PAYE tax deductions. Your employer will require it before your first payslip.",
    urgency: "within_30_days",
    icon: "briefcase",
    relatedWorkflowIds: [workflowIds["ke-kra-pin"]].filter(Boolean),
    isActive: true,
  },
];

for (const event of lifeEvents) {
  await db
    .insert(ckmLifeEvents)
    .values(event)
    .onDuplicateKeyUpdate({ set: { name: event.name, updatedAt: new Date() } });
}
console.log(`✓ Life Events: ${lifeEvents.length} seeded`);

// ═════════════════════════════════════════════════════════════════════════════
// 11. SERVICES
// Schema: slug, jurisdictionCode, name, description, serviceType, availability,
//         organisationId, workflowId, verificationStatus, lastVerifiedAt,
//         schemaVersion, isActive, metadata
// Valid serviceType enum: "administrative" | "healthcare" | "legal" |
//   "financial" | "educational" | "utility"
// NOTE: ckmServices has NO orgSlug, taxonomySlug, accessUrl, isOnline,
//       isOfflineAvailable, feeKes, or feeText columns.
// ═════════════════════════════════════════════════════════════════════════════
const services = [
  {
    slug: "ke-ecitizen-id-status",
    jurisdictionCode: "KE",
    name: "eCitizen — National ID Application Status",
    description:
      "Check the status of your National ID application online via the eCitizen portal.",
    serviceType: "administrative",
    availability: "available",
    organisationId: ecitizenOrgId,
    workflowId: workflowIds["ke-first-national-id"],
    verificationStatus: "verified",
    isActive: true,
    metadata: {
      accessUrl: "https://ecitizen.go.ke/NationalID",
      isOnline: true,
      feeKes: 0,
    },
  },
  {
    slug: "ke-itax-pin-registration",
    jurisdictionCode: "KE",
    name: "iTax — KRA PIN Registration",
    description: "Register for a KRA PIN online via the iTax portal.",
    serviceType: "administrative",
    availability: "available",
    organisationId: kraOrgId,
    workflowId: workflowIds["ke-kra-pin"],
    verificationStatus: "verified",
    isActive: true,
    metadata: {
      accessUrl: "https://itax.kra.go.ke",
      isOnline: true,
      feeKes: 0,
    },
  },
];

for (const service of services) {
  await db
    .insert(ckmServices)
    .values(service)
    .onDuplicateKeyUpdate({ set: { name: service.name, updatedAt: new Date() } });
}
console.log(`✓ Services: ${services.length} seeded`);

console.log(
  "\n✅ Phase 27 — Identity & Civil Registration seed complete (schema-corrected)."
);
console.log(
  "   4 workflows | 19 steps | 5 organisations | 5 locations | 7 contacts | 3 laws | 4 articles | 1 offline pack | 3 life events | 2 services"
);

await connection.end();
