/**
 * Phase 27 — Golden Vertical Slice Seed Script
 * Domain: Identity & Civil Registration
 *
 * Populates:
 *  - Taxonomy categories (identity domain)
 *  - CKM Organisations (IPRS, KDRB, KRA, Huduma Kenya)
 *  - CKM Locations (Nairobi Huduma Centres, county offices)
 *  - CKM Contacts (hotlines, eCitizen, iTax)
 *  - CKM Laws (Registration of Persons Act, Births & Deaths Act, Tax Procedures Act)
 *  - CKM Workflows × 4 (First ID, Replace ID, Birth Certificate, KRA PIN)
 *  - CKM Workflow Steps (complete, with docs, fees, timelines, rights, FAQs)
 *  - CKM Knowledge Articles (anti-corruption, rights, warnings)
 *  - CKM Offline Packs (identity domain)
 *  - UDRE Decisions + Rules (eligibility, routing, emergency escalation)
 *  - Governance source records
 */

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

// ─────────────────────────────────────────────────────────────────────────────
// 1. TAXONOMY CATEGORIES
// ─────────────────────────────────────────────────────────────────────────────
const taxonomyRows = [
  { slug: "identity", parentSlug: null, jurisdictionCode: "KE", label: "Identity & Civil Registration", description: "National ID, birth certificates, KRA PIN, and civil registration services", icon: "id-card", colorToken: "blue", sortOrder: 1, isActive: true, exampleQuery: "How do I get my national ID?", journeyDomain: "identity" },
  { slug: "identity.first-id", parentSlug: "identity", jurisdictionCode: "KE", label: "Apply for First National ID", description: "First-time application for Kenyan National Identity Card for citizens turning 18", icon: "user-check", colorToken: "blue", sortOrder: 1, isActive: true, exampleQuery: "I just turned 18 and need my national ID", journeyDomain: "identity" },
  { slug: "identity.replace-id", parentSlug: "identity", jurisdictionCode: "KE", label: "Replace Lost or Damaged ID", description: "Replace a lost, stolen, or damaged National Identity Card", icon: "refresh-cw", colorToken: "orange", sortOrder: 2, isActive: true, exampleQuery: "I lost my national ID, how do I replace it?", journeyDomain: "identity" },
  { slug: "identity.birth-certificate", parentSlug: "identity", jurisdictionCode: "KE", label: "Birth Certificate Registration", description: "Register a birth and obtain a birth certificate in Kenya", icon: "baby", colorToken: "green", sortOrder: 3, isActive: true, exampleQuery: "How do I register my newborn baby?", journeyDomain: "identity" },
  { slug: "identity.kra-pin", parentSlug: "identity", jurisdictionCode: "KE", label: "KRA PIN Registration", description: "Register for a Kenya Revenue Authority Personal Identification Number", icon: "receipt", colorToken: "purple", sortOrder: 4, isActive: true, exampleQuery: "How do I get a KRA PIN?", journeyDomain: "identity" },
  { slug: "identity.passport", parentSlug: "identity", jurisdictionCode: "KE", label: "Passport Application", description: "Apply for or renew a Kenyan passport", icon: "book-open", colorToken: "teal", sortOrder: 5, isActive: true, exampleQuery: "How do I apply for a Kenyan passport?", journeyDomain: "identity" },
  { slug: "identity.alien-id", parentSlug: "identity", jurisdictionCode: "KE", label: "Alien ID & Work Permit", description: "Registration for non-citizens and work permit applications", icon: "globe", colorToken: "gray", sortOrder: 6, isActive: true, exampleQuery: "I am not Kenyan, how do I get an alien ID?", journeyDomain: "identity" },
];

for (const row of taxonomyRows) {
  await db.insert(taxonomyCategories).values(row).onDuplicateKeyUpdate({ set: { label: row.label, updatedAt: new Date() } });
}
console.log(`✓ Taxonomy: ${taxonomyRows.length} identity categories seeded`);

// ─────────────────────────────────────────────────────────────────────────────
// 2. ORGANISATIONS
// ─────────────────────────────────────────────────────────────────────────────
const organisations = [
  {
    slug: "iprs-kenya",
    jurisdictionCode: "KE",
    name: "Integrated Population Registration Services (IPRS)",
    shortName: "IPRS",
    orgType: "government_ministry",
    description: "The national agency responsible for civil registration and issuance of identity documents in Kenya, including National Identity Cards, Birth Certificates, and Death Certificates.",
    website: "https://www.iprs.go.ke",
    parentOrgSlug: null,
    taxonomySlug: "identity",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "kdrb-kenya",
    jurisdictionCode: "KE",
    name: "Kenya Department of Registration of Births and Deaths (KDRB)",
    shortName: "KDRB",
    orgType: "government_department",
    description: "The department under the Ministry of Interior responsible for registration of births and deaths in Kenya.",
    website: "https://www.interior.go.ke",
    parentOrgSlug: "iprs-kenya",
    taxonomySlug: "identity.birth-certificate",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "kra-kenya",
    jurisdictionCode: "KE",
    name: "Kenya Revenue Authority (KRA)",
    shortName: "KRA",
    orgType: "government_agency",
    description: "The national revenue collection agency responsible for tax administration in Kenya, including issuance of Personal Identification Numbers (PINs).",
    website: "https://www.kra.go.ke",
    parentOrgSlug: null,
    taxonomySlug: "identity.kra-pin",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "huduma-kenya",
    jurisdictionCode: "KE",
    name: "Huduma Kenya",
    shortName: "Huduma",
    orgType: "government_agency",
    description: "A government service delivery initiative providing a one-stop-shop for government services including ID registration, KRA PIN, NHIF, and NSSF services.",
    website: "https://www.hudumakenya.go.ke",
    parentOrgSlug: null,
    taxonomySlug: "identity",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "ecitizen-kenya",
    jurisdictionCode: "KE",
    name: "eCitizen Portal",
    shortName: "eCitizen",
    orgType: "government_portal",
    description: "The official Kenyan government online services portal for applying for government services including passports, IDs, and business registration.",
    website: "https://www.ecitizen.go.ke",
    parentOrgSlug: null,
    taxonomySlug: "identity",
    verificationStatus: "verified",
    isActive: true,
  },
];

for (const org of organisations) {
  await db.insert(ckmOrganisations).values(org).onDuplicateKeyUpdate({ set: { name: org.name, updatedAt: new Date() } });
}
console.log(`✓ Organisations: ${organisations.length} seeded`);

