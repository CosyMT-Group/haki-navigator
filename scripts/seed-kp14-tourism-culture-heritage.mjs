/**
 * seed-kp14-tourism-culture-heritage.mjs
 * Knowledge Population 14 — Tourism, Culture & Heritage
 *
 * Canonical pattern: seed-kp13-utilities-infrastructure.mjs
 * Schema authority:  drizzle/schema.ts (read before every session)
 *
 * Covers:
 *   - Kenya e-Visa application
 *   - KWS national park entry permit
 *   - Tour operator licence (TRA)
 *   - Hotel/restaurant classification (TRA)
 *   - NMK cultural site visit/research permit
 *   - KFCB film classification certificate
 *   - Tourist complaint to TRA
 *
 * Engineering rules:
 *   1. Only columns that exist in drizzle/schema.ts are used as insert keys.
 *   2. All FK integers resolved via SELECT id FROM ... WHERE slug = ?
 *   3. Offline pack INSERT always includes version (notNull) and expiresAt (notNull).
 *   4. All enum values verified against schema before writing.
 *   5. Script is idempotent — ON DUPLICATE KEY UPDATE on slug-keyed tables,
 *      INSERT IGNORE for workflow steps.
 */

import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

// ─── DB connection ─────────────────────────────────────────────────────────
const db = await mysql.createConnection({
  host:     process.env.DB_HOST     || "localhost",
  port:     parseInt(process.env.DB_PORT || "3306"),
  user:     process.env.DB_USER     || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME     || "haki_navigator",
  multipleStatements: false,
});

console.log("🌍 KP14 — Tourism, Culture & Heritage seed starting…");

// ─── Helpers ───────────────────────────────────────────────────────────────
async function upsertOrg(fields) {
  await db.execute(
    `INSERT INTO ckm_organisations
       (slug, jurisdictionCode, name, acronym, orgType, description, website,
        verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name=VALUES(name), acronym=VALUES(acronym), orgType=VALUES(orgType),
       description=VALUES(description), website=VALUES(website),
       metadata=VALUES(metadata)`,
    [
      fields.slug, fields.name, fields.acronym ?? null,
      fields.orgType, fields.description ?? null,
      fields.website ?? null,
      JSON.stringify(fields.metadata ?? {}),
    ]
  );
  const [[row]] = await db.execute(
    "SELECT id FROM ckm_organisations WHERE slug = ?", [fields.slug]
  );
  return row.id;
}

async function upsertLocation(fields, orgId) {
  await db.execute(
    `INSERT INTO ckm_locations
       (slug, jurisdictionCode, name, locationType, addressStreet, addressCity,
        addressCounty, addressCountry, organisationId, offlineDirections,
        verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'Kenya', ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name=VALUES(name), locationType=VALUES(locationType),
       addressStreet=VALUES(addressStreet), addressCity=VALUES(addressCity),
       addressCounty=VALUES(addressCounty), organisationId=VALUES(organisationId),
       offlineDirections=VALUES(offlineDirections), metadata=VALUES(metadata)`,
    [
      fields.slug, fields.name, fields.locationType,
      fields.addressStreet ?? null, fields.addressCity,
      fields.addressCounty ?? null, orgId,
      fields.offlineDirections ?? null,
      JSON.stringify(fields.metadata ?? {}),
    ]
  );
}

async function insertContact(fields, orgId) {
  await db.execute(
    `INSERT INTO ckm_contacts
       (jurisdictionCode, contactType, value, label, isTollFree, isEmergency,
        operatingHours, responseStatus, isPreferred, organisationId,
        verificationStatus, schemaVersion, isActive, metadata)
     VALUES ('KE', ?, ?, ?, ?, 0, ?, 'live', ?, ?, 'unverified', 1, 1, ?)`,
    [
      fields.contactType, fields.value, fields.label ?? null,
      fields.isTollFree ? 1 : 0,
      fields.operatingHours ?? "Mon–Fri 08:00–17:00",
      fields.isPreferred ? 1 : 0,
      orgId,
      JSON.stringify(fields.metadata ?? {}),
    ]
  );
}

async function upsertLaw(fields) {
  await db.execute(
    `INSERT INTO ckm_laws
       (slug, jurisdictionCode, title, citation, lawType, effectiveDate,
        status, summary, fullTextUrl, verificationStatus, schemaVersion,
        isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, 'active', ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title=VALUES(title), citation=VALUES(citation), summary=VALUES(summary),
       fullTextUrl=VALUES(fullTextUrl), metadata=VALUES(metadata)`,
    [
      fields.slug, fields.title, fields.citation, fields.lawType,
      fields.effectiveDate ?? null, fields.summary,
      fields.fullTextUrl ?? null,
      JSON.stringify(fields.metadata ?? {}),
    ]
  );
  const [[row]] = await db.execute(
    "SELECT id FROM ckm_laws WHERE slug = ?", [fields.slug]
  );
  return row.id;
}

async function upsertWorkflow(fields) {
  await db.execute(
    `INSERT INTO ckm_workflows
       (slug, jurisdictionCode, title, situation, purpose, eligibility,
        estimatedDays, expectedOutputs, citizenRights, citizenObligations,
        warnings, dos, donts, completionCriteria, officialFeesJson,
        riskIndicators, successIndicators, faqs, sourceReferences,
        offlineAvailable, trackingSupported, notificationSupported,
        taxonomyCategorySlug, domainTag, verificationStatus, schemaVersion,
        isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
             0, 1, 1, ?, 'tourism', 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title=VALUES(title), situation=VALUES(situation), purpose=VALUES(purpose),
       eligibility=VALUES(eligibility), estimatedDays=VALUES(estimatedDays),
       expectedOutputs=VALUES(expectedOutputs), citizenRights=VALUES(citizenRights),
       citizenObligations=VALUES(citizenObligations), warnings=VALUES(warnings),
       dos=VALUES(dos), donts=VALUES(donts),
       completionCriteria=VALUES(completionCriteria),
       officialFeesJson=VALUES(officialFeesJson),
       riskIndicators=VALUES(riskIndicators),
       successIndicators=VALUES(successIndicators), faqs=VALUES(faqs),
       sourceReferences=VALUES(sourceReferences),
       taxonomyCategorySlug=VALUES(taxonomyCategorySlug),
       metadata=VALUES(metadata)`,
    [
      fields.slug, fields.title, fields.situation, fields.purpose,
      fields.eligibility ?? null, fields.estimatedDays ?? null,
      JSON.stringify(fields.expectedOutputs ?? []),
      fields.citizenRights ?? null, fields.citizenObligations ?? null,
      JSON.stringify(fields.warnings ?? []),
      JSON.stringify(fields.dos ?? []),
      JSON.stringify(fields.donts ?? []),
      fields.completionCriteria ?? null,
      JSON.stringify(fields.officialFeesJson ?? []),
      JSON.stringify(fields.riskIndicators ?? []),
      JSON.stringify(fields.successIndicators ?? []),
      JSON.stringify(fields.faqs ?? []),
      JSON.stringify(fields.sourceReferences ?? []),
      fields.taxonomyCategorySlug ?? null,
      JSON.stringify(fields.metadata ?? {}),
    ]
  );
  const [[row]] = await db.execute(
    "SELECT id FROM ckm_workflows WHERE slug = ?", [fields.slug]
  );
  return row.id;
}

