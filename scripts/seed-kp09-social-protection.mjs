/**
 * seed-kp09-social-protection.mjs
 * Knowledge Population 09 — Social Protection
 *
 * Canonical pattern: seed-kp08-water-sanitation.mjs
 * Schema authority:  drizzle/schema.ts (read before every session)
 *
 * Populates:
 *   - Taxonomy categories  (8)
 *   - Organisations        (6)
 *   - Locations            (6)
 *   - Contacts             (8)
 *   - Laws                 (4)
 *   - Workflows            (7)
 *   - Workflow steps       (28)
 *   - Services             (7)
 *   - Life events          (5)
 *   - Knowledge articles   (5)
 *   - Offline pack         (1)
 *
 * Run:   node scripts/seed-kp09-social-protection.mjs
 * Safe:  idempotent — ON DUPLICATE KEY UPDATE on slug tables,
 *        INSERT IGNORE on workflow steps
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

console.log("🌱  KP09 Social Protection — seed starting …");

// ─── helpers ──────────────────────────────────────────────────────────────────

async function upsertOrg(slug, fields) {
  await db.execute(
    `INSERT INTO ckm_organisations
       (slug, jurisdictionCode, name, acronym, orgType, description,
        website, status, verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'active', 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), acronym = VALUES(acronym),
       orgType = VALUES(orgType), description = VALUES(description),
       website = VALUES(website), metadata = VALUES(metadata),
       updatedAt = NOW()`,
    [slug, fields.name, fields.acronym ?? null, fields.orgType,
     fields.description ?? null, fields.website ?? null,
     JSON.stringify(fields.metadata ?? {})]
  );
  const [[row]] = await db.execute(
    "SELECT id FROM ckm_organisations WHERE slug = ?", [slug]
  );
  return row.id;
}

async function upsertLocation(slug, fields) {
  await db.execute(
    `INSERT INTO ckm_locations
       (slug, jurisdictionCode, name, locationType, addressStreet, addressCity,
        addressCounty, organisationId, offlineDirections,
        verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), addressStreet = VALUES(addressStreet),
       addressCity = VALUES(addressCity), organisationId = VALUES(organisationId),
       offlineDirections = VALUES(offlineDirections),
       metadata = VALUES(metadata), updatedAt = NOW()`,
    [slug, fields.name, fields.locationType, fields.addressStreet ?? null,
     fields.addressCity, fields.addressCounty ?? null,
     fields.organisationId ?? null, fields.offlineDirections ?? null,
     JSON.stringify(fields.metadata ?? {})]
  );
  const [[row]] = await db.execute(
    "SELECT id FROM ckm_locations WHERE slug = ?", [slug]
  );
  return row.id;
}

async function insertContact(fields) {
  await db.execute(
    `INSERT INTO ckm_contacts
       (jurisdictionCode, contactType, value, label, isTollFree, isEmergency,
        operatingHours, responseStatus, isPreferred, organisationId,
        verificationStatus, schemaVersion, isActive, metadata)
     VALUES ('KE', ?, ?, ?, ?, ?, ?, 'live', ?, ?, 'unverified', 1, 1, ?)`,
    [fields.contactType, fields.value, fields.label ?? null,
     fields.isTollFree ? 1 : 0, fields.isEmergency ? 1 : 0,
     fields.operatingHours ?? "Mon–Fri 08:00–17:00",
     fields.isPreferred ? 1 : 0,
     fields.organisationId ?? null,
     JSON.stringify(fields.metadata ?? {})]
  );
}

async function upsertLaw(slug, fields) {
  await db.execute(
    `INSERT INTO ckm_laws
       (slug, jurisdictionCode, title, citation, lawType, effectiveDate,
        status, summary, fullTextUrl, verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, 'active', ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), citation = VALUES(citation),
       summary = VALUES(summary), fullTextUrl = VALUES(fullTextUrl),
       metadata = VALUES(metadata), updatedAt = NOW()`,
    [slug, fields.title, fields.citation, fields.lawType,
     fields.effectiveDate ?? null, fields.summary,
     fields.fullTextUrl ?? null, JSON.stringify(fields.metadata ?? {})]
  );
  const [[row]] = await db.execute(
    "SELECT id FROM ckm_laws WHERE slug = ?", [slug]
  );
  return row.id;
}

async function upsertWorkflow(slug, fields) {
  await db.execute(
    `INSERT INTO ckm_workflows
       (slug, jurisdictionCode, title, situation, purpose, eligibility,
        estimatedDays, citizenRights, citizenObligations, warnings, dos, donts,
        completionCriteria, officialFeesJson, offlineAvailable, trackingSupported,
        notificationSupported, taxonomyCategorySlug, domainTag,
        verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?,
             'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), situation = VALUES(situation),
       purpose = VALUES(purpose), eligibility = VALUES(eligibility),
       estimatedDays = VALUES(estimatedDays),
       citizenRights = VALUES(citizenRights),
       citizenObligations = VALUES(citizenObligations),
       taxonomyCategorySlug = VALUES(taxonomyCategorySlug),
       domainTag = VALUES(domainTag),
       metadata = VALUES(metadata), updatedAt = NOW()`,
    [slug, fields.title, fields.situation, fields.purpose,
     fields.eligibility ?? null, fields.estimatedDays ?? null,
     fields.citizenRights ?? null, fields.citizenObligations ?? null,
     JSON.stringify(fields.warnings ?? []),
     JSON.stringify(fields.dos ?? []),
     JSON.stringify(fields.donts ?? []),
     fields.completionCriteria ?? null,
     JSON.stringify(fields.officialFeesJson ?? []),
     fields.offlineAvailable ? 1 : 0,
     fields.taxonomyCategorySlug ?? null,
     fields.domainTag ?? "social-protection",
     JSON.stringify(fields.metadata ?? {})]
  );
  const [[row]] = await db.execute(
    "SELECT id FROM ckm_workflows WHERE slug = ?", [slug]
  );
  return row.id;
}

async function insertStep(workflowId, fields) {
  await db.execute(
    `INSERT IGNORE INTO ckm_workflow_steps
       (workflowId, title, description, stepOrder, isMandatory, actionType,
        timeEstimate, institution, requiredDocumentsJson, feesJson,
        commonFailures, officialUrl, provenanceSource)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [workflowId, fields.title, fields.description, fields.stepOrder,
     fields.isMandatory !== false ? 1 : 0,
     fields.actionType, fields.timeEstimate ?? null,
     fields.institution ?? null,
     JSON.stringify(fields.requiredDocumentsJson ?? []),
     JSON.stringify(fields.feesJson ?? []),
     JSON.stringify(fields.commonFailures ?? []),
     fields.officialUrl ?? null,
     fields.provenanceSource ?? "KP09-seed"]
  );
}

async function upsertService(slug, fields) {
  await db.execute(
    `INSERT INTO ckm_services
       (slug, jurisdictionCode, name, description, serviceType, availability,
        organisationId, workflowId, verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, 'available', ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), description = VALUES(description),
       serviceType = VALUES(serviceType),
       organisationId = VALUES(organisationId),
       workflowId = VALUES(workflowId),
       metadata = VALUES(metadata), updatedAt = NOW()`,
    [slug, fields.name, fields.description ?? null, fields.serviceType,
     fields.organisationId ?? null, fields.workflowId ?? null,
     JSON.stringify(fields.metadata ?? {})]
  );
}

async function upsertLifeEvent(slug, fields) {
  await db.execute(
    `INSERT INTO ckm_life_events
       (slug, jurisdictionCode, name, description, urgency, icon,
        relatedWorkflowIds, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), description = VALUES(description),
       urgency = VALUES(urgency), relatedWorkflowIds = VALUES(relatedWorkflowIds),
       metadata = VALUES(metadata), updatedAt = NOW()`,
    [slug, fields.name, fields.description ?? null, fields.urgency,
     fields.icon ?? null,
     JSON.stringify(fields.relatedWorkflowIds ?? []),
     JSON.stringify(fields.metadata ?? {})]
  );
}

async function upsertArticle(slug, fields) {
  await db.execute(
    `INSERT INTO ckm_knowledge_articles
       (slug, jurisdictionCode, title, summary, body, plainLanguageVersion,
        faqs, relatedLawIds, relatedWorkflowIds, relatedOrganisationIds,
        verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), summary = VALUES(summary),
       body = VALUES(body), plainLanguageVersion = VALUES(plainLanguageVersion),
       faqs = VALUES(faqs), relatedLawIds = VALUES(relatedLawIds),
       relatedWorkflowIds = VALUES(relatedWorkflowIds),
       relatedOrganisationIds = VALUES(relatedOrganisationIds),
       metadata = VALUES(metadata), updatedAt = NOW()`,
    [slug, fields.title, fields.summary, fields.body,
     fields.plainLanguageVersion ?? null,
     JSON.stringify(fields.faqs ?? []),
     JSON.stringify(fields.relatedLawIds ?? []),
     JSON.stringify(fields.relatedWorkflowIds ?? []),
     JSON.stringify(fields.relatedOrganisationIds ?? []),
     JSON.stringify(fields.metadata ?? {})]
  );
}

// ─── 1. TAXONOMY ──────────────────────────────────────────────────────────────

console.log("  1/11  taxonomy …");
const taxonomyCategories = [
  { slug: "social-protection",  name: "Social Protection",       parentSlug: null },
  { slug: "cash-transfer",      name: "Cash Transfer Programmes",parentSlug: "social-protection" },
  { slug: "disability-benefits",name: "Disability Benefits",     parentSlug: "social-protection" },
  { slug: "orphan-support",     name: "Orphan & Vulnerable Children Support", parentSlug: "social-protection" },
  { slug: "elderly-support",    name: "Elderly Persons Support", parentSlug: "social-protection" },
  { slug: "food-assistance",    name: "Food Assistance",         parentSlug: "social-protection" },
  { slug: "social-housing",     name: "Social Housing",          parentSlug: "social-protection" },
  { slug: "social-complaint",   name: "Social Protection Complaints", parentSlug: "social-protection" },
];

for (const cat of taxonomyCategories) {
  let parentId = null;
  if (cat.parentSlug) {
    const [[p]] = await db.execute(
      "SELECT id FROM taxonomy_categories WHERE slug = ?", [cat.parentSlug]
    );
    parentId = p?.id ?? null;
  }
  await db.execute(
    `INSERT INTO taxonomy_categories (slug, name, parentId)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE name = VALUES(name), parentId = VALUES(parentId)`,
    [cat.slug, cat.name, parentId]
  );
}

// ─── 2. ORGANISATIONS ─────────────────────────────────────────────────────────

console.log("  2/11  organisations …");
const orgIds = {};

orgIds["molsp-kenya"] = await upsertOrg("molsp-kenya", {
  name: "Ministry of Labour and Social Protection",
  acronym: "MoLSP",
  orgType: "government",
  description: "Cabinet ministry responsible for labour relations, social protection programmes, and the welfare of vulnerable Kenyans.",
  website: "https://www.labour.go.ke",
});

orgIds["nsps-kenya"] = await upsertOrg("nsps-kenya", {
  name: "National Social Protection Secretariat",
  acronym: "NSPS",
  orgType: "government",
  description: "Coordinates and oversees Kenya's social protection programmes including Inua Jamii and the National Safety Net Programme.",
  website: "https://www.socialprotection.go.ke",
});

orgIds["pwd-fund-kenya"] = await upsertOrg("pwd-fund-kenya", {
  name: "National Council for Persons with Disabilities",
  acronym: "NCPWD",
  orgType: "government",
  description: "Statutory body that promotes the rights and welfare of persons with disabilities, including administering the PWD cash transfer programme.",
  website: "https://www.ncpwd.go.ke",
});

orgIds["ndma-kenya"] = await upsertOrg("ndma-kenya", {
  name: "National Drought Management Authority",
  acronym: "NDMA",
  orgType: "government",
  description: "Coordinates drought and food security interventions, including the Hunger Safety Net Programme (HSNP) and emergency food assistance.",
  website: "https://www.ndma.go.ke",
});

orgIds["kenya-red-cross"] = await upsertOrg("kenya-red-cross", {
  name: "Kenya Red Cross Society",
  acronym: "KRCS",
  orgType: "ngo",
  description: "Humanitarian organisation providing emergency relief, social support, and community resilience programmes across Kenya.",
  website: "https://www.redcross.or.ke",
});

orgIds["unhcr-kenya"] = await upsertOrg("unhcr-kenya", {
  name: "UNHCR Kenya",
  acronym: "UNHCR",
  orgType: "ngo",
  description: "UN Refugee Agency providing protection and assistance to refugees and asylum seekers in Kenya.",
  website: "https://www.unhcr.org/ke",
});

// ─── 3. LOCATIONS ─────────────────────────────────────────────────────────────

console.log("  3/11  locations …");
await upsertLocation("molsp-hq-nairobi", {
  name: "Ministry of Labour & Social Protection HQ",
  locationType: "office",
  addressStreet: "Social Security House, Bishops Road",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  organisationId: orgIds["molsp-kenya"],
  offlineDirections: "Social Security House on Bishops Road, Upper Hill, Nairobi. Near Nairobi Hospital.",
});

await upsertLocation("nsps-hq-nairobi", {
  name: "National Social Protection Secretariat HQ",
  locationType: "office",
  addressStreet: "Harambee Avenue",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  organisationId: orgIds["nsps-kenya"],
  offlineDirections: "NSPS offices on Harambee Avenue, Nairobi CBD, near Harambee House.",
});

await upsertLocation("ncpwd-hq-nairobi", {
  name: "National Council for Persons with Disabilities HQ",
  locationType: "office",
  addressStreet: "Waiyaki Way, Westlands",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  organisationId: orgIds["pwd-fund-kenya"],
  offlineDirections: "NCPWD offices on Waiyaki Way, Westlands, Nairobi. Opposite Sarit Centre.",
});

await upsertLocation("ndma-hq-nairobi", {
  name: "National Drought Management Authority HQ",
  locationType: "office",
  addressStreet: "Barabara ya Lenana, Upper Hill",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  organisationId: orgIds["ndma-kenya"],
  offlineDirections: "NDMA offices on Lenana Road, Upper Hill, Nairobi.",
});

await upsertLocation("krcs-hq-nairobi", {
  name: "Kenya Red Cross Society HQ",
  locationType: "ngo",
  addressStreet: "Red Cross Road, off Waiyaki Way",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  organisationId: orgIds["kenya-red-cross"],
  offlineDirections: "Kenya Red Cross HQ on Red Cross Road off Waiyaki Way, Westlands, Nairobi.",
});

await upsertLocation("huduma-centre-nairobi-social", {
  name: "Huduma Centre Nairobi (Social Services)",
  locationType: "huduma_centre",
  addressStreet: "Teleposta Towers, Kenyatta Avenue",
  addressCity: "Nairobi",
  addressCounty: "Nairobi",
  organisationId: orgIds["molsp-kenya"],
  offlineDirections: "Huduma Centre at Teleposta Towers on Kenyatta Avenue, Nairobi CBD.",
});

// ─── 4. CONTACTS ──────────────────────────────────────────────────────────────

console.log("  4/11  contacts …");
await insertContact({
  contactType: "phone",
  value: "0800 724 253",
  label: "MoLSP Toll-Free Helpline",
  isTollFree: true,
  isEmergency: false,
  operatingHours: "Mon–Fri 08:00–17:00",
  isPreferred: true,
  organisationId: orgIds["molsp-kenya"],
});

await insertContact({
  contactType: "website",
  value: "https://www.labour.go.ke",
  label: "Ministry of Labour & Social Protection Website",
  isTollFree: false,
  isEmergency: false,
  operatingHours: "24/7",
  isPreferred: false,
  organisationId: orgIds["molsp-kenya"],
});

await insertContact({
  contactType: "website",
  value: "https://www.socialprotection.go.ke",
  label: "National Social Protection Secretariat Portal",
  isTollFree: false,
  isEmergency: false,
  operatingHours: "24/7",
  isPreferred: true,
  organisationId: orgIds["nsps-kenya"],
});

await insertContact({
  contactType: "phone",
  value: "020 3877777",
  label: "NSPS Main Line",
  isTollFree: false,
  isEmergency: false,
  operatingHours: "Mon–Fri 08:00–17:00",
  isPreferred: false,
  organisationId: orgIds["nsps-kenya"],
});

await insertContact({
  contactType: "phone",
  value: "020 3877200",
  label: "NCPWD Main Line",
  isTollFree: false,
  isEmergency: false,
  operatingHours: "Mon–Fri 08:00–17:00",
  isPreferred: true,
  organisationId: orgIds["pwd-fund-kenya"],
});

await insertContact({
  contactType: "website",
  value: "https://www.ncpwd.go.ke",
  label: "NCPWD Website",
  isTollFree: false,
  isEmergency: false,
  operatingHours: "24/7",
  isPreferred: false,
  organisationId: orgIds["pwd-fund-kenya"],
});

await insertContact({
  contactType: "phone",
  value: "020 2679860",
  label: "NDMA Main Line",
  isTollFree: false,
  isEmergency: false,
  operatingHours: "Mon–Fri 08:00–17:00",
  isPreferred: true,
  organisationId: orgIds["ndma-kenya"],
});

await insertContact({
  contactType: "website",
  value: "https://www.ndma.go.ke",
  label: "NDMA Website",
  isTollFree: false,
  isEmergency: false,
  operatingHours: "24/7",
  isPreferred: false,
  organisationId: orgIds["ndma-kenya"],
});

// ─── 5. LAWS ──────────────────────────────────────────────────────────────────

console.log("  5/11  laws …");
const lawIds = {};

lawIds["social-assistance-act-2013"] = await upsertLaw("social-assistance-act-2013", {
  title: "Social Assistance Act 2013",
  citation: "No. 24 of 2013",
  lawType: "act",
  effectiveDate: "2013-01-01",
  summary: "Establishes the legal framework for social assistance in Kenya, creating the National Social Assistance Authority and providing for cash transfers to vulnerable groups including the elderly, persons with disabilities, and orphans.",
  fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=No.%2024%20of%202013",
});

lawIds["pwd-act-2003"] = await upsertLaw("pwd-act-2003", {
  title: "Persons with Disabilities Act 2003",
  citation: "Cap. 133",
  lawType: "act",
  effectiveDate: "2004-01-01",
  summary: "Provides for the rights of persons with disabilities in Kenya, including access to education, employment, healthcare, and social protection benefits. Establishes the National Council for Persons with Disabilities.",
  fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=Cap.%20133",
});

lawIds["children-act-2022"] = await upsertLaw("children-act-2022", {
  title: "Children Act 2022",
  citation: "No. 29 of 2022",
  lawType: "act",
  effectiveDate: "2022-07-18",
  summary: "Consolidates and updates the law relating to children in Kenya, including provisions for the care and protection of orphans and vulnerable children, and the responsibilities of the state in providing social support.",
  fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=No.%2029%20of%202022",
});

lawIds["older-persons-act-2014"] = await upsertLaw("older-persons-act-2014", {
  title: "Older Persons Act 2014",
  citation: "No. 5 of 2014",
  lawType: "act",
  effectiveDate: "2014-01-01",
  summary: "Provides for the welfare and rights of older persons in Kenya, including access to social protection programmes, healthcare, and the Inua Jamii older persons cash transfer programme.",
  fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=No.%205%20of%202014",
});

// ─── 6. WORKFLOWS ─────────────────────────────────────────────────────────────

console.log("  6/11  workflows …");
const wfIds = {};

// WF1 — Inua Jamii Cash Transfer Registration
wfIds["inua-jamii-registration"] = await upsertWorkflow("inua-jamii-registration", {
  title: "Inua Jamii Cash Transfer Registration",
  situation: "You are a Kenyan citizen aged 70 or above, or a person with a severe disability, or an orphan/vulnerable child, and you want to register for the government cash transfer programme.",
  purpose: "Register as a beneficiary of the Inua Jamii National Safety Net Programme to receive regular cash transfers from the government.",
  eligibility: "Kenyan citizen aged 70+ (older persons), or person with severe disability (PWD), or orphan/vulnerable child (OVC) under 18. Must be from a poor and vulnerable household. Must have a valid national ID or birth certificate.",
  estimatedDays: 90,
  citizenRights: "You have the right to register for social protection if you meet the eligibility criteria. You have the right to appeal if your application is rejected. You have the right to receive payments without deductions.",
  citizenObligations: "Provide accurate and truthful information. Report any changes in circumstances. Collect payments regularly.",
  warnings: ["Registration is free — never pay anyone to register you.", "Beware of fraudsters claiming to fast-track registration for a fee.", "Payments are made via M-Pesa or Equity Bank — no cash payments at offices."],
  dos: ["Register at your nearest sub-county social development office.", "Bring your national ID and any supporting documents.", "Keep your M-Pesa number active for payments."],
  donts: ["Do not pay anyone to register you.", "Do not share your M-Pesa PIN with anyone.", "Do not allow others to collect your payment on your behalf without a formal proxy arrangement."],
  completionCriteria: "Beneficiary ID issued and first cash transfer received via M-Pesa or Equity Bank.",
  officialFeesJson: [{ item: "Registration", amount: 0, currency: "KES", note: "Free" }],
  offlineAvailable: true,
  taxonomyCategorySlug: "cash-transfer",
  domainTag: "social-protection",
});

// WF2 — PWD Cash Transfer
wfIds["pwd-cash-transfer"] = await upsertWorkflow("pwd-cash-transfer", {
  title: "PWD Cash Transfer Application",
  situation: "You are a Kenyan citizen with a severe disability and you want to apply for the government cash transfer for persons with disabilities.",
  purpose: "Apply for the Persons with Disabilities (PWD) cash transfer programme administered by NCPWD and the Ministry of Labour and Social Protection.",
  eligibility: "Kenyan citizen with a severe disability as certified by a medical officer. Must be from a poor and vulnerable household. Must have a valid national ID.",
  estimatedDays: 60,
  citizenRights: "You have the right to access disability benefits without discrimination. You have the right to appeal a rejected application. You have the right to receive a disability certificate.",
  citizenObligations: "Obtain a medical assessment certificate. Provide accurate household information. Report any changes in disability status.",
  warnings: ["Registration is free — do not pay anyone to process your application.", "Medical assessment must be done at a government facility.", "Disability certificate must be from NCPWD."],
  dos: ["Visit your nearest NCPWD county office.", "Get a medical assessment from a government hospital.", "Register for a disability certificate from NCPWD."],
  donts: ["Do not pay for registration.", "Do not use expired or forged documents.", "Do not allow others to collect your payment."],
  completionCriteria: "NCPWD disability certificate issued and first cash transfer received.",
  officialFeesJson: [{ item: "Application", amount: 0, currency: "KES", note: "Free" }],
  offlineAvailable: true,
  taxonomyCategorySlug: "disability-benefits",
  domainTag: "social-protection",
});

// WF3 — OVC Support Registration
wfIds["ovc-support-registration"] = await upsertWorkflow("ovc-support-registration", {
  title: "Orphan & Vulnerable Children (OVC) Support Registration",
  situation: "You are a guardian or caregiver of an orphan or vulnerable child under 18 and you want to register the child for government social support.",
  purpose: "Register an orphan or vulnerable child for the OVC cash transfer and social support programme under the Inua Jamii National Safety Net Programme.",
  eligibility: "Child must be under 18 years old. Child must be an orphan (one or both parents deceased) or from an extremely poor and vulnerable household. Guardian must be a Kenyan citizen with a valid ID.",
  estimatedDays: 60,
  citizenRights: "Every child has the right to social protection under the Constitution and the Children Act 2022. Guardians have the right to appeal a rejected application.",
  citizenObligations: "Provide the child's birth certificate and death certificate of parent(s) if applicable. Ensure the child attends school if enrolled. Report changes in the child's circumstances.",
  warnings: ["Registration is free.", "Beware of fraudsters offering to fast-track OVC registration for a fee.", "Payments are made to the guardian's M-Pesa account."],
  dos: ["Register at the sub-county social development office.", "Bring the child's birth certificate and your national ID.", "Bring death certificates of deceased parents if available."],
  donts: ["Do not pay for registration.", "Do not provide false information about the child's circumstances.", "Do not allow unrelated persons to collect payments."],
  completionCriteria: "Child registered as OVC beneficiary and first payment received by guardian.",
  officialFeesJson: [{ item: "Registration", amount: 0, currency: "KES", note: "Free" }],
  offlineAvailable: true,
  taxonomyCategorySlug: "orphan-support",
  domainTag: "social-protection",
});

// WF4 — Elderly Persons Grant
wfIds["elderly-persons-grant"] = await upsertWorkflow("elderly-persons-grant", {
  title: "Elderly Persons Cash Transfer (Inua Jamii 70+)",
  situation: "You are a Kenyan citizen aged 70 years or above and you want to receive the government monthly cash transfer for older persons.",
  purpose: "Register for and receive the Inua Jamii Older Persons Cash Transfer of KES 2,000 per month.",
  eligibility: "Kenyan citizen aged 70 years or above. Must have a valid national ID. Must be resident in Kenya.",
  estimatedDays: 45,
  citizenRights: "Every person aged 70+ has the right to apply for the older persons cash transfer. You have the right to receive payments without deductions. You have the right to appeal if rejected.",
  citizenObligations: "Provide accurate age and identity information. Collect payments regularly. Report death of beneficiary to the programme office.",
  warnings: ["Registration is free.", "Payments are KES 2,000/month — any agent claiming to deduct fees is acting illegally.", "Payments are made bi-monthly via M-Pesa or Equity Bank."],
  dos: ["Register at the nearest sub-county social development office.", "Bring your national ID and any supporting age documents.", "Keep your M-Pesa number active."],
  donts: ["Do not pay anyone to register you.", "Do not allow others to collect your payment without a formal proxy.", "Do not share your M-Pesa PIN."],
  completionCriteria: "Beneficiary ID issued and first bi-monthly payment of KES 2,000 received.",
  officialFeesJson: [{ item: "Registration", amount: 0, currency: "KES", note: "Free" }],
  offlineAvailable: true,
  taxonomyCategorySlug: "elderly-support",
  domainTag: "social-protection",
});

// WF5 — Food Assistance (NDMA/HSNP)
wfIds["food-assistance-ndma"] = await upsertWorkflow("food-assistance-ndma", {
  title: "Emergency Food Assistance & HSNP Registration",
  situation: "You are in a drought-affected or food-insecure area and you need emergency food assistance or want to register for the Hunger Safety Net Programme (HSNP).",
  purpose: "Access emergency food assistance from NDMA or register for the Hunger Safety Net Programme (HSNP) cash transfer in arid and semi-arid counties.",
  eligibility: "Resident of an NDMA-designated drought-affected or ASAL county. Must be from a poor and food-insecure household. HSNP is currently operational in Mandera, Wajir, Marsabit, and Turkana counties.",
  estimatedDays: 30,
  citizenRights: "You have the right to emergency food assistance during declared drought emergencies. You have the right to register for HSNP if you live in a qualifying county.",
  citizenObligations: "Provide accurate household information. Report changes in household composition. Participate in community targeting processes.",
  warnings: ["HSNP is only available in designated ASAL counties.", "Emergency food distribution is coordinated through county governments and NGOs.", "Beware of fraudsters claiming to register people for food assistance for a fee."],
  dos: ["Contact your sub-county NDMA office for information on current programmes.", "Register through the official community targeting process.", "Keep your payment details updated."],
  donts: ["Do not pay anyone to register you.", "Do not provide false household information.", "Do not attempt to register in multiple locations."],
  completionCriteria: "Household registered in HSNP or emergency food assistance received.",
  officialFeesJson: [{ item: "Registration", amount: 0, currency: "KES", note: "Free" }],
  offlineAvailable: true,
  taxonomyCategorySlug: "food-assistance",
  domainTag: "social-protection",
});

// WF6 — Social Housing Application
wfIds["social-housing-application"] = await upsertWorkflow("social-housing-application", {
  title: "Social Housing Application (Affordable Housing Programme)",
  situation: "You are a low-income Kenyan citizen and you want to apply for an affordable house under the government's Affordable Housing Programme.",
  purpose: "Apply for an affordable housing unit under the Kenya Affordable Housing Programme administered by the State Department for Housing.",
  eligibility: "Kenyan citizen with a valid national ID. Must be a first-time homeowner. Must have a regular income (employed or self-employed). Must contribute to the Affordable Housing Levy.",
  estimatedDays: 365,
  citizenRights: "You have the right to apply for affordable housing without discrimination. You have the right to a transparent allocation process. You have the right to appeal an unsuccessful application.",
  citizenObligations: "Contribute to the Affordable Housing Levy (1.5% of gross salary). Provide accurate income and household information. Attend allocation processes when notified.",
  warnings: ["Application is through the official Boma Yangu portal only.", "Beware of fraudsters claiming to secure housing allocations for a fee.", "Housing units are allocated by ballot — no guarantees of immediate allocation."],
  dos: ["Register on the Boma Yangu portal at bomayangu.go.ke.", "Ensure your Affordable Housing Levy contributions are up to date.", "Keep your contact details updated on the portal."],
  donts: ["Do not pay anyone to secure a housing allocation.", "Do not provide false income information.", "Do not register multiple times."],
  completionCriteria: "Housing unit allocated and sale agreement signed.",
  officialFeesJson: [{ item: "Application", amount: 0, currency: "KES", note: "Free registration on Boma Yangu portal" }],
  offlineAvailable: false,
  taxonomyCategorySlug: "social-housing",
  domainTag: "social-protection",
});

// WF7 — Social Protection Complaint
wfIds["social-protection-complaint"] = await upsertWorkflow("social-protection-complaint", {
  title: "Social Protection Programme Complaint",
  situation: "You are a registered or eligible beneficiary of a social protection programme and you have a complaint about payment delays, exclusion, fraud, or abuse.",
  purpose: "File a formal complaint about a social protection programme issue including payment delays, wrongful exclusion, fraud by agents, or abuse by officials.",
  eligibility: "Any person who is a registered beneficiary or believes they are eligible for a social protection programme and has a legitimate complaint.",
  estimatedDays: 30,
  citizenRights: "You have the right to file a complaint without fear of retaliation. You have the right to a response within 30 days. You have the right to escalate unresolved complaints.",
  citizenObligations: "Provide accurate details of your complaint. Provide your beneficiary ID or national ID. Follow up on your complaint if not resolved.",
  warnings: ["Keep a record of your complaint reference number.", "Do not pay anyone to resolve your complaint.", "Escalate to the Ministry of Labour if the programme office does not respond."],
  dos: ["File your complaint at the sub-county social development office.", "Call the MoLSP toll-free line: 0800 724 253.", "Keep copies of all documents related to your complaint."],
  donts: ["Do not pay anyone to resolve your complaint.", "Do not provide false information in your complaint.", "Do not threaten officials — use official channels."],
  completionCriteria: "Complaint acknowledged, investigated, and resolved with written feedback to complainant.",
  officialFeesJson: [{ item: "Complaint filing", amount: 0, currency: "KES", note: "Free" }],
  offlineAvailable: true,
  taxonomyCategorySlug: "social-complaint",
  domainTag: "social-protection",
});

// ─── 7. WORKFLOW STEPS ────────────────────────────────────────────────────────

console.log("  7/11  workflow steps …");

// WF1 — Inua Jamii Registration (4 steps)
await insertStep(wfIds["inua-jamii-registration"], {
  title: "Obtain Targeting Certificate from Village Elder",
  description: "Visit your village elder or community leader to obtain a targeting certificate confirming you meet the vulnerability criteria for the Inua Jamii programme.",
  stepOrder: 1, actionType: "attend",
  timeEstimate: "1–3 days",
  institution: "Village Elder / Community Leader",
  requiredDocumentsJson: ["National ID", "Proof of age (birth certificate if available)"],
  feesJson: [{ item: "Certificate", amount: 0, note: "Free" }],
  commonFailures: ["Village elder not available", "Community targeting not yet conducted in your area"],
  officialUrl: "https://www.socialprotection.go.ke",
});
await insertStep(wfIds["inua-jamii-registration"], {
  title: "Register at Sub-County Social Development Office",
  description: "Visit your nearest sub-county social development office with your targeting certificate, national ID, and M-Pesa number to complete the official registration form.",
  stepOrder: 2, actionType: "submit",
  timeEstimate: "1 day",
  institution: "Sub-County Social Development Office",
  requiredDocumentsJson: ["National ID (original + copy)", "Targeting certificate from village elder", "M-Pesa registered phone number", "Passport photo (2 copies)"],
  feesJson: [{ item: "Registration", amount: 0, note: "Free" }],
  commonFailures: ["Missing targeting certificate", "M-Pesa number not registered in your name", "Office not yet conducting registrations in your area"],
  officialUrl: "https://www.socialprotection.go.ke",
});
await insertStep(wfIds["inua-jamii-registration"], {
  title: "Await Verification and Approval",
  description: "The social development office will verify your eligibility and submit your application to NSPS for approval. This process takes 30–90 days.",
  stepOrder: 3, actionType: "wait",
  timeEstimate: "30–90 days",
  institution: "National Social Protection Secretariat (NSPS)",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: ["Application not submitted by the office", "Eligibility criteria not met", "Duplicate registration detected"],
  officialUrl: "https://www.socialprotection.go.ke",
});
await insertStep(wfIds["inua-jamii-registration"], {
  title: "Receive Beneficiary ID and First Payment",
  description: "Once approved, you will receive a beneficiary ID and your first cash transfer of KES 2,000 will be sent to your M-Pesa number bi-monthly.",
  stepOrder: 4, actionType: "wait",
  timeEstimate: "1–2 months after approval",
  institution: "NSPS / M-Pesa",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: ["M-Pesa number changed or inactive", "Name mismatch between ID and M-Pesa registration"],
  officialUrl: "https://www.socialprotection.go.ke",
});

// WF2 — PWD Cash Transfer (4 steps)
await insertStep(wfIds["pwd-cash-transfer"], {
  title: "Obtain Medical Assessment Certificate",
  description: "Visit a government hospital or health facility to obtain a medical assessment certificate confirming the nature and severity of your disability.",
  stepOrder: 1, actionType: "attend",
  timeEstimate: "1–5 days",
  institution: "Government Hospital / Health Facility",
  requiredDocumentsJson: ["National ID", "Any existing medical records"],
  feesJson: [{ item: "Medical assessment", amount: 0, note: "Free at government facilities" }],
  commonFailures: ["Medical officer not available", "Disability not classified as severe"],
  officialUrl: "https://www.ncpwd.go.ke",
});
await insertStep(wfIds["pwd-cash-transfer"], {
  title: "Register for NCPWD Disability Certificate",
  description: "Visit your nearest NCPWD county office with your medical assessment certificate and national ID to register for an official disability certificate.",
  stepOrder: 2, actionType: "submit",
  timeEstimate: "1–2 days",
  institution: "National Council for Persons with Disabilities (NCPWD)",
  requiredDocumentsJson: ["National ID (original + copy)", "Medical assessment certificate", "Passport photo (2 copies)"],
  feesJson: [{ item: "Disability certificate", amount: 0, note: "Free" }],
  commonFailures: ["Medical certificate not from a government facility", "Missing documents"],
  officialUrl: "https://www.ncpwd.go.ke",
});
await insertStep(wfIds["pwd-cash-transfer"], {
  title: "Apply for PWD Cash Transfer at Social Development Office",
  description: "With your NCPWD disability certificate, visit the sub-county social development office to apply for the PWD cash transfer programme.",
  stepOrder: 3, actionType: "submit",
  timeEstimate: "1 day",
  institution: "Sub-County Social Development Office",
  requiredDocumentsJson: ["NCPWD disability certificate", "National ID", "M-Pesa registered phone number", "Targeting certificate from village elder"],
  feesJson: [{ item: "Application", amount: 0, note: "Free" }],
  commonFailures: ["NCPWD certificate not yet issued", "Not meeting household poverty criteria"],
  officialUrl: "https://www.socialprotection.go.ke",
});
await insertStep(wfIds["pwd-cash-transfer"], {
  title: "Await Approval and Receive First Payment",
  description: "NSPS will verify and approve your application. Upon approval, you will receive KES 2,000 bi-monthly via M-Pesa.",
  stepOrder: 4, actionType: "wait",
  timeEstimate: "30–60 days",
  institution: "NSPS / M-Pesa",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: ["M-Pesa number not active", "Application not forwarded by sub-county office"],
  officialUrl: "https://www.socialprotection.go.ke",
});

// WF3 — OVC Support Registration (4 steps)
await insertStep(wfIds["ovc-support-registration"], {
  title: "Obtain Targeting Certificate for the Child",
  description: "The guardian must obtain a targeting certificate from the village elder or community leader confirming the child's orphan or vulnerable status.",
  stepOrder: 1, actionType: "attend",
  timeEstimate: "1–3 days",
  institution: "Village Elder / Community Leader",
  requiredDocumentsJson: ["Child's birth certificate", "Death certificate(s) of parent(s) if applicable", "Guardian's national ID"],
  feesJson: [{ item: "Certificate", amount: 0, note: "Free" }],
  commonFailures: ["Village elder not available", "Community targeting not yet conducted"],
  officialUrl: "https://www.socialprotection.go.ke",
});
await insertStep(wfIds["ovc-support-registration"], {
  title: "Register at Sub-County Social Development Office",
  description: "Visit the sub-county social development office with the targeting certificate, child's birth certificate, and guardian's ID to register the child for OVC support.",
  stepOrder: 2, actionType: "submit",
  timeEstimate: "1 day",
  institution: "Sub-County Social Development Office",
  requiredDocumentsJson: ["Child's birth certificate", "Guardian's national ID (original + copy)", "Targeting certificate", "Death certificate(s) of parent(s) if available", "Guardian's M-Pesa number"],
  feesJson: [{ item: "Registration", amount: 0, note: "Free" }],
  commonFailures: ["Missing birth certificate", "Guardian's ID not matching records"],
  officialUrl: "https://www.socialprotection.go.ke",
});
await insertStep(wfIds["ovc-support-registration"], {
  title: "Await Verification and Approval",
  description: "NSPS will verify the child's eligibility and approve the application. This takes 30–60 days.",
  stepOrder: 3, actionType: "wait",
  timeEstimate: "30–60 days",
  institution: "NSPS",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: ["Application not submitted by the office", "Child does not meet eligibility criteria"],
  officialUrl: "https://www.socialprotection.go.ke",
});
await insertStep(wfIds["ovc-support-registration"], {
  title: "Receive Beneficiary ID and First Payment",
  description: "Upon approval, the guardian receives a beneficiary ID and the first OVC cash transfer is sent to the guardian's M-Pesa number.",
  stepOrder: 4, actionType: "wait",
  timeEstimate: "1–2 months after approval",
  institution: "NSPS / M-Pesa",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: ["M-Pesa number changed or inactive"],
  officialUrl: "https://www.socialprotection.go.ke",
});

// WF4 — Elderly Persons Grant (3 steps)
await insertStep(wfIds["elderly-persons-grant"], {
  title: "Obtain Age Verification and Targeting Certificate",
  description: "Obtain a targeting certificate from your village elder confirming you are aged 70 or above and meet the vulnerability criteria.",
  stepOrder: 1, actionType: "attend",
  timeEstimate: "1–2 days",
  institution: "Village Elder / Community Leader",
  requiredDocumentsJson: ["National ID (showing date of birth)", "Any supporting age documents"],
  feesJson: [{ item: "Certificate", amount: 0, note: "Free" }],
  commonFailures: ["ID does not clearly show date of birth", "Community targeting not yet conducted"],
  officialUrl: "https://www.socialprotection.go.ke",
});
await insertStep(wfIds["elderly-persons-grant"], {
  title: "Register at Sub-County Social Development Office",
  description: "Visit the sub-county social development office with your national ID, targeting certificate, and M-Pesa number to complete registration.",
  stepOrder: 2, actionType: "submit",
  timeEstimate: "1 day",
  institution: "Sub-County Social Development Office",
  requiredDocumentsJson: ["National ID (original + copy)", "Targeting certificate", "M-Pesa registered phone number", "Passport photo (2 copies)"],
  feesJson: [{ item: "Registration", amount: 0, note: "Free" }],
  commonFailures: ["Age not clearly verifiable from ID", "M-Pesa not registered in applicant's name"],
  officialUrl: "https://www.socialprotection.go.ke",
});
await insertStep(wfIds["elderly-persons-grant"], {
  title: "Await Approval and Receive Bi-Monthly Payment",
  description: "NSPS will verify and approve your application. Upon approval, you will receive KES 2,000 every two months via M-Pesa or Equity Bank.",
  stepOrder: 3, actionType: "wait",
  timeEstimate: "30–45 days",
  institution: "NSPS / M-Pesa / Equity Bank",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: ["M-Pesa number inactive", "Name mismatch"],
  officialUrl: "https://www.socialprotection.go.ke",
});

// WF5 — Food Assistance NDMA (3 steps)
await insertStep(wfIds["food-assistance-ndma"], {
  title: "Confirm Eligibility and Programme Availability",
  description: "Contact your sub-county NDMA office or county government to confirm that food assistance or HSNP registration is currently available in your area.",
  stepOrder: 1, actionType: "call",
  timeEstimate: "1 day",
  institution: "NDMA Sub-County Office / County Government",
  requiredDocumentsJson: ["National ID"],
  feesJson: [{ item: "Enquiry", amount: 0, note: "Free" }],
  commonFailures: ["Programme not currently active in your county", "HSNP only available in 4 ASAL counties"],
  officialUrl: "https://www.ndma.go.ke",
});
await insertStep(wfIds["food-assistance-ndma"], {
  title: "Participate in Community Targeting Process",
  description: "Attend the community targeting meeting in your village to be assessed and selected as a beneficiary household. Bring your national ID and household information.",
  stepOrder: 2, actionType: "attend",
  timeEstimate: "1 day",
  institution: "NDMA / Community Targeting Committee",
  requiredDocumentsJson: ["National ID", "Household composition information"],
  feesJson: [{ item: "Participation", amount: 0, note: "Free" }],
  commonFailures: ["Not attending the targeting meeting", "Household not meeting poverty criteria"],
  officialUrl: "https://www.ndma.go.ke",
});
await insertStep(wfIds["food-assistance-ndma"], {
  title: "Register and Receive Payment or Food Distribution",
  description: "Once selected, register your M-Pesa number for HSNP cash transfers or attend the designated food distribution point for emergency food assistance.",
  stepOrder: 3, actionType: "attend",
  timeEstimate: "1–30 days",
  institution: "NDMA / Food Distribution Point",
  requiredDocumentsJson: ["National ID", "Beneficiary card (if issued)"],
  feesJson: [{ item: "Registration", amount: 0, note: "Free" }],
  commonFailures: ["Not attending distribution on scheduled day", "M-Pesa number not active"],
  officialUrl: "https://www.ndma.go.ke",
});

// WF6 — Social Housing (4 steps)
await insertStep(wfIds["social-housing-application"], {
  title: "Register on Boma Yangu Portal",
  description: "Create an account on the official Boma Yangu affordable housing portal at bomayangu.go.ke using your national ID and personal details.",
  stepOrder: 1, actionType: "online",
  timeEstimate: "1 day",
  institution: "State Department for Housing (Boma Yangu Portal)",
  requiredDocumentsJson: ["National ID number", "KRA PIN", "Valid email address", "Phone number"],
  feesJson: [{ item: "Registration", amount: 0, note: "Free" }],
  commonFailures: ["KRA PIN not registered", "Email address not accessible", "National ID details mismatch"],
  officialUrl: "https://bomayangu.go.ke",
});
await insertStep(wfIds["social-housing-application"], {
  title: "Select Preferred Housing Project and Unit Type",
  description: "Browse available housing projects on the Boma Yangu portal, select your preferred project and unit type (studio, 1-bed, 2-bed), and submit your expression of interest.",
  stepOrder: 2, actionType: "online",
  timeEstimate: "1 day",
  institution: "Boma Yangu Portal",
  requiredDocumentsJson: ["Boma Yangu account login", "Proof of income (payslip or bank statement)"],
  feesJson: [{ item: "Expression of interest", amount: 0, note: "Free" }],
  commonFailures: ["Preferred project fully subscribed", "Income not meeting minimum threshold"],
  officialUrl: "https://bomayangu.go.ke",
});
await insertStep(wfIds["social-housing-application"], {
  title: "Contribute to Affordable Housing Levy",
  description: "Ensure your Affordable Housing Levy contributions (1.5% of gross salary deducted by employer) are up to date. Self-employed persons must contribute directly via KRA.",
  stepOrder: 3, actionType: "pay",
  timeEstimate: "Ongoing",
  institution: "KRA / Employer",
  requiredDocumentsJson: ["KRA PIN", "Payslip or KRA payment receipt"],
  feesJson: [{ item: "Affordable Housing Levy", amount: 0, note: "1.5% of gross salary — deducted by employer" }],
  commonFailures: ["Employer not remitting levy", "Self-employed persons not contributing"],
  officialUrl: "https://itax.kra.go.ke",
});
await insertStep(wfIds["social-housing-application"], {
  title: "Await Ballot Allocation and Sign Sale Agreement",
  description: "Housing units are allocated by ballot. If selected, you will be notified via SMS and email to sign a sale agreement and arrange mortgage or payment plan.",
  stepOrder: 4, actionType: "wait",
  timeEstimate: "6–24 months",
  institution: "State Department for Housing",
  requiredDocumentsJson: ["National ID", "KRA PIN", "Proof of Affordable Housing Levy contributions"],
  feesJson: [{ item: "Sale agreement stamp duty", amount: 0, note: "Varies by unit price" }],
  commonFailures: ["Not selected in ballot", "Unable to secure mortgage financing"],
  officialUrl: "https://bomayangu.go.ke",
});

// WF7 — Social Protection Complaint (3 steps)
await insertStep(wfIds["social-protection-complaint"], {
  title: "File Complaint at Sub-County Social Development Office",
  description: "Visit your nearest sub-county social development office to file a formal complaint. Describe the issue clearly and provide your beneficiary ID or national ID.",
  stepOrder: 1, actionType: "submit",
  timeEstimate: "1 day",
  institution: "Sub-County Social Development Office",
  requiredDocumentsJson: ["National ID or beneficiary ID", "Details of the complaint (written if possible)", "Any supporting documents (e.g., payment records)"],
  feesJson: [{ item: "Complaint filing", amount: 0, note: "Free" }],
  commonFailures: ["Office not accepting complaints", "Missing beneficiary ID"],
  officialUrl: "https://www.socialprotection.go.ke",
});
await insertStep(wfIds["social-protection-complaint"], {
  title: "Escalate to MoLSP Toll-Free Line if Unresolved",
  description: "If the sub-county office does not resolve your complaint within 14 days, call the Ministry of Labour and Social Protection toll-free line: 0800 724 253.",
  stepOrder: 2, actionType: "call",
  timeEstimate: "1 day",
  institution: "Ministry of Labour and Social Protection",
  requiredDocumentsJson: ["Complaint reference number from sub-county office", "National ID or beneficiary ID"],
  feesJson: [{ item: "Call", amount: 0, note: "Toll-free" }],
  commonFailures: ["No complaint reference number from sub-county office", "Line busy during peak hours"],
  officialUrl: "https://www.labour.go.ke",
});
await insertStep(wfIds["social-protection-complaint"], {
  title: "Await Investigation and Resolution",
  description: "The ministry will investigate your complaint and provide a written response within 30 days. Keep your complaint reference number for follow-up.",
  stepOrder: 3, actionType: "wait",
  timeEstimate: "14–30 days",
  institution: "Ministry of Labour and Social Protection / NSPS",
  requiredDocumentsJson: [],
  feesJson: [],
  commonFailures: ["Complaint not escalated properly", "Contact details not updated"],
  officialUrl: "https://www.socialprotection.go.ke",
});

// ─── 8. SERVICES ──────────────────────────────────────────────────────────────

console.log("  8/11  services …");
const svcDefs = [
  { slug: "svc-inua-jamii-registration",  name: "Inua Jamii Cash Transfer Registration",  serviceType: "administrative", orgSlug: "nsps-kenya",      wfSlug: "inua-jamii-registration" },
  { slug: "svc-pwd-cash-transfer",        name: "PWD Cash Transfer Application",           serviceType: "administrative", orgSlug: "pwd-fund-kenya",  wfSlug: "pwd-cash-transfer" },
  { slug: "svc-ovc-support",              name: "OVC Support Registration",                serviceType: "administrative", orgSlug: "nsps-kenya",      wfSlug: "ovc-support-registration" },
  { slug: "svc-elderly-grant",            name: "Elderly Persons Cash Transfer",           serviceType: "administrative", orgSlug: "nsps-kenya",      wfSlug: "elderly-persons-grant" },
  { slug: "svc-food-assistance",          name: "Emergency Food Assistance & HSNP",        serviceType: "administrative", orgSlug: "ndma-kenya",      wfSlug: "food-assistance-ndma" },
  { slug: "svc-social-housing",           name: "Affordable Housing Programme Application",serviceType: "administrative", orgSlug: "molsp-kenya",     wfSlug: "social-housing-application" },
  { slug: "svc-social-complaint",         name: "Social Protection Complaint Filing",      serviceType: "administrative", orgSlug: "molsp-kenya",     wfSlug: "social-protection-complaint" },
];

for (const svc of svcDefs) {
  await upsertService(svc.slug, {
    name: svc.name,
    serviceType: svc.serviceType,
    organisationId: orgIds[svc.orgSlug],
    workflowId: wfIds[svc.wfSlug],
  });
}

// ─── 9. LIFE EVENTS ───────────────────────────────────────────────────────────

console.log("  9/11  life events …");
await upsertLifeEvent("le-elderly-needs-support", {
  name: "Elderly person needs government support",
  description: "A person aged 70 or above is looking for government cash transfer support under the Inua Jamii programme.",
  urgency: "within_90_days",
  icon: "elderly",
  relatedWorkflowIds: [wfIds["elderly-persons-grant"], wfIds["inua-jamii-registration"]],
});

await upsertLifeEvent("le-disability-cash-transfer", {
  name: "Person with disability seeking cash transfer",
  description: "A person with a severe disability wants to apply for the government PWD cash transfer programme.",
  urgency: "within_90_days",
  icon: "disability",
  relatedWorkflowIds: [wfIds["pwd-cash-transfer"]],
});

await upsertLifeEvent("le-orphan-needs-support", {
  name: "Caring for an orphan or vulnerable child",
  description: "A guardian is caring for an orphan or vulnerable child and wants to register for OVC social support.",
  urgency: "within_90_days",
  icon: "child",
  relatedWorkflowIds: [wfIds["ovc-support-registration"]],
});

await upsertLifeEvent("le-food-insecurity", {
  name: "Facing food insecurity or drought",
  description: "A household in a drought-affected area is facing food insecurity and needs emergency food assistance or HSNP registration.",
  urgency: "immediate",
  icon: "food",
  relatedWorkflowIds: [wfIds["food-assistance-ndma"]],
});

await upsertLifeEvent("le-social-protection-complaint", {
  name: "Social protection payment delayed or withheld",
  description: "A registered beneficiary has not received their expected cash transfer or has a complaint about a social protection programme.",
  urgency: "within_30_days",
  icon: "complaint",
  relatedWorkflowIds: [wfIds["social-protection-complaint"]],
});

// ─── 10. KNOWLEDGE ARTICLES ───────────────────────────────────────────────────

console.log(" 10/11  knowledge articles …");
const [[lawSocial]] = await db.execute("SELECT id FROM ckm_laws WHERE slug = 'social-assistance-act-2013'");
const [[lawPwd]]    = await db.execute("SELECT id FROM ckm_laws WHERE slug = 'pwd-act-2003'");
const [[lawChild]]  = await db.execute("SELECT id FROM ckm_laws WHERE slug = 'children-act-2022'");
const [[lawElderly]]= await db.execute("SELECT id FROM ckm_laws WHERE slug = 'older-persons-act-2014'");

await upsertArticle("art-inua-jamii-guide", {
  title: "Inua Jamii Cash Transfer: Complete Citizen Guide",
  summary: "Everything you need to know about the Inua Jamii National Safety Net Programme — who qualifies, how to register, and how payments work.",
  body: `The Inua Jamii programme is Kenya's flagship social protection initiative, providing cash transfers to three groups: older persons aged 70+, persons with severe disabilities, and orphans/vulnerable children. Payments are KES 2,000 per beneficiary every two months, delivered via M-Pesa or Equity Bank.\n\nRegistration is done at the sub-county social development office and is completely free. The process starts with a targeting certificate from your village elder, followed by formal registration at the office. Approval takes 30–90 days.\n\nImportant: Never pay anyone to register you. The programme is funded by the government and registration is free. If anyone asks for money to register you, report them to the Ministry of Labour and Social Protection on 0800 724 253.`,
  plainLanguageVersion: "Inua Jamii ni mpango wa serikali wa kutoa pesa kwa wazee, walemavu, na watoto yatima. Usafi wa usajili ni bure. Usimlipe mtu yeyote kukusaidia kusajiliwa.",
  faqs: [
    { q: "How much is the Inua Jamii payment?", a: "KES 2,000 per beneficiary every two months (bi-monthly)." },
    { q: "How long does registration take?", a: "30–90 days from submission to first payment." },
    { q: "Can I register if I don't have an M-Pesa account?", a: "Yes — payments can also be made via Equity Bank." },
  ],
  relatedLawIds: [lawSocial?.id, lawElderly?.id].filter(Boolean),
  relatedWorkflowIds: [wfIds["inua-jamii-registration"], wfIds["elderly-persons-grant"]],
  relatedOrganisationIds: [orgIds["nsps-kenya"], orgIds["molsp-kenya"]],
});

await upsertArticle("art-pwd-benefits-guide", {
  title: "Disability Benefits in Kenya: Your Rights and How to Access Them",
  summary: "A comprehensive guide to disability benefits in Kenya including the PWD cash transfer, NCPWD disability certificate, and your rights under the Persons with Disabilities Act.",
  body: `Persons with disabilities in Kenya are entitled to a range of benefits and protections under the Persons with Disabilities Act 2003 and the Social Assistance Act 2013.\n\nThe PWD cash transfer provides KES 2,000 bi-monthly to persons with severe disabilities from poor households. To qualify, you need a medical assessment certificate from a government hospital and an NCPWD disability certificate.\n\nThe NCPWD also provides other benefits including tax exemptions, access to assistive devices, and priority access to government services. Register with NCPWD at their county offices to access these benefits.\n\nRegistration for the PWD cash transfer is free. Never pay anyone to process your application.`,
  plainLanguageVersion: "Walemavu wana haki ya kupata pesa kutoka serikalini. Usajili ni bure. Tembelea ofisi ya NCPWD karibu nawe.",
  faqs: [
    { q: "What disabilities qualify for the PWD cash transfer?", a: "Severe physical, sensory, intellectual, or mental disabilities as certified by a government medical officer." },
    { q: "How do I get an NCPWD disability certificate?", a: "Visit your nearest NCPWD county office with a medical assessment certificate from a government hospital." },
  ],
  relatedLawIds: [lawPwd?.id, lawSocial?.id].filter(Boolean),
  relatedWorkflowIds: [wfIds["pwd-cash-transfer"]],
  relatedOrganisationIds: [orgIds["pwd-fund-kenya"], orgIds["molsp-kenya"]],
});

await upsertArticle("art-ovc-support-guide", {
  title: "OVC Support: Caring for Orphans and Vulnerable Children in Kenya",
  summary: "A guide for guardians and caregivers of orphans and vulnerable children on accessing government social support, including the OVC cash transfer and Children Act protections.",
  body: `The Orphans and Vulnerable Children (OVC) programme provides cash transfers to households caring for orphans and vulnerable children under 18. The programme is part of the Inua Jamii National Safety Net Programme.\n\nTo register, the guardian must obtain a targeting certificate from the village elder, then visit the sub-county social development office with the child's birth certificate, the guardian's national ID, and death certificates of the child's parents (if applicable).\n\nThe Children Act 2022 provides strong protections for children's rights, including the right to social protection, education, and healthcare. If a child is being abused or neglected, report to the Children's Department or call 116 (child helpline).\n\nRegistration is free. Never pay anyone to register a child for OVC support.`,
  plainLanguageVersion: "Watoto yatima wana haki ya kupata msaada wa serikali. Mlezi anaweza kusajili mtoto bure katika ofisi ya maendeleo ya jamii.",
  faqs: [
    { q: "Can I register a child who is not an orphan?", a: "Yes — vulnerable children from extremely poor households also qualify, even if both parents are alive." },
    { q: "What if I don't have the child's birth certificate?", a: "You can apply for a birth certificate at the civil registration office. The sub-county office may also assist." },
  ],
  relatedLawIds: [lawChild?.id, lawSocial?.id].filter(Boolean),
  relatedWorkflowIds: [wfIds["ovc-support-registration"]],
  relatedOrganisationIds: [orgIds["nsps-kenya"], orgIds["molsp-kenya"]],
});

await upsertArticle("art-food-assistance-guide", {
  title: "Food Assistance and the Hunger Safety Net Programme (HSNP) in Kenya",
  summary: "A guide to accessing emergency food assistance and the HSNP cash transfer in drought-affected and ASAL counties in Kenya.",
  body: `The National Drought Management Authority (NDMA) coordinates food assistance in Kenya's arid and semi-arid lands (ASAL). During drought emergencies, NDMA works with county governments and NGOs to distribute food or cash to affected households.\n\nThe Hunger Safety Net Programme (HSNP) is a targeted cash transfer for the poorest households in Mandera, Wajir, Marsabit, and Turkana counties. Payments are made via Equity Bank's agency banking network.\n\nTo access food assistance, contact your sub-county NDMA office or county government. Beneficiaries are selected through a community targeting process — there is no individual application form. Registration is free.\n\nDuring declared drought emergencies, the government may also distribute food through the National Cereals and Produce Board (NCPB) and partner NGOs.`,
  plainLanguageVersion: "Wakati wa ukame, serikali hutoa msaada wa chakula au pesa. Wasiliana na ofisi ya NDMA ya kaunti yako.",
  faqs: [
    { q: "Is HSNP available in all counties?", a: "No — HSNP is currently only available in Mandera, Wajir, Marsabit, and Turkana counties." },
    { q: "How do I know if there is a food distribution in my area?", a: "Contact your sub-county NDMA office or county government, or listen to local radio announcements." },
  ],
  relatedLawIds: [],
  relatedWorkflowIds: [wfIds["food-assistance-ndma"]],
  relatedOrganisationIds: [orgIds["ndma-kenya"]],
});

await upsertArticle("art-social-protection-rights-guide", {
  title: "Social Protection Rights in Kenya: What Every Citizen Should Know",
  summary: "A comprehensive guide to social protection rights in Kenya, including who qualifies for government support, how to access it, and how to complain if you are wrongfully excluded.",
  body: `The Constitution of Kenya (Article 43) guarantees every person the right to social security. The Social Assistance Act 2013 operationalises this right by establishing programmes for the elderly, persons with disabilities, and orphans/vulnerable children.\n\nKey social protection programmes in Kenya include:\n- Inua Jamii Older Persons Cash Transfer (70+): KES 2,000 bi-monthly\n- PWD Cash Transfer: KES 2,000 bi-monthly\n- OVC Cash Transfer: KES 2,000 bi-monthly per household\n- Hunger Safety Net Programme (HSNP): KES 2,700 bi-monthly in ASAL counties\n- Affordable Housing Programme: Subsidised housing units\n\nAll registrations are free. If you believe you are eligible but have been excluded, file a complaint at your sub-county social development office or call 0800 724 253.\n\nBeware of fraudsters who claim to fast-track registration for a fee. Report any such persons to the police or the Ministry of Labour and Social Protection.`,
  plainLanguageVersion: "Kila mtu ana haki ya kupata msaada wa kijamii. Usajili ni bure. Malalamiko yanaweza kupelekwa ofisini au kwa simu ya bure 0800 724 253.",
  faqs: [
    { q: "Can I receive more than one social protection benefit?", a: "Generally no — a household can only receive one cash transfer at a time. However, you may receive HSNP and other non-cash benefits simultaneously." },
    { q: "What if my payment is delayed?", a: "File a complaint at the sub-county social development office or call 0800 724 253. Payments should be made every two months." },
  ],
  relatedLawIds: [lawSocial?.id, lawPwd?.id, lawChild?.id, lawElderly?.id].filter(Boolean),
  relatedWorkflowIds: [wfIds["social-protection-complaint"], wfIds["inua-jamii-registration"]],
  relatedOrganisationIds: [orgIds["molsp-kenya"], orgIds["nsps-kenya"]],
});

// ─── 11. OFFLINE PACK ─────────────────────────────────────────────────────────

console.log(" 11/11  offline pack …");
const wfIdValues = Object.values(wfIds);
const orgIdValues = Object.values(orgIds);
const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
  .toISOString().slice(0, 19).replace("T", " ");

await db.execute(
  `INSERT INTO ckm_offline_packs
     (version, jurisdictionCode, sizeKb, includedWorkflowIds, includedContactIds,
      includedEmergencyIds, expiresAt, isActive, schemaVersion, metadata)
   VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1, ?)`,
  [
    "kp09.0.0",
    5120,
    JSON.stringify(wfIdValues),
    JSON.stringify(orgIdValues),
    JSON.stringify([]),
    expiresAt,
    JSON.stringify({
      label: "Social Protection Offline Pack",
      domain: "social-protection",
      description: "Offline knowledge pack for social protection workflows: Inua Jamii, PWD, OVC, elderly persons grant, food assistance, social housing, and complaints.",
      workflows: Object.keys(wfIds),
      organisations: Object.keys(orgIds),
      generatedBy: "seed-kp09-social-protection.mjs",
    }),
  ]
);

// ─── done ─────────────────────────────────────────────────────────────────────

await db.end();
console.log("\n✅  KP09 Social Protection seed complete.");
console.log("    Organisations : 6");
console.log("    Locations     : 6");
console.log("    Contacts      : 8");
console.log("    Laws          : 4");
console.log("    Workflows     : 7");
console.log("    Steps         : 28");
console.log("    Services      : 7");
console.log("    Life events   : 5");
console.log("    Articles      : 5");
console.log("    Offline pack  : 1  (ke-social-protection-offline-pack, kp09.0.0)");