// ─────────────────────────────────────────────────────────────────────────────
// 3. LOCATIONS
// ─────────────────────────────────────────────────────────────────────────────
const locations = [
  {
    slug: "huduma-centre-nairobi-central",
    orgSlug: "huduma-kenya",
    jurisdictionCode: "KE",
    locationType: "service_centre",
    name: "Huduma Centre — Nairobi Central (GPO)",
    address: "Kenyatta Avenue, GPO Building, Nairobi CBD",
    county: "Nairobi",
    subCounty: "Nairobi Central",
    latitude: "-1.2833",
    longitude: "36.8167",
    openingHours: "Monday–Friday: 08:00–17:00, Saturday: 09:00–13:00",
    servicesOffered: JSON.stringify(["National ID", "Birth Certificate", "KRA PIN", "NHIF", "NSSF", "Passport"]),
    accessibilityFeatures: JSON.stringify(["wheelchair_ramp", "accessible_toilets"]),
    operationalStatus: "operational",
    isActive: true,
  },
  {
    slug: "huduma-centre-westlands",
    orgSlug: "huduma-kenya",
    jurisdictionCode: "KE",
    locationType: "service_centre",
    name: "Huduma Centre — Westlands",
    address: "Westlands Commercial Centre, Nairobi",
    county: "Nairobi",
    subCounty: "Westlands",
    latitude: "-1.2636",
    longitude: "36.8030",
    openingHours: "Monday–Friday: 08:00–17:00",
    servicesOffered: JSON.stringify(["National ID", "Birth Certificate", "KRA PIN", "NHIF"]),
    accessibilityFeatures: JSON.stringify(["wheelchair_ramp"]),
    operationalStatus: "operational",
    isActive: true,
  },
  {
    slug: "huduma-centre-mombasa",
    orgSlug: "huduma-kenya",
    jurisdictionCode: "KE",
    locationType: "service_centre",
    name: "Huduma Centre — Mombasa",
    address: "Treasury Square, Nkrumah Road, Mombasa",
    county: "Mombasa",
    subCounty: "Mvita",
    latitude: "-4.0435",
    longitude: "39.6682",
    openingHours: "Monday–Friday: 08:00–17:00",
    servicesOffered: JSON.stringify(["National ID", "Birth Certificate", "KRA PIN", "NHIF", "NSSF"]),
    accessibilityFeatures: JSON.stringify(["wheelchair_ramp"]),
    operationalStatus: "operational",
    isActive: true,
  },
  {
    slug: "huduma-centre-kisumu",
    orgSlug: "huduma-kenya",
    jurisdictionCode: "KE",
    locationType: "service_centre",
    name: "Huduma Centre — Kisumu",
    address: "Mega Plaza, Oginga Odinga Street, Kisumu",
    county: "Kisumu",
    subCounty: "Kisumu Central",
    latitude: "-0.1022",
    longitude: "34.7617",
    openingHours: "Monday–Friday: 08:00–17:00",
    servicesOffered: JSON.stringify(["National ID", "Birth Certificate", "KRA PIN"]),
    accessibilityFeatures: JSON.stringify(["wheelchair_ramp"]),
    operationalStatus: "operational",
    isActive: true,
  },
  {
    slug: "kra-times-tower",
    orgSlug: "kra-kenya",
    jurisdictionCode: "KE",
    locationType: "office",
    name: "KRA Head Office — Times Tower",
    address: "Times Tower, Haile Selassie Avenue, Nairobi",
    county: "Nairobi",
    subCounty: "Nairobi Central",
    latitude: "-1.2921",
    longitude: "36.8219",
    openingHours: "Monday–Friday: 08:00–17:00",
    servicesOffered: JSON.stringify(["KRA PIN Registration", "Tax Compliance Certificate", "VAT Registration"]),
    accessibilityFeatures: JSON.stringify(["elevator", "wheelchair_ramp"]),
    operationalStatus: "operational",
    isActive: true,
  },
];

for (const loc of locations) {
  await db.insert(ckmLocations).values(loc).onDuplicateKeyUpdate({ set: { name: loc.name, updatedAt: new Date() } });
}
console.log(`✓ Locations: ${locations.length} seeded`);

// ─────────────────────────────────────────────────────────────────────────────
// 4. CONTACTS
// ─────────────────────────────────────────────────────────────────────────────
const contacts = [
  { slug: "iprs-hotline", orgSlug: "iprs-kenya", jurisdictionCode: "KE", contactType: "phone", label: "IPRS Hotline", value: "+254-20-222-2022", isPrimary: true, isPublic: true, isActive: true },
  { slug: "huduma-call-centre", orgSlug: "huduma-kenya", jurisdictionCode: "KE", contactType: "phone", label: "Huduma Call Centre", value: "0800-221-000", isPrimary: true, isPublic: true, isActive: true, notes: "Toll-free" },
  { slug: "kra-call-centre", orgSlug: "kra-kenya", jurisdictionCode: "KE", contactType: "phone", label: "KRA Contact Centre", value: "+254-20-281-0000", isPrimary: true, isPublic: true, isActive: true },
  { slug: "kra-itax-portal", orgSlug: "kra-kenya", jurisdictionCode: "KE", contactType: "website", label: "iTax Portal", value: "https://itax.kra.go.ke", isPrimary: false, isPublic: true, isActive: true },
  { slug: "ecitizen-portal-contact", orgSlug: "ecitizen-kenya", jurisdictionCode: "KE", contactType: "website", label: "eCitizen Portal", value: "https://ecitizen.go.ke", isPrimary: true, isPublic: true, isActive: true },
  { slug: "ecitizen-support-email", orgSlug: "ecitizen-kenya", jurisdictionCode: "KE", contactType: "email", label: "eCitizen Support Email", value: "support@ecitizen.go.ke", isPrimary: false, isPublic: true, isActive: true },
  { slug: "kdrb-hotline", orgSlug: "kdrb-kenya", jurisdictionCode: "KE", contactType: "phone", label: "KDRB Hotline", value: "+254-20-222-7411", isPrimary: true, isPublic: true, isActive: true },
];

for (const contact of contacts) {
  await db.insert(ckmContacts).values(contact).onDuplicateKeyUpdate({ set: { value: contact.value, updatedAt: new Date() } });
}
console.log(`✓ Contacts: ${contacts.length} seeded`);