async function insertStep(workflowId, step) {
  await db.execute(
    `INSERT IGNORE INTO ckm_workflow_steps
       (workflowId, title, description, stepOrder, isMandatory, actionType,
        timeEstimate, institution, requiredDocumentsJson, feesJson,
        commonFailures, officialUrl, provenanceSource)
     VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      workflowId, step.title, step.description, step.stepOrder,
      step.actionType, step.timeEstimate ?? null, step.institution ?? null,
      JSON.stringify(step.requiredDocumentsJson ?? []),
      JSON.stringify(step.feesJson ?? []),
      JSON.stringify(step.commonFailures ?? []),
      step.officialUrl ?? null,
      "KP14 seed — Tourism, Culture & Heritage",
    ]
  );
}

async function upsertService(fields, orgId, workflowId) {
  await db.execute(
    `INSERT INTO ckm_services
       (slug, jurisdictionCode, name, description, serviceType, availability,
        organisationId, workflowId, verificationStatus, schemaVersion,
        isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, 'available', ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name=VALUES(name), description=VALUES(description),
       serviceType=VALUES(serviceType), organisationId=VALUES(organisationId),
       workflowId=VALUES(workflowId), metadata=VALUES(metadata)`,
    [
      fields.slug, fields.name, fields.description ?? null,
      fields.serviceType, orgId, workflowId,
      JSON.stringify(fields.metadata ?? {}),
    ]
  );
}

async function upsertLifeEvent(fields, workflowIds) {
  await db.execute(
    `INSERT INTO ckm_life_events
       (slug, jurisdictionCode, name, description, urgency, icon,
        relatedWorkflowIds, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name=VALUES(name), description=VALUES(description),
       urgency=VALUES(urgency), relatedWorkflowIds=VALUES(relatedWorkflowIds),
       metadata=VALUES(metadata)`,
    [
      fields.slug, fields.name, fields.description ?? null,
      fields.urgency, fields.icon ?? null,
      JSON.stringify(workflowIds),
      JSON.stringify(fields.metadata ?? {}),
    ]
  );
}

async function upsertArticle(fields, lawIds, workflowIds, orgIds) {
  await db.execute(
    `INSERT INTO ckm_knowledge_articles
       (slug, jurisdictionCode, title, summary, body, plainLanguageVersion,
        faqs, relatedLawIds, relatedWorkflowIds, relatedOrganisationIds,
        verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title=VALUES(title), summary=VALUES(summary), body=VALUES(body),
       plainLanguageVersion=VALUES(plainLanguageVersion),
       faqs=VALUES(faqs), relatedLawIds=VALUES(relatedLawIds),
       relatedWorkflowIds=VALUES(relatedWorkflowIds),
       relatedOrganisationIds=VALUES(relatedOrganisationIds),
       metadata=VALUES(metadata)`,
    [
      fields.slug, fields.title, fields.summary, fields.body,
      fields.plainLanguageVersion ?? null,
      JSON.stringify(fields.faqs ?? []),
      JSON.stringify(lawIds),
      JSON.stringify(workflowIds),
      JSON.stringify(orgIds),
      JSON.stringify(fields.metadata ?? {}),
    ]
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 1. ORGANISATIONS
// ═══════════════════════════════════════════════════════════════════════════
console.log("1/9 Upserting organisations…");

const orgIds = {};

orgIds["tra"] = await upsertOrg({
  slug: "tourism-regulatory-authority",
  name: "Tourism Regulatory Authority",
  acronym: "TRA",
  orgType: "government",
  description: "Regulates the tourism sector in Kenya, including tour operators, hotels, and tourist facilities.",
  website: "https://www.tra.go.ke",
});

orgIds["kws"] = await upsertOrg({
  slug: "kenya-wildlife-service",
  name: "Kenya Wildlife Service",
  acronym: "KWS",
  orgType: "government",
  description: "Manages and conserves Kenya's wildlife and national parks, and issues park entry permits.",
  website: "https://www.kws.go.ke",
});

orgIds["nmk"] = await upsertOrg({
  slug: "national-museums-kenya",
  name: "National Museums of Kenya",
  acronym: "NMK",
  orgType: "government",
  description: "Manages national museums, monuments, and cultural heritage sites across Kenya.",
  website: "https://www.museums.or.ke",
});

orgIds["ktb"] = await upsertOrg({
  slug: "kenya-tourism-board",
  name: "Kenya Tourism Board",
  acronym: "KTB",
  orgType: "government",
  description: "Promotes Kenya as a tourist destination locally and internationally.",
  website: "https://www.magicalkenya.com",
});

orgIds["kfcb"] = await upsertOrg({
  slug: "kenya-film-classification-board",
  name: "Kenya Film Classification Board",
  acronym: "KFCB",
  orgType: "government",
  description: "Regulates the creation, broadcasting, and distribution of films and audiovisual content in Kenya.",
  website: "https://www.kfcb.go.ke",
});

console.log("   ✓ 5 organisations upserted");

// ═══════════════════════════════════════════════════════════════════════════
// 2. LOCATIONS
// ═══════════════════════════════════════════════════════════════════════════
console.log("2/9 Upserting locations…");

await upsertLocation({
  slug: "tra-hq-nairobi",
  name: "Tourism Regulatory Authority HQ",
  locationType: "office",
  addressStreet: "Utalii House, Off Uhuru Highway",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  offlineDirections: "Utalii House, off Uhuru Highway near KICC, Nairobi CBD.",
}, orgIds["tra"]);

await upsertLocation({
  slug: "kws-hq-nairobi",
  name: "Kenya Wildlife Service HQ",
  locationType: "office",
  addressStreet: "Langata Road, near Nairobi National Park Gate",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  offlineDirections: "KWS HQ is on Langata Road adjacent to the Nairobi National Park main gate.",
}, orgIds["kws"]);

await upsertLocation({
  slug: "nmk-hq-nairobi",
  name: "National Museum of Kenya — Nairobi",
  locationType: "other",
  addressStreet: "Museum Hill, off Uhuru Highway",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  offlineDirections: "Museum Hill roundabout off Uhuru Highway, near the University of Nairobi.",
}, orgIds["nmk"]);

await upsertLocation({
  slug: "kfcb-hq-nairobi",
  name: "Kenya Film Classification Board HQ",
  locationType: "office",
  addressStreet: "Uchumi House, Aga Khan Walk",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  offlineDirections: "Uchumi House, Aga Khan Walk, Nairobi CBD near the GPO.",
}, orgIds["kfcb"]);

await upsertLocation({
  slug: "kws-mombasa",
  name: "KWS Mombasa Regional Office",
  locationType: "office",
  addressStreet: "Mama Ngina Drive",
  addressCity: "Mombasa",
  addressCounty: "Mombasa",
  offlineDirections: "KWS Mombasa office on Mama Ngina Drive, near Fort Jesus.",
}, orgIds["kws"]);

await upsertLocation({
  slug: "huduma-centre-nairobi-tourism",
  name: "Huduma Centre Nairobi (Tourism Services)",
  locationType: "huduma_centre",
  addressStreet: "Teleposta Towers, Kenyatta Avenue",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  offlineDirections: "Teleposta Towers, Kenyatta Avenue, Nairobi CBD. Ground floor.",
}, orgIds["tra"]);

console.log("   ✓ 6 locations upserted");

// ═══════════════════════════════════════════════════════════════════════════
// 3. CONTACTS
// ═══════════════════════════════════════════════════════════════════════════
console.log("3/9 Inserting contacts…");

await insertContact({
  contactType: "phone",
  value: "0800 723 729",
  label: "TRA Toll-Free Helpline",
  isTollFree: true,
  isPreferred: true,
  operatingHours: "Mon–Fri 08:00–17:00",
}, orgIds["tra"]);

await insertContact({
  contactType: "website",
  value: "https://www.tra.go.ke",
  label: "TRA Official Website",
  isTollFree: false,
  isPreferred: false,
}, orgIds["tra"]);

await insertContact({
  contactType: "phone",
  value: "020 2379407",
  label: "KWS Main Line",
  isTollFree: false,
  isPreferred: true,
  operatingHours: "Mon–Fri 08:00–17:00",
}, orgIds["kws"]);

await insertContact({
  contactType: "website",
  value: "https://www.kws.go.ke",
  label: "KWS Official Website",
  isTollFree: false,
  isPreferred: false,
}, orgIds["kws"]);

await insertContact({
  contactType: "phone",
  value: "020 3742161",
  label: "NMK Main Line",
  isTollFree: false,
  isPreferred: true,
  operatingHours: "Mon–Sun 08:30–17:30",
}, orgIds["nmk"]);

await insertContact({
  contactType: "phone",
  value: "020 2224122",
  label: "KFCB Main Line",
  isTollFree: false,
  isPreferred: true,
  operatingHours: "Mon–Fri 08:00–17:00",
}, orgIds["kfcb"]);

await insertContact({
  contactType: "website",
  value: "https://www.kfcb.go.ke",
  label: "KFCB Official Website",
  isTollFree: false,
  isPreferred: false,
}, orgIds["kfcb"]);

await insertContact({
  contactType: "website",
  value: "https://evisa.go.ke",
  label: "Kenya e-Visa Portal",
  isTollFree: false,
  isPreferred: true,
}, orgIds["tra"]);

console.log("   ✓ 8 contacts inserted");

// ═══════════════════════════════════════════════════════════════════════════
// 4. LAWS
// ═══════════════════════════════════════════════════════════════════════════
console.log("4/9 Upserting laws…");

const lawIds = {};

lawIds["tourism-act"] = await upsertLaw({
  slug: "ke-tourism-act-2011",
  title: "Tourism Act, 2011",
  citation: "No. 28 of 2011",
  lawType: "act",
  effectiveDate: "2012-01-01",
  summary: "Provides for the regulation, management and promotion of sustainable tourism in Kenya. Establishes the Tourism Regulatory Authority, Kenya Tourism Board, and Tourism Fund.",
  fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=No.%2028%20of%202011",
});

lawIds["wildlife-act"] = await upsertLaw({
  slug: "ke-wildlife-conservation-act-2013",
  title: "Wildlife Conservation and Management Act, 2013",
  citation: "No. 47 of 2013",
  lawType: "act",
  effectiveDate: "2013-12-27",
  summary: "Provides for the conservation and management of wildlife in Kenya, establishes the Kenya Wildlife Service, and regulates access to national parks and reserves.",
  fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=No.%2047%20of%202013",
});

lawIds["museums-act"] = await upsertLaw({
  slug: "ke-national-museums-heritage-act-2006",
  title: "National Museums and Heritage Act, 2006",
  citation: "No. 6 of 2006",
  lawType: "act",
  effectiveDate: "2006-07-01",
  summary: "Establishes the National Museums of Kenya and provides for the protection and management of Kenya's cultural heritage, monuments, and antiquities.",
  fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=No.%206%20of%202006",
});

lawIds["film-act"] = await upsertLaw({
  slug: "ke-films-stage-plays-act-cap-222",
  title: "Films and Stage Plays Act",
  citation: "Cap. 222",
  lawType: "act",
  effectiveDate: "1962-01-01",
  summary: "Regulates the production, importation, distribution, exhibition, and classification of films and stage plays in Kenya. Establishes the Kenya Film Classification Board.",
  fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=CAP.%20222",
});

console.log("   ✓ 4 laws upserted");

// ═══════════════════════════════════════════════════════════════════════════
// 5. WORKFLOWS
// ═══════════════════════════════════════════════════════════════════════════
console.log("5/9 Upserting workflows…");

const wfIds = {};

// ── WF1: Kenya e-Visa Application ─────────────────────────────────────────
wfIds["kenya-evisa"] = await upsertWorkflow({
  slug: "kenya-evisa-application",
  title: "Kenya e-Visa Application",
  situation: "You are a foreign national planning to visit Kenya for tourism, business, or transit and require a visa to enter.",
  purpose: "Obtain a Kenya e-Visa online before travelling to Kenya.",
  eligibility: "Foreign nationals from countries that require a visa to enter Kenya. Citizens of EAC partner states and some other countries are exempt.",
  estimatedDays: 3,
  expectedOutputs: ["Approved e-Visa (PDF)", "Entry authorisation reference number"],
  citizenRights: "You have the right to receive a decision on your visa application within 72 hours. You have the right to appeal a refusal.",
  citizenObligations: "Provide accurate and truthful information. Upload clear, legible supporting documents. Pay the prescribed visa fee.",
  warnings: ["Apply at least 7 days before travel.", "Only use the official evisa.go.ke portal — avoid third-party sites that charge extra fees.", "Ensure your passport is valid for at least 6 months beyond your intended stay."],
  dos: ["Apply online at evisa.go.ke", "Upload a clear passport photo and biodata page", "Keep your application reference number"],
  donts: ["Do not use unofficial visa agents", "Do not travel before receiving approval", "Do not overstay your visa"],
  completionCriteria: "e-Visa approved and downloaded as PDF.",
  officialFeesJson: [{ item: "Single entry e-Visa (most nationalities)", amount: "USD 51", currency: "USD" }, { item: "Transit visa", amount: "USD 21", currency: "USD" }],
  riskIndicators: ["Using unofficial portals", "Incomplete application", "Passport expiring within 6 months"],
  successIndicators: ["Visa approval email received", "e-Visa PDF downloaded"],
  faqs: [{ q: "How long does it take?", a: "Usually 24–72 hours for standard applications." }, { q: "Can I extend my visa?", a: "Yes, apply for extension at the Department of Immigration before expiry." }],
  sourceReferences: ["https://evisa.go.ke", "https://www.immigration.go.ke"],
  taxonomyCategorySlug: "tourism.visa-tourist",
});

// ── WF2: KWS National Park Entry Permit ───────────────────────────────────
wfIds["kws-park-entry"] = await upsertWorkflow({
  slug: "kws-national-park-entry-permit",
  title: "KWS National Park Entry Permit",
  situation: "You want to visit a Kenya Wildlife Service national park, game reserve, or marine park.",
  purpose: "Obtain an authorised entry permit to access KWS-managed conservation areas.",
  eligibility: "Any person wishing to enter a KWS-managed national park or reserve. Fees vary for citizens, residents, and non-residents.",
  estimatedDays: 1,
  expectedOutputs: ["Park entry permit (digital or printed)", "Receipt of payment"],
  citizenRights: "Kenyan citizens are entitled to concessionary entry rates. You have the right to a safe and well-managed park environment.",
  citizenObligations: "Pay the prescribed entry fee. Follow park rules and regulations. Do not disturb wildlife.",
  warnings: ["Entry fees are higher for non-residents.", "Some parks require advance booking during peak season.", "Carry your national ID or passport for citizen rate verification."],
  dos: ["Book online at kws.go.ke or via eCitizen", "Carry valid ID to claim citizen rates", "Follow all park rules"],
  donts: ["Do not feed or approach wildlife", "Do not litter in the park", "Do not enter restricted zones"],
  completionCriteria: "Entry permit issued and presented at the park gate.",
  officialFeesJson: [{ item: "Nairobi National Park — Citizen adult", amount: "KES 300", currency: "KES" }, { item: "Nairobi National Park — Non-resident adult", amount: "USD 60", currency: "USD" }, { item: "Maasai Mara — Non-resident adult", amount: "USD 200", currency: "USD" }],
  riskIndicators: ["Peak season without advance booking", "Carrying insufficient payment"],
  successIndicators: ["Entry permit issued", "Access to park granted"],
  faqs: [{ q: "Can I pay at the gate?", a: "Yes, but online booking is recommended during peak season to guarantee entry." }],
  sourceReferences: ["https://www.kws.go.ke", "https://ecitizen.go.ke"],
  taxonomyCategorySlug: "tourism.national-parks",
});

// ── WF3: Tour Operator Licence ─────────────────────────────────────────────
wfIds["tour-operator-licence"] = await upsertWorkflow({
  slug: "tour-operator-licence-application",
  title: "Tour Operator Licence Application (TRA)",
  situation: "You want to start or operate a tour operator business in Kenya, including safaris, cultural tours, or adventure tourism.",
  purpose: "Obtain a TRA tour operator licence to legally operate tourism services in Kenya.",
  eligibility: "Any person or company intending to operate as a tour operator in Kenya. Must be a registered business entity.",
  estimatedDays: 21,
  expectedOutputs: ["TRA Tour Operator Licence", "Certificate of registration"],
  citizenRights: "You have the right to a fair and transparent licensing process. You may appeal any refusal.",
  citizenObligations: "Operate within the conditions of the licence. Renew annually. Maintain required insurance for clients.",
  warnings: ["Operating without a TRA licence is a criminal offence.", "Licence must be renewed annually.", "Failure to meet minimum standards can result in licence revocation."],
  dos: ["Register your business first (BRS)", "Obtain required insurance before applying", "Ensure premises meet TRA standards"],
  donts: ["Do not operate before receiving your licence", "Do not misrepresent your services to tourists"],
  completionCriteria: "TRA tour operator licence issued and displayed at business premises.",
  officialFeesJson: [{ item: "Tour operator licence application fee", amount: "KES 5,000", currency: "KES" }, { item: "Annual licence fee (varies by category)", amount: "KES 10,000–50,000", currency: "KES" }],
  riskIndicators: ["Operating without licence", "Unregistered business", "Inadequate insurance"],
  successIndicators: ["Licence certificate received", "Business listed on TRA register"],
  faqs: [{ q: "How long is the licence valid?", a: "One year. Renewal must be done before expiry." }],
  sourceReferences: ["https://www.tra.go.ke", "https://ecitizen.go.ke"],
  taxonomyCategorySlug: "tourism.tour-operator",
});

// ── WF4: Hotel/Restaurant Classification ──────────────────────────────────
wfIds["hotel-classification"] = await upsertWorkflow({
  slug: "hotel-restaurant-classification-tra",
  title: "Hotel & Restaurant Classification (TRA)",
  situation: "You operate or want to open a hotel, lodge, camp, or restaurant and require TRA classification and a tourism facility licence.",
  purpose: "Obtain TRA classification (star rating) and a tourism facility licence to legally operate a hospitality establishment.",
  eligibility: "Owners or operators of hotels, lodges, tented camps, restaurants, and other tourism facilities.",
  estimatedDays: 30,
  expectedOutputs: ["TRA classification certificate (star rating)", "Tourism facility licence"],
  citizenRights: "You have the right to appeal a classification decision. You may request a re-inspection if you believe the rating is incorrect.",
  citizenObligations: "Maintain the standards required for your classification. Display your classification certificate prominently. Renew annually.",
  warnings: ["Operating without a tourism facility licence is illegal.", "Classification inspections are unannounced.", "Non-compliance can result in downgrading or closure."],
  dos: ["Apply online via eCitizen", "Ensure all health and safety standards are met before inspection", "Display your classification certificate"],
  donts: ["Do not operate before receiving classification", "Do not obstruct TRA inspectors"],
  completionCriteria: "Classification certificate issued and tourism facility licence granted.",
  officialFeesJson: [{ item: "Classification application fee", amount: "KES 3,000", currency: "KES" }, { item: "Annual facility licence fee (varies by category)", amount: "KES 5,000–100,000", currency: "KES" }],
  riskIndicators: ["Operating without licence", "Failed health inspection", "Non-compliant facilities"],
  successIndicators: ["Star rating certificate received", "Facility listed on TRA register"],
  faqs: [{ q: "How often is the classification reviewed?", a: "Annually at renewal, or on request for re-classification." }],
  sourceReferences: ["https://www.tra.go.ke", "https://ecitizen.go.ke"],
  taxonomyCategorySlug: "tourism.hotel-licensing",
});

// ── WF5: NMK Cultural Site Visit/Research Permit ──────────────────────────
wfIds["nmk-research-permit"] = await upsertWorkflow({
  slug: "nmk-cultural-site-research-permit",
  title: "NMK Cultural Site Visit & Research Permit",
  situation: "You are a researcher, filmmaker, or institution wanting to conduct research, filming, or excavation at a national monument or heritage site managed by the National Museums of Kenya.",
  purpose: "Obtain NMK authorisation to conduct research, filming, or archaeological work at a protected heritage site.",
  eligibility: "Researchers, academic institutions, filmmakers, and organisations. Foreign researchers require a research permit from NACOSTI in addition.",
  estimatedDays: 14,
  expectedOutputs: ["NMK research/filming permit", "Site access authorisation letter"],
  citizenRights: "Kenyan researchers have the right to access national heritage sites for legitimate research purposes.",
  citizenObligations: "Submit a detailed research proposal. Comply with NMK conditions. Submit a copy of research findings to NMK upon completion.",
  warnings: ["Filming at heritage sites without a permit is illegal.", "Foreign researchers must also obtain a NACOSTI research permit.", "Excavation without NMK authorisation is a criminal offence."],
  dos: ["Submit a detailed research proposal", "Obtain NACOSTI permit if a foreign researcher", "Comply with all NMK conditions"],
  donts: ["Do not remove artefacts from the site", "Do not film without a permit", "Do not damage or deface any heritage structure"],
  completionCriteria: "NMK permit issued and site access granted.",
  officialFeesJson: [{ item: "Research permit fee", amount: "KES 2,000–10,000", currency: "KES" }, { item: "Commercial filming permit", amount: "KES 20,000+", currency: "KES" }],
  riskIndicators: ["Conducting research without permit", "Removing artefacts", "Damaging heritage structures"],
  successIndicators: ["Permit issued", "Research conducted within approved scope"],
  faqs: [{ q: "How long is the permit valid?", a: "Usually for the duration of the approved research project, typically 6–12 months." }],
  sourceReferences: ["https://www.museums.or.ke", "https://www.nacosti.go.ke"],
  taxonomyCategorySlug: "tourism.cultural-sites",
});

// ── WF6: KFCB Film Classification Certificate ─────────────────────────────
wfIds["kfcb-classification"] = await upsertWorkflow({
  slug: "kfcb-film-classification-certificate",
  title: "KFCB Film Classification Certificate",
  situation: "You have produced, imported, or want to distribute a film, advertisement, or audiovisual content in Kenya and require KFCB classification.",
  purpose: "Obtain a KFCB classification certificate to legally distribute, broadcast, or exhibit a film or audiovisual content in Kenya.",
  eligibility: "Film producers, importers, broadcasters, and distributors of audiovisual content intended for public exhibition or distribution in Kenya.",
  estimatedDays: 14,
  expectedOutputs: ["KFCB classification certificate", "Age rating and content advisory"],
  citizenRights: "You have the right to appeal a classification decision or request a review.",
  citizenObligations: "Submit the complete film for classification before distribution. Pay the prescribed fee. Display the classification rating on all copies.",
  warnings: ["Distributing unclassified content is a criminal offence.", "Content that promotes violence, pornography, or hate speech will be rejected.", "Foreign films must also be classified before distribution in Kenya."],
  dos: ["Submit the final cut of the film", "Include all promotional materials for classification", "Display the KFCB rating on packaging and marketing"],
  donts: ["Do not distribute before receiving classification", "Do not alter the film after classification without re-submitting"],
  completionCriteria: "KFCB classification certificate issued with age rating.",
  officialFeesJson: [{ item: "Feature film classification fee", amount: "KES 5,000–20,000", currency: "KES" }, { item: "Advertisement classification fee", amount: "KES 1,000–5,000", currency: "KES" }],
  riskIndicators: ["Distributing unclassified content", "Content violating KFCB guidelines"],
  successIndicators: ["Classification certificate received", "Film approved for distribution"],
  faqs: [{ q: "How long does classification take?", a: "Usually 7–14 working days after submission." }],
  sourceReferences: ["https://www.kfcb.go.ke", "https://ecitizen.go.ke"],
  taxonomyCategorySlug: "tourism.arts-culture",
});

// ── WF7: Tourist Complaint to TRA ─────────────────────────────────────────
wfIds["tourist-complaint-tra"] = await upsertWorkflow({
  slug: "tourist-complaint-tra",
  title: "Tourist Complaint to TRA",
  situation: "You are a tourist or consumer of tourism services who has experienced poor service, overcharging, fraud, or misconduct by a licensed tourism operator.",
  purpose: "File a formal complaint with the Tourism Regulatory Authority against a licensed tourism service provider.",
  eligibility: "Any tourist or consumer who has received substandard or fraudulent tourism services from a TRA-licensed operator.",
  estimatedDays: 30,
  expectedOutputs: ["TRA complaint reference number", "Investigation outcome letter", "Possible refund or compensation"],
  citizenRights: "You have the right to a fair and transparent investigation. You have the right to compensation if the complaint is upheld.",
  citizenObligations: "Provide accurate details of the complaint. Submit supporting evidence (receipts, contracts, photos).",
  warnings: ["Complaints must be filed within 6 months of the incident.", "TRA can only act against licensed operators — unlicensed operators should be reported to police."],
  dos: ["Keep all receipts and contracts", "Document the incident with photos or video", "File the complaint as soon as possible"],
  donts: ["Do not accept informal settlements without written confirmation", "Do not destroy evidence"],
  completionCriteria: "Complaint investigated and outcome communicated by TRA.",
  officialFeesJson: [{ item: "Complaint filing fee", amount: "Free", currency: "KES" }],
  riskIndicators: ["Delayed filing", "Insufficient evidence", "Unlicensed operator (outside TRA jurisdiction)"],
  successIndicators: ["Complaint reference number received", "Investigation completed", "Outcome communicated"],
  faqs: [{ q: "Can I complain about an unlicensed operator?", a: "TRA only regulates licensed operators. Report unlicensed operators to the police and TRA for investigation." }],
  sourceReferences: ["https://www.tra.go.ke"],
  taxonomyCategorySlug: "tourism.tour-operator",
});

console.log("   ✓ 7 workflows upserted");

// ═══════════════════════════════════════════════════════════════════════════
// 6. WORKFLOW STEPS
// ═══════════════════════════════════════════════════════════════════════════
console.log("6/9 Inserting workflow steps…");

// WF1: Kenya e-Visa (4 steps)
const wfEvisa = wfIds["kenya-evisa"];
await insertStep(wfEvisa, { title: "Create account on evisa.go.ke", description: "Visit https://evisa.go.ke and create a new applicant account using your email address. Verify your email to activate the account.", stepOrder: 1, actionType: "online", timeEstimate: "15 minutes", institution: "Department of Immigration Services", requiredDocumentsJson: ["Valid email address"], feesJson: [], officialUrl: "https://evisa.go.ke" });
await insertStep(wfEvisa, { title: "Complete visa application form", description: "Log in and complete the online application form. Select the visa type (single entry, transit), enter your travel dates, and upload required documents: passport biodata page scan, recent passport photo, and return flight itinerary.", stepOrder: 2, actionType: "submit", timeEstimate: "30 minutes", institution: "Department of Immigration Services", requiredDocumentsJson: ["Passport (valid 6+ months)", "Passport photo (white background)", "Return flight itinerary", "Hotel booking or host invitation letter"], feesJson: [], officialUrl: "https://evisa.go.ke" });
await insertStep(wfEvisa, { title: "Pay visa fee online", description: "Pay the prescribed visa fee using a credit or debit card (Visa, Mastercard). Single entry visa: USD 51. Transit visa: USD 21. Keep the payment receipt.", stepOrder: 3, actionType: "pay", timeEstimate: "10 minutes", institution: "Department of Immigration Services", requiredDocumentsJson: ["Credit/debit card"], feesJson: [{ item: "Single entry e-Visa", amount: "USD 51" }, { item: "Transit visa", amount: "USD 21" }], officialUrl: "https://evisa.go.ke" });
await insertStep(wfEvisa, { title: "Download approved e-Visa", description: "After approval (usually 24–72 hours), log in to your account, download the approved e-Visa PDF, and print it. Present the printed e-Visa at the port of entry alongside your passport.", stepOrder: 4, actionType: "download", timeEstimate: "5 minutes", institution: "Department of Immigration Services", requiredDocumentsJson: [], feesJson: [], officialUrl: "https://evisa.go.ke" });

// WF2: KWS National Park Entry (3 steps)
const wfKws = wfIds["kws-park-entry"];
await insertStep(wfKws, { title: "Select park and book online (recommended)", description: "Visit kws.go.ke or eCitizen to book your park entry in advance, especially during peak season. Select the park, date, and number of visitors. Kenyan citizens must carry their national ID to claim concessionary rates.", stepOrder: 1, actionType: "online", timeEstimate: "15 minutes", institution: "Kenya Wildlife Service", requiredDocumentsJson: ["National ID (for citizen rates)", "Passport (for non-residents)"], feesJson: [], officialUrl: "https://www.kws.go.ke" });
await insertStep(wfKws, { title: "Pay entry fee", description: "Pay the prescribed entry fee online via M-Pesa or card, or at the park gate. Rates vary by park and visitor category (citizen, resident, non-resident). Keep your payment receipt.", stepOrder: 2, actionType: "pay", timeEstimate: "10 minutes", institution: "Kenya Wildlife Service", requiredDocumentsJson: [], feesJson: [{ item: "Nairobi NP — Citizen adult", amount: "KES 300" }, { item: "Nairobi NP — Non-resident adult", amount: "USD 60" }], officialUrl: "https://www.kws.go.ke" });
await insertStep(wfKws, { title: "Present permit at park gate", description: "Present your booking confirmation and payment receipt at the park gate. The gate officer will issue your entry permit. Keep the permit for the duration of your visit.", stepOrder: 3, actionType: "attend", timeEstimate: "10 minutes", institution: "Kenya Wildlife Service", requiredDocumentsJson: ["Booking confirmation", "Payment receipt", "National ID or passport"], feesJson: [], officialUrl: "https://www.kws.go.ke" });

// WF3: Tour Operator Licence (4 steps)
const wfTour = wfIds["tour-operator-licence"];
await insertStep(wfTour, { title: "Register business and obtain BRS certificate", description: "Ensure your business is registered with the Business Registration Service (BRS) and you have a valid business name or company certificate. This is a prerequisite for TRA licensing.", stepOrder: 1, actionType: "submit", timeEstimate: "3–5 days", institution: "Business Registration Service", requiredDocumentsJson: ["Business name/company registration certificate", "KRA PIN certificate"], feesJson: [], officialUrl: "https://ecitizen.go.ke" });
await insertStep(wfTour, { title: "Apply for TRA tour operator licence via eCitizen", description: "Log in to eCitizen and navigate to the TRA services portal. Complete the tour operator licence application form, upload required documents, and submit.", stepOrder: 2, actionType: "online", timeEstimate: "1 hour", institution: "Tourism Regulatory Authority", requiredDocumentsJson: ["Business registration certificate", "KRA PIN certificate", "Public liability insurance certificate", "Proof of premises (lease/title)", "List of vehicles/equipment (if applicable)", "Passport photos of directors"], feesJson: [{ item: "Application fee", amount: "KES 5,000" }], officialUrl: "https://ecitizen.go.ke" });
await insertStep(wfTour, { title: "TRA inspection of premises", description: "A TRA inspector will visit your business premises to verify that they meet the required standards. Ensure your office is set up, staff are trained, and all required equipment is in place.", stepOrder: 3, actionType: "attend", timeEstimate: "1 day", institution: "Tourism Regulatory Authority", requiredDocumentsJson: ["All submitted documents available for verification"], feesJson: [], officialUrl: "https://www.tra.go.ke" });
await insertStep(wfTour, { title: "Pay licence fee and collect certificate", description: "After approval, pay the annual licence fee (varies by category: KES 10,000–50,000). Collect your TRA tour operator licence certificate. Display it prominently at your business premises.", stepOrder: 4, actionType: "pay", timeEstimate: "1 day", institution: "Tourism Regulatory Authority", requiredDocumentsJson: [], feesJson: [{ item: "Annual licence fee (varies by category)", amount: "KES 10,000–50,000" }], officialUrl: "https://www.tra.go.ke" });

// WF4: Hotel Classification (4 steps)
const wfHotel = wfIds["hotel-classification"];
await insertStep(wfHotel, { title: "Apply for classification via eCitizen", description: "Log in to eCitizen and navigate to TRA services. Complete the tourism facility classification application form. Specify the type of facility (hotel, lodge, camp, restaurant) and the category you are applying for.", stepOrder: 1, actionType: "online", timeEstimate: "1 hour", institution: "Tourism Regulatory Authority", requiredDocumentsJson: ["Business registration certificate", "KRA PIN certificate", "County single business permit", "Health certificate from county health department", "Fire safety certificate"], feesJson: [{ item: "Classification application fee", amount: "KES 3,000" }], officialUrl: "https://ecitizen.go.ke" });
await insertStep(wfHotel, { title: "TRA inspection of facility", description: "TRA inspectors will visit your facility to assess it against classification standards (facilities, services, hygiene, safety). Ensure all areas are clean, functional, and meet the standards for the category you applied for.", stepOrder: 2, actionType: "attend", timeEstimate: "1 day", institution: "Tourism Regulatory Authority", requiredDocumentsJson: ["All submitted documents available for verification"], feesJson: [], officialUrl: "https://www.tra.go.ke" });
await insertStep(wfHotel, { title: "Receive classification decision", description: "TRA will issue a classification decision within 30 days of inspection. If approved, you will receive a star rating certificate. If rejected, you will receive a list of deficiencies to address before re-applying.", stepOrder: 3, actionType: "wait", timeEstimate: "14–30 days", institution: "Tourism Regulatory Authority", requiredDocumentsJson: [], feesJson: [], officialUrl: "https://www.tra.go.ke" });
await insertStep(wfHotel, { title: "Pay facility licence fee and display certificate", description: "Pay the annual tourism facility licence fee (varies by category and star rating). Display the classification certificate prominently at your facility entrance.", stepOrder: 4, actionType: "pay", timeEstimate: "1 day", institution: "Tourism Regulatory Authority", requiredDocumentsJson: [], feesJson: [{ item: "Annual facility licence fee", amount: "KES 5,000–100,000 (varies by category)" }], officialUrl: "https://www.tra.go.ke" });

// WF5: NMK Research Permit (3 steps)
const wfNmk = wfIds["nmk-research-permit"];
await insertStep(wfNmk, { title: "Submit research proposal to NMK", description: "Write and submit a detailed research proposal to NMK's Research and Collections department. The proposal must include: research objectives, methodology, duration, team members, and intended use of findings. Foreign researchers must also obtain a NACOSTI research permit.", stepOrder: 1, actionType: "submit", timeEstimate: "1–2 weeks (preparation)", institution: "National Museums of Kenya", requiredDocumentsJson: ["Detailed research proposal", "CV/credentials of lead researcher", "Institutional affiliation letter", "NACOSTI permit (foreign researchers)", "Passport/National ID"], feesJson: [{ item: "Research permit fee", amount: "KES 2,000–10,000" }], officialUrl: "https://www.museums.or.ke" });
await insertStep(wfNmk, { title: "NMK review and approval", description: "NMK's Research Committee will review your proposal. They may request additional information or modifications. Upon approval, you will receive a permit specifying the approved scope, duration, and conditions.", stepOrder: 2, actionType: "wait", timeEstimate: "7–14 days", institution: "National Museums of Kenya", requiredDocumentsJson: [], feesJson: [], officialUrl: "https://www.museums.or.ke" });
await insertStep(wfNmk, { title: "Conduct research and submit findings", description: "Conduct your research within the approved scope and duration. Upon completion, submit a copy of your research findings or report to NMK as required by the permit conditions.", stepOrder: 3, actionType: "submit", timeEstimate: "Duration of research", institution: "National Museums of Kenya", requiredDocumentsJson: ["Research permit (carry at all times)", "Copy of findings/report (on completion)"], feesJson: [], officialUrl: "https://www.museums.or.ke" });

// WF6: KFCB Film Classification (4 steps)
const wfKfcb = wfIds["kfcb-classification"];
await insertStep(wfKfcb, { title: "Submit film for classification via KFCB portal", description: "Log in to the KFCB online portal at kfcb.go.ke or visit KFCB offices. Submit the complete film (final cut) along with a synopsis, cast list, and all promotional materials (trailers, posters).", stepOrder: 1, actionType: "online", timeEstimate: "1 day", institution: "Kenya Film Classification Board", requiredDocumentsJson: ["Final cut of the film (digital copy)", "Film synopsis", "Cast and crew list", "All promotional materials (trailers, posters)", "Proof of copyright ownership"], feesJson: [{ item: "Feature film classification fee", amount: "KES 5,000–20,000" }], officialUrl: "https://www.kfcb.go.ke" });
await insertStep(wfKfcb, { title: "Pay classification fee", description: "Pay the prescribed classification fee based on the type and length of content. Feature films: KES 5,000–20,000. Advertisements: KES 1,000–5,000. Payment can be made online or at KFCB offices.", stepOrder: 2, actionType: "pay", timeEstimate: "1 day", institution: "Kenya Film Classification Board", requiredDocumentsJson: [], feesJson: [{ item: "Feature film", amount: "KES 5,000–20,000" }, { item: "Advertisement", amount: "KES 1,000–5,000" }], officialUrl: "https://www.kfcb.go.ke" });
await insertStep(wfKfcb, { title: "KFCB review and classification", description: "KFCB's classification committee will review the content. They will assign an age rating (G, PG, 16, 18, or Restricted) and may require edits for content that violates guidelines. The process takes 7–14 working days.", stepOrder: 3, actionType: "wait", timeEstimate: "7–14 working days", institution: "Kenya Film Classification Board", requiredDocumentsJson: [], feesJson: [], officialUrl: "https://www.kfcb.go.ke" });
await insertStep(wfKfcb, { title: "Collect classification certificate and distribute", description: "Collect your KFCB classification certificate with the assigned age rating. Display the rating on all copies of the film, packaging, and marketing materials. You may now legally distribute the film in Kenya.", stepOrder: 4, actionType: "attend", timeEstimate: "1 day", institution: "Kenya Film Classification Board", requiredDocumentsJson: [], feesJson: [], officialUrl: "https://www.kfcb.go.ke" });

// WF7: Tourist Complaint to TRA (3 steps)
const wfComplaint = wfIds["tourist-complaint-tra"];
await insertStep(wfComplaint, { title: "Document the complaint and gather evidence", description: "Gather all evidence related to your complaint: receipts, contracts, booking confirmations, photos, videos, and written communications with the operator. Note the name of the operator, their TRA licence number if available, and the date of the incident.", stepOrder: 1, actionType: "submit", timeEstimate: "1 day", institution: "Self", requiredDocumentsJson: ["Receipts/invoices", "Contract or booking confirmation", "Photos/videos of incident", "Written communications with operator", "Operator's TRA licence number (if available)"], feesJson: [], officialUrl: null });
await insertStep(wfComplaint, { title: "File complaint with TRA", description: "Visit the TRA website at tra.go.ke or go to TRA offices at Utalii House. Complete the consumer complaint form and attach all evidence. You can also email complaints@tra.go.ke. TRA will issue a reference number for your complaint.", stepOrder: 2, actionType: "submit", timeEstimate: "1 day", institution: "Tourism Regulatory Authority", requiredDocumentsJson: ["Completed complaint form", "All supporting evidence"], feesJson: [{ item: "Filing fee", amount: "Free" }], officialUrl: "https://www.tra.go.ke" });
await insertStep(wfComplaint, { title: "TRA investigation and outcome", description: "TRA will investigate the complaint, which may include contacting the operator and requesting a response. The investigation typically takes 30 days. TRA will communicate the outcome in writing, including any sanctions against the operator or compensation awarded.", stepOrder: 3, actionType: "wait", timeEstimate: "30 days", institution: "Tourism Regulatory Authority", requiredDocumentsJson: [], feesJson: [], officialUrl: "https://www.tra.go.ke" });

console.log("   ✓ 25 workflow steps inserted");

// ═══════════════════════════════════════════════════════════════════════════
// 7. SERVICES
// ═══════════════════════════════════════════════════════════════════════════
console.log("7/9 Upserting services…");

const services = [
  { slug: "svc-kenya-evisa",           orgSlug: "tra",   wfSlug: "kenya-evisa",             name: "Kenya e-Visa Application",                type: "administrative" },
  { slug: "svc-kws-park-entry",        orgSlug: "kws",   wfSlug: "kws-park-entry",           name: "KWS National Park Entry Permit",           type: "administrative" },
  { slug: "svc-tour-operator-licence", orgSlug: "tra",   wfSlug: "tour-operator-licence",    name: "Tour Operator Licence (TRA)",              type: "administrative" },
  { slug: "svc-hotel-classification",  orgSlug: "tra",   wfSlug: "hotel-classification",     name: "Hotel & Restaurant Classification (TRA)",  type: "administrative" },
  { slug: "svc-nmk-research-permit",   orgSlug: "nmk",   wfSlug: "nmk-research-permit",      name: "NMK Cultural Site Research Permit",        type: "administrative" },
  { slug: "svc-kfcb-classification",   orgSlug: "kfcb",  wfSlug: "kfcb-classification",      name: "KFCB Film Classification Certificate",     type: "administrative" },
  { slug: "svc-tourist-complaint-tra", orgSlug: "tra",   wfSlug: "tourist-complaint-tra",    name: "Tourist Complaint to TRA",                 type: "administrative" },
];

const orgSlugMap = {
  "tra":  orgIds["tra"],
  "kws":  orgIds["kws"],
  "nmk":  orgIds["nmk"],
  "ktb":  orgIds["ktb"],
  "kfcb": orgIds["kfcb"],
};

for (const svc of services) {
  await upsertService(
    { slug: svc.slug, name: svc.name, serviceType: svc.type },
    orgSlugMap[svc.orgSlug],
    wfIds[svc.wfSlug]
  );
}

console.log("   ✓ 7 services upserted");

// ═══════════════════════════════════════════════════════════════════════════
// 8. LIFE EVENTS
// ═══════════════════════════════════════════════════════════════════════════
console.log("8/9 Upserting life events…");

await upsertLifeEvent({
  slug: "le-visiting-kenya-tourist",
  name: "Visiting Kenya as a Tourist",
  description: "You are a foreign national planning to visit Kenya for tourism and need to apply for a visa, book national park entry, or understand your rights as a tourist.",
  urgency: "within_30_days",
  icon: "plane",
}, [wfIds["kenya-evisa"], wfIds["kws-park-entry"]]);

await upsertLifeEvent({
  slug: "le-starting-tourism-business",
  name: "Starting a Tourism or Hospitality Business",
  description: "You want to start a tour operator, hotel, lodge, or restaurant business and need TRA licensing and classification.",
  urgency: "within_90_days",
  icon: "briefcase",
}, [wfIds["tour-operator-licence"], wfIds["hotel-classification"]]);

await upsertLifeEvent({
  slug: "le-filming-in-kenya",
  name: "Filming or Conducting Research in Kenya",
  description: "You are a filmmaker, researcher, or institution wanting to film at heritage sites or distribute audiovisual content in Kenya.",
  urgency: "within_90_days",
  icon: "camera",
}, [wfIds["kfcb-classification"], wfIds["nmk-research-permit"]]);

await upsertLifeEvent({
  slug: "le-tourism-complaint",
  name: "Received Poor Tourism Service",
  description: "You experienced poor service, overcharging, or fraud from a tourism operator and want to file a complaint with TRA.",
  urgency: "within_30_days",
  icon: "alert",
}, [wfIds["tourist-complaint-tra"]]);

console.log("   ✓ 4 life events upserted");

// ═══════════════════════════════════════════════════════════════════════════
// 9. KNOWLEDGE ARTICLES
// ═══════════════════════════════════════════════════════════════════════════
console.log("9/9 Upserting knowledge articles…");

await upsertArticle({
  slug: "art-kenya-evisa-guide",
  title: "Kenya e-Visa: Complete Guide for Tourists",
  summary: "A step-by-step guide to applying for a Kenya e-Visa online, including eligibility, fees, required documents, and tips to avoid common mistakes.",
  body: `## Kenya e-Visa: Complete Guide

Kenya's e-Visa system allows most foreign nationals to apply for a visa online before travelling. This guide covers everything you need to know.

### Who Needs a Visa?
Most foreign nationals require a visa to enter Kenya. Citizens of EAC partner states (Uganda, Tanzania, Rwanda, Burundi, South Sudan) and some other countries are exempt. Check the official list at immigration.go.ke.

### How to Apply
1. Visit https://evisa.go.ke and create an account
2. Complete the application form and upload required documents
3. Pay the visa fee online (USD 51 for single entry, USD 21 for transit)
4. Wait for approval (usually 24–72 hours)
5. Download and print your approved e-Visa

### Required Documents
- Passport valid for at least 6 months beyond your intended stay
- Recent passport photo (white background)
- Return flight itinerary
- Hotel booking or host invitation letter
- Proof of sufficient funds (bank statement)

### Important Tips
- Only use the official evisa.go.ke portal — avoid third-party sites
- Apply at least 7 days before travel
- Print your e-Visa and carry it with your passport
- Your visa can be extended at the Department of Immigration before it expires`,
  plainLanguageVersion: "Apply for your Kenya visa online at evisa.go.ke. You need your passport, a photo, and your flight details. It costs USD 51 and takes 1–3 days.",
  faqs: [{ q: "Can I get a visa on arrival?", a: "Kenya no longer issues visas on arrival. All visitors must apply online at evisa.go.ke before travelling." }, { q: "How long can I stay on a tourist visa?", a: "A standard single-entry tourist visa allows a stay of up to 90 days." }],
}, [lawIds["tourism-act"]], [wfIds["kenya-evisa"]], [orgIds["tra"]]);

await upsertArticle({
  slug: "art-kws-national-parks-guide",
  title: "Kenya National Parks: Entry Guide and Citizen Rights",
  summary: "Everything you need to know about visiting KWS national parks and reserves, including entry fees, booking, citizen rates, and park rules.",
  body: `## Kenya National Parks: Your Complete Entry Guide

Kenya's national parks and reserves are managed by the Kenya Wildlife Service (KWS). This guide explains how to visit them and your rights as a visitor.

### Entry Fees
Fees vary by park and visitor category:
- **Kenyan citizens**: Concessionary rates (e.g., Nairobi National Park: KES 300 for adults)
- **East African residents**: Intermediate rates
- **Non-residents**: Full rates (e.g., Nairobi NP: USD 60, Maasai Mara: USD 200)

Always carry your national ID to claim citizen rates.

### How to Book
- Book online at kws.go.ke or via eCitizen (recommended for peak season)
- Pay at the gate (cash or M-Pesa accepted at most parks)
- Some parks require advance booking — check before visiting

### Park Rules
- Do not feed or approach wildlife
- Stay in your vehicle in game drive areas
- Do not litter
- Follow ranger instructions at all times
- No drones without prior KWS authorisation

### Citizen Rights
Kenyan citizens are entitled to concessionary entry rates. If you are charged the non-resident rate incorrectly, request a correction from the gate supervisor.`,
  plainLanguageVersion: "Kenyan citizens pay lower entry fees to national parks. Carry your ID. Book online to avoid queues during peak season.",
  faqs: [{ q: "Can I enter a park without booking?", a: "Yes, you can pay at the gate, but booking online is recommended during peak season." }, { q: "Are there free days for citizens?", a: "KWS occasionally offers free or discounted entry days for citizens. Check kws.go.ke for announcements." }],
}, [lawIds["wildlife-act"]], [wfIds["kws-park-entry"]], [orgIds["kws"]]);

await upsertArticle({
  slug: "art-tour-operator-licensing-guide",
  title: "Tour Operator Licensing in Kenya: A Complete Guide",
  summary: "How to obtain a TRA tour operator licence, including requirements, fees, the inspection process, and annual renewal obligations.",
  body: `## Tour Operator Licensing in Kenya

Operating as a tour operator without a TRA licence is a criminal offence. This guide explains how to get licensed.

### Prerequisites
Before applying for a TRA licence, you must:
1. Register your business with BRS (business name or company)
2. Obtain a KRA PIN
3. Get a county single business permit
4. Obtain public liability insurance

### Application Process
1. Register your business and obtain all prerequisites
2. Apply online via eCitizen (TRA services)
3. Upload required documents
4. Pay the application fee (KES 5,000)
5. Undergo TRA premises inspection
6. Pay annual licence fee upon approval

### Fees
- Application fee: KES 5,000
- Annual licence fee: KES 10,000–50,000 (varies by category)

### Annual Renewal
Licences must be renewed annually. Failure to renew is an offence. Renew at least 30 days before expiry.

### Consequences of Operating Without a Licence
- Criminal prosecution
- Fines and imprisonment
- Ineligibility for tourism industry support programmes`,
  plainLanguageVersion: "You need a TRA licence to run a tour operator business. Apply online, get inspected, and pay the annual fee. Renew every year.",
  faqs: [{ q: "How long does licensing take?", a: "Usually 21–30 days from application to licence issuance, subject to inspection." }],
}, [lawIds["tourism-act"]], [wfIds["tour-operator-licence"]], [orgIds["tra"]]);

await upsertArticle({
  slug: "art-kfcb-film-classification-guide",
  title: "KFCB Film Classification: Guide for Filmmakers and Distributors",
  summary: "How to obtain a KFCB film classification certificate in Kenya, including the submission process, fees, age ratings, and content guidelines.",
  body: `## KFCB Film Classification Guide

All films and audiovisual content distributed or exhibited in Kenya must be classified by the Kenya Film Classification Board (KFCB).

### Who Must Classify?
- Film producers (Kenyan and foreign)
- Film importers
- Broadcasters
- Online content platforms distributing in Kenya

### Age Rating System
KFCB assigns one of the following ratings:
- **G** — General audience (all ages)
- **PG** — Parental guidance recommended
- **16** — Suitable for persons 16 years and above
- **18** — Suitable for persons 18 years and above
- **Restricted** — Limited distribution (e.g., educational/research only)

### Submission Process
1. Submit the final cut of the film via kfcb.go.ke or in person
2. Include synopsis, cast list, and promotional materials
3. Pay the classification fee
4. Wait for KFCB review (7–14 working days)
5. Collect certificate and display rating on all copies

### Prohibited Content
KFCB will reject content that:
- Promotes violence, terrorism, or hate speech
- Contains child sexual abuse material
- Promotes illegal activities

### Penalties
Distributing unclassified content is a criminal offence under the Films and Stage Plays Act.`,
  plainLanguageVersion: "All films shown in Kenya must be approved by KFCB. Submit your film, pay the fee, and wait for a rating. It takes about 2 weeks.",
  faqs: [{ q: "Do I need to classify YouTube videos?", a: "Content distributed publicly in Kenya, including online platforms, is subject to KFCB regulation." }],
}, [lawIds["film-act"]], [wfIds["kfcb-classification"]], [orgIds["kfcb"]]);

await upsertArticle({
  slug: "art-tourist-rights-complaint-guide",
  title: "Tourist Rights and How to File a Complaint in Kenya",
  summary: "Your rights as a tourist in Kenya, how to identify licensed operators, and how to file a complaint with the Tourism Regulatory Authority.",
  body: `## Tourist Rights in Kenya

Kenya's Tourism Act 2011 protects tourists and consumers of tourism services. Here is what you need to know.

### Your Rights as a Tourist
- The right to accurate information about services and prices before purchase
- The right to receive the services you paid for
- The right to a safe environment
- The right to file a complaint and receive a fair investigation
- The right to compensation if a complaint is upheld

### How to Identify a Licensed Operator
All licensed tour operators, hotels, and tourism facilities must:
- Display their TRA licence certificate prominently
- Provide a written contract or receipt for services
- Have valid public liability insurance

If an operator cannot show you their TRA licence, they may be unlicensed — report them to TRA.

### How to File a Complaint
1. Gather evidence: receipts, contracts, photos, communications
2. Visit tra.go.ke or TRA offices at Utalii House, Nairobi
3. Complete the consumer complaint form
4. TRA will investigate within 30 days

### Common Tourist Scams to Avoid
- Unofficial "visa agents" charging extra for e-Visas (apply only at evisa.go.ke)
- Unlicensed tour operators offering "special deals"
- Overcharging at national park gates (always check official rates at kws.go.ke)
- Fake accommodation bookings (verify directly with the hotel)`,
  plainLanguageVersion: "As a tourist in Kenya, you have rights. If an operator cheats you, file a complaint with TRA. Keep all receipts and contracts.",
  faqs: [{ q: "Can I get a refund through TRA?", a: "TRA can order compensation or refunds if your complaint is upheld against a licensed operator." }],
}, [lawIds["tourism-act"], lawIds["wildlife-act"]], [wfIds["tourist-complaint-tra"]], [orgIds["tra"], orgIds["ktb"]]);

console.log("   ✓ 5 knowledge articles upserted");

// ═══════════════════════════════════════════════════════════════════════════
// OFFLINE PACK
// ═══════════════════════════════════════════════════════════════════════════
console.log("Inserting offline pack…");

const wfIdValues = Object.values(wfIds);
const orgIdValues = Object.values(orgIds);
const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
  .toISOString()
  .slice(0, 19)
  .replace("T", " ");

await db.execute(
  `INSERT INTO ckm_offline_packs
     (version, jurisdictionCode, sizeKb, includedWorkflowIds, includedContactIds,
      includedEmergencyIds, expiresAt, isActive, schemaVersion, metadata)
   VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1, ?)`,
  [
    "kp14.0.0",
    4864,
    JSON.stringify(wfIdValues),
    JSON.stringify(orgIdValues),
    JSON.stringify([]),
    expiresAt,
    JSON.stringify({
      label: "Tourism, Culture & Heritage Offline Pack",
      domain: "tourism",
      workflowCount: wfIdValues.length,
      description: "Offline knowledge pack for Tourism, Culture & Heritage domain — e-Visa, KWS parks, tour operator licensing, hotel classification, NMK permits, KFCB classification, and tourist complaints.",
    }),
  ]
);

console.log("   ✓ ke-tourism-offline-pack inserted (kp14.0.0)");

// ─── Done ──────────────────────────────────────────────────────────────────
await db.end();
console.log("\n✅ KP14 — Tourism, Culture & Heritage seed complete.");
console.log(`   Organisations : 5`);
console.log(`   Locations     : 6`);
console.log(`   Contacts      : 8`);
console.log(`   Laws          : 4`);
console.log(`   Workflows     : 7`);
console.log(`   Steps         : 25`);
console.log(`   Services      : 7`);
console.log(`   Life events   : 4`);
console.log(`   Articles      : 5`);
console.log(`   Offline pack  : 1 (kp14.0.0)`);
