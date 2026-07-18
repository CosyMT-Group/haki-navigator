/**
 * seed-kp10-immigration-foreign-affairs.mjs
 * Knowledge Population 10 — Immigration & Foreign Affairs
 *
 * Canonical pattern: seed-kp09-social-protection.mjs
 * Schema authority:  drizzle/schema.ts (read before every session)
 *
 * Tables populated (exact column names from schema.ts):
 *   ckm_taxonomy_categories  — slug, name, parentSlug, domainTag, description, icon, displayOrder
 *   ckm_organisations        — slug, name, acronym, orgType, description, website, jurisdictionCode
 *   ckm_locations            — slug, name, locationType, addressStreet, addressCity, addressCounty,
 *                              addressCountry, organisationId, jurisdictionCode
 *   ckm_contacts             — contactType, value, label, isTollFree, isEmergency,
 *                              operatingHours, organisationId, jurisdictionCode
 *   ckm_laws                 — slug, title, citation, lawType, effectiveDate, status,
 *                              summary, fullTextUrl, jurisdictionCode
 *   ckm_workflows            — slug, title, situation, purpose, eligibility, estimatedDays,
 *                              expectedOutputs, citizenRights, citizenObligations, warnings,
 *                              dos, donts, completionCriteria, officialFeesJson,
 *                              taxonomyCategorySlug, domainTag, jurisdictionCode
 *   ckm_workflow_steps       — workflowId (FK), title, description, stepOrder, isMandatory,
 *                              actionType, timeEstimate, institution, requiredDocumentsJson,
 *                              feesJson, commonFailures, officialUrl
 *   ckm_services             — slug, name, description, serviceType, availability,
 *                              organisationId (FK), workflowId (FK), jurisdictionCode
 *   ckm_life_events          — slug, name, description, urgency, icon,
 *                              relatedWorkflowIds (JSON int[]), jurisdictionCode
 *   ckm_knowledge_articles   — slug, title, summary, body, plainLanguageVersion,
 *                              faqs, relatedLawIds, relatedWorkflowIds,
 *                              relatedOrganisationIds, jurisdictionCode
 *   ckm_offline_packs        — version (notNull), jurisdictionCode, sizeKb,
 *                              includedWorkflowIds, includedContactIds,
 *                              includedEmergencyIds, expiresAt (notNull), isActive,
 *                              schemaVersion, metadata
 *
 * Engineering rules (ENGINEERING-STANDARDS.md Part VIII):
 *   1. NEVER invent column names — only use names confirmed in schema.ts above
 *   2. Resolve ALL FK integer IDs via SELECT after each INSERT
 *   3. Offline pack MUST include version and expiresAt as proper columns (notNull)
 *   4. All inserts are idempotent: ON DUPLICATE KEY UPDATE or INSERT IGNORE
 *   5. orgSlug / workflowSlug are local JS lookup keys only — never Drizzle insert columns
 */

import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const db = await mysql.createConnection({
  host:     process.env.DB_HOST     || "localhost",
  port:     parseInt(process.env.DB_PORT || "3306"),
  user:     process.env.DB_USER     || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME     || "haki_navigator",
  multipleStatements: false,
});

console.log("🌍 KP10 — Immigration & Foreign Affairs seed starting…");

// ═══════════════════════════════════════════════════════════════════════════════
// 1. TAXONOMY CATEGORIES
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n📂 1. Taxonomy categories…");

const taxonomyCategories = [
  { slug: "immigration",            name: "Immigration & Foreign Affairs", parentSlug: null,          domainTag: "immigration", description: "Passports, visas, work permits, citizenship, refugee status, and consular services", icon: "✈️",  displayOrder: 10 },
  { slug: "imm-passport",           name: "Passport Services",             parentSlug: "immigration", domainTag: "immigration", description: "New passport applications, renewals, replacements, and emergency travel documents", icon: "📘", displayOrder: 1  },
  { slug: "imm-visa",               name: "Visa & Entry Permits",          parentSlug: "immigration", domainTag: "immigration", description: "Tourist visas, business visas, student visas, and entry permit applications",         icon: "🛂", displayOrder: 2  },
  { slug: "imm-work-permit",        name: "Work Permits & Passes",         parentSlug: "immigration", domainTag: "immigration", description: "Class G work permits, special passes, and dependent passes for foreign nationals",    icon: "💼", displayOrder: 3  },
  { slug: "imm-refugee",            name: "Refugee & Asylum",              parentSlug: "immigration", domainTag: "immigration", description: "UNHCR refugee registration, asylum applications, and refugee status determination",   icon: "🏕️", displayOrder: 4  },
  { slug: "imm-citizenship",        name: "Citizenship & Naturalisation",  parentSlug: "immigration", domainTag: "immigration", description: "Citizenship by registration, naturalisation, renunciation, and dual citizenship",    icon: "🇰🇪", displayOrder: 5  },
  { slug: "imm-foreign-travel",     name: "Foreign Travel & Diaspora",     parentSlug: "immigration", domainTag: "immigration", description: "Travel advisories, diaspora registration, and overseas Kenyan citizen services",     icon: "🌐", displayOrder: 6  },
  { slug: "imm-consular",           name: "Consular Services",             parentSlug: "immigration", domainTag: "immigration", description: "Document authentication, legalisation, and overseas Kenyan embassy services",        icon: "🏛️", displayOrder: 7  },
];

for (const cat of taxonomyCategories) {
  await db.execute(
    `INSERT INTO ckm_taxonomy_categories
       (slug, name, parentSlug, domainTag, description, icon, displayOrder, jurisdictionCode, isActive, schemaVersion)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'KE', 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       description = VALUES(description),
       displayOrder = VALUES(displayOrder)`,
    [cat.slug, cat.name, cat.parentSlug, cat.domainTag, cat.description, cat.icon, cat.displayOrder]
  );
}
console.log(`  ✓ ${taxonomyCategories.length} taxonomy categories upserted`);

// ═══════════════════════════════════════════════════════════════════════════════
// 2. ORGANISATIONS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n🏛️  2. Organisations…");

const organisations = [
  {
    slug:        "department-of-immigration-services-ke",
    name:        "Department of Immigration Services",
    acronym:     "DIS",
    orgType:     "government",
    description: "The principal government agency responsible for immigration control, passport issuance, visa processing, and citizenship matters in Kenya.",
    website:     "https://immigration.go.ke",
  },
  {
    slug:        "ministry-of-foreign-diaspora-affairs-ke",
    name:        "Ministry of Foreign and Diaspora Affairs",
    acronym:     "MoFDA",
    orgType:     "government",
    description: "Manages Kenya's foreign policy, diplomatic relations, consular services, and diaspora affairs.",
    website:     "https://mfa.go.ke",
  },
  {
    slug:        "unhcr-kenya",
    name:        "UNHCR Kenya",
    acronym:     "UNHCR",
    orgType:     "ngo",
    description: "The United Nations High Commissioner for Refugees — Kenya office. Responsible for refugee registration, status determination, and protection.",
    website:     "https://www.unhcr.org/ke",
  },
  {
    slug:        "kenya-citizens-foreign-nationals-management-ke",
    name:        "Kenya Citizens and Foreign Nationals Management Service",
    acronym:     "KCFNMS",
    orgType:     "government",
    description: "Manages the national population register, alien cards, and foreign national documentation in Kenya.",
    website:     "https://ecitizen.go.ke",
  },
  {
    slug:        "kenya-revenue-authority-immigration",
    name:        "Kenya Revenue Authority (Immigration Fees)",
    acronym:     "KRA",
    orgType:     "government",
    description: "Collects government fees for immigration services including passport fees, visa fees, and work permit levies.",
    website:     "https://kra.go.ke",
  },
];

for (const org of organisations) {
  await db.execute(
    `INSERT INTO ckm_organisations
       (slug, name, acronym, orgType, description, website, jurisdictionCode, isActive, schemaVersion)
     VALUES (?, ?, ?, ?, ?, ?, 'KE', 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       description = VALUES(description),
       website = VALUES(website)`,
    [org.slug, org.name, org.acronym, org.orgType, org.description, org.website]
  );
}
console.log(`  ✓ ${organisations.length} organisations upserted`);

// Resolve org IDs
const orgIds = {};
for (const org of organisations) {
  const [rows] = await db.execute(
    `SELECT id FROM ckm_organisations WHERE slug = ?`, [org.slug]
  );
  orgIds[org.slug] = rows[0].id;
}
console.log("  ✓ Org IDs resolved:", orgIds);

// ═══════════════════════════════════════════════════════════════════════════════
// 3. LOCATIONS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n📍 3. Locations…");