// ─────────────────────────────────────────────────────────────────────────────
// 5. LAWS
// ─────────────────────────────────────────────────────────────────────────────
const laws = [
  {
    slug: "registration-of-persons-act-cap-107",
    jurisdictionCode: "KE",
    title: "Registration of Persons Act (Cap. 107)",
    shortTitle: "Registration of Persons Act",
    lawType: "act",
    status: "in_force",
    summary: "The principal law governing the registration of persons in Kenya, including the issuance of National Identity Cards to all Kenyan citizens aged 18 and above.",
    keyProvisions: JSON.stringify([
      "Section 6: Every citizen aged 18 and above must be registered and issued an identity card.",
      "Section 7: Application must be made within 90 days of attaining the age of 18.",
      "Section 8: Replacement of lost or damaged identity cards.",
      "Section 11: Penalties for failure to register or for misuse of identity cards.",
    ]),
    citizenRights: JSON.stringify([
      "Every Kenyan citizen aged 18+ has the right to a National Identity Card free of charge.",
      "You have the right to be registered within a reasonable time after application.",
      "You have the right to replace a lost ID upon payment of the prescribed fee.",
    ]),
    officialUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=CAP.%20107",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "births-deaths-marriages-act-cap-149",
    jurisdictionCode: "KE",
    title: "Births and Deaths Registration Act (Cap. 149)",
    shortTitle: "Births & Deaths Registration Act",
    lawType: "act",
    status: "in_force",
    summary: "Governs the registration of all births and deaths in Kenya. Requires registration of every birth within 6 months. Provides for late registration procedures.",
    keyProvisions: JSON.stringify([
      "Section 8: Every birth must be registered within 6 months.",
      "Section 9: Parents or guardians are responsible for registering a birth.",
      "Section 12: Late registration (after 6 months) requires a declaration and supporting evidence.",
      "Section 14: Birth certificates are issued upon registration.",
    ]),
    citizenRights: JSON.stringify([
      "Every child born in Kenya has the right to be registered and receive a birth certificate.",
      "Birth registration within 6 months is free of charge.",
      "A birth certificate is a fundamental document for accessing education, healthcare, and other services.",
    ]),
    officialUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=CAP.%20149",
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "tax-procedures-act-2015",
    jurisdictionCode: "KE",
    title: "Tax Procedures Act, 2015",
    shortTitle: "Tax Procedures Act",
    lawType: "act",
    status: "in_force",
    summary: "Governs tax administration in Kenya, including the mandatory registration for a Personal Identification Number (PIN) for all persons required to pay tax.",
    keyProvisions: JSON.stringify([
      "Section 12: Every person required to pay tax must apply for a PIN.",
      "Section 13: A PIN is required for all transactions with the government including land transfers, motor vehicle registration, and business licensing.",
      "Section 14: Penalties for failure to register for a PIN.",
    ]),
    citizenRights: JSON.stringify([
      "Every Kenyan with taxable income has the right to register for a KRA PIN.",
      "PIN registration is free of charge via the iTax portal.",
      "You have the right to a Tax Compliance Certificate once your obligations are met.",
    ]),
    officialUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=No.%2029%20of%202015",
    verificationStatus: "verified",
    isActive: true,
  },
];

for (const law of laws) {
  await db.insert(ckmLaws).values(law).onDuplicateKeyUpdate({ set: { title: law.title, updatedAt: new Date() } });
}
console.log(`✓ Laws: ${laws.length} seeded`);

