/**
 * seed-kp15-elections-democracy.mjs
 * Knowledge Population 15 — Elections & Democracy
 *
 * Canonical pattern: seed-kp14-tourism-culture-heritage.mjs
 * Schema authority:  drizzle/schema.ts  (read before every session)
 *
 * Covers:
 *   - Voter registration (IEBC)
 *   - Voter transfer (change of polling station)
 *   - Political party registration (ORPP)
 *   - Candidate nomination (IEBC)
 *   - Election petition filing (Judiciary)
 *   - Hate speech / incitement complaint (NCIC)
 *   - IEBC observer / civic education accreditation
 *
 * Zero architecture changes. Zero new tables. Zero new routers.
 */

import mysql from "mysql2/promise";

const db = await mysql.createConnection({
  host:     process.env.DB_HOST     || "localhost",
  port:     Number(process.env.DB_PORT || 3306),
  user:     process.env.DB_USER     || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME     || "haki_navigator",
  multipleStatements: false,
});

// ─── Generic upsert helpers (exact column names from drizzle/schema.ts) ────────

async function upsertOrg(slug, fields) {
  await db.execute(
    `INSERT INTO ckm_organisations
       (slug, jurisdictionCode, name, acronym, orgType, description, website, status,
        verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'active', 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), acronym = VALUES(acronym), orgType = VALUES(orgType),
       description = VALUES(description), website = VALUES(website),
       metadata = VALUES(metadata)`,
    [
      slug,
      fields.name,
      fields.acronym   ?? null,
      fields.orgType   ?? "government",
      fields.description ?? null,
      fields.website   ?? null,
      JSON.stringify(fields.metadata ?? {}),
    ]
  );
  const [[row]] = await db.execute(
    "SELECT id FROM ckm_organisations WHERE slug = ?", [slug]
  );
  return row.id;
}

async function upsertLocation(slug, fields, organisationId) {
  await db.execute(
    `INSERT INTO ckm_locations
       (slug, jurisdictionCode, name, locationType, addressStreet, addressCity,
        addressCounty, addressCountry, organisationId, offlineDirections,
        verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'Kenya', ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), locationType = VALUES(locationType),
       addressStreet = VALUES(addressStreet), addressCity = VALUES(addressCity),
       addressCounty = VALUES(addressCounty), organisationId = VALUES(organisationId),
       offlineDirections = VALUES(offlineDirections), metadata = VALUES(metadata)`,
    [
      slug,
      fields.name,
      fields.locationType    ?? "office",
      fields.addressStreet   ?? null,
      fields.addressCity,
      fields.addressCounty   ?? null,
      organisationId         ?? null,
      fields.offlineDirections ?? null,
      JSON.stringify(fields.metadata ?? {}),
    ]
  );
}

async function upsertContact(fields, organisationId) {
  await db.execute(
    `INSERT INTO ckm_contacts
       (jurisdictionCode, contactType, value, label, isTollFree, isEmergency,
        operatingHours, responseStatus, isPreferred, organisationId,
        verificationStatus, schemaVersion, isActive, metadata)
     VALUES ('KE', ?, ?, ?, ?, ?, ?, 'live', ?, ?, 'unverified', 1, 1, ?)`,
    [
      fields.contactType,
      fields.value,
      fields.label           ?? null,
      fields.isTollFree      ? 1 : 0,
      fields.isEmergency     ? 1 : 0,
      fields.operatingHours  ?? "Mon–Fri 08:00–17:00",
      fields.isPreferred     ? 1 : 0,
      organisationId         ?? null,
      JSON.stringify(fields.metadata ?? {}),
    ]
  );
}

async function upsertLaw(slug, fields) {
  await db.execute(
    `INSERT INTO ckm_laws
       (slug, jurisdictionCode, title, citation, lawType, effectiveDate, status,
        summary, fullTextUrl, verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, 'active', ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), citation = VALUES(citation), summary = VALUES(summary),
       fullTextUrl = VALUES(fullTextUrl), metadata = VALUES(metadata)`,
    [
      slug,
      fields.title,
      fields.citation,
      fields.lawType        ?? "act",
      fields.effectiveDate  ?? null,
      fields.summary,
      fields.fullTextUrl    ?? null,
      JSON.stringify(fields.metadata ?? {}),
    ]
  );
}

async function upsertWorkflow(slug, fields) {
  await db.execute(
    `INSERT INTO ckm_workflows
       (slug, jurisdictionCode, title, situation, purpose, eligibility,
        estimatedDays, citizenRights, citizenObligations, warnings, dos, donts,
        completionCriteria, officialFeesJson, offlineAvailable, trackingSupported,
        notificationSupported, taxonomyCategorySlug, domainTag,
        verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, 'elections',
             'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), situation = VALUES(situation),
       purpose = VALUES(purpose), eligibility = VALUES(eligibility),
       estimatedDays = VALUES(estimatedDays), citizenRights = VALUES(citizenRights),
       citizenObligations = VALUES(citizenObligations),
       taxonomyCategorySlug = VALUES(taxonomyCategorySlug),
       metadata = VALUES(metadata)`,
    [
      slug,
      fields.title,
      fields.situation,
      fields.purpose,
      fields.eligibility        ?? null,
      fields.estimatedDays      ?? null,
      fields.citizenRights      ?? null,
      fields.citizenObligations ?? null,
      JSON.stringify(fields.warnings ?? []),
      JSON.stringify(fields.dos      ?? []),
      JSON.stringify(fields.donts    ?? []),
      fields.completionCriteria ?? null,
      JSON.stringify(fields.officialFeesJson ?? []),
      fields.offlineAvailable   ? 1 : 0,
      fields.taxonomyCategorySlug ?? null,
      JSON.stringify(fields.metadata ?? {}),
    ]
  );
  const [[row]] = await db.execute(
    "SELECT id FROM ckm_workflows WHERE slug = ?", [slug]
  );
  return row.id;
}