const locations = [
  {
    slug:           "dis-hq-nairobi",
    name:           "Department of Immigration Services — Nyayo House",
    locationType:   "office",
    addressStreet:  "Nyayo House, Kenyatta Avenue",
    addressCity:    "Nairobi",
    addressCounty:  "Nairobi",
    orgSlug:        "department-of-immigration-services-ke",
  },
  {
    slug:           "dis-mombasa",
    name:           "Department of Immigration Services — Mombasa",
    locationType:   "office",
    addressStreet:  "Treasury Square, Nkrumah Road",
    addressCity:    "Mombasa",
    addressCounty:  "Mombasa",
    orgSlug:        "department-of-immigration-services-ke",
  },
  {
    slug:           "dis-kisumu",
    name:           "Department of Immigration Services — Kisumu",
    locationType:   "office",
    addressStreet:  "Oginga Odinga Street",
    addressCity:    "Kisumu",
    addressCounty:  "Kisumu",
    orgSlug:        "department-of-immigration-services-ke",
  },
  {
    slug:           "mofa-hq-nairobi",
    name:           "Ministry of Foreign and Diaspora Affairs — Old Treasury Building",
    locationType:   "office",
    addressStreet:  "Old Treasury Building, Harambee Avenue",
    addressCity:    "Nairobi",
    addressCounty:  "Nairobi",
    orgSlug:        "ministry-of-foreign-diaspora-affairs-ke",
  },
  {
    slug:           "unhcr-kenya-hq-nairobi",
    name:           "UNHCR Kenya — United Nations Avenue",
    locationType:   "ngo",
    addressStreet:  "United Nations Avenue, Gigiri",
    addressCity:    "Nairobi",
    addressCounty:  "Nairobi",
    orgSlug:        "unhcr-kenya",
  },
  {
    slug:           "huduma-centre-nairobi-immigration",
    name:           "Huduma Centre Nairobi (Immigration Services)",
    locationType:   "huduma_centre",
    addressStreet:  "Anniversary Towers, University Way",
    addressCity:    "Nairobi",
    addressCounty:  "Nairobi",
    orgSlug:        "department-of-immigration-services-ke",
  },
];

for (const loc of locations) {
  await db.execute(
    `INSERT INTO ckm_locations
       (slug, name, locationType, addressStreet, addressCity, addressCounty,
        addressCountry, organisationId, jurisdictionCode, isActive, schemaVersion)
     VALUES (?, ?, ?, ?, ?, ?, 'Kenya', ?, 'KE', 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       addressStreet = VALUES(addressStreet)`,
    [loc.slug, loc.name, loc.locationType, loc.addressStreet,
     loc.addressCity, loc.addressCounty, orgIds[loc.orgSlug]]
  );
}
console.log(`  ✓ ${locations.length} locations upserted`);

// ═══════════════════════════════════════════════════════════════════════════════
// 4. CONTACTS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n📞 4. Contacts…");

const contacts = [
  {
    contactType:    "phone",
    value:          "0800 722 203",
    label:          "DIS Toll-Free Helpline",
    isTollFree:     true,
    isEmergency:    false,
    operatingHours: "Mon–Fri 08:00–17:00",
    orgSlug:        "department-of-immigration-services-ke",
  },
  {
    contactType:    "website",
    value:          "https://immigration.go.ke",
    label:          "DIS Official Website & eCitizen Portal",
    isTollFree:     false,
    isEmergency:    false,
    operatingHours: "24/7",
    orgSlug:        "department-of-immigration-services-ke",
  },
  {
    contactType:    "website",
    value:          "https://ecitizen.go.ke",
    label:          "eCitizen Portal (Passport & Visa Applications)",
    isTollFree:     false,
    isEmergency:    false,
    operatingHours: "24/7",
    orgSlug:        "department-of-immigration-services-ke",
  },
  {
    contactType:    "phone",
    value:          "+254 20 3318888",
    label:          "Ministry of Foreign Affairs Main Line",
    isTollFree:     false,
    isEmergency:    false,
    operatingHours: "Mon–Fri 08:00–17:00",
    orgSlug:        "ministry-of-foreign-diaspora-affairs-ke",
  },
  {
    contactType:    "website",
    value:          "https://mfa.go.ke",
    label:          "Ministry of Foreign Affairs Website",
    isTollFree:     false,
    isEmergency:    false,
    operatingHours: "24/7",
    orgSlug:        "ministry-of-foreign-diaspora-affairs-ke",
  },
  {
    contactType:    "phone",
    value:          "+254 20 7625721",
    label:          "UNHCR Kenya Main Line",
    isTollFree:     false,
    isEmergency:    false,
    operatingHours: "Mon–Fri 08:00–17:00",
    orgSlug:        "unhcr-kenya",
  },
  {
    contactType:    "website",
    value:          "https://www.unhcr.org/ke",
    label:          "UNHCR Kenya Website",
    isTollFree:     false,
    isEmergency:    false,
    operatingHours: "24/7",
    orgSlug:        "unhcr-kenya",
  },
  {
    contactType:    "phone",
    value:          "0800 724 466",
    label:          "eCitizen Support Toll-Free",
    isTollFree:     true,
    isEmergency:    false,
    operatingHours: "Mon–Fri 08:00–17:00",
    orgSlug:        "kenya-citizens-foreign-nationals-management-ke",
  },
];

for (const c of contacts) {
  await db.execute(
    `INSERT INTO ckm_contacts
       (contactType, value, label, isTollFree, isEmergency, operatingHours,
        organisationId, jurisdictionCode, isActive, schemaVersion)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'KE', 1, 1)`,
    [c.contactType, c.value, c.label, c.isTollFree ? 1 : 0,
     c.isEmergency ? 1 : 0, c.operatingHours, orgIds[c.orgSlug]]
  );
}
console.log(`  ✓ ${contacts.length} contacts inserted`);

// ═══════════════════════════════════════════════════════════════════════════════
// 5. LAWS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n⚖️  5. Laws…");

const laws = [
  {
    slug:          "kenya-citizenship-immigration-act-2011",
    title:         "Kenya Citizenship and Immigration Act 2011",
    citation:      "No. 12 of 2011",
    lawType:       "act",
    effectiveDate: "2011-09-01",
    status:        "active",
    summary:       "The principal Act governing Kenyan citizenship, immigration control, passports, visas, work permits, and the powers of immigration officers. Repealed the Immigration Act Cap. 172.",
    fullTextUrl:   "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/KenyaCitizenshipandImmigrationAct_No12of2011.pdf",
  },
  {
    slug:          "refugees-act-2021",
    title:         "Refugees Act 2021",
    citation:      "No. 30 of 2021",
    lawType:       "act",
    effectiveDate: "2022-01-01",
    status:        "active",
    summary:       "Provides for the recognition, registration, and protection of refugees and asylum seekers in Kenya. Establishes the Refugee Status Determination process and the Refugee Affairs Secretariat.",
    fullTextUrl:   "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/2021/RefugeesAct_No30of2021.pdf",
  },
  {
    slug:          "foreign-nationals-registration-act-cap-172",
    title:         "Registration of Persons Act Cap. 107",
    citation:      "Cap. 107, Laws of Kenya",
    lawType:       "act",
    effectiveDate: "1978-01-01",
    status:        "active",
    summary:       "Provides for the registration of all persons in Kenya, including foreign nationals, and the issuance of national identity cards and alien cards.",
    fullTextUrl:   "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/RegistrationofPersonsAct.pdf",
  },
  {
    slug:          "kenya-passport-regulations-2012",
    title:         "Kenya Citizenship and Immigration Regulations 2012",
    citation:      "L.N. 10 of 2012",
    lawType:       "regulation",
    effectiveDate: "2012-03-01",
    status:        "active",
    summary:       "Subsidiary legislation under the Kenya Citizenship and Immigration Act 2011. Sets out the procedures, fees, and forms for passport applications, visa applications, and work permit applications.",
    fullTextUrl:   "https://immigration.go.ke/regulations",
  },
  {
    slug:          "constitution-kenya-2010-citizenship",
    title:         "Constitution of Kenya 2010 — Chapter 3 (Citizenship)",
    citation:      "Constitution of Kenya 2010, Articles 12–18",
    lawType:       "constitution",
    effectiveDate: "2010-08-27",
    status:        "active",
    summary:       "Articles 12–18 of the Constitution establish the right to citizenship by birth, descent, registration, and naturalisation. Article 12 guarantees citizenship rights including the right to a passport.",
    fullTextUrl:   "https://www.constituteproject.org/constitution/Kenya_2010.pdf",
  },
];

for (const law of laws) {
  await db.execute(
    `INSERT INTO ckm_laws
       (slug, title, citation, lawType, effectiveDate, status, summary,
        fullTextUrl, jurisdictionCode, isActive, schemaVersion)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'KE', 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       summary = VALUES(summary)`,
    [law.slug, law.title, law.citation, law.lawType, law.effectiveDate,
     law.status, law.summary, law.fullTextUrl]
  );
}
console.log(`  ✓ ${laws.length} laws upserted`);

// Resolve law IDs
const lawIds = {};
for (const law of laws) {
  const [rows] = await db.execute(`SELECT id FROM ckm_laws WHERE slug = ?`, [law.slug]);
  lawIds[law.slug] = rows[0].id;
}

// ═══════════════════════════════════════════════════════════════════════════════
// 6. WORKFLOWS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n🔄 6. Workflows…");