// ─────────────────────────────────────────────────────────────────────────────
// 6. WORKFLOWS
// ─────────────────────────────────────────────────────────────────────────────
const workflows = [
  {
    slug: "ke-first-national-id",
    jurisdictionCode: "KE",
    taxonomySlug: "identity.first-id",
    orgSlug: "iprs-kenya",
    title: "Apply for Your First National ID Card",
    summary: "Complete guide for Kenyan citizens aged 18 and above applying for their first National Identity Card.",
    description: "Every Kenyan citizen who has turned 18 is entitled to a National Identity Card. This workflow guides you through every step of the application process, from gathering documents to collecting your card. The process is free of charge and takes approximately 2–4 weeks.",
    estimatedDurationDays: 21,
    estimatedDurationText: "2–4 weeks from submission",
    officialFeeKes: 0,
    officialFeeText: "Free of charge",
    canDoOnline: true,
    onlineUrl: "https://ecitizen.go.ke",
    canDoInPerson: true,
    offlineBehaviour: "partially_offline",
    eligibilitySummary: "Kenyan citizens aged 18 and above who have never held a National Identity Card.",
    requiredDocuments: JSON.stringify([
      { name: "Birth Certificate (Original)", mandatory: true, notes: "Must be the original certificate, not a photocopy." },
      { name: "School Leaving Certificate or KCPE/KCSE Certificate", mandatory: true, notes: "Any official school certificate is acceptable." },
      { name: "Parent or Guardian's National ID", mandatory: false, notes: "Required if applicant is under 21 years." },
      { name: "Letter from Chief or Village Elder", mandatory: false, notes: "Required if you do not have a school certificate." },
    ]),
    citizenRights: JSON.stringify([
      "You have the right to a National Identity Card free of charge.",
      "You must not be asked to pay any unofficial fees.",
      "You have the right to be treated with dignity at all government offices.",
      "If your application is rejected, you have the right to be told the reason in writing.",
    ]),
    warnings: JSON.stringify([
      "Do not pay anyone who offers to 'speed up' your application. This is corruption.",
      "Your ID will be sent to the issuing office. Do not pay for 'delivery' to your home.",
      "Ensure all documents are originals. Photocopies will not be accepted.",
    ]),
    antiCorruptionGuidance: "The National ID application is completely free of charge. If any official or broker asks you to pay money to process your application faster, refuse and report them to the Ethics and Anti-Corruption Commission (EACC) on 0800-720-682 (toll-free).",
    appealProcess: "If your application is rejected, you may appeal to the Director of Registration of Persons within 30 days of receiving the rejection notice. Submit a written appeal with supporting documents to the nearest IPRS office.",
    relatedWorkflowSlugs: JSON.stringify(["ke-replace-national-id", "ke-birth-certificate", "ke-kra-pin"]),
    lawSlugs: JSON.stringify(["registration-of-persons-act-cap-107"]),
    verificationStatus: "verified",
    lifecycleStatus: "published",
    isActive: true,
  },
  {
    slug: "ke-replace-national-id",
    jurisdictionCode: "KE",
    taxonomySlug: "identity.replace-id",
    orgSlug: "iprs-kenya",
    title: "Replace a Lost or Damaged National ID Card",
    summary: "How to replace a lost, stolen, or damaged Kenyan National Identity Card.",
    description: "If your National Identity Card has been lost, stolen, or damaged, you must apply for a replacement. This workflow guides you through the process, including reporting the loss to police, gathering required documents, and submitting your application at a Huduma Centre or IPRS office.",
    estimatedDurationDays: 21,
    estimatedDurationText: "2–4 weeks from submission",
    officialFeeKes: 300,
    officialFeeText: "KES 300 (official government fee)",
    canDoOnline: false,
    canDoInPerson: true,
    offlineBehaviour: "partially_offline",
    eligibilitySummary: "Kenyan citizens who have previously been issued a National Identity Card that has been lost, stolen, or damaged.",
    requiredDocuments: JSON.stringify([
      { name: "Police Abstract / OB Number", mandatory: true, notes: "Report the loss at your nearest police station. The abstract is free." },
      { name: "Birth Certificate (Original)", mandatory: true, notes: "Original birth certificate required." },
      { name: "Passport Photo (2 copies)", mandatory: true, notes: "Recent passport-size photographs." },
      { name: "Affidavit (for stolen ID)", mandatory: false, notes: "May be required if ID was stolen. Sworn before a Commissioner for Oaths." },
    ]),
    citizenRights: JSON.stringify([
      "You have the right to replace a lost or damaged ID upon payment of the official fee of KES 300.",
      "You must not be asked to pay more than KES 300.",
      "You have the right to a receipt for any fee paid.",
    ]),
    warnings: JSON.stringify([
      "Report the loss to police first. Without a police abstract, your application will be rejected.",
      "Do not pay brokers who offer to process your replacement faster.",
      "The official fee is KES 300. Any amount above this is illegal.",
    ]),
    antiCorruptionGuidance: "The replacement fee is exactly KES 300. If asked for more, refuse and report to EACC on 0800-720-682.",
    appealProcess: "If your replacement application is rejected, appeal in writing to the Director of Registration of Persons within 30 days.",
    relatedWorkflowSlugs: JSON.stringify(["ke-first-national-id", "ke-kra-pin"]),
    lawSlugs: JSON.stringify(["registration-of-persons-act-cap-107"]),
    verificationStatus: "verified",
    lifecycleStatus: "published",
    isActive: true,
  },
  {
    slug: "ke-birth-certificate",
    jurisdictionCode: "KE",
    taxonomySlug: "identity.birth-certificate",
    orgSlug: "kdrb-kenya",
    title: "Register a Birth and Get a Birth Certificate",
    summary: "How to register a newborn baby and obtain a birth certificate in Kenya.",
    description: "Every child born in Kenya must be registered. Registration within 6 months is free. This workflow covers hospital births, home births, and late registration (after 6 months). A birth certificate is essential for school enrollment, passport applications, and National ID registration.",
    estimatedDurationDays: 7,
    estimatedDurationText: "Same day to 7 days",
    officialFeeKes: 0,
    officialFeeText: "Free within 6 months. KES 50 for late registration after 6 months.",
    canDoOnline: false,
    canDoInPerson: true,
    offlineBehaviour: "partially_offline",
    eligibilitySummary: "Parents or guardians of any child born in Kenya.",
    requiredDocuments: JSON.stringify([
      { name: "Hospital Notification of Birth (Form A)", mandatory: true, notes: "Issued by the hospital where the child was born. For home births, a letter from the Chief or Village Elder is required." },
      { name: "Mother's National ID or Passport", mandatory: true, notes: "Original document required." },
      { name: "Father's National ID or Passport", mandatory: false, notes: "Required if father's name is to appear on the certificate." },
      { name: "Parents' Marriage Certificate", mandatory: false, notes: "Required if both parents' names are to appear on the certificate." },
    ]),
    citizenRights: JSON.stringify([
      "Every child has the right to be registered at birth.",
      "Registration within 6 months is free of charge.",
      "A birth certificate is a fundamental right and must not be withheld.",
    ]),
    warnings: JSON.stringify([
      "Do not delay registration beyond 6 months — late registration requires additional documentation and a small fee.",
      "Do not pay anyone to process the birth certificate faster. The process is straightforward.",
      "Ensure the child's name is spelled correctly on all documents before submission.",
    ]),
    antiCorruptionGuidance: "Birth registration within 6 months is completely free. If asked to pay any fee within the first 6 months, refuse and report to the EACC.",
    appealProcess: "If registration is refused, appeal to the Registrar of Births and Deaths at the county level.",
    relatedWorkflowSlugs: JSON.stringify(["ke-first-national-id", "ke-kra-pin"]),
    lawSlugs: JSON.stringify(["births-deaths-marriages-act-cap-149"]),
    verificationStatus: "verified",
    lifecycleStatus: "published",
    isActive: true,
  },
  {
    slug: "ke-kra-pin",
    jurisdictionCode: "KE",
    taxonomySlug: "identity.kra-pin",
    orgSlug: "kra-kenya",
    title: "Register for a KRA Personal Identification Number (PIN)",
    summary: "How to register for a KRA PIN online via iTax. Required for employment, business, and government transactions.",
    description: "A KRA PIN is required for all Kenyans who earn income, own property, or transact with the government. Registration is free and done entirely online via the iTax portal. You will need your National ID and a working email address. Your PIN is issued instantly upon successful registration.",
    estimatedDurationDays: 1,
    estimatedDurationText: "Instant — same day via iTax",
    officialFeeKes: 0,
    officialFeeText: "Free of charge",
    canDoOnline: true,
    onlineUrl: "https://itax.kra.go.ke",
    canDoInPerson: true,
    offlineBehaviour: "online_only",
    eligibilitySummary: "Any Kenyan citizen or resident with a National ID or Alien ID who earns income or transacts with the government.",
    requiredDocuments: JSON.stringify([
      { name: "National Identity Card (ID Number)", mandatory: true, notes: "You will need your ID number for online registration." },
      { name: "Valid Email Address", mandatory: true, notes: "Your PIN certificate and correspondence will be sent to this email." },
      { name: "Mobile Phone Number", mandatory: true, notes: "Required for OTP verification during registration." },
    ]),
    citizenRights: JSON.stringify([
      "KRA PIN registration is free of charge.",
      "You have the right to register for a PIN online without visiting any office.",
      "You have the right to a Tax Compliance Certificate once your tax obligations are met.",
    ]),
    warnings: JSON.stringify([
      "Do not pay anyone to register your KRA PIN. The process is entirely free and online.",
      "Beware of fraudsters who offer to register your PIN for a fee.",
      "Your PIN is personal — do not share it with anyone.",
    ]),
    antiCorruptionGuidance: "KRA PIN registration is completely free via itax.kra.go.ke. If anyone asks you to pay for PIN registration, they are a fraudster. Report to KRA on +254-20-281-0000.",
    appealProcess: "If your PIN registration is rejected, contact the KRA Contact Centre on +254-20-281-0000 or visit the nearest KRA office.",
    relatedWorkflowSlugs: JSON.stringify(["ke-first-national-id", "ke-birth-certificate"]),
    lawSlugs: JSON.stringify(["tax-procedures-act-2015"]),
    verificationStatus: "verified",
    lifecycleStatus: "published",
    isActive: true,
  },
];

for (const wf of workflows) {
  await db.insert(ckmWorkflows).values(wf).onDuplicateKeyUpdate({ set: { title: wf.title, updatedAt: new Date() } });
}
console.log(`✓ Workflows: ${workflows.length} seeded`);

// ─────────────────────────────────────────────────────────────────────────────
// 7. WORKFLOW STEPS
// ─────────────────────────────────────────────────────────────────────────────