async function insertStep(workflowId, step, stepOrder) {
  await db.execute(
    `INSERT IGNORE INTO ckm_workflow_steps
       (workflowId, title, description, stepOrder, isMandatory, actionType,
        timeEstimate, institution, requiredDocumentsJson, feesJson, officialUrl,
        createdAt, updatedAt)
     VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      workflowId,
      step.title,
      step.description,
      stepOrder,
      step.actionType    ?? "submit",
      step.timeEstimate  ?? null,
      step.institution   ?? null,
      JSON.stringify(step.requiredDocuments ?? []),
      JSON.stringify(step.fees             ?? []),
      step.officialUrl   ?? null,
    ]
  );
}

async function upsertService(fields, organisationId, workflowId) {
  await db.execute(
    `INSERT INTO ckm_services
       (slug, jurisdictionCode, name, serviceType, availability, organisationId,
        workflowId, verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, 'available', ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), serviceType = VALUES(serviceType),
       organisationId = VALUES(organisationId), workflowId = VALUES(workflowId),
       metadata = VALUES(metadata)`,
    [
      fields.slug,
      fields.name,
      fields.serviceType ?? "administrative",
      organisationId     ?? null,
      workflowId         ?? null,
      JSON.stringify(fields.metadata ?? {}),
    ]
  );
}

async function upsertLifeEvent(slug, fields) {
  await db.execute(
    `INSERT INTO ckm_life_events
       (slug, jurisdictionCode, name, description, urgency, relatedWorkflowIds,
        schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), description = VALUES(description),
       urgency = VALUES(urgency), relatedWorkflowIds = VALUES(relatedWorkflowIds),
       metadata = VALUES(metadata)`,
    [
      slug,
      fields.name,
      fields.description       ?? null,
      fields.urgency           ?? "anytime",
      JSON.stringify(fields.relatedWorkflowIds ?? []),
      JSON.stringify(fields.metadata           ?? {}),
    ]
  );
}

async function upsertArticle(slug, fields) {
  await db.execute(
    `INSERT INTO ckm_knowledge_articles
       (slug, jurisdictionCode, title, summary, body, plainLanguageVersion,
        relatedLawIds, relatedWorkflowIds, relatedOrganisationIds,
        verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), summary = VALUES(summary), body = VALUES(body),
       plainLanguageVersion = VALUES(plainLanguageVersion),
       relatedLawIds = VALUES(relatedLawIds),
       relatedWorkflowIds = VALUES(relatedWorkflowIds),
       relatedOrganisationIds = VALUES(relatedOrganisationIds),
       metadata = VALUES(metadata)`,
    [
      slug,
      fields.title,
      fields.summary,
      fields.body,
      fields.plainLanguageVersion ?? null,
      JSON.stringify(fields.relatedLawIds           ?? []),
      JSON.stringify(fields.relatedWorkflowIds      ?? []),
      JSON.stringify(fields.relatedOrganisationIds  ?? []),
      JSON.stringify(fields.metadata                ?? {}),
    ]
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN SEED
// ═══════════════════════════════════════════════════════════════════════════════

console.log("🗳️  Seeding KP15 — Elections & Democracy …\n");

// ─── 1. TAXONOMY ──────────────────────────────────────────────────────────────
console.log("1/9  Taxonomy categories …");
const taxonomyCategories = [
  { slug: "elections",            name: "Elections & Democracy",          parentSlug: null },
  { slug: "voter-registration",   name: "Voter Registration",             parentSlug: "elections" },
  { slug: "voter-transfer",       name: "Voter Transfer",                 parentSlug: "elections" },
  { slug: "party-registration",   name: "Political Party Registration",   parentSlug: "elections" },
  { slug: "candidate-nomination", name: "Candidate Nomination",           parentSlug: "elections" },
  { slug: "election-petition",    name: "Election Petition",              parentSlug: "elections" },
  { slug: "hate-speech",          name: "Hate Speech & Incitement",       parentSlug: "elections" },
  { slug: "civic-education",      name: "Civic Education & Observers",    parentSlug: "elections" },
];
for (const cat of taxonomyCategories) {
  await db.execute(
    `INSERT INTO ckm_taxonomy_categories
       (slug, name, parentSlug, jurisdictionCode, isActive, metadata)
     VALUES (?, ?, ?, 'KE', 1, '{}')
     ON DUPLICATE KEY UPDATE name = VALUES(name), parentSlug = VALUES(parentSlug)`,
    [cat.slug, cat.name, cat.parentSlug]
  );
}
console.log("   ✓ 8 taxonomy categories upserted");

// ─── 2. ORGANISATIONS ─────────────────────────────────────────────────────────
console.log("2/9  Organisations …");
const orgIds = {};

orgIds["iebc"] = await upsertOrg("iebc-kenya", {
  name: "Independent Electoral and Boundaries Commission",
  acronym: "IEBC",
  orgType: "government",
  description: "Kenya's constitutional body responsible for conducting elections, referenda, and voter registration.",
  website: "https://www.iebc.or.ke",
  metadata: { hotline: "0800 724 242", ecitizen: "https://ecitizen.go.ke" },
});

orgIds["orpp"] = await upsertOrg("orpp-kenya", {
  name: "Office of the Registrar of Political Parties",
  acronym: "ORPP",
  orgType: "government",
  description: "Statutory body responsible for registration, regulation, and oversight of political parties in Kenya.",
  website: "https://www.orpp.or.ke",
  metadata: { hotline: "020 2719930" },
});

orgIds["ncic"] = await upsertOrg("ncic-kenya", {
  name: "National Cohesion and Integration Commission",
  acronym: "NCIC",
  orgType: "government",
  description: "Statutory body mandated to facilitate and promote equality of opportunity, good relations, harmony, and peaceful coexistence between persons of different ethnic and racial communities.",
  website: "https://www.cohesion.or.ke",
  metadata: { hotline: "0800 720 607" },
});

orgIds["eacc"] = await upsertOrg("eacc-kenya", {
  name: "Ethics and Anti-Corruption Commission",
  acronym: "EACC",
  orgType: "government",
  description: "Constitutional commission mandated to combat and prevent corruption and unethical conduct in Kenya.",
  website: "https://www.eacc.go.ke",
  metadata: { hotline: "0800 720 677" },
});

orgIds["judiciary"] = await upsertOrg("judiciary-kenya", {
  name: "Judiciary of Kenya",
  acronym: "Judiciary",
  orgType: "government",
  description: "The judicial arm of government responsible for the administration of justice, including election petitions.",
  website: "https://www.judiciary.go.ke",
  metadata: { ecourt: "https://ecourt.judiciary.go.ke" },
});

console.log("   ✓ 5 organisations upserted");

// ─── 3. LOCATIONS ─────────────────────────────────────────────────────────────
console.log("3/9  Locations …");
await upsertLocation("iebc-hq-nairobi", {
  name: "IEBC Headquarters — Anniversary Towers",
  locationType: "office",
  addressStreet: "University Way",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  offlineDirections: "Anniversary Towers, University Way, Nairobi CBD. Near the University of Nairobi main campus.",
  metadata: { floor: "6th Floor" },
}, orgIds["iebc"]);

await upsertLocation("iebc-mombasa", {
  name: "IEBC Mombasa Regional Office",
  locationType: "office",
  addressStreet: "Nkrumah Road",
  addressCity: "Mombasa",
  addressCounty: "Mombasa",
  offlineDirections: "IEBC Mombasa Regional Office, Nkrumah Road, Mombasa.",
}, orgIds["iebc"]);

await upsertLocation("orpp-hq-nairobi", {
  name: "ORPP Headquarters — Sheria House",
  locationType: "office",
  addressStreet: "Harambee Avenue",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  offlineDirections: "Sheria House, Harambee Avenue, Nairobi CBD, near Parliament Buildings.",
}, orgIds["orpp"]);

await upsertLocation("ncic-hq-nairobi", {
  name: "NCIC Headquarters — Britam Centre",
  locationType: "office",
  addressStreet: "Upper Hill Road",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  offlineDirections: "Britam Centre, Upper Hill, Nairobi. Near Upperhill Medical Centre.",
}, orgIds["ncic"]);

await upsertLocation("milimani-law-courts-nairobi", {
  name: "Milimani Law Courts — Election Petition Division",
  locationType: "office",
  addressStreet: "Milimani Road",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  offlineDirections: "Milimani Law Courts, Milimani Road, Nairobi. Near Nairobi Hospital.",
}, orgIds["judiciary"]);

await upsertLocation("huduma-centre-nairobi-kp15", {
  name: "Huduma Centre Nairobi — Elections Services",
  locationType: "huduma_centre",
  addressStreet: "Teleposta Towers, Kenyatta Avenue",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  offlineDirections: "Huduma Centre, Teleposta Towers, Kenyatta Avenue, Nairobi CBD.",
}, null);

console.log("   ✓ 6 locations upserted");

// ─── 4. CONTACTS ──────────────────────────────────────────────────────────────
console.log("4/9  Contacts …");
await upsertContact({
  contactType: "phone",
  value: "0800 724 242",
  label: "IEBC Toll-Free Helpline",
  isTollFree: true,
  isEmergency: false,
  operatingHours: "Mon–Fri 08:00–17:00",
  isPreferred: true,
  metadata: { note: "Voter registration, polling station queries, general elections information" },
}, orgIds["iebc"]);

await upsertContact({
  contactType: "website",
  value: "https://www.iebc.or.ke",
  label: "IEBC Official Website",
  isTollFree: false,
  isPreferred: false,
  metadata: {},
}, orgIds["iebc"]);

await upsertContact({
  contactType: "website",
  value: "https://www.orpp.or.ke",
  label: "ORPP Official Website",
  isTollFree: false,
  isPreferred: false,
  metadata: {},
}, orgIds["orpp"]);

await upsertContact({
  contactType: "phone",
  value: "020 2719930",
  label: "ORPP Main Line",
  isTollFree: false,
  isPreferred: false,
  metadata: {},
}, orgIds["orpp"]);

await upsertContact({
  contactType: "phone",
  value: "0800 720 607",
  label: "NCIC Toll-Free Hotline",
  isTollFree: true,
  isEmergency: false,
  operatingHours: "Mon–Fri 08:00–17:00",
  isPreferred: true,
  metadata: { note: "Report hate speech, incitement to violence, and ethnic discrimination" },
}, orgIds["ncic"]);

await upsertContact({
  contactType: "website",
  value: "https://www.cohesion.or.ke",
  label: "NCIC Official Website",
  isTollFree: false,
  isPreferred: false,
  metadata: {},
}, orgIds["ncic"]);

await upsertContact({
  contactType: "website",
  value: "https://ecourt.judiciary.go.ke",
  label: "Judiciary eCourt Portal",
  isTollFree: false,
  isPreferred: false,
  metadata: { note: "Online filing of election petitions and court documents" },
}, orgIds["judiciary"]);

await upsertContact({
  contactType: "website",
  value: "https://ecitizen.go.ke",
  label: "eCitizen Portal — IEBC Services",
  isTollFree: false,
  isPreferred: false,
  metadata: { note: "Voter registration, polling station transfer, and IEBC services" },
}, null);

console.log("   ✓ 8 contacts upserted");

// ─── 5. LAWS ──────────────────────────────────────────────────────────────────
console.log("5/9  Laws …");
await upsertLaw("elections-act-2011", {
  title: "Elections Act 2011",
  citation: "No. 24 of 2011",
  lawType: "act",
  effectiveDate: "2011-12-30",
  summary: "Provides for the conduct of elections to the office of President, the National Assembly, the Senate, county governor, and county assembly. Governs voter registration, nomination of candidates, election campaigns, polling, and dispute resolution.",
  fullTextUrl: "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/ElectionsAct_No24of2011.pdf",
  metadata: { amendedBy: ["Elections (Amendment) Act 2017"] },
});

await upsertLaw("political-parties-act-2011", {
  title: "Political Parties Act 2011",
  citation: "No. 11 of 2011",
  lawType: "act",
  effectiveDate: "2011-11-01",
  summary: "Provides for the registration, regulation, and funding of political parties in Kenya. Establishes the Office of the Registrar of Political Parties and the Political Parties Fund.",
  fullTextUrl: "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/PoliticalPartiesAct_No11of2011.pdf",
  metadata: {},
});

await upsertLaw("iebc-act-2011", {
  title: "Independent Electoral and Boundaries Commission Act 2011",
  citation: "No. 9 of 2011",
  lawType: "act",
  effectiveDate: "2011-11-01",
  summary: "Establishes the IEBC, defines its functions, powers, and procedures. Governs voter registration, delimitation of electoral boundaries, and conduct of elections and referenda.",
  fullTextUrl: "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/IEBCAct_No9of2011.pdf",
  metadata: {},
});

await upsertLaw("national-cohesion-integration-act-2008", {
  title: "National Cohesion and Integration Act 2008",
  citation: "No. 12 of 2008",
  lawType: "act",
  effectiveDate: "2008-12-31",
  summary: "Prohibits discrimination on ethnic grounds, criminalises hate speech and incitement to ethnic violence, and establishes the National Cohesion and Integration Commission (NCIC).",
  fullTextUrl: "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/NationalCohesionandIntegrationAct_No12of2008.pdf",
  metadata: { penaltyForHateSpeech: "Up to 3 years imprisonment or KES 1,000,000 fine" },
});

await upsertLaw("constitution-2010-chapter-7", {
  title: "Constitution of Kenya 2010 — Chapter 7: Representation of the People",
  citation: "Constitution of Kenya 2010, Articles 81–92",
  lawType: "constitution",
  effectiveDate: "2010-08-27",
  summary: "Establishes the principles of the electoral system, voter registration, conduct of elections, and the IEBC. Guarantees universal suffrage and the right of every citizen to vote and stand for election.",
  fullTextUrl: "https://www.constituteproject.org/constitution/Kenya_2010.pdf",
  metadata: { articles: "81–92" },
});

console.log("   ✓ 5 laws upserted");

// ─── 6. WORKFLOWS ─────────────────────────────────────────────────────────────
console.log("6/9  Workflows & steps …");
const wfIds = {};

// 6.1 Voter Registration
wfIds["voter-registration"] = await upsertWorkflow("voter-registration", {
  title: "Voter Registration (IEBC)",
  situation: "A Kenyan citizen aged 18 or above who is not yet registered as a voter, or whose registration details need updating.",
  purpose: "Register as a voter to participate in national and county elections and referenda.",
  eligibility: "Kenyan citizen, aged 18 years or above, in possession of a valid National ID or Kenyan Passport.",
  estimatedDays: 1,
  citizenRights: "Every Kenyan citizen aged 18 and above has the constitutional right to register as a voter (Article 83, Constitution 2010). Registration is free of charge.",
  citizenObligations: "Present original National ID or Passport. Register in the constituency where you ordinarily reside. Update registration if you change residence.",
  warnings: ["Do not register more than once — double registration is a criminal offence.", "Registration is only open during designated IEBC registration periods.", "Ensure your ID details match your registration exactly."],
  dos: ["Carry your original National ID or Passport.", "Register in the constituency where you reside.", "Check your registration status on the IEBC portal after registration."],
  donts: ["Do not register on behalf of another person.", "Do not register in a constituency where you do not reside.", "Do not pay anyone to register you — registration is free."],
  completionCriteria: "Voter registration card or confirmation SMS received from IEBC.",
  officialFeesJson: [{ item: "Voter registration", amount: "Free", currency: "KES" }],
  offlineAvailable: true,
  taxonomyCategorySlug: "voter-registration",
  metadata: { authority: "IEBC", legalBasis: "Elections Act 2011, Art. 83 Constitution 2010" },
});
for (const [i, step] of [
  {
    title: "Locate your nearest IEBC registration centre",
    description: "Find the nearest IEBC voter registration centre using the IEBC website, eCitizen portal, or by calling the IEBC toll-free line 0800 724 242. Registration centres include Huduma Centres, IEBC constituency offices, and designated public venues during registration drives.",
    actionType: "online",
    timeEstimate: "15 minutes",
    institution: "IEBC",
    requiredDocuments: [],
    fees: [],
    officialUrl: "https://www.iebc.or.ke",
  },
  {
    title: "Present your National ID or Passport to the registration officer",
    description: "Visit the registration centre during the designated registration period. Present your original National ID card or Kenyan Passport to the IEBC registration officer. Biometric data (fingerprints and photograph) will be captured.",
    actionType: "attend",
    timeEstimate: "30–60 minutes",
    institution: "IEBC Registration Centre",
    requiredDocuments: ["Original National ID card or Kenyan Passport (valid)"],
    fees: [{ item: "Voter registration", amount: "Free" }],
    officialUrl: "https://www.iebc.or.ke",
  },
  {
    title: "Receive voter registration confirmation",
    description: "After successful registration, you will receive a voter registration card or an SMS confirmation. Verify your registration status on the IEBC portal (https://www.iebc.or.ke) or via eCitizen using your National ID number.",
    actionType: "download",
    timeEstimate: "Immediate",
    institution: "IEBC",
    requiredDocuments: [],
    fees: [],
    officialUrl: "https://www.iebc.or.ke",
  },
].entries()) {
  await insertStep(wfIds["voter-registration"], step, i + 1);
}

// 6.2 Voter Transfer
wfIds["voter-transfer"] = await upsertWorkflow("voter-transfer", {
  title: "Voter Transfer (Change of Polling Station)",
  situation: "A registered voter who has moved to a different constituency or ward and needs to update their polling station to their new area of residence.",
  purpose: "Transfer voter registration to a new constituency or ward to vote at a polling station near your current residence.",
  eligibility: "Registered voter who has changed their place of ordinary residence to a different constituency or ward.",
  estimatedDays: 1,
  citizenRights: "Registered voters have the right to update their registration details to reflect their current residence.",
  citizenObligations: "Apply for transfer during the designated IEBC registration and transfer period. Provide proof of new residence if required.",
  warnings: ["Transfers are only processed during designated IEBC registration periods.", "You cannot vote in your old constituency after a successful transfer.", "Ensure your new address is in the constituency where you now reside."],
  dos: ["Apply early — do not wait until close to an election.", "Carry your voter registration card and National ID.", "Confirm your transfer was processed by checking the IEBC portal."],
  donts: ["Do not apply for transfer in a constituency where you do not reside.", "Do not transfer to avoid a particular candidate — this is electoral malpractice."],
  completionCriteria: "Updated voter registration card or SMS confirmation showing new polling station.",
  officialFeesJson: [{ item: "Voter transfer", amount: "Free", currency: "KES" }],
  offlineAvailable: true,
  taxonomyCategorySlug: "voter-transfer",
  metadata: { authority: "IEBC", legalBasis: "Elections Act 2011 s.6" },
});
for (const [i, step] of [
  {
    title: "Visit the nearest IEBC office or Huduma Centre during the transfer window",
    description: "Voter transfers are processed during IEBC-designated registration and transfer periods, typically before each election cycle. Visit your nearest IEBC constituency office or Huduma Centre. Check the IEBC website for current transfer windows.",
    actionType: "attend",
    timeEstimate: "30–60 minutes",
    institution: "IEBC Constituency Office / Huduma Centre",
    requiredDocuments: ["Original National ID card", "Voter registration card (if available)"],
    fees: [{ item: "Voter transfer", amount: "Free" }],
    officialUrl: "https://www.iebc.or.ke",
  },
  {
    title: "Complete the voter transfer form",
    description: "Complete the IEBC voter transfer form (Form 1A) providing your current National ID number, old polling station details, and new constituency and ward details. The IEBC officer will verify your biometric data.",
    actionType: "submit",
    timeEstimate: "20 minutes",
    institution: "IEBC",
    requiredDocuments: ["Completed IEBC Form 1A", "National ID card"],
    fees: [],
    officialUrl: "https://www.iebc.or.ke",
  },
  {
    title: "Verify transfer on the IEBC portal",
    description: "After the transfer window closes, verify your new polling station on the IEBC voter registration portal (https://www.iebc.or.ke) or via eCitizen using your National ID number. You will also receive an SMS confirmation.",
    actionType: "online",
    timeEstimate: "5 minutes",
    institution: "IEBC",
    requiredDocuments: [],
    fees: [],
    officialUrl: "https://www.iebc.or.ke",
  },
].entries()) {
  await insertStep(wfIds["voter-transfer"], step, i + 1);
}

// 6.3 Political Party Registration
wfIds["party-registration"] = await upsertWorkflow("party-registration", {
  title: "Political Party Registration (ORPP)",
  situation: "A group of Kenyan citizens seeking to form and register a new political party to participate in elections.",
  purpose: "Register a new political party with the Office of the Registrar of Political Parties (ORPP) to participate in elections and access the Political Parties Fund.",
  eligibility: "At least 1,000 registered voters from each of a majority of counties (at least 24 of 47 counties) as founding members. Party must not be based on ethnicity, religion, race, gender, or regional affiliation.",
  estimatedDays: 90,
  citizenRights: "Every Kenyan citizen has the right to form, join, and participate in the activities of a political party of their choice (Article 38, Constitution 2010).",
  citizenObligations: "Comply with the Political Parties Act 2011. Submit audited accounts annually. Maintain a register of members. Adhere to the party constitution.",
  warnings: ["A party based on ethnicity, religion, race, gender, or region will be refused registration.", "Failure to meet the membership threshold across 24 counties will result in rejection.", "Annual returns and audited accounts must be filed with ORPP — failure attracts deregistration."],
  dos: ["Ensure founding members are spread across at least 24 counties.", "Draft a clear party constitution and ideology document.", "Open a dedicated party bank account before applying."],
  donts: ["Do not use a name or symbol similar to an existing registered party.", "Do not accept foreign funding without ORPP approval.", "Do not field candidates before receiving the registration certificate."],
  completionCriteria: "Certificate of Registration issued by the Registrar of Political Parties.",
  officialFeesJson: [{ item: "Party registration fee", amount: "KES 10,000", currency: "KES" }],
  offlineAvailable: false,
  taxonomyCategorySlug: "party-registration",
  metadata: { authority: "ORPP", legalBasis: "Political Parties Act 2011" },
});
for (const [i, step] of [
  {
    title: "Convene a founding members meeting and draft the party constitution",
    description: "Convene a founding meeting with at least 1,000 registered voters from a majority of counties (at least 24 of 47). Pass a resolution to form the party, adopt a party name, symbol, and ideology, and elect interim officials. Draft the party constitution in accordance with the Political Parties Act 2011.",
    actionType: "attend",
    timeEstimate: "1–2 days",
    institution: "Founding members",
    requiredDocuments: ["Minutes of the founding meeting", "List of founding members with National ID numbers and county of registration", "Draft party constitution"],
    fees: [],
    officialUrl: "https://www.orpp.or.ke",
  },
  {
    title: "Prepare and submit the registration application to ORPP",
    description: "Complete the ORPP party registration application form. Attach the party constitution, founding members list (with IDs from at least 24 counties), party manifesto, proposed name and symbol, and proof of a dedicated party bank account. Pay the registration fee of KES 10,000 via ORPP M-Pesa Paybill.",
    actionType: "submit",
    timeEstimate: "1–2 weeks (document preparation)",
    institution: "ORPP — Sheria House, Harambee Avenue, Nairobi",
    requiredDocuments: ["Completed ORPP registration form", "Party constitution", "Founding members list (min. 1,000 from 24+ counties)", "Party manifesto", "Proposed party name and symbol", "Bank account opening letter", "Payment receipt (KES 10,000)"],
    fees: [{ item: "Registration fee", amount: "KES 10,000" }],
    officialUrl: "https://www.orpp.or.ke",
  },
  {
    title: "ORPP review and public notice",
    description: "ORPP reviews the application within 60 days. If the application is complete, ORPP publishes a public notice in the Kenya Gazette and two newspapers inviting objections. The public has 30 days to object.",
    actionType: "wait",
    timeEstimate: "60–90 days",
    institution: "ORPP",
    requiredDocuments: [],
    fees: [],
    officialUrl: "https://www.orpp.or.ke",
  },
  {
    title: "Respond to any objections (if raised)",
    description: "If any objections are filed during the public notice period, ORPP will notify the applicant. The party must respond to objections in writing within the stipulated time. ORPP may hold a hearing to determine the objections.",
    actionType: "submit",
    timeEstimate: "14–30 days",
    institution: "ORPP",
    requiredDocuments: ["Written response to objections", "Supporting evidence"],
    fees: [],
    officialUrl: "https://www.orpp.or.ke",
  },
  {
    title: "Receive Certificate of Registration",
    description: "If the application is approved and no valid objections are sustained, ORPP issues a Certificate of Registration. The party is now legally registered and may participate in elections, open offices, and apply for Political Parties Fund allocation.",
    actionType: "download",
    timeEstimate: "1–2 weeks after approval",
    institution: "ORPP",
    requiredDocuments: [],
    fees: [],
    officialUrl: "https://www.orpp.or.ke",
  },
].entries()) {
  await insertStep(wfIds["party-registration"], step, i + 1);
}

// 6.4 Candidate Nomination
wfIds["candidate-nomination"] = await upsertWorkflow("candidate-nomination", {
  title: "Candidate Nomination for Elective Office (IEBC)",
  situation: "A Kenyan citizen seeking to contest an elective position (President, Governor, Senator, MP, MCA) in a general or by-election.",
  purpose: "Submit nomination papers to the IEBC to qualify as a candidate in an election.",
  eligibility: "Kenyan citizen, registered voter, meets constitutional and statutory qualifications for the specific seat (age, education, integrity, etc.). Must be nominated by a registered political party or run as an independent candidate.",
  estimatedDays: 30,
  citizenRights: "Every Kenyan citizen has the right to stand for election to any elective public body (Article 38, Constitution 2010), subject to constitutional and statutory qualifications.",
  citizenObligations: "Submit nomination papers within the IEBC-designated nomination period. Pay the nomination fee. Comply with campaign finance regulations. Submit campaign finance returns to IEBC.",
  warnings: ["Nomination papers must be submitted within the strict IEBC nomination window — late submissions are rejected.", "Failure to meet integrity requirements (Chapter 6, Constitution) will result in disqualification.", "Campaign finance violations attract criminal penalties."],
  dos: ["Obtain a party nomination certificate before submitting to IEBC.", "Ensure all supporting documents are certified copies.", "Check IEBC nomination requirements for your specific seat well in advance."],
  donts: ["Do not submit incomplete nomination papers.", "Do not exceed campaign finance limits.", "Do not make false declarations in nomination papers."],
  completionCriteria: "IEBC nomination certificate issued and name gazetted as a candidate.",
  officialFeesJson: [
    { item: "Presidential nomination fee", amount: "KES 1,000,000", currency: "KES" },
    { item: "Governor nomination fee", amount: "KES 500,000", currency: "KES" },
    { item: "Senator / Women Rep nomination fee", amount: "KES 250,000", currency: "KES" },
    { item: "MP nomination fee", amount: "KES 100,000", currency: "KES" },
    { item: "MCA nomination fee", amount: "KES 10,000", currency: "KES" },
  ],
  offlineAvailable: false,
  taxonomyCategorySlug: "candidate-nomination",
  metadata: { authority: "IEBC", legalBasis: "Elections Act 2011, Constitution Art. 99, 193" },
});
for (const [i, step] of [
  {
    title: "Obtain party nomination certificate or independent candidate declaration",
    description: "If running on a party ticket, participate in the party's internal nomination process and obtain a party nomination certificate signed by the party leader and secretary-general. If running as an independent candidate, collect the required number of signatures from registered voters in your constituency.",
    actionType: "submit",
    timeEstimate: "Varies (party nomination process)",
    institution: "Political party / ORPP",
    requiredDocuments: ["Party nomination certificate (party candidates)", "Signed voter support forms (independent candidates)"],
    fees: [],
    officialUrl: "https://www.orpp.or.ke",
  },
  {
    title: "Prepare nomination papers and supporting documents",
    description: "Obtain and complete IEBC nomination forms for your specific seat. Gather all required documents: National ID, academic certificates (for positions requiring minimum education), clearance certificates from HELB, KRA, DCI, EACC, and CRB, and a passport photograph.",
    actionType: "submit",
    timeEstimate: "1–2 weeks",
    institution: "IEBC / relevant agencies",
    requiredDocuments: [
      "Completed IEBC nomination form",
      "National ID (certified copy)",
      "Academic certificates (certified copies)",
      "HELB clearance certificate",
      "KRA tax compliance certificate",
      "DCI certificate of good conduct",
      "EACC clearance",
      "CRB clearance",
      "Passport photograph (recent)",
      "Party nomination certificate or independent signatures",
    ],
    fees: [],
    officialUrl: "https://www.iebc.or.ke",
  },
  {
    title: "Submit nomination papers to IEBC and pay nomination fee",
    description: "Submit completed nomination papers to the IEBC Returning Officer for your constituency during the designated nomination period. Pay the nomination fee (varies by seat) via IEBC M-Pesa Paybill or banker's cheque. The Returning Officer will scrutinise the papers and issue a receipt.",
    actionType: "pay",
    timeEstimate: "1 day",
    institution: "IEBC Constituency Office",
    requiredDocuments: ["All documents from Step 2", "Payment receipt"],
    fees: [
      { item: "Presidential nomination fee", amount: "KES 1,000,000" },
      { item: "Governor nomination fee", amount: "KES 500,000" },
      { item: "MP nomination fee", amount: "KES 100,000" },
      { item: "MCA nomination fee", amount: "KES 10,000" },
    ],
    officialUrl: "https://www.iebc.or.ke",
  },
  {
    title: "Receive nomination certificate and confirm gazettement",
    description: "If nomination papers are accepted, the Returning Officer issues a nomination certificate. IEBC publishes the list of candidates in the Kenya Gazette. Confirm your name appears correctly in the gazette before the campaign period begins.",
    actionType: "download",
    timeEstimate: "1–3 days after submission",
    institution: "IEBC",
    requiredDocuments: [],
    fees: [],
    officialUrl: "https://www.iebc.or.ke",
  },
].entries()) {
  await insertStep(wfIds["candidate-nomination"], step, i + 1);
}

// 6.5 Election Petition Filing
wfIds["election-petition"] = await upsertWorkflow("election-petition", {
  title: "Election Petition Filing (Judiciary)",
  situation: "A candidate or voter who believes that an election was conducted in violation of the Constitution or the Elections Act and wishes to challenge the result.",
  purpose: "File an election petition in the appropriate court to challenge the validity of an election result.",
  eligibility: "Any registered voter in the constituency concerned, or any candidate who participated in the election.",
  estimatedDays: 180,
  citizenRights: "Every person has the right to challenge an election result through the courts (Article 87, Constitution 2010). Petitions must be heard and determined within 6 months of filing.",
  citizenObligations: "File the petition within 28 days of the declaration of the election result. Pay the prescribed court fees and security for costs. Serve all respondents within 7 days of filing.",
  warnings: ["The 28-day filing deadline is strictly enforced — late petitions are dismissed.", "Security for costs must be deposited at filing — failure results in dismissal.", "False allegations in a petition attract criminal penalties."],
  dos: ["Engage an advocate experienced in election law immediately after the result is declared.", "Gather evidence (polling station returns, KIEMS kit data, witness statements) before filing.", "Serve all respondents (winning candidate, IEBC, Returning Officer) within 7 days."],
  donts: ["Do not miss the 28-day filing deadline.", "Do not file a petition without sufficient evidence.", "Do not approach judges or court staff outside the formal process."],
  completionCriteria: "Petition determined by the court within 6 months of filing.",
  officialFeesJson: [
    { item: "Court filing fee", amount: "KES 10,000–50,000 (varies by court)", currency: "KES" },
    { item: "Security for costs", amount: "KES 500,000 (High Court / ELC)", currency: "KES" },
  ],
  offlineAvailable: false,
  taxonomyCategorySlug: "election-petition",
  metadata: { authority: "Judiciary", legalBasis: "Elections Act 2011 s.75–87, Constitution Art. 87" },
});
for (const [i, step] of [
  {
    title: "Consult an advocate and gather evidence within 28 days",
    description: "Immediately after the election result is declared, consult an advocate experienced in election law. Gather evidence: certified copies of polling station returns (Form 35A/35B), KIEMS kit data requests, witness statements, photographs, and any other evidence of irregularities. You have 28 days from the declaration to file.",
    actionType: "attend",
    timeEstimate: "1–21 days",
    institution: "Advocate / IEBC (for certified returns)",
    requiredDocuments: ["Certified copies of polling station returns (Form 35A)", "Certified copies of constituency tallying returns (Form 35B)", "Witness statements", "Any other evidence of irregularities"],
    fees: [],
    officialUrl: "https://www.iebc.or.ke",
  },
  {
    title: "Draft and file the petition at the appropriate court",
    description: "Draft the petition setting out the grounds for challenging the election. File at the appropriate court: High Court (Presidential), Court of Appeal (Presidential), Election Court (Governor, Senator, Women Rep, MP), or Magistrate Court (MCA). Pay the filing fee and deposit security for costs.",
    actionType: "submit",
    timeEstimate: "1–3 days",
    institution: "Milimani Law Courts / relevant court",
    requiredDocuments: ["Petition document (signed by petitioner and advocate)", "Supporting affidavit", "List of witnesses", "Bundle of documents"],
    fees: [
      { item: "Court filing fee", amount: "KES 10,000–50,000" },
      { item: "Security for costs", amount: "KES 500,000" },
    ],
    officialUrl: "https://ecourt.judiciary.go.ke",
  },
  {
    title: "Serve all respondents within 7 days",
    description: "Serve the petition on all respondents: the winning candidate, the IEBC, and the Returning Officer. Service must be effected within 7 days of filing. File proof of service (affidavit of service) with the court.",
    actionType: "submit",
    timeEstimate: "7 days",
    institution: "Process server / advocate",
    requiredDocuments: ["Affidavit of service for each respondent"],
    fees: [],
    officialUrl: "https://ecourt.judiciary.go.ke",
  },
  {
    title: "Attend pre-trial conference and hearing",
    description: "Attend the pre-trial conference where the court sets the hearing schedule. Participate in the hearing by presenting evidence and witnesses. The court must determine the petition within 6 months of filing.",
    actionType: "attend",
    timeEstimate: "1–6 months",
    institution: "Milimani Law Courts / relevant court",
    requiredDocuments: ["All filed documents", "Witness statements", "Expert reports (if any)"],
    fees: [],
    officialUrl: "https://ecourt.judiciary.go.ke",
  },
  {
    title: "Receive the court judgment",
    description: "The court delivers its judgment. If the petition succeeds, the court may nullify the election, order a fresh election, or declare another candidate the winner. If dismissed, the petitioner may appeal to the Court of Appeal within 30 days.",
    actionType: "attend",
    timeEstimate: "Within 6 months of filing",
    institution: "Milimani Law Courts / relevant court",
    requiredDocuments: [],
    fees: [],
    officialUrl: "https://ecourt.judiciary.go.ke",
  },
].entries()) {
  await insertStep(wfIds["election-petition"], step, i + 1);
}

// 6.6 Hate Speech Complaint (NCIC)
wfIds["hate-speech-complaint"] = await upsertWorkflow("hate-speech-complaint", {
  title: "Hate Speech / Incitement Complaint to NCIC",
  situation: "A person who has witnessed or been a victim of hate speech, incitement to violence, or ethnic discrimination, particularly during election periods.",
  purpose: "Report hate speech, incitement to ethnic violence, or discriminatory conduct to the NCIC for investigation and prosecution.",
  eligibility: "Any person who has witnessed or been a victim of hate speech, incitement, or ethnic discrimination.",
  estimatedDays: 90,
  citizenRights: "Every person has the right to be free from hate speech and incitement to violence. The NCIC is mandated to investigate and prosecute hate speech offences under the National Cohesion and Integration Act 2008.",
  citizenObligations: "Provide accurate information and evidence. Cooperate with NCIC investigators. Attend any hearings or proceedings as required.",
  warnings: ["Preserve all evidence (screenshots, recordings, printed materials) before reporting.", "False reports to NCIC are a criminal offence.", "Hate speech during elections carries a penalty of up to 3 years imprisonment or KES 1,000,000 fine."],
  dos: ["Document the hate speech with screenshots, recordings, or witness statements.", "Report promptly — evidence can be lost quickly.", "Provide the full name, contact details, and platform of the perpetrator if known."],
  donts: ["Do not destroy or alter evidence.", "Do not make false allegations.", "Do not confront the perpetrator directly — report to NCIC."],
  completionCriteria: "NCIC investigation completed and case referred to DPP for prosecution, or mediation/reconciliation completed.",
  officialFeesJson: [{ item: "NCIC complaint", amount: "Free", currency: "KES" }],
  offlineAvailable: false,
  taxonomyCategorySlug: "hate-speech",
  metadata: { authority: "NCIC", legalBasis: "National Cohesion and Integration Act 2008 s.13" },
});
for (const [i, step] of [
  {
    title: "Document the hate speech and gather evidence",
    description: "Preserve all evidence of the hate speech or incitement: take screenshots of social media posts, record videos or audio, collect printed materials (posters, flyers), and obtain witness statements. Note the date, time, location, and platform of the incident.",
    actionType: "download",
    timeEstimate: "Immediate",
    institution: "Self",
    requiredDocuments: ["Screenshots / recordings / printed materials", "Witness statements (if available)", "Your National ID"],
    fees: [],
    officialUrl: "https://www.cohesion.or.ke",
  },
  {
    title: "Submit a complaint to NCIC",
    description: "Submit your complaint to NCIC via the toll-free hotline (0800 720 607), the NCIC website online complaint form, email (info@cohesion.or.ke), or in person at the NCIC offices (Britam Centre, Upper Hill, Nairobi). Provide all evidence and a detailed description of the incident.",
    actionType: "submit",
    timeEstimate: "1 day",
    institution: "NCIC",
    requiredDocuments: ["Completed NCIC complaint form (online or in person)", "Evidence (screenshots, recordings, printed materials)", "National ID"],
    fees: [{ item: "NCIC complaint", amount: "Free" }],
    officialUrl: "https://www.cohesion.or.ke",
  },
  {
    title: "Cooperate with NCIC investigation",
    description: "NCIC will investigate the complaint. Cooperate with investigators by providing additional information, attending interviews, and giving statements. If the case warrants prosecution, NCIC will refer it to the Director of Public Prosecutions (DPP).",
    actionType: "attend",
    timeEstimate: "30–90 days",
    institution: "NCIC",
    requiredDocuments: ["Additional evidence as requested by NCIC"],
    fees: [],
    officialUrl: "https://www.cohesion.or.ke",
  },
].entries()) {
  await insertStep(wfIds["hate-speech-complaint"], step, i + 1);
}

// 6.7 IEBC Observer / Civic Education Accreditation
wfIds["observer-accreditation"] = await upsertWorkflow("observer-accreditation", {
  title: "IEBC Election Observer / Civic Educator Accreditation",
  situation: "An individual or organisation seeking to observe elections or conduct civic education activities accredited by the IEBC.",
  purpose: "Obtain IEBC accreditation to observe elections or conduct civic education programmes in Kenya.",
  eligibility: "Kenyan citizens and registered organisations. International observers must be nominated by their government or accredited international organisation.",
  estimatedDays: 30,
  citizenRights: "Citizens and civil society organisations have the right to observe elections and participate in civic education as guaranteed by Article 38 of the Constitution.",
  citizenObligations: "Comply with the IEBC Code of Conduct for Observers. Remain impartial. Submit observation reports to IEBC after the election.",
  warnings: ["Accreditation is only issued during designated periods before each election.", "Observers must remain neutral and may not campaign for any candidate.", "Accreditation can be revoked for misconduct."],
  dos: ["Apply early — accreditation windows close several weeks before election day.", "Familiarise yourself with the IEBC Observer Code of Conduct.", "Submit your observation report to IEBC after the election."],
  donts: ["Do not campaign for any candidate while accredited as an observer.", "Do not interfere with the voting process.", "Do not share preliminary results before the official announcement."],
  completionCriteria: "IEBC accreditation badge and certificate received.",
  officialFeesJson: [{ item: "Observer accreditation", amount: "Free", currency: "KES" }],
  offlineAvailable: false,
  taxonomyCategorySlug: "civic-education",
  metadata: { authority: "IEBC", legalBasis: "Elections Act 2011 s.42" },
});
for (const [i, step] of [
  {
    title: "Apply for accreditation on the IEBC portal",
    description: "Visit the IEBC website (https://www.iebc.or.ke) or eCitizen portal during the accreditation window. Complete the online accreditation application form for observers or civic educators. Provide your National ID, organisation details (if applicable), and a brief statement of your intended activities.",
    actionType: "online",
    timeEstimate: "30 minutes",
    institution: "IEBC",
    requiredDocuments: ["National ID (scanned copy)", "Organisation registration certificate (for organisations)", "Brief statement of intended activities"],
    fees: [{ item: "Observer accreditation", amount: "Free" }],
    officialUrl: "https://www.iebc.or.ke",
  },
  {
    title: "Attend IEBC observer briefing",
    description: "Attend the mandatory IEBC observer briefing session where you will be trained on the electoral process, the Observer Code of Conduct, and your rights and responsibilities as an observer. Briefings are held at IEBC offices and designated venues across the country.",
    actionType: "attend",
    timeEstimate: "1 day",
    institution: "IEBC",
    requiredDocuments: ["National ID", "Accreditation application confirmation"],
    fees: [],
    officialUrl: "https://www.iebc.or.ke",
  },
  {
    title: "Receive accreditation badge and deploy",
    description: "After the briefing, collect your IEBC accreditation badge and certificate. Deploy to your assigned polling station(s) on election day. Submit your observation report to IEBC within 7 days of the election.",
    actionType: "attend",
    timeEstimate: "1 day",
    institution: "IEBC",
    requiredDocuments: [],
    fees: [],
    officialUrl: "https://www.iebc.or.ke",
  },
].entries()) {
  await insertStep(wfIds["observer-accreditation"], step, i + 1);
}

console.log("   ✓ 7 workflows and 26 steps upserted");

// ─── 7. SERVICES ──────────────────────────────────────────────────────────────
console.log("7/9  Services …");
const services = [
  { slug: "svc-voter-registration",    orgSlug: "iebc",      wfSlug: "voter-registration",    name: "Voter Registration (IEBC)",                     type: "administrative" },
  { slug: "svc-voter-transfer",        orgSlug: "iebc",      wfSlug: "voter-transfer",         name: "Voter Transfer — Change of Polling Station",     type: "administrative" },
  { slug: "svc-party-registration",    orgSlug: "orpp",      wfSlug: "party-registration",     name: "Political Party Registration (ORPP)",            type: "administrative" },
  { slug: "svc-candidate-nomination",  orgSlug: "iebc",      wfSlug: "candidate-nomination",   name: "Candidate Nomination for Elective Office",       type: "administrative" },
  { slug: "svc-election-petition",     orgSlug: "judiciary", wfSlug: "election-petition",      name: "Election Petition Filing (Judiciary)",           type: "legal" },
  { slug: "svc-hate-speech-complaint", orgSlug: "ncic",      wfSlug: "hate-speech-complaint",  name: "Hate Speech / Incitement Complaint to NCIC",    type: "administrative" },
  { slug: "svc-observer-accreditation",orgSlug: "iebc",      wfSlug: "observer-accreditation", name: "IEBC Election Observer Accreditation",           type: "administrative" },
];
const orgSlugMap = {
  "iebc":      orgIds["iebc"],
  "orpp":      orgIds["orpp"],
  "ncic":      orgIds["ncic"],
  "judiciary": orgIds["judiciary"],
};
for (const svc of services) {
  await upsertService(
    { slug: svc.slug, name: svc.name, serviceType: svc.type },
    orgSlugMap[svc.orgSlug],
    wfIds[svc.wfSlug]
  );
}
console.log("   ✓ 7 services upserted");

// ─── 8. LIFE EVENTS ───────────────────────────────────────────────────────────
console.log("8/9  Life events …");
await upsertLifeEvent("turning-18-voter", {
  name: "Turning 18 — Register to Vote",
  description: "A Kenyan citizen turning 18 years old and becoming eligible to register as a voter for the first time.",
  urgency: "within_90_days",
  relatedWorkflowIds: [wfIds["voter-registration"]],
  metadata: { domain: "elections" },
});

await upsertLifeEvent("moved-constituency", {
  name: "Moved to a New Constituency",
  description: "A registered voter who has moved to a different constituency or ward and needs to transfer their voter registration to their new area of residence.",
  urgency: "within_90_days",
  relatedWorkflowIds: [wfIds["voter-transfer"]],
  metadata: { domain: "elections" },
});

await upsertLifeEvent("forming-political-party", {
  name: "Forming a Political Party",
  description: "A group of citizens seeking to form and register a new political party to participate in elections.",
  urgency: "anytime",
  relatedWorkflowIds: [wfIds["party-registration"]],
  metadata: { domain: "elections" },
});

await upsertLifeEvent("contesting-election", {
  name: "Contesting an Elective Position",
  description: "A Kenyan citizen seeking to stand as a candidate in a national or county election.",
  urgency: "within_90_days",
  relatedWorkflowIds: [wfIds["candidate-nomination"]],
  metadata: { domain: "elections" },
});

await upsertLifeEvent("election-result-disputed", {
  name: "Disputing an Election Result",
  description: "A candidate or voter who believes an election was conducted irregularly and wishes to challenge the result through the courts.",
  urgency: "immediate",
  relatedWorkflowIds: [wfIds["election-petition"]],
  metadata: { domain: "elections", note: "28-day filing deadline — act immediately" },
});

console.log("   ✓ 5 life events upserted");

// ─── 9. KNOWLEDGE ARTICLES ────────────────────────────────────────────────────
console.log("9/9  Knowledge articles and offline pack …");

await upsertArticle("voter-registration-guide", {
  title: "Voter Registration in Kenya: Complete Citizen Guide",
  summary: "Everything you need to know about registering as a voter in Kenya — eligibility, where to register, what to bring, and how to verify your registration.",
  body: `## Your Right to Vote

Every Kenyan citizen aged 18 and above has the constitutional right to register as a voter and participate in elections (Article 83, Constitution of Kenya 2010). Voter registration is free of charge.

## Who Can Register?

- Kenyan citizen (by birth, descent, or registration)
- Aged 18 years or above
- In possession of a valid National ID card or Kenyan Passport

## When to Register

IEBC opens voter registration during designated periods, typically 6–12 months before a general election. Check the IEBC website (https://www.iebc.or.ke) or call the toll-free line (0800 724 242) for current registration windows.

## What to Bring

- Original National ID card or Kenyan Passport (valid)
- No other documents required

## Where to Register

- IEBC constituency offices
- Huduma Centres
- Designated public venues during registration drives
- Some IEBC services are available on eCitizen (https://ecitizen.go.ke)

## After Registration

Verify your registration on the IEBC portal using your National ID number. You will receive an SMS confirmation. Keep your voter registration card safe.

## Important Rules

- Register only once — double registration is a criminal offence
- Register in the constituency where you ordinarily reside
- Update your registration if you move to a different constituency`,
  plainLanguageVersion: "If you are a Kenyan aged 18 or above with a National ID or Passport, you can register to vote for free at any IEBC office or Huduma Centre during the registration period. Bring your original ID. Check the IEBC website or call 0800 724 242 to find out when registration is open near you.",
  relatedLawIds: [],
  relatedWorkflowIds: [wfIds["voter-registration"]],
  relatedOrganisationIds: [orgIds["iebc"]],
  metadata: { domain: "elections" },
});

await upsertArticle("election-petition-guide", {
  title: "How to File an Election Petition in Kenya",
  summary: "A step-by-step guide to challenging an election result through the courts — deadlines, evidence, costs, and what to expect.",
  body: `## When Can You File an Election Petition?

You can file an election petition if you believe an election was conducted in violation of the Constitution or the Elections Act — for example, due to electoral malpractice, bribery, voter intimidation, or irregularities in the counting and tallying process.

## Who Can File?

- Any registered voter in the constituency concerned
- Any candidate who participated in the election

## The 28-Day Deadline

You must file your petition within **28 days** of the declaration of the election result. This deadline is strictly enforced by the courts — late petitions are dismissed without hearing.

## Grounds for a Petition

- Non-compliance with the Constitution or Elections Act
- Electoral malpractice (bribery, intimidation, violence)
- Irregularities in the counting, tallying, or announcement of results
- Disqualification of a candidate after the election

## Evidence to Gather

- Certified copies of polling station returns (Form 35A) — request from IEBC
- Certified copies of constituency tallying returns (Form 35B)
- Witness statements from polling agents and observers
- Photographs, videos, or audio recordings of irregularities
- KIEMS kit data (biometric verification records)

## Court Fees and Security for Costs

Filing an election petition requires payment of court fees and a security for costs deposit (KES 500,000 for High Court / Election Court petitions). This is refundable if the petition succeeds.

## Timeline

The court must hear and determine the petition within **6 months** of filing.

## Get Legal Help

Election petitions are complex. Engage an advocate experienced in election law as soon as possible after the result is declared.`,
  plainLanguageVersion: "If you think an election was rigged or conducted unfairly, you have 28 days from the result announcement to file a petition in court. You need evidence, a lawyer, and money for court fees. Act immediately — the 28-day deadline cannot be extended.",
  relatedLawIds: [],
  relatedWorkflowIds: [wfIds["election-petition"]],
  relatedOrganisationIds: [orgIds["judiciary"], orgIds["iebc"]],
  metadata: { domain: "elections", urgencyNote: "28-day deadline — act immediately" },
});

await upsertArticle("political-party-registration-guide", {
  title: "Political Party Registration in Kenya: ORPP Guide",
  summary: "How to register a new political party in Kenya — requirements, the ORPP process, fees, and ongoing compliance obligations.",
  body: `## The Right to Form a Political Party

Every Kenyan citizen has the right to form, join, and participate in the activities of a political party (Article 38, Constitution 2010). However, parties must be registered with the Office of the Registrar of Political Parties (ORPP).

## Key Requirements

- At least 1,000 registered voters as founding members
- Members must come from a majority of counties — at least 24 of Kenya's 47 counties
- The party must not be based on ethnicity, religion, race, gender, or regional affiliation
- A party constitution and manifesto must be adopted

## The Registration Process

1. Convene a founding meeting and adopt a party constitution
2. Collect founding member signatures (1,000+ from 24+ counties)
3. Submit application to ORPP with all required documents
4. Pay the registration fee (KES 10,000)
5. ORPP publishes a public notice (30-day objection period)
6. If no valid objections, ORPP issues the Certificate of Registration

## Annual Compliance

Registered parties must:
- File audited accounts with ORPP annually
- Maintain a register of members
- Submit annual returns to ORPP
- Comply with Political Parties Fund regulations

Failure to comply can result in deregistration.`,
  plainLanguageVersion: "To register a political party in Kenya, you need at least 1,000 members from at least 24 counties, a party constitution, and KES 10,000. Apply to ORPP (Office of the Registrar of Political Parties). The process takes about 3 months.",
  relatedLawIds: [],
  relatedWorkflowIds: [wfIds["party-registration"]],
  relatedOrganisationIds: [orgIds["orpp"]],
  metadata: { domain: "elections" },
});

await upsertArticle("ncic-hate-speech-guide", {
  title: "Reporting Hate Speech and Incitement to NCIC",
  summary: "How to report hate speech, ethnic incitement, and discriminatory conduct to the National Cohesion and Integration Commission (NCIC).",
  body: `## What is Hate Speech?

Under the National Cohesion and Integration Act 2008, hate speech includes:
- Using threatening, abusive, or insulting words or behaviour
- Publishing or distributing material that is threatening, abusive, or insulting
- Performing acts intended to stir up ethnic hatred

The penalty for hate speech is up to **3 years imprisonment** or a fine of up to **KES 1,000,000**, or both.

## Who Can Report?

Any person who has witnessed or been a victim of hate speech, incitement to violence, or ethnic discrimination can report to NCIC.

## How to Report

**Toll-free hotline:** 0800 720 607 (Mon–Fri, 08:00–17:00)
**Website:** https://www.cohesion.or.ke (online complaint form)
**Email:** info@cohesion.or.ke
**In person:** Britam Centre, Upper Hill, Nairobi

## What to Provide

- Description of the incident (date, time, location, platform)
- Identity of the perpetrator (if known)
- Evidence: screenshots, recordings, printed materials, witness statements
- Your contact details

## What Happens After You Report?

NCIC investigates the complaint. If there is sufficient evidence, the case is referred to the Director of Public Prosecutions (DPP) for prosecution. NCIC may also pursue mediation and reconciliation in appropriate cases.`,
  plainLanguageVersion: "If you see or hear hate speech or someone inciting violence against an ethnic group, report it to NCIC by calling 0800 720 607 (free) or visiting their website. Take screenshots or recordings as evidence first.",
  relatedLawIds: [],
  relatedWorkflowIds: [wfIds["hate-speech-complaint"]],
  relatedOrganisationIds: [orgIds["ncic"]],
  metadata: { domain: "elections" },
});

await upsertArticle("voter-rights-guide", {
  title: "Your Rights as a Voter in Kenya",
  summary: "A comprehensive guide to voter rights in Kenya — the right to vote, the right to a secret ballot, protection from intimidation, and how to report violations.",
  body: `## Constitutional Right to Vote

Every Kenyan citizen aged 18 and above has the right to vote in any election or referendum (Article 38, Constitution 2010). This right cannot be taken away except by a court order.

## Your Rights at the Polling Station

- **Secret ballot:** Your vote is secret. No one can compel you to reveal how you voted.
- **Assistance:** If you have a disability or cannot read, you are entitled to assistance from a person of your choice or an IEBC officer.
- **Identification:** You have the right to verify your name on the register before voting.
- **Complaints:** You have the right to complain to the Presiding Officer about any irregularity.

## Protection from Intimidation

It is a criminal offence to:
- Intimidate, threaten, or coerce a voter
- Bribe a voter (vote buying)
- Impersonate a voter
- Prevent a registered voter from voting

Report intimidation to the Presiding Officer, the police, or IEBC immediately.

## Voter Bribery

Accepting a bribe to vote for a particular candidate is a criminal offence. Report vote buying to IEBC (0800 724 242), the police, or NCIC.

## After Voting

You have the right to remain at the polling station to observe the counting of votes. Polling agents and accredited observers may observe the entire process.

## How to Report Violations

- **IEBC:** 0800 724 242 (toll-free)
- **Police:** 999 or 112
- **NCIC:** 0800 720 607 (hate speech / incitement)
- **EACC:** 0800 720 677 (corruption / bribery)`,
  plainLanguageVersion: "As a voter in Kenya, your vote is secret, free, and protected by the Constitution. No one can force you to vote a certain way or pay you for your vote. If someone tries to intimidate or bribe you, report it to IEBC (0800 724 242) or the police (999).",
  relatedLawIds: [],
  relatedWorkflowIds: [wfIds["voter-registration"], wfIds["voter-transfer"]],
  relatedOrganisationIds: [orgIds["iebc"], orgIds["ncic"], orgIds["eacc"]],
  metadata: { domain: "elections" },
});

console.log("   ✓ 5 knowledge articles upserted");

// ─── OFFLINE PACK ─────────────────────────────────────────────────────────────
const expiresAt = new Date();
expiresAt.setFullYear(expiresAt.getFullYear() + 1);

const wfIdValues  = Object.values(wfIds);
const orgIdValues = Object.values(orgIds);

await db.execute(
  `INSERT INTO ckm_offline_packs
     (version, jurisdictionCode, sizeKb, includedWorkflowIds, includedContactIds,
      includedEmergencyIds, expiresAt, isActive, schemaVersion, metadata)
   VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1, ?)`,
  [
    "kp15.0.0",
    3584,
    JSON.stringify(wfIdValues),
    JSON.stringify(orgIdValues),
    JSON.stringify([]),
    expiresAt,
    JSON.stringify({
      label: "Elections & Democracy Offline Pack",
      domain: "elections",
      workflowCount: wfIdValues.length,
      description: "Offline knowledge pack for Elections & Democracy domain — voter registration, voter transfer, party registration, candidate nomination, election petition, hate speech complaint, and observer accreditation.",
    }),
  ]
);
console.log("   ✓ Offline pack ke-elections-offline-pack (kp15.0.0) upserted");

await db.end();
console.log("\n✅  KP15 — Elections & Democracy seed complete.");
console.log("    7 workflows | 26 steps | 5 orgs | 6 locations | 8 contacts");
console.log("    5 laws | 7 services | 5 life events | 5 articles | 1 offline pack");
console.log("\n🏁  All 15 Knowledge Population tracks are now complete.");