const workflows = [
  {
    slug:                "ke-passport-new-application",
    title:               "Apply for a New Kenyan Passport",
    situation:           "You are a Kenyan citizen applying for a passport for the first time, or your previous passport has expired for more than 5 years.",
    purpose:             "Obtain a valid Kenyan passport — the primary travel document and proof of citizenship.",
    eligibility:         "Kenyan citizens by birth, descent, or registration. Must hold a valid national ID (18+) or birth certificate (under 18).",
    estimatedDays:       21,
    expectedOutputs:     JSON.stringify(["Kenyan e-Passport (10-year validity for adults, 5-year for minors)"]),
    citizenRights:       "Every Kenyan citizen has the right to a passport under Article 12 of the Constitution. DIS must process your application within 21 working days.",
    citizenObligations:  "You must provide accurate information. Providing false documents is a criminal offence under the Kenya Citizenship and Immigration Act 2011.",
    warnings:            JSON.stringify(["Do not use agents or brokers — apply directly on eCitizen", "Passport fees are non-refundable", "Collect your passport in person with your collection slip"]),
    dos:                 JSON.stringify(["Apply online via eCitizen", "Use your legal name exactly as it appears on your ID", "Track your application status on eCitizen"]),
    donts:               JSON.stringify(["Do not pay anyone outside the official eCitizen portal", "Do not submit expired supporting documents", "Do not apply for multiple passports simultaneously"]),
    completionCriteria:  "Kenyan e-Passport collected from the designated DIS office.",
    officialFeesJson:    JSON.stringify([{ item: "Adult passport (10-year)", amount: "KES 4,550", paymentMethod: "eCitizen / M-Pesa" }, { item: "Minor passport (5-year)", amount: "KES 3,030", paymentMethod: "eCitizen / M-Pesa" }]),
    taxonomyCategorySlug:"imm-passport",
    domainTag:           "immigration",
  },
  {
    slug:                "ke-passport-renewal",
    title:               "Renew a Kenyan Passport",
    situation:           "Your Kenyan passport has expired or will expire within 6 months and you need to travel or require a valid travel document.",
    purpose:             "Renew an expiring or expired Kenyan passport to maintain a valid travel document.",
    eligibility:         "Kenyan citizens holding an expired or soon-to-expire passport.",
    estimatedDays:       14,
    expectedOutputs:     JSON.stringify(["Renewed Kenyan e-Passport"]),
    citizenRights:       "You have the right to renew your passport without requiring justification. DIS must process renewals within 14 working days.",
    citizenObligations:  "Submit your old passport for cancellation. Provide accurate biometric data.",
    warnings:            JSON.stringify(["Renew at least 6 months before expiry — many countries require this", "Your old passport will be cancelled and returned to you with holes punched through it", "Emergency passports are only issued for genuine emergencies"]),
    dos:                 JSON.stringify(["Apply online via eCitizen for faster processing", "Check your name spelling matches your national ID exactly", "Apply early — do not wait until your passport expires"]),
    donts:               JSON.stringify(["Do not travel on an expired passport", "Do not use an agent — apply directly on eCitizen", "Do not submit photocopies — originals required"]),
    completionCriteria:  "Renewed e-Passport collected from DIS office.",
    officialFeesJson:    JSON.stringify([{ item: "Passport renewal (adult)", amount: "KES 4,550", paymentMethod: "eCitizen / M-Pesa" }]),
    taxonomyCategorySlug:"imm-passport",
    domainTag:           "immigration",
  },
  {
    slug:                "ke-visa-application",
    title:               "Apply for a Kenya Visa (Foreign Nationals)",
    situation:           "You are a foreign national who requires a visa to enter Kenya for tourism, business, transit, or study.",
    purpose:             "Obtain a valid Kenya entry visa before travelling to Kenya.",
    eligibility:         "Foreign nationals from countries that require a visa to enter Kenya. Citizens of EAC partner states and some other countries are exempt.",
    estimatedDays:       3,
    expectedOutputs:     JSON.stringify(["Kenya e-Visa (single entry, multiple entry, or transit visa)"]),
    citizenRights:       "Visa applicants have the right to a decision within 3 working days. Refusals must state the reason.",
    citizenObligations:  "Provide accurate information. Misrepresentation will result in visa cancellation and possible deportation.",
    warnings:            JSON.stringify(["Apply at least 2 weeks before travel", "Kenya operates an e-Visa system — no visa on arrival for most nationalities", "Ensure your passport has at least 6 months validity and 2 blank pages"]),
    dos:                 JSON.stringify(["Apply online at evisa.go.ke", "Upload clear, colour scanned documents", "Check if your nationality requires a visa before applying"]),
    donts:               JSON.stringify(["Do not travel before receiving your e-Visa approval", "Do not overstay your visa — fines and deportation apply", "Do not use third-party visa agents — apply directly"]),
    completionCriteria:  "Kenya e-Visa approval letter received by email.",
    officialFeesJson:    JSON.stringify([{ item: "Single entry visa (most nationalities)", amount: "USD 51", paymentMethod: "evisa.go.ke (card)" }, { item: "East Africa Tourist Visa (Kenya, Uganda, Rwanda)", amount: "USD 100", paymentMethod: "evisa.go.ke (card)" }]),
    taxonomyCategorySlug:"imm-visa",
    domainTag:           "immigration",
  },
  {
    slug:                "ke-work-permit-class-g",
    title:               "Apply for a Class G Work Permit (Kenya)",
    situation:           "You are a foreign national who has been offered employment in Kenya and requires a work permit to work legally.",
    purpose:             "Obtain a Class G work permit authorising you to work for a specific employer in Kenya.",
    eligibility:         "Foreign nationals with a confirmed job offer from a Kenyan employer. The employer must demonstrate that no qualified Kenyan citizen is available for the role.",
    estimatedDays:       60,
    expectedOutputs:     JSON.stringify(["Class G Work Permit (2-year validity, renewable)"]),
    citizenRights:       "You have the right to appeal a work permit refusal within 30 days. Your employer must pay your work permit fee.",
    citizenObligations:  "You must only work for the employer named on your permit. You must not engage in activities outside the scope of your permit.",
    warnings:            JSON.stringify(["Processing can take 30–90 days — plan well in advance", "Your employer is legally required to apply on your behalf", "Working without a valid permit is a criminal offence"]),
    dos:                 JSON.stringify(["Ensure your employer applies on eCitizen", "Provide certified copies of all academic and professional qualifications", "Keep a copy of your work permit at all times"]),
    donts:               JSON.stringify(["Do not start work before your permit is approved", "Do not change employers without a new permit", "Do not let your permit expire — apply for renewal 3 months before expiry"]),
    completionCriteria:  "Class G Work Permit issued and collected from DIS Nyayo House.",
    officialFeesJson:    JSON.stringify([{ item: "Class G Work Permit (2 years)", amount: "KES 200,000", paymentMethod: "eCitizen / bank transfer" }, { item: "Alien Card", amount: "KES 5,000", paymentMethod: "eCitizen" }]),
    taxonomyCategorySlug:"imm-work-permit",
    domainTag:           "immigration",
  },
  {
    slug:                "ke-refugee-registration-unhcr",
    title:               "Register as a Refugee with UNHCR Kenya",
    situation:           "You have fled persecution, conflict, or serious human rights violations in your country and are seeking international protection in Kenya.",
    purpose:             "Register with UNHCR Kenya to receive refugee status, protection, and access to humanitarian services.",
    eligibility:         "Any person outside their country of nationality who has a well-founded fear of persecution based on race, religion, nationality, political opinion, or membership of a particular social group.",
    estimatedDays:       90,
    expectedOutputs:     JSON.stringify(["UNHCR Registration Certificate", "Refugee Status Determination (RSD) decision", "Refugee ID card (if recognised)"]),
    citizenRights:       "Under the Refugees Act 2021 and international law, you have the right to seek asylum, to non-refoulement (not to be returned to danger), to legal representation, and to appeal a negative RSD decision.",
    citizenObligations:  "Register with UNHCR and DAS within 30 days of arrival. Provide truthful information. Report any change of address.",
    warnings:            JSON.stringify(["Register as soon as possible — delays can complicate your case", "Do not leave Kenya without UNHCR travel documents", "Maintain your registration certificate — it is your primary protection document"]),
    dos:                 JSON.stringify(["Register at UNHCR Kenya (Gigiri) or the nearest UNHCR registration point", "Keep all documents from your home country as evidence", "Attend all UNHCR appointments"]),
    donts:               JSON.stringify(["Do not provide false information — it will result in rejection", "Do not pay anyone to register you with UNHCR — registration is free", "Do not miss your RSD interview"]),
    completionCriteria:  "UNHCR Refugee ID card issued following positive RSD decision.",
    officialFeesJson:    JSON.stringify([{ item: "UNHCR registration", amount: "Free", paymentMethod: "N/A" }]),
    taxonomyCategorySlug:"imm-refugee",
    domainTag:           "immigration",
  },
  {
    slug:                "ke-citizenship-by-registration",
    title:               "Apply for Kenyan Citizenship by Registration",
    situation:           "You are a foreign national married to a Kenyan citizen, or a person of Kenyan descent, and wish to become a Kenyan citizen.",
    purpose:             "Obtain Kenyan citizenship through registration as provided under Article 15 of the Constitution and the Kenya Citizenship and Immigration Act 2011.",
    eligibility:         "Spouse of a Kenyan citizen (married for at least 3 years), adult child of a Kenyan citizen, or stateless person born in Kenya.",
    estimatedDays:       180,
    expectedOutputs:     JSON.stringify(["Certificate of Registration as a Kenyan Citizen", "Kenyan National ID", "Kenyan Passport (on application)"]),
    citizenRights:       "Applicants have the right to a decision within 180 days. Refusals must be communicated in writing with reasons.",
    citizenObligations:  "Renounce any other citizenship within 3 years of registration (unless dual citizenship is permitted). Provide accurate information.",
    warnings:            JSON.stringify(["Processing takes 3–6 months — plan accordingly", "You must renounce your previous citizenship unless your country of origin permits dual citizenship", "Fraudulent applications will result in criminal prosecution"]),
    dos:                 JSON.stringify(["Apply via eCitizen or in person at DIS Nyayo House", "Provide certified marriage certificate and spouse's Kenyan ID", "Attend the citizenship interview"]),
    donts:               JSON.stringify(["Do not use agents or brokers", "Do not submit uncertified copies", "Do not travel on a foreign passport after receiving your Kenyan citizenship certificate"]),
    completionCriteria:  "Certificate of Registration as Kenyan Citizen issued and collected.",
    officialFeesJson:    JSON.stringify([{ item: "Citizenship by registration application", amount: "KES 5,000", paymentMethod: "eCitizen / bank" }]),
    taxonomyCategorySlug:"imm-citizenship",
    domainTag:           "immigration",
  },
  {
    slug:                "ke-emergency-travel-document",
    title:               "Apply for an Emergency Travel Document",
    situation:           "Your passport has been lost, stolen, or damaged while abroad, or you need to travel urgently and cannot wait for a full passport.",
    purpose:             "Obtain an emergency travel document from a Kenyan embassy or DIS to enable you to travel or return to Kenya.",
    eligibility:         "Kenyan citizens abroad whose passport is lost, stolen, or damaged, or who face a genuine travel emergency.",
    estimatedDays:       3,
    expectedOutputs:     JSON.stringify(["Emergency Travel Document (valid for single journey or up to 6 months)"]),
    citizenRights:       "Kenyan embassies and DIS are obligated to assist citizens in distress abroad. Emergency documents must be issued within 3 working days.",
    citizenObligations:  "Report a lost or stolen passport to local police and obtain a police report. Provide proof of Kenyan citizenship.",
    warnings:            JSON.stringify(["An emergency travel document is not a full passport — it is valid for limited travel only", "Report the loss to the nearest Kenyan embassy immediately", "A police report from the country where the passport was lost is required"]),
    dos:                 JSON.stringify(["Contact the nearest Kenyan embassy or consulate immediately", "Obtain a police report for lost/stolen passports", "Apply for a replacement passport on return to Kenya"]),
    donts:               JSON.stringify(["Do not attempt to travel on a lost or stolen passport", "Do not delay reporting the loss", "Do not use the emergency document for purposes beyond its stated validity"]),
    completionCriteria:  "Emergency Travel Document issued by Kenyan embassy or DIS.",
    officialFeesJson:    JSON.stringify([{ item: "Emergency Travel Document", amount: "KES 1,000 (or equivalent)", paymentMethod: "Embassy / eCitizen" }]),
    taxonomyCategorySlug:"imm-passport",
    domainTag:           "immigration",
  },
];