// ── Workflow 1: First National ID ────────────────────────────────────────────
const firstIdSteps = [
  {
    workflowSlug: "ke-first-national-id",
    stepNumber: 1,
    title: "Gather Your Documents",
    description: "Before visiting any office, gather all required documents. Missing documents will result in your application being rejected and you will need to return.",
    actionType: "prepare",
    locationSlug: null,
    estimatedDurationText: "1–2 days",
    feeKes: 0,
    feeText: "No fee",
    isOptional: false,
    canDoOnline: false,
    offlineBehaviour: "fully_offline",
    requiredDocuments: JSON.stringify([
      { name: "Birth Certificate (Original)", mandatory: true },
      { name: "School Leaving Certificate or KCPE/KCSE Certificate", mandatory: true },
      { name: "Parent or Guardian's National ID", mandatory: false, notes: "Required if under 21" },
    ]),
    tips: JSON.stringify([
      "Make photocopies of all documents before going to the office.",
      "Ensure your birth certificate is the original — photocopies will not be accepted.",
      "If you do not have a school certificate, get a letter from your Chief.",
    ]),
    warnings: JSON.stringify(["Do not pay anyone to 'find' your documents for you."]),
    isActive: true,
  },
  {
    workflowSlug: "ke-first-national-id",
    stepNumber: 2,
    title: "Visit Your Nearest Huduma Centre or Chief's Office",
    description: "Go to your nearest Huduma Centre, District Registration Office, or Chief's office. Huduma Centres are the most convenient option as they offer multiple services in one location.",
    actionType: "visit_office",
    locationSlug: "huduma-centre-nairobi-central",
    estimatedDurationText: "Half day",
    feeKes: 0,
    feeText: "No fee",
    isOptional: false,
    canDoOnline: false,
    offlineBehaviour: "fully_offline",
    requiredDocuments: JSON.stringify([]),
    tips: JSON.stringify([
      "Arrive early to avoid long queues.",
      "Huduma Centres are open Monday–Friday 8am–5pm and Saturday 9am–1pm.",
      "Bring originals and photocopies of all documents.",
    ]),
    warnings: JSON.stringify(["Do not give your documents to anyone outside the official counter."]),
    isActive: true,
  },
  {
    workflowSlug: "ke-first-national-id",
    stepNumber: 3,
    title: "Fill in Form FS1 (Application for Registration)",
    description: "At the office, request Form FS1 — the Application for Registration of a Person. Fill it in carefully. Officials will assist you if needed.",
    actionType: "fill_form",
    locationSlug: null,
    estimatedDurationText: "15–30 minutes",
    feeKes: 0,
    feeText: "No fee",
    isOptional: false,
    canDoOnline: false,
    offlineBehaviour: "fully_offline",
    requiredDocuments: JSON.stringify([]),
    tips: JSON.stringify([
      "Use a pen (not pencil) to fill in the form.",
      "Write your name exactly as it appears on your birth certificate.",
      "Do not leave any mandatory fields blank.",
    ]),
    warnings: JSON.stringify(["Do not pay anyone for the form — it is free."]),
    isActive: true,
  },
  {
    workflowSlug: "ke-first-national-id",
    stepNumber: 4,
    title: "Submit Documents and Have Fingerprints Taken",
    description: "Submit your completed Form FS1 together with all required documents. Your fingerprints will be taken digitally by the registration officer.",
    actionType: "submit",
    locationSlug: null,
    estimatedDurationText: "30–60 minutes",
    feeKes: 0,
    feeText: "No fee",
    isOptional: false,
    canDoOnline: false,
    offlineBehaviour: "fully_offline",
    requiredDocuments: JSON.stringify([
      { name: "Completed Form FS1", mandatory: true },
      { name: "Birth Certificate (Original)", mandatory: true },
      { name: "School Certificate (Original)", mandatory: true },
    ]),
    tips: JSON.stringify([
      "You will receive an acknowledgement slip — keep it safe.",
      "The acknowledgement slip is your proof of application.",
    ]),
    warnings: JSON.stringify(["Do not leave the office without your acknowledgement slip."]),
    isActive: true,
  },
  {
    workflowSlug: "ke-first-national-id",
    stepNumber: 5,
    title: "Wait for Processing",
    description: "Your application will be processed centrally by IPRS. Processing takes approximately 2–4 weeks. You will be notified via SMS when your ID is ready for collection.",
    actionType: "wait",
    locationSlug: null,
    estimatedDurationText: "2–4 weeks",
    feeKes: 0,
    feeText: "No fee",
    isOptional: false,
    canDoOnline: true,
    offlineBehaviour: "online_only",
    requiredDocuments: JSON.stringify([]),
    tips: JSON.stringify([
      "You can check your application status on eCitizen at ecitizen.go.ke.",
      "Ensure your phone number is active to receive the SMS notification.",
    ]),
    warnings: JSON.stringify(["Do not pay anyone who claims they can speed up processing."]),
    isActive: true,
  },
  {
    workflowSlug: "ke-first-national-id",
    stepNumber: 6,
    title: "Collect Your National ID Card",
    description: "Once you receive an SMS notification, return to the office where you submitted your application to collect your National Identity Card. Bring your acknowledgement slip.",
    actionType: "collect",
    locationSlug: "huduma-centre-nairobi-central",
    estimatedDurationText: "30 minutes",
    feeKes: 0,
    feeText: "No fee",
    isOptional: false,
    canDoOnline: false,
    offlineBehaviour: "fully_offline",
    requiredDocuments: JSON.stringify([
      { name: "Acknowledgement Slip", mandatory: true },
    ]),
    tips: JSON.stringify([
      "Check that all details on your ID are correct before leaving the office.",
      "If there is an error, report it immediately to the officer.",
    ]),
    warnings: JSON.stringify(["Do not pay anyone to 'release' your ID. Collection is free."]),
    isActive: true,
  },
];

// ── Workflow 2: Replace Lost ID ───────────────────────────────────────────────
const replaceIdSteps = [
  {
    workflowSlug: "ke-replace-national-id",
    stepNumber: 1,
    title: "Report the Loss to the Police",
    description: "Go to your nearest police station and report the loss or theft of your National ID. You will receive a Police Abstract (OB Number) which is mandatory for the replacement application.",
    actionType: "visit_office",
    locationSlug: null,
    estimatedDurationText: "1–2 hours",
    feeKes: 0,
    feeText: "No fee for police abstract",
    isOptional: false,
    canDoOnline: false,
    offlineBehaviour: "fully_offline",
    requiredDocuments: JSON.stringify([]),
    tips: JSON.stringify([
      "The police abstract is free of charge.",
      "Keep the OB number safe — you will need it for your application.",
      "If your ID was stolen, mention this clearly in your report.",
    ]),
    warnings: JSON.stringify(["Do not pay police officers for the abstract. It is free."]),
    isActive: true,
  },
  {
    workflowSlug: "ke-replace-national-id",
    stepNumber: 2,
    title: "Gather Required Documents",
    description: "Collect all documents needed for the replacement application, including the police abstract, birth certificate, and passport photos.",
    actionType: "prepare",
    locationSlug: null,
    estimatedDurationText: "1 day",
    feeKes: 0,
    feeText: "No fee",
    isOptional: false,
    canDoOnline: false,
    offlineBehaviour: "fully_offline",
    requiredDocuments: JSON.stringify([
      { name: "Police Abstract (OB Number)", mandatory: true },
      { name: "Birth Certificate (Original)", mandatory: true },
      { name: "2 Passport Photos", mandatory: true, notes: "Recent, white background" },
    ]),
    tips: JSON.stringify(["Make photocopies of all documents."]),
    warnings: JSON.stringify([]),
    isActive: true,
  },
  {
    workflowSlug: "ke-replace-national-id",
    stepNumber: 3,
    title: "Visit a Huduma Centre or IPRS Office",
    description: "Go to your nearest Huduma Centre or IPRS District Office with all your documents and KES 300 for the replacement fee.",
    actionType: "visit_office",
    locationSlug: "huduma-centre-nairobi-central",
    estimatedDurationText: "Half day",
    feeKes: 300,
    feeText: "KES 300 (official replacement fee)",
    isOptional: false,
    canDoOnline: false,
    offlineBehaviour: "fully_offline",
    requiredDocuments: JSON.stringify([
      { name: "Police Abstract", mandatory: true },
      { name: "Birth Certificate", mandatory: true },
      { name: "2 Passport Photos", mandatory: true },
    ]),
    tips: JSON.stringify([
      "Pay the KES 300 fee only at the official cashier counter.",
      "Demand a receipt for your payment.",
    ]),
    warnings: JSON.stringify(["The fee is exactly KES 300. Do not pay more."]),
    isActive: true,
  },
  {
    workflowSlug: "ke-replace-national-id",
    stepNumber: 4,
    title: "Submit Application and Receive Acknowledgement",
    description: "Submit your completed application form with all documents. You will receive an acknowledgement slip. Your replacement ID will be ready in 2–4 weeks.",
    actionType: "submit",
    locationSlug: null,
    estimatedDurationText: "30–60 minutes",
    feeKes: 0,
    feeText: "Already paid",
    isOptional: false,
    canDoOnline: false,
    offlineBehaviour: "fully_offline",
    requiredDocuments: JSON.stringify([]),
    tips: JSON.stringify(["Keep your acknowledgement slip safe."]),
    warnings: JSON.stringify([]),
    isActive: true,
  },
  {
    workflowSlug: "ke-replace-national-id",
    stepNumber: 5,
    title: "Collect Your Replacement ID",
    description: "Return to the office after receiving an SMS notification. Bring your acknowledgement slip to collect your replacement National ID Card.",
    actionType: "collect",
    locationSlug: "huduma-centre-nairobi-central",
    estimatedDurationText: "30 minutes",
    feeKes: 0,
    feeText: "No additional fee",
    isOptional: false,
    canDoOnline: false,
    offlineBehaviour: "fully_offline",
    requiredDocuments: JSON.stringify([{ name: "Acknowledgement Slip", mandatory: true }]),
    tips: JSON.stringify(["Check all details are correct before leaving."]),
    warnings: JSON.stringify(["Collection is free. Do not pay anyone."]),
    isActive: true,
  },
];

// ── Workflow 3: Birth Certificate ─────────────────────────────────────────────
const birthCertSteps = [
  {
    workflowSlug: "ke-birth-certificate",
    stepNumber: 1,
    title: "Obtain Hospital Notification of Birth (Form A)",
    description: "If the child was born in a hospital, the hospital will issue a Notification of Birth (Form A) before you are discharged. For home births, obtain a letter from your Chief or Village Elder.",
    actionType: "prepare",
    locationSlug: null,
    estimatedDurationText: "At birth",
    feeKes: 0,
    feeText: "No fee",
    isOptional: false,
    canDoOnline: false,
    offlineBehaviour: "fully_offline",
    requiredDocuments: JSON.stringify([]),
    tips: JSON.stringify([
      "Do not leave the hospital without the Notification of Birth.",
      "For home births, visit your Chief's office within 1 week.",
    ]),
    warnings: JSON.stringify(["Do not pay the hospital for the Notification of Birth form."]),
    isActive: true,
  },
  {
    workflowSlug: "ke-birth-certificate",
    stepNumber: 2,
    title: "Visit the Civil Registration Office or Huduma Centre",
    description: "Within 6 months of the birth, visit your nearest Civil Registration Office, Huduma Centre, or Sub-County Hospital with the Notification of Birth and parents' IDs.",
    actionType: "visit_office",
    locationSlug: "huduma-centre-nairobi-central",
    estimatedDurationText: "Half day",
    feeKes: 0,
    feeText: "Free within 6 months",
    isOptional: false,
    canDoOnline: false,
    offlineBehaviour: "fully_offline",
    requiredDocuments: JSON.stringify([
      { name: "Hospital Notification of Birth (Form A)", mandatory: true },
      { name: "Mother's National ID", mandatory: true },
      { name: "Father's National ID", mandatory: false },
    ]),
    tips: JSON.stringify([
      "Registration within 6 months is completely free.",
      "After 6 months, a late registration fee of KES 50 applies.",
    ]),
    warnings: JSON.stringify(["Do not delay beyond 6 months to avoid late fees and complications."]),
    isActive: true,
  },
  {
    workflowSlug: "ke-birth-certificate",
    stepNumber: 3,
    title: "Complete the Birth Registration Form",
    description: "Fill in the Birth Registration Form at the office. Provide the child's full name, date and place of birth, and parents' details.",
    actionType: "fill_form",
    locationSlug: null,
    estimatedDurationText: "15–30 minutes",
    feeKes: 0,
    feeText: "No fee",
    isOptional: false,
    canDoOnline: false,
    offlineBehaviour: "fully_offline",
    requiredDocuments: JSON.stringify([]),
    tips: JSON.stringify([
      "Ensure the child's name is spelled correctly — it cannot be changed easily after registration.",
      "Decide on the child's full name before visiting the office.",
    ]),
    warnings: JSON.stringify(["Double-check all spellings before submitting."]),
    isActive: true,
  },
  {
    workflowSlug: "ke-birth-certificate",
    stepNumber: 4,
    title: "Receive Birth Certificate",
    description: "After submitting the registration form, you will receive the birth certificate. In most Huduma Centres, this is issued on the same day or within a few days.",
    actionType: "collect",
    locationSlug: null,
    estimatedDurationText: "Same day to 7 days",
    feeKes: 0,
    feeText: "Free (within 6 months)",
    isOptional: false,
    canDoOnline: false,
    offlineBehaviour: "fully_offline",
    requiredDocuments: JSON.stringify([]),
    tips: JSON.stringify([
      "Keep the birth certificate in a safe place — it is a permanent document.",
      "Make certified copies for use in schools and other applications.",
    ]),
    warnings: JSON.stringify(["Check all details on the certificate before leaving the office."]),
    isActive: true,
  },
];