for (const wf of workflows) {
  await db.execute(
    `INSERT INTO ckm_workflows
       (slug, title, situation, purpose, eligibility, estimatedDays,
        expectedOutputs, citizenRights, citizenObligations, warnings,
        dos, donts, completionCriteria, officialFeesJson,
        taxonomyCategorySlug, domainTag, jurisdictionCode,
        offlineAvailable, trackingSupported, notificationSupported,
        isActive, schemaVersion)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'KE', 1, 1, 1, 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       situation = VALUES(situation),
       estimatedDays = VALUES(estimatedDays)`,
    [wf.slug, wf.title, wf.situation, wf.purpose, wf.eligibility,
     wf.estimatedDays, wf.expectedOutputs, wf.citizenRights,
     wf.citizenObligations, wf.warnings, wf.dos, wf.donts,
     wf.completionCriteria, wf.officialFeesJson,
     wf.taxonomyCategorySlug, wf.domainTag]
  );
}
console.log(`  ✓ ${workflows.length} workflows upserted`);

// Resolve workflow IDs
const wfIds = {};
for (const wf of workflows) {
  const [rows] = await db.execute(`SELECT id FROM ckm_workflows WHERE slug = ?`, [wf.slug]);
  wfIds[wf.slug] = rows[0].id;
}
console.log("  ✓ Workflow IDs resolved:", wfIds);

// ═══════════════════════════════════════════════════════════════════════════════
// 7. WORKFLOW STEPS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n📋 7. Workflow steps…");

const workflowSteps = [
  // ── ke-passport-new-application (4 steps) ────────────────────────────────
  { workflowSlug: "ke-passport-new-application", stepOrder: 1, title: "Create eCitizen Account & Fill Application",
    description: "Register on eCitizen (ecitizen.go.ke) if you do not have an account. Select 'Department of Immigration Services' → 'Passport Application'. Complete the online form with your personal details exactly as they appear on your national ID.",
    actionType: "online", timeEstimate: "30 minutes",
    institution: "eCitizen Portal / Department of Immigration Services",
    requiredDocumentsJson: JSON.stringify(["National ID (original)", "Birth certificate (for minors)", "Previous passport (if applicable)"]),
    feesJson: JSON.stringify([{ item: "Application fee (adult)", amount: "KES 4,550" }]),
    commonFailures: JSON.stringify(["Name mismatch between ID and application form", "Uploading blurry or black-and-white photos"]),
    officialUrl: "https://ecitizen.go.ke" },

  { workflowSlug: "ke-passport-new-application", stepOrder: 2, title: "Pay Passport Fee",
    description: "Pay the prescribed passport fee via M-Pesa, bank transfer, or debit/credit card through the eCitizen payment gateway. Keep your payment receipt — you will need it for collection.",
    actionType: "pay", timeEstimate: "10 minutes",
    institution: "eCitizen Payment Gateway / M-Pesa",
    requiredDocumentsJson: JSON.stringify(["eCitizen application reference number"]),
    feesJson: JSON.stringify([{ item: "Adult passport", amount: "KES 4,550" }, { item: "Minor passport", amount: "KES 3,030" }]),
    commonFailures: JSON.stringify(["Payment not reflecting on eCitizen — wait 30 minutes before contacting support"]),
    officialUrl: "https://ecitizen.go.ke" },

  { workflowSlug: "ke-passport-new-application", stepOrder: 3, title: "Attend Biometric Capture Appointment",
    description: "Visit the DIS office specified in your appointment letter (usually Nyayo House, Nairobi, or a regional DIS office). Bring your original national ID, payment receipt, and printed appointment letter. Your fingerprints and photo will be captured.",
    actionType: "attend", timeEstimate: "2–4 hours (including queuing)",
    institution: "Department of Immigration Services — Nyayo House or regional office",
    requiredDocumentsJson: JSON.stringify(["Original National ID", "Printed appointment letter", "Payment receipt", "Previous passport (if applicable)"]),
    feesJson: JSON.stringify([]),
    commonFailures: JSON.stringify(["Arriving without the original ID", "Missing the appointment slot — you must reschedule online"]),
    officialUrl: "https://immigration.go.ke" },

  { workflowSlug: "ke-passport-new-application", stepOrder: 4, title: "Collect Your Passport",
    description: "After 21 working days, check your eCitizen account for a 'Ready for Collection' notification. Visit the DIS office with your original national ID and collection slip. Your passport will be handed to you in person — it cannot be collected by a third party without a notarised letter of authority.",
    actionType: "attend", timeEstimate: "1–2 hours",
    institution: "Department of Immigration Services",
    requiredDocumentsJson: JSON.stringify(["Original National ID", "Collection slip (printed from eCitizen)"]),
    feesJson: JSON.stringify([]),
    commonFailures: JSON.stringify(["Attempting to collect without the original ID", "Collecting before the 'Ready' notification"]),
    officialUrl: "https://immigration.go.ke" },

  // ── ke-passport-renewal (3 steps) ────────────────────────────────────────
  { workflowSlug: "ke-passport-renewal", stepOrder: 1, title: "Apply Online via eCitizen",
    description: "Log in to eCitizen and select 'Passport Renewal'. Upload a scanned copy of your current/expired passport, national ID, and a recent passport photo. Complete the renewal form.",
    actionType: "online", timeEstimate: "20 minutes",
    institution: "eCitizen Portal",
    requiredDocumentsJson: JSON.stringify(["Current/expired passport (original)", "National ID (original)", "Recent passport-size photo (white background)"]),
    feesJson: JSON.stringify([{ item: "Renewal fee", amount: "KES 4,550" }]),
    commonFailures: JSON.stringify(["Submitting a photo that does not meet DIS specifications (must be white background, no glasses)"]),
    officialUrl: "https://ecitizen.go.ke" },

  { workflowSlug: "ke-passport-renewal", stepOrder: 2, title: "Pay Renewal Fee & Attend Biometrics",
    description: "Pay the renewal fee via eCitizen. Attend your biometric appointment at the designated DIS office. Surrender your old passport at the counter.",
    actionType: "attend", timeEstimate: "2–3 hours",
    institution: "Department of Immigration Services",
    requiredDocumentsJson: JSON.stringify(["Old passport (to be surrendered)", "National ID", "Payment receipt"]),
    feesJson: JSON.stringify([{ item: "Renewal fee", amount: "KES 4,550" }]),
    commonFailures: JSON.stringify(["Forgetting to bring the old passport for surrender"]),
    officialUrl: "https://immigration.go.ke" },

  { workflowSlug: "ke-passport-renewal", stepOrder: 3, title: "Collect Renewed Passport",
    description: "After 14 working days, collect your renewed passport from the DIS office. Your old passport will be returned to you with cancellation holes.",
    actionType: "attend", timeEstimate: "1 hour",
    institution: "Department of Immigration Services",
    requiredDocumentsJson: JSON.stringify(["National ID", "Collection slip"]),
    feesJson: JSON.stringify([]),
    commonFailures: JSON.stringify(["Collecting without the collection slip"]),
    officialUrl: "https://immigration.go.ke" },

  // ── ke-visa-application (3 steps) ────────────────────────────────────────
  { workflowSlug: "ke-visa-application", stepOrder: 1, title: "Apply Online at evisa.go.ke",
    description: "Visit evisa.go.ke and create an account. Select the visa type (tourist, business, transit, or student). Complete the application form with your personal details, travel itinerary, and accommodation details.",
    actionType: "online", timeEstimate: "30 minutes",
    institution: "Kenya e-Visa Portal (evisa.go.ke)",
    requiredDocumentsJson: JSON.stringify(["Valid passport (6+ months validity, 2 blank pages)", "Passport-size photo", "Return flight ticket or itinerary", "Hotel booking or invitation letter", "Bank statement (last 3 months)", "Yellow fever vaccination certificate (if applicable)"]),
    feesJson: JSON.stringify([{ item: "Single entry visa", amount: "USD 51" }, { item: "East Africa Tourist Visa", amount: "USD 100" }]),
    commonFailures: JSON.stringify(["Passport with less than 6 months validity", "Missing yellow fever certificate for travellers from endemic countries"]),
    officialUrl: "https://evisa.go.ke" },

  { workflowSlug: "ke-visa-application", stepOrder: 2, title: "Pay Visa Fee",
    description: "Pay the visa fee online using a Visa, Mastercard, or American Express card. Keep the payment confirmation reference number.",
    actionType: "pay", timeEstimate: "10 minutes",
    institution: "Kenya e-Visa Payment Gateway",
    requiredDocumentsJson: JSON.stringify(["Credit/debit card (Visa, Mastercard, or Amex)"]),
    feesJson: JSON.stringify([{ item: "Single entry visa", amount: "USD 51" }]),
    commonFailures: JSON.stringify(["Card declined — use a card with international payments enabled"]),
    officialUrl: "https://evisa.go.ke" },

  { workflowSlug: "ke-visa-application", stepOrder: 3, title: "Receive e-Visa Approval",
    description: "Your e-Visa will be emailed within 3 working days. Print the approval letter and carry it with you when travelling to Kenya. Present it at the port of entry.",
    actionType: "wait", timeEstimate: "1–3 working days",
    institution: "Department of Immigration Services",
    requiredDocumentsJson: JSON.stringify(["Printed e-Visa approval letter"]),
    feesJson: JSON.stringify([]),
    commonFailures: JSON.stringify(["Not checking spam/junk folder for the approval email"]),
    officialUrl: "https://evisa.go.ke" },

  // ── ke-work-permit-class-g (4 steps) ─────────────────────────────────────
  { workflowSlug: "ke-work-permit-class-g", stepOrder: 1, title: "Employer Applies on eCitizen",
    description: "Your Kenyan employer must log in to eCitizen and apply for a Class G Work Permit on your behalf. The employer must demonstrate that the position could not be filled by a qualified Kenyan citizen.",
    actionType: "online", timeEstimate: "1 hour",
    institution: "eCitizen Portal / Department of Immigration Services",
    requiredDocumentsJson: JSON.stringify(["Employer's Certificate of Incorporation", "KRA PIN Certificate", "Business Permit", "Job advertisement evidence (showing the role was advertised locally)", "Applicant's CV and academic certificates", "Applicant's passport (copy)", "Signed employment contract"]),
    feesJson: JSON.stringify([{ item: "Class G Work Permit (2 years)", amount: "KES 200,000" }]),
    commonFailures: JSON.stringify(["Missing evidence that the role was advertised to Kenyan citizens first"]),
    officialUrl: "https://ecitizen.go.ke" },

  { workflowSlug: "ke-work-permit-class-g", stepOrder: 2, title: "Pay Work Permit Fee",
    description: "Pay the KES 200,000 work permit fee via eCitizen. This fee is legally the employer's responsibility.",
    actionType: "pay", timeEstimate: "30 minutes",
    institution: "eCitizen Payment Gateway",
    requiredDocumentsJson: JSON.stringify(["eCitizen application reference number"]),
    feesJson: JSON.stringify([{ item: "Class G Work Permit (2 years)", amount: "KES 200,000" }, { item: "Alien Card", amount: "KES 5,000" }]),
    commonFailures: JSON.stringify(["Employer attempting to pass the fee to the employee — this is illegal"]),
    officialUrl: "https://ecitizen.go.ke" },

  { workflowSlug: "ke-work-permit-class-g", stepOrder: 3, title: "DIS Review & Approval",
    description: "DIS reviews the application and may request additional documents. Processing takes 30–90 days. You will receive a notification via eCitizen when a decision is made.",
    actionType: "wait", timeEstimate: "30–90 days",
    institution: "Department of Immigration Services",
    requiredDocumentsJson: JSON.stringify([]),
    feesJson: JSON.stringify([]),
    commonFailures: JSON.stringify(["Application rejected due to incomplete documents — respond to DIS requests promptly"]),
    officialUrl: "https://immigration.go.ke" },

  { workflowSlug: "ke-work-permit-class-g", stepOrder: 4, title: "Collect Work Permit & Apply for Alien Card",
    description: "Collect the approved work permit from DIS Nyayo House. Apply for an Alien Card (required for all foreign nationals residing in Kenya for more than 90 days) at the same office.",
    actionType: "attend", timeEstimate: "1 day",
    institution: "Department of Immigration Services — Nyayo House",
    requiredDocumentsJson: JSON.stringify(["Passport (original)", "eCitizen approval notification", "2 passport photos"]),
    feesJson: JSON.stringify([{ item: "Alien Card", amount: "KES 5,000" }]),
    commonFailures: JSON.stringify(["Forgetting to apply for the Alien Card — it is a separate requirement"]),
    officialUrl: "https://immigration.go.ke" },

  // ── ke-refugee-registration-unhcr (4 steps) ───────────────────────────────
  { workflowSlug: "ke-refugee-registration-unhcr", stepOrder: 1, title: "Present Yourself to UNHCR or DAS",
    description: "Go to the UNHCR Kenya office (Gigiri, Nairobi) or the Department of Refugee Services (DRS) office. Declare your intention to seek asylum. You will be given an appointment for registration.",
    actionType: "attend", timeEstimate: "1 day",
    institution: "UNHCR Kenya / Department of Refugee Services",
    requiredDocumentsJson: JSON.stringify(["Any identity documents from your country of origin (passport, ID, birth certificate)", "Evidence of persecution if available"]),
    feesJson: JSON.stringify([{ item: "Registration fee", amount: "Free" }]),
    commonFailures: JSON.stringify(["Delaying registration — present yourself as soon as possible after arrival"]),
    officialUrl: "https://www.unhcr.org/ke" },

  { workflowSlug: "ke-refugee-registration-unhcr", stepOrder: 2, title: "Refugee Registration Interview",
    description: "Attend your registration interview at UNHCR or DRS. Provide a detailed account of why you left your country and the persecution you faced. Your biometric data will be captured.",
    actionType: "attend", timeEstimate: "Half day",
    institution: "UNHCR Kenya",
    requiredDocumentsJson: JSON.stringify(["Any available identity documents", "Evidence of persecution (if available)"]),
    feesJson: JSON.stringify([]),
    commonFailures: JSON.stringify(["Inconsistent statements — be truthful and consistent in your account"]),
    officialUrl: "https://www.unhcr.org/ke" },

  { workflowSlug: "ke-refugee-registration-unhcr", stepOrder: 3, title: "Refugee Status Determination (RSD)",
    description: "UNHCR or the Refugee Status Determination (RSD) committee will review your case and make a decision on whether you qualify for refugee status. This process can take 3–12 months.",
    actionType: "wait", timeEstimate: "3–12 months",
    institution: "UNHCR Kenya / Refugee Status Determination Committee",
    requiredDocumentsJson: JSON.stringify([]),
    feesJson: JSON.stringify([]),
    commonFailures: JSON.stringify(["Missing your RSD interview — it will result in a negative decision by default"]),
    officialUrl: "https://www.unhcr.org/ke" },

  { workflowSlug: "ke-refugee-registration-unhcr", stepOrder: 4, title: "Receive Refugee ID Card",
    description: "If your RSD is positive, you will receive a Refugee ID card from DRS. This card is your primary protection document in Kenya. If your RSD is negative, you have the right to appeal within 30 days.",
    actionType: "attend", timeEstimate: "1 day",
    institution: "Department of Refugee Services",
    requiredDocumentsJson: JSON.stringify(["UNHCR registration certificate"]),
    feesJson: JSON.stringify([]),
    commonFailures: JSON.stringify(["Not appealing a negative decision within the 30-day window"]),
    officialUrl: "https://www.unhcr.org/ke" },

  // ── ke-citizenship-by-registration (4 steps) ─────────────────────────────
  { workflowSlug: "ke-citizenship-by-registration", stepOrder: 1, title: "Obtain & Complete Application Form",
    description: "Collect Form 2 (Application for Citizenship by Registration) from DIS Nyayo House or download it from immigration.go.ke. Complete all sections accurately.",
    actionType: "submit", timeEstimate: "1 hour",
    institution: "Department of Immigration Services",
    requiredDocumentsJson: JSON.stringify(["Completed Form 2", "Valid passport (certified copy)", "Kenyan spouse's National ID and birth certificate", "Marriage certificate (certified copy)", "Proof of 3 years of marriage", "Police clearance certificate from country of origin", "4 passport photos"]),
    feesJson: JSON.stringify([{ item: "Application fee", amount: "KES 5,000" }]),
    commonFailures: JSON.stringify(["Submitting uncertified copies", "Missing the police clearance certificate"]),
    officialUrl: "https://immigration.go.ke" },

  { workflowSlug: "ke-citizenship-by-registration", stepOrder: 2, title: "Submit Application at DIS Nyayo House",
    description: "Submit your completed Form 2 and all supporting documents at the DIS Citizenship Section, Nyayo House, Nairobi. Pay the application fee and receive an acknowledgement receipt.",
    actionType: "attend", timeEstimate: "Half day",
    institution: "Department of Immigration Services — Nyayo House, Nairobi",
    requiredDocumentsJson: JSON.stringify(["All documents listed in Step 1", "Application fee payment"]),
    feesJson: JSON.stringify([{ item: "Application fee", amount: "KES 5,000" }]),
    commonFailures: JSON.stringify(["Incomplete document set — DIS will reject the application at the counter"]),
    officialUrl: "https://immigration.go.ke" },

  { workflowSlug: "ke-citizenship-by-registration", stepOrder: 3, title: "Attend Citizenship Interview",
    description: "You will be called for an interview with a DIS citizenship officer. The interview assesses your knowledge of Kenya, your ties to Kenya, and the genuineness of your application.",
    actionType: "attend", timeEstimate: "Half day",
    institution: "Department of Immigration Services",
    requiredDocumentsJson: JSON.stringify(["Original passport", "Original marriage certificate", "Acknowledgement receipt"]),
    feesJson: JSON.stringify([]),
    commonFailures: JSON.stringify(["Inability to demonstrate genuine ties to Kenya"]),
    officialUrl: "https://immigration.go.ke" },

  { workflowSlug: "ke-citizenship-by-registration", stepOrder: 4, title: "Collect Certificate of Registration",
    description: "After 3–6 months, collect your Certificate of Registration as a Kenyan Citizen from DIS Nyayo House. You may then apply for a Kenyan National ID and passport.",
    actionType: "attend", timeEstimate: "1 day",
    institution: "Department of Immigration Services",
    requiredDocumentsJson: JSON.stringify(["Acknowledgement receipt", "Original passport"]),
    feesJson: JSON.stringify([]),
    commonFailures: JSON.stringify(["Not applying for a Kenyan National ID promptly after receiving the certificate"]),
    officialUrl: "https://immigration.go.ke" },

  // ── ke-emergency-travel-document (3 steps) ────────────────────────────────
  { workflowSlug: "ke-emergency-travel-document", stepOrder: 1, title: "Report Loss & Obtain Police Report",
    description: "Report the loss or theft of your passport to the local police in the country where it was lost. Obtain a police report (OB number). Contact the nearest Kenyan embassy or consulate immediately.",
    actionType: "call", timeEstimate: "1 day",
    institution: "Local police / Nearest Kenyan Embassy or Consulate",
    requiredDocumentsJson: JSON.stringify(["Any remaining identity documents (driving licence, national ID copy)", "Police report (OB number)"]),
    feesJson: JSON.stringify([]),
    commonFailures: JSON.stringify(["Delaying the police report — this weakens your application"]),
    officialUrl: "https://mfa.go.ke/embassies" },

  { workflowSlug: "ke-emergency-travel-document", stepOrder: 2, title: "Apply at Kenyan Embassy or DIS",
    description: "Visit the nearest Kenyan embassy or high commission with your police report, any remaining ID documents, and 2 passport photos. Complete the emergency travel document application form.",
    actionType: "attend", timeEstimate: "1 day",
    institution: "Kenyan Embassy / High Commission / DIS Nyayo House",
    requiredDocumentsJson: JSON.stringify(["Police report", "Any remaining identity documents", "2 passport photos", "Completed application form", "Evidence of Kenyan citizenship (birth certificate, old passport copy, national ID copy)"]),
    feesJson: JSON.stringify([{ item: "Emergency Travel Document", amount: "KES 1,000 or equivalent" }]),
    commonFailures: JSON.stringify(["Insufficient evidence of Kenyan citizenship"]),
    officialUrl: "https://immigration.go.ke" },

  { workflowSlug: "ke-emergency-travel-document", stepOrder: 3, title: "Receive Emergency Travel Document & Apply for Replacement Passport",
    description: "Collect your Emergency Travel Document from the embassy or DIS. Use it to travel home or to your destination. On return to Kenya, apply for a replacement passport immediately.",
    actionType: "attend", timeEstimate: "1–3 days",
    institution: "Kenyan Embassy / DIS",
    requiredDocumentsJson: JSON.stringify([]),
    feesJson: JSON.stringify([]),
    commonFailures: JSON.stringify(["Using the emergency document beyond its validity period"]),
    officialUrl: "https://immigration.go.ke" },
];