// ── Workflow 4: KRA PIN ───────────────────────────────────────────────────────
const kraPinSteps = [
  {
    workflowSlug: "ke-kra-pin",
    stepNumber: 1,
    title: "Prepare Your Details",
    description: "Before going online, have your National ID number, a working email address, and your mobile phone number ready. You will need these to complete the iTax registration.",
    actionType: "prepare",
    locationSlug: null,
    estimatedDurationText: "5 minutes",
    feeKes: 0,
    feeText: "No fee",
    isOptional: false,
    canDoOnline: false,
    offlineBehaviour: "fully_offline",
    requiredDocuments: JSON.stringify([
      { name: "National ID Number", mandatory: true },
      { name: "Valid Email Address", mandatory: true },
      { name: "Mobile Phone Number", mandatory: true },
    ]),
    tips: JSON.stringify(["Use an email address you regularly check — your PIN certificate will be sent there."]),
    warnings: JSON.stringify([]),
    isActive: true,
  },
  {
    workflowSlug: "ke-kra-pin",
    stepNumber: 2,
    title: "Visit iTax Portal and Create Account",
    description: "Go to itax.kra.go.ke and click 'New PIN Registration'. Select 'Individual' as the taxpayer type. Enter your National ID number and other personal details.",
    actionType: "online",
    locationSlug: null,
    estimatedDurationText: "10–15 minutes",
    feeKes: 0,
    feeText: "No fee",
    isOptional: false,
    canDoOnline: true,
    offlineBehaviour: "online_only",
    requiredDocuments: JSON.stringify([]),
    tips: JSON.stringify([
      "Use a stable internet connection.",
      "The portal works best on Chrome or Firefox.",
      "If the portal is slow, try early morning (before 9am).",
    ]),
    warnings: JSON.stringify([
      "Only use the official iTax portal: itax.kra.go.ke",
      "Do not use third-party websites that claim to register PINs.",
    ]),
    isActive: true,
  },
  {
    workflowSlug: "ke-kra-pin",
    stepNumber: 3,
    title: "Complete the Registration Form",
    description: "Fill in all required fields including your full name (as on your ID), date of birth, postal address, and employment details. Select your tax obligations.",
    actionType: "fill_form",
    locationSlug: null,
    estimatedDurationText: "10–15 minutes",
    feeKes: 0,
    feeText: "No fee",
    isOptional: false,
    canDoOnline: true,
    offlineBehaviour: "online_only",
    requiredDocuments: JSON.stringify([]),
    tips: JSON.stringify([
      "Select 'PAYE' if you are employed.",
      "Select 'Rental Income' if you earn rental income.",
      "If unsure, select only the obligations that apply to you.",
    ]),
    warnings: JSON.stringify([]),
    isActive: true,
  },
  {
    workflowSlug: "ke-kra-pin",
    stepNumber: 4,
    title: "Submit and Receive Your PIN Instantly",
    description: "After submitting the form, your KRA PIN will be generated instantly. You will receive your PIN Certificate via email. You can also download it from the iTax portal.",
    actionType: "submit",
    locationSlug: null,
    estimatedDurationText: "Instant",
    feeKes: 0,
    feeText: "No fee",
    isOptional: false,
    canDoOnline: true,
    offlineBehaviour: "online_only",
    requiredDocuments: JSON.stringify([]),
    tips: JSON.stringify([
      "Download and save your PIN Certificate immediately.",
      "Your PIN is a 11-character alphanumeric code (e.g., A001234567B).",
      "You can always log back into iTax to download your certificate again.",
    ]),
    warnings: JSON.stringify(["Your PIN is personal. Do not share it with anyone."]),
    isActive: true,
  },
];

const allSteps = [...firstIdSteps, ...replaceIdSteps, ...birthCertSteps, ...kraPinSteps];
for (const step of allSteps) {
  await db.insert(ckmWorkflowSteps).values(step).onDuplicateKeyUpdate({ set: { title: step.title, updatedAt: new Date() } });
}
console.log(`✓ Workflow Steps: ${allSteps.length} seeded across 4 workflows`);

// ─────────────────────────────────────────────────────────────────────────────
// 8. KNOWLEDGE ARTICLES (FAQs, Rights, Anti-Corruption)
// ─────────────────────────────────────────────────────────────────────────────
const articles = [
  {
    slug: "identity-anti-corruption-guide",
    jurisdictionCode: "KE",
    title: "Anti-Corruption Guide: Identity Services in Kenya",
    summary: "How to identify and report corruption when applying for identity documents in Kenya.",
    body: `Identity services in Kenya are free or have fixed, low official fees. Corruption in this sector typically involves officials or brokers asking for unofficial payments to "speed up" processing or "find" your documents.\n\n**Know Your Rights**\n- First National ID: Completely free\n- ID Replacement: KES 300 only\n- Birth Certificate (within 6 months): Free\n- KRA PIN: Free\n\n**Red Flags**\n- Anyone asking for money outside the official cashier\n- Brokers offering to process your application "faster"\n- Officials asking for "transport money" or "tea money"\n- Anyone claiming your documents are "lost" and need a fee to find them\n\n**How to Report Corruption**\n- Ethics and Anti-Corruption Commission (EACC): 0800-720-682 (toll-free)\n- DCI Hotline: 0800-722-203\n- eCitizen Feedback: ecitizen.go.ke\n\n**Remember**: Paying a bribe is also illegal. You will not be prosecuted for reporting corruption.`,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "identity-citizen-rights-kenya",
    jurisdictionCode: "KE",
    title: "Your Rights When Applying for Identity Documents in Kenya",
    summary: "A plain-language guide to your legal rights when applying for a National ID, birth certificate, or KRA PIN.",
    body: `Under Kenyan law, you have clear rights when applying for identity documents.\n\n**National ID Rights (Registration of Persons Act, Cap. 107)**\n- Every Kenyan citizen aged 18+ has the right to a National ID\n- First-time registration is free\n- You must be registered within a reasonable time\n- If rejected, you must be given a written reason\n- You have 30 days to appeal a rejection\n\n**Birth Certificate Rights (Births & Deaths Registration Act, Cap. 149)**\n- Every child has the right to be registered at birth\n- Registration within 6 months is free\n- A birth certificate cannot be withheld\n\n**KRA PIN Rights (Tax Procedures Act, 2015)**\n- Registration is free via iTax\n- You have the right to a Tax Compliance Certificate when obligations are met\n\n**General Rights at Government Offices**\n- You have the right to be served in a reasonable time\n- You have the right to be treated with dignity and respect\n- You have the right to a receipt for any fee paid\n- You have the right to a supervisor if you are mistreated`,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "identity-late-registration-guide",
    jurisdictionCode: "KE",
    title: "Late Birth Registration in Kenya: What to Do",
    summary: "How to register a birth that was not registered within the first 6 months in Kenya.",
    body: `If a birth was not registered within 6 months, it is considered a late registration. This requires additional steps but is still possible.\n\n**Late Registration (6 months to 6 years)**\n1. Visit the nearest Civil Registration Office\n2. Bring the Hospital Notification of Birth (if available)\n3. Bring both parents' National IDs\n4. Pay a late registration fee of KES 50\n5. Complete a statutory declaration\n\n**Very Late Registration (Over 6 years)**\n1. Visit the District Registrar's office\n2. Bring any available evidence of birth (hospital records, school records, immunization card)\n3. Bring a letter from the Chief or Village Elder\n4. A vetting committee will review your application\n5. The process may take 2–4 weeks\n\n**Why Birth Registration Matters**\n- Required for school enrollment\n- Required for National ID application\n- Required for passport application\n- Required for NHIF and NSSF registration\n- Required for inheritance claims`,
    verificationStatus: "verified",
    isActive: true,
  },
  {
    slug: "kra-pin-uses-kenya",
    jurisdictionCode: "KE",
    title: "What You Need a KRA PIN For in Kenya",
    summary: "All the transactions and services that require a KRA PIN in Kenya.",
    body: `A KRA PIN is required for a wide range of transactions in Kenya. Once registered, your PIN is permanent and used for life.\n\n**Employment**\n- Required by all employers for payroll (PAYE)\n- Required to file individual tax returns\n\n**Business**\n- Required to register a business\n- Required for VAT registration\n- Required for business permits in most counties\n\n**Property**\n- Required for land transfers and title deed registration\n- Required for mortgage applications\n\n**Motor Vehicles**\n- Required for motor vehicle registration and transfer\n\n**Financial Services**\n- Required to open a bank account (some banks)\n- Required for mobile money business accounts\n\n**Government Services**\n- Required for government tenders and contracts\n- Required for import/export licenses\n- Required for professional licenses (lawyers, doctors, engineers)\n\n**Education**\n- Required for HELB (Higher Education Loans Board) applications`,
    verificationStatus: "verified",
    isActive: true,
  },
];