for (const step of workflowSteps) {
  const wfId = wfIds[step.workflowSlug];
  await db.execute(
    `INSERT IGNORE INTO ckm_workflow_steps
       (workflowId, title, description, stepOrder, isMandatory, actionType,
        timeEstimate, institution, requiredDocumentsJson, feesJson,
        commonFailures, officialUrl)
     VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?)`,
    [wfId, step.title, step.description, step.stepOrder, step.actionType,
     step.timeEstimate, step.institution,
     JSON.stringify(step.requiredDocumentsJson ? JSON.parse(step.requiredDocumentsJson) : []),
     JSON.stringify(step.feesJson ? JSON.parse(step.feesJson) : []),
     JSON.stringify(step.commonFailures ? JSON.parse(step.commonFailures) : []),
     step.officialUrl]
  );
}
console.log(`  ✓ ${workflowSteps.length} workflow steps inserted`);

// ═══════════════════════════════════════════════════════════════════════════════
// 8. SERVICES
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n🔧 8. Services…");

const services = [
  { slug: "ke-svc-passport-new",        name: "New Passport Application",          orgSlug: "department-of-immigration-services-ke",          wfSlug: "ke-passport-new-application",    serviceType: "administrative" },
  { slug: "ke-svc-passport-renewal",    name: "Passport Renewal",                  orgSlug: "department-of-immigration-services-ke",          wfSlug: "ke-passport-renewal",            serviceType: "administrative" },
  { slug: "ke-svc-visa-application",    name: "Kenya e-Visa Application",          orgSlug: "department-of-immigration-services-ke",          wfSlug: "ke-visa-application",            serviceType: "administrative" },
  { slug: "ke-svc-work-permit-g",       name: "Class G Work Permit",               orgSlug: "department-of-immigration-services-ke",          wfSlug: "ke-work-permit-class-g",         serviceType: "administrative" },
  { slug: "ke-svc-refugee-registration","name": "Refugee Registration (UNHCR)",    orgSlug: "unhcr-kenya",                                    wfSlug: "ke-refugee-registration-unhcr",  serviceType: "legal" },
  { slug: "ke-svc-citizenship-reg",     name: "Citizenship by Registration",       orgSlug: "department-of-immigration-services-ke",          wfSlug: "ke-citizenship-by-registration", serviceType: "administrative" },
  { slug: "ke-svc-emergency-travel",    name: "Emergency Travel Document",         orgSlug: "ministry-of-foreign-diaspora-affairs-ke",        wfSlug: "ke-emergency-travel-document",   serviceType: "administrative" },
];

for (const svc of services) {
  await db.execute(
    `INSERT INTO ckm_services
       (slug, name, serviceType, availability, organisationId, workflowId,
        jurisdictionCode, isActive, schemaVersion)
     VALUES (?, ?, ?, 'available', ?, ?, 'KE', 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       organisationId = VALUES(organisationId),
       workflowId = VALUES(workflowId)`,
    [svc.slug, svc.name, svc.serviceType,
     orgIds[svc.orgSlug], wfIds[svc.wfSlug]]
  );
}
console.log(`  ✓ ${services.length} services upserted`);

// ═══════════════════════════════════════════════════════════════════════════════
// 9. LIFE EVENTS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n🎯 9. Life events…");

const lifeEvents = [
  {
    slug:        "le-passport-expired-or-expiring",
    name:        "My passport has expired or is expiring soon",
    description: "Your Kenyan passport has expired or will expire within 6 months and you need to travel or renew it.",
    urgency:     "within_30_days",
    icon:        "📘",
    wfSlugs:     ["ke-passport-renewal", "ke-passport-new-application"],
  },
  {
    slug:        "le-lost-passport-abroad",
    name:        "I lost my passport while abroad",
    description: "Your Kenyan passport has been lost or stolen while you are outside Kenya and you need to travel.",
    urgency:     "immediate",
    icon:        "🚨",
    wfSlugs:     ["ke-emergency-travel-document"],
  },
  {
    slug:        "le-foreign-national-seeking-work-ke",
    name:        "I am a foreign national offered a job in Kenya",
    description: "You are a foreign national who has received a job offer in Kenya and need a work permit to work legally.",
    urgency:     "within_90_days",
    icon:        "💼",
    wfSlugs:     ["ke-work-permit-class-g", "ke-visa-application"],
  },
  {
    slug:        "le-fleeing-persecution-seeking-asylum",
    name:        "I am fleeing persecution and seeking asylum in Kenya",
    description: "You have fled your country due to persecution, conflict, or serious human rights violations and are seeking protection in Kenya.",
    urgency:     "immediate",
    icon:        "🏕️",
    wfSlugs:     ["ke-refugee-registration-unhcr"],
  },
  {
    slug:        "le-married-kenyan-seeking-citizenship",
    name:        "I am married to a Kenyan and want to become a citizen",
    description: "You are a foreign national married to a Kenyan citizen and wish to apply for Kenyan citizenship by registration.",
    urgency:     "anytime",
    icon:        "🇰🇪",
    wfSlugs:     ["ke-citizenship-by-registration"],
  },
];

for (const le of lifeEvents) {
  const relatedWfIds = le.wfSlugs.map(s => wfIds[s]).filter(Boolean);
  await db.execute(
    `INSERT INTO ckm_life_events
       (slug, name, description, urgency, icon, relatedWorkflowIds,
        jurisdictionCode, isActive, schemaVersion)
     VALUES (?, ?, ?, ?, ?, ?, 'KE', 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       description = VALUES(description),
       relatedWorkflowIds = VALUES(relatedWorkflowIds)`,
    [le.slug, le.name, le.description, le.urgency, le.icon,
     JSON.stringify(relatedWfIds)]
  );
}
console.log(`  ✓ ${lifeEvents.length} life events upserted`);

// ═══════════════════════════════════════════════════════════════════════════════
// 10. KNOWLEDGE ARTICLES
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n📚 10. Knowledge articles…");