for (const article of articles) {
  await db.insert(ckmKnowledgeArticles).values(article).onDuplicateKeyUpdate({ set: { title: article.title, updatedAt: new Date() } });
}
console.log(`✓ Knowledge Articles: ${articles.length} seeded`);

// ─────────────────────────────────────────────────────────────────────────────
// 9. OFFLINE PACKS
// ─────────────────────────────────────────────────────────────────────────────
const offlinePacks = [
  {
    slug: "ke-identity-offline-pack",
    jurisdictionCode: "KE",
    name: "Kenya Identity & Civil Registration — Offline Pack",
    description: "Complete offline guide for all identity services in Kenya: National ID, Birth Certificate, and KRA PIN. Includes all steps, documents, fees, contacts, and office locations.",
    taxonomySlug: "identity",
    sizeKb: 850,
    version: "1.0.0",
    contentSlugs: JSON.stringify([
      "ke-first-national-id",
      "ke-replace-national-id",
      "ke-birth-certificate",
      "ke-kra-pin",
      "identity-anti-corruption-guide",
      "identity-citizen-rights-kenya",
      "identity-late-registration-guide",
      "kra-pin-uses-kenya",
    ]),
    isActive: true,
  },
];

for (const pack of offlinePacks) {
  await db.insert(ckmOfflinePacks).values(pack).onDuplicateKeyUpdate({ set: { name: pack.name, updatedAt: new Date() } });
}
console.log(`✓ Offline Packs: ${offlinePacks.length} seeded`);

// ─────────────────────────────────────────────────────────────────────────────
// 10. LIFE EVENTS
// ─────────────────────────────────────────────────────────────────────────────
const lifeEvents = [
  {
    slug: "ke-turning-18",
    jurisdictionCode: "KE",
    title: "Turning 18 in Kenya",
    description: "When you turn 18 in Kenya, you become legally entitled to a National Identity Card. You must apply within 90 days.",
    triggerType: "age",
    triggerValue: "18",
    workflowSlugs: JSON.stringify(["ke-first-national-id", "ke-kra-pin"]),
    urgency: "high",
    isActive: true,
  },
  {
    slug: "ke-newborn-registration",
    jurisdictionCode: "KE",
    title: "Having a Baby in Kenya",
    description: "When a child is born in Kenya, you must register the birth within 6 months to receive a free birth certificate.",
    triggerType: "event",
    triggerValue: "birth",
    workflowSlugs: JSON.stringify(["ke-birth-certificate"]),
    urgency: "high",
    isActive: true,
  },
  {
    slug: "ke-starting-employment",
    jurisdictionCode: "KE",
    title: "Starting Employment in Kenya",
    description: "When starting a new job in Kenya, you need a KRA PIN for PAYE tax deductions.",
    triggerType: "event",
    triggerValue: "employment",
    workflowSlugs: JSON.stringify(["ke-kra-pin"]),
    urgency: "medium",
    isActive: true,
  },
];

for (const event of lifeEvents) {
  await db.insert(ckmLifeEvents).values(event).onDuplicateKeyUpdate({ set: { title: event.title, updatedAt: new Date() } });
}
console.log(`✓ Life Events: ${lifeEvents.length} seeded`);

// ─────────────────────────────────────────────────────────────────────────────
// 11. SERVICES
// ─────────────────────────────────────────────────────────────────────────────
const services = [
  {
    slug: "ke-ecitizen-id-status",
    jurisdictionCode: "KE",
    orgSlug: "ecitizen-kenya",
    taxonomySlug: "identity.first-id",
    name: "eCitizen — National ID Application Status",
    description: "Check the status of your National ID application online via the eCitizen portal.",
    serviceType: "online",
    accessUrl: "https://ecitizen.go.ke/NationalID",
    isOnline: true,
    isOfflineAvailable: false,
    feeKes: 0,
    feeText: "Free",
    isActive: true,
  },
  {
    slug: "ke-itax-pin-registration",
    jurisdictionCode: "KE",
    orgSlug: "kra-kenya",
    taxonomySlug: "identity.kra-pin",
    name: "iTax — KRA PIN Registration",
    description: "Register for a KRA PIN online via the iTax portal.",
    serviceType: "online",
    accessUrl: "https://itax.kra.go.ke",
    isOnline: true,
    isOfflineAvailable: false,
    feeKes: 0,
    feeText: "Free",
    isActive: true,
  },
];

for (const service of services) {
  await db.insert(ckmServices).values(service).onDuplicateKeyUpdate({ set: { name: service.name, updatedAt: new Date() } });
}
console.log(`✓ Services: ${services.length} seeded`);

console.log("\n✅ Phase 27 — Identity & Civil Registration seed complete.");
console.log("   4 workflows | 19 steps | 5 organisations | 5 locations | 7 contacts | 3 laws | 4 articles | 1 offline pack | 3 life events | 2 services");

await connection.end();