const articles = [
  {
    slug:    "ke-art-passport-complete-guide",
    title:   "The Complete Guide to Kenyan Passport Applications",
    summary: "Everything you need to know about applying for, renewing, or replacing a Kenyan passport — fees, documents, timelines, and common mistakes to avoid.",
    body:    `## Kenyan Passport: Complete Citizen Guide

### Who Can Apply?
Every Kenyan citizen — by birth, descent, or registration — has the constitutional right to a passport under Article 12 of the Constitution of Kenya 2010.

### Types of Kenyan Passports
- **Standard e-Passport**: 10-year validity (adults), 5-year (minors under 18). Cost: KES 4,550 (adult), KES 3,030 (minor).
- **Emergency Travel Document**: For citizens abroad whose passport is lost/stolen. Valid for a single journey.

### How to Apply (Step by Step)
1. Register on eCitizen (ecitizen.go.ke)
2. Select Department of Immigration Services → Passport Application
3. Complete the online form — use your exact legal name from your National ID
4. Pay the fee via M-Pesa or card (KES 4,550 for adults)
5. Attend your biometric appointment at DIS Nyayo House or a regional office
6. Collect your passport after 21 working days

### Required Documents
- Original National ID (for adults 18+)
- Birth certificate (for minors)
- Previous passport (if applicable)
- Payment receipt

### Common Mistakes
- Name mismatch between the application and your National ID
- Submitting a photo that does not meet DIS specifications (must be white background, no glasses, no head covering unless for religious reasons)
- Using an agent — always apply directly on eCitizen

### Your Rights
- DIS must process your application within 21 working days
- If your application is delayed beyond 21 days, you can file a complaint via eCitizen or visit DIS in person
- You have the right to a passport without requiring justification

### Fees (2024)
| Service | Fee |
|---|---|
| Adult passport (10-year) | KES 4,550 |
| Minor passport (5-year) | KES 3,030 |
| Emergency Travel Document | KES 1,000 |`,
    plainLanguageVersion: "Every Kenyan citizen can get a passport. Apply online at ecitizen.go.ke. Pay KES 4,550 for adults. Go to Nyayo House for fingerprints. Collect your passport after 21 working days. Do not use agents.",
    relatedLawSlugs:  ["kenya-citizenship-immigration-act-2011", "constitution-kenya-2010-citizenship"],
    relatedWfSlugs:   ["ke-passport-new-application", "ke-passport-renewal", "ke-emergency-travel-document"],
    relatedOrgSlugs:  ["department-of-immigration-services-ke"],
  },
  {
    slug:    "ke-art-visa-guide",
    title:   "Kenya Visa Guide for Foreign Nationals",
    summary: "How to apply for a Kenya e-Visa, which nationalities require a visa, types of visas available, fees, and what to do if your visa is refused.",
    body:    `## Kenya Visa Guide

### Does My Nationality Require a Visa?
Kenya operates an e-Visa system. Most foreign nationals require a visa to enter Kenya. Citizens of EAC partner states (Uganda, Tanzania, Rwanda, Burundi, South Sudan, DRC) and some other countries are exempt. Check the current visa exemption list at immigration.go.ke.

### Types of Kenya Visas
- **Tourist Visa**: Single entry, valid 90 days. USD 51.
- **Business Visa**: Single entry, valid 90 days. USD 51.
- **Transit Visa**: For passengers transiting through Kenya. USD 20.
- **East Africa Tourist Visa**: Covers Kenya, Uganda, and Rwanda. USD 100.
- **Student Visa**: For students enrolled at Kenyan institutions.

### How to Apply
1. Go to evisa.go.ke
2. Create an account and complete the application form
3. Upload required documents (passport copy, photo, flight ticket, hotel booking)
4. Pay the fee online (Visa, Mastercard, or Amex)
5. Receive your e-Visa approval by email within 3 working days
6. Print the approval letter and carry it when travelling

### Required Documents
- Valid passport (minimum 6 months validity, 2 blank pages)
- Passport-size photo (white background)
- Return flight ticket or confirmed itinerary
- Hotel booking or invitation letter
- Bank statement (last 3 months)
- Yellow fever vaccination certificate (if travelling from an endemic country)

### Your Rights
- You have the right to a visa decision within 3 working days
- A refusal must state the reason
- You may reapply with additional supporting documents

### Important Notes
- Kenya does NOT offer visa on arrival for most nationalities — apply online before travelling
- Overstaying your visa is a criminal offence — fines and deportation apply`,
    plainLanguageVersion: "Most foreigners need a visa to enter Kenya. Apply online at evisa.go.ke before you travel. Pay USD 51 for a tourist visa. You will get an email with your visa approval in 3 days. Print it and carry it when you travel.",
    relatedLawSlugs:  ["kenya-citizenship-immigration-act-2011", "kenya-passport-regulations-2012"],
    relatedWfSlugs:   ["ke-visa-application"],
    relatedOrgSlugs:  ["department-of-immigration-services-ke"],
  },
  {
    slug:    "ke-art-refugee-rights-guide",
    title:   "Refugee Rights in Kenya: What You Are Entitled To",
    summary: "Your rights as a refugee or asylum seeker in Kenya — registration, protection, non-refoulement, appeal rights, and access to services.",
    body:    `## Refugee Rights in Kenya

### The Law Protects You
Kenya's Refugees Act 2021 and the 1951 UN Refugee Convention (which Kenya has ratified) protect refugees and asylum seekers. The most important principle is **non-refoulement** — Kenya cannot return you to a country where you face persecution.

### Your Right to Register
You have the right to register with UNHCR Kenya and the Department of Refugee Services (DRS). Registration is **free** — do not pay anyone to register you.

### Refugee Status Determination (RSD)
After registration, your case will be assessed in an RSD interview. You have the right to:
- Be heard fairly
- Have an interpreter if needed
- Receive a written decision
- Appeal a negative decision within 30 days

### Your Rights as a Recognised Refugee
- Right to remain in Kenya and not be deported
- Right to work (with a work permit)
- Right to education for your children
- Right to access healthcare
- Right to a travel document (Convention Travel Document)

### Important Contacts
- UNHCR Kenya: +254 20 7625721 | unhcr.org/ke
- Department of Refugee Services: Jogoo House B, Nairobi
- Refugee Consortium of Kenya (legal aid): rckenya.org

### What to Do If You Are Threatened with Deportation
Contact UNHCR Kenya immediately. You have the right to legal representation and to appeal any deportation order.`,
    plainLanguageVersion: "If you fled your country because of danger, you can ask for protection in Kenya. Go to UNHCR Kenya (Gigiri, Nairobi) to register. Registration is free. You have the right to stay in Kenya while your case is decided. You can appeal if your case is rejected.",
    relatedLawSlugs:  ["refugees-act-2021"],
    relatedWfSlugs:   ["ke-refugee-registration-unhcr"],
    relatedOrgSlugs:  ["unhcr-kenya"],
  },
  {
    slug:    "ke-art-citizenship-guide",
    title:   "How to Become a Kenyan Citizen: Registration and Naturalisation",
    summary: "The pathways to Kenyan citizenship — by birth, descent, registration (for spouses), and naturalisation — requirements, fees, and timelines.",
    body:    `## Becoming a Kenyan Citizen

### Pathways to Citizenship (Constitution, Articles 12–18)
1. **By Birth**: Born in Kenya to at least one Kenyan parent.
2. **By Descent**: Born outside Kenya to a Kenyan parent.
3. **By Registration**: Spouse of a Kenyan citizen (married 3+ years), adult child of a Kenyan citizen, or stateless person born in Kenya.
4. **By Naturalisation**: Lawfully resident in Kenya for 7+ years.

### Citizenship by Registration (Most Common for Foreign Spouses)
**Eligibility**: Married to a Kenyan citizen for at least 3 years.

**Documents Required**:
- Completed Form 2 (from DIS)
- Valid passport
- Kenyan spouse's National ID and birth certificate
- Certified marriage certificate
- Proof of 3 years of marriage (joint bank statements, utility bills, etc.)
- Police clearance from your country of origin
- 4 passport photos

**Fee**: KES 5,000

**Timeline**: 3–6 months

### After Receiving Your Certificate
You may apply for a Kenyan National ID and passport. You must renounce your previous citizenship within 3 years unless your country of origin permits dual citizenship.

### Dual Citizenship
Kenya permits dual citizenship under Article 16 of the Constitution. You do not need to renounce your Kenyan citizenship to acquire another nationality.`,
    plainLanguageVersion: "If you are married to a Kenyan for 3 years or more, you can apply to become a Kenyan citizen. Go to DIS Nyayo House with your marriage certificate and your spouse's Kenyan ID. Pay KES 5,000. It takes 3–6 months.",
    relatedLawSlugs:  ["kenya-citizenship-immigration-act-2011", "constitution-kenya-2010-citizenship"],
    relatedWfSlugs:   ["ke-citizenship-by-registration"],
    relatedOrgSlugs:  ["department-of-immigration-services-ke"],
  },
  {
    slug:    "ke-art-work-permit-guide",
    title:   "Work Permits in Kenya: A Guide for Foreign Nationals and Employers",
    summary: "How to obtain a Class G work permit in Kenya — who applies, required documents, fees, timelines, and what happens if your permit is refused.",
    body:    `## Work Permits in Kenya

### Who Needs a Work Permit?
Any foreign national working in Kenya for more than 3 months requires a valid work permit. Working without a permit is a criminal offence under the Kenya Citizenship and Immigration Act 2011.

### Types of Work Permits
- **Class G**: For specific employment with a named employer. Most common. Valid 2 years, renewable.
- **Class I**: For investors. Requires a minimum investment of USD 100,000.
- **Class M**: For dependants of permit holders (does not authorise work).
- **Special Pass**: Temporary authority to work while a permit is being processed.

### How to Apply for a Class G Permit
**The employer must apply on your behalf** via eCitizen. The employer must demonstrate that no qualified Kenyan citizen is available for the role.

**Required Documents**:
- Employer's Certificate of Incorporation, KRA PIN, Business Permit
- Evidence that the role was advertised to Kenyan citizens (job advertisement)
- Applicant's CV, academic certificates, and professional qualifications
- Applicant's passport copy
- Signed employment contract

**Fee**: KES 200,000 (employer's responsibility) + KES 5,000 for Alien Card

**Timeline**: 30–90 days

### Your Rights
- Your employer must pay the work permit fee — it is illegal for them to pass this cost to you
- You have the right to appeal a refusal within 30 days
- You must be issued an Alien Card (required for all foreign nationals residing in Kenya 90+ days)

### Renewing Your Permit
Apply for renewal 3 months before expiry via eCitizen. The renewal fee is the same as the initial fee.`,
    plainLanguageVersion: "If you are a foreigner working in Kenya, you need a work permit. Your employer must apply for it on eCitizen and pay KES 200,000. It takes 1–3 months. You also need an Alien Card (KES 5,000). Do not work without a permit.",
    relatedLawSlugs:  ["kenya-citizenship-immigration-act-2011", "kenya-passport-regulations-2012"],
    relatedWfSlugs:   ["ke-work-permit-class-g"],
    relatedOrgSlugs:  ["department-of-immigration-services-ke", "kenya-citizens-foreign-nationals-management-ke"],
  },
];

for (const art of articles) {
  const relatedLawIds    = art.relatedLawSlugs.map(s => lawIds[s]).filter(Boolean);
  const relatedWfIds     = art.relatedWfSlugs.map(s => wfIds[s]).filter(Boolean);
  const relatedOrgIds    = art.relatedOrgSlugs.map(s => orgIds[s]).filter(Boolean);

  await db.execute(
    `INSERT INTO ckm_knowledge_articles
       (slug, title, summary, body, plainLanguageVersion,
        relatedLawIds, relatedWorkflowIds, relatedOrganisationIds,
        jurisdictionCode, isActive, schemaVersion)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'KE', 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       summary = VALUES(summary),
       body = VALUES(body)`,
    [art.slug, art.title, art.summary, art.body, art.plainLanguageVersion,
     JSON.stringify(relatedLawIds), JSON.stringify(relatedWfIds),
     JSON.stringify(relatedOrgIds)]
  );
}
console.log(`  ✓ ${articles.length} knowledge articles upserted`);

// ═══════════════════════════════════════════════════════════════════════════════
// 11. OFFLINE PACK
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n📦 11. Offline pack…");

const wfIdValues  = Object.values(wfIds);
const orgIdValues = Object.values(orgIds);
const expiresAt   = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
  .toISOString().slice(0, 19).replace("T", " ");

await db.execute(
  `INSERT INTO ckm_offline_packs
     (version, jurisdictionCode, sizeKb, includedWorkflowIds, includedContactIds,
      includedEmergencyIds, expiresAt, isActive, schemaVersion, metadata)
   VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1, ?)`,
  [
    "kp10.0.0",
    6144,
    JSON.stringify(wfIdValues),
    JSON.stringify(orgIdValues),
    JSON.stringify([]),
    expiresAt,
    JSON.stringify({
      label:       "Kenya Immigration & Foreign Affairs Offline Pack",
      domain:      "immigration",
      description: "Offline knowledge pack for immigration and foreign affairs workflows — passports, visas, work permits, refugee registration, citizenship, and emergency travel documents.",
      workflows:   ["ke-passport-new-application", "ke-passport-renewal", "ke-visa-application", "ke-work-permit-class-g", "ke-refugee-registration-unhcr", "ke-citizenship-by-registration", "ke-emergency-travel-document"],
    }),
  ]
);
console.log("  ✓ Offline pack ke-immigration-offline-pack (kp10.0.0) inserted");

// ═══════════════════════════════════════════════════════════════════════════════
// DONE
// ═══════════════════════════════════════════════════════════════════════════════
await db.end();
console.log("\n✅ KP10 — Immigration & Foreign Affairs seed complete.");
console.log("   Populated: 8 taxonomy categories, 5 organisations, 6 locations,");
console.log("   8 contacts, 5 laws, 7 workflows, 27 workflow steps,");
console.log("   7 services, 5 life events, 5 knowledge articles, 1 offline pack.");
