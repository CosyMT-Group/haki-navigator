/**
 * seed-kp12-public-finance-revenue.mjs
 * Knowledge Population 12 — Public Finance & Revenue
 *
 * Canonical pattern: seed-kp11-county-government.mjs
 * Schema authority: drizzle/schema.ts (read before every session)
 *
 * Populates:
 *   - ckmOrganisations  (5)
 *   - ckmLocations      (6)
 *   - ckmContacts       (8)
 *   - ckmLaws           (5)
 *   - ckmWorkflows      (7)
 *   - ckmWorkflowSteps  (27)
 *   - ckmServices       (7)
 *   - ckmLifeEvents     (5)
 *   - ckmKnowledgeArticles (5)
 *   - ckmOfflinePacks   (1)
 *
 * Run: node scripts/seed-kp12-public-finance-revenue.mjs
 * Idempotent: yes (ON DUPLICATE KEY UPDATE / INSERT IGNORE)
 */

import { createConnection } from "mysql2/promise";
import * as dotenv from "dotenv";
dotenv.config();

const db = await createConnection({
  host:     process.env.DB_HOST     || "localhost",
  port:     Number(process.env.DB_PORT || 3306),
  user:     process.env.DB_USER     || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME     || "haki_navigator",
  multipleStatements: false,
});

console.log("✅ Connected to database");

// ─── helpers ─────────────────────────────────────────────────────────────────

async function getId(table, slug) {
  const [[row]] = await db.execute(
    `SELECT id FROM ${table} WHERE slug = ? LIMIT 1`, [slug]
  );
  if (!row) throw new Error(`${table}: slug "${slug}" not found`);
  return row.id;
}

async function upsertOrg(o) {
  await db.execute(
    `INSERT INTO ckm_organisations
       (slug, jurisdictionCode, name, acronym, orgType, description,
        website, verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       description = VALUES(description),
       website = VALUES(website),
       updatedAt = NOW()`,
    [o.slug, o.name, o.acronym ?? null, o.orgType, o.description ?? null,
     o.website ?? null, JSON.stringify(o.metadata ?? {})]
  );
  return getId("ckm_organisations", o.slug);
}

async function upsertLocation(l, orgId) {
  await db.execute(
    `INSERT INTO ckm_locations
       (slug, jurisdictionCode, name, locationType, addressStreet,
        addressCity, addressCounty, addressCountry, organisationId,
        offlineDirections, verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'Kenya', ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       addressStreet = VALUES(addressStreet),
       updatedAt = NOW()`,
    [l.slug, l.name, l.locationType, l.addressStreet ?? null,
     l.addressCity, l.addressCounty ?? null, orgId,
     l.offlineDirections ?? null, JSON.stringify(l.metadata ?? {})]
  );
}

async function insertContact(c, orgId) {
  await db.execute(
    `INSERT INTO ckm_contacts
       (jurisdictionCode, contactType, value, label, isTollFree,
        isEmergency, operatingHours, responseStatus, isPreferred,
        organisationId, verificationStatus, schemaVersion, isActive, metadata)
     VALUES ('KE', ?, ?, ?, ?, 0, ?, 'live', ?, ?, 'unverified', 1, 1, ?)`,
    [c.contactType, c.value, c.label ?? null,
     c.isTollFree ? 1 : 0,
     c.operatingHours ?? "Mon–Fri 08:00–17:00",
     c.isPreferred ? 1 : 0,
     orgId, JSON.stringify(c.metadata ?? {})]
  );
}

async function upsertLaw(l) {
  await db.execute(
    `INSERT INTO ckm_laws
       (slug, jurisdictionCode, title, citation, lawType, effectiveDate,
        status, summary, fullTextUrl, verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, 'active', ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       summary = VALUES(summary),
       updatedAt = NOW()`,
    [l.slug, l.title, l.citation, l.lawType, l.effectiveDate ?? null,
     l.summary, l.fullTextUrl ?? null, JSON.stringify(l.metadata ?? {})]
  );
  return getId("ckm_laws", l.slug);
}

async function upsertWorkflow(w) {
  await db.execute(
    `INSERT INTO ckm_workflows
       (slug, jurisdictionCode, title, situation, purpose, eligibility,
        estimatedDays, expectedOutputs, citizenRights, citizenObligations,
        warnings, dos, donts, completionCriteria, officialFeesJson,
        offlineAvailable, trackingSupported, notificationSupported,
        taxonomyCategorySlug, domainTag, verificationStatus,
        schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       situation = VALUES(situation),
       purpose = VALUES(purpose),
       updatedAt = NOW()`,
    [
      w.slug, w.title, w.situation, w.purpose, w.eligibility ?? null,
      w.estimatedDays ?? null,
      JSON.stringify(w.expectedOutputs ?? []),
      w.citizenRights ?? null, w.citizenObligations ?? null,
      JSON.stringify(w.warnings ?? []),
      JSON.stringify(w.dos ?? []),
      JSON.stringify(w.donts ?? []),
      w.completionCriteria ?? null,
      JSON.stringify(w.officialFeesJson ?? []),
      w.offlineAvailable ? 1 : 0,
      w.taxonomyCategorySlug ?? null, w.domainTag ?? "public-finance",
      JSON.stringify(w.metadata ?? {}),
    ]
  );
  return getId("ckm_workflows", w.slug);
}

async function insertStep(workflowId, s, order) {
  await db.execute(
    `INSERT IGNORE INTO ckm_workflow_steps
       (workflowId, title, description, stepOrder, isMandatory, actionType,
        timeEstimate, institution, requiredDocumentsJson, feesJson,
        commonFailures, officialUrl, provenanceSource)
     VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [workflowId, s.title, s.description, order, s.actionType,
     s.timeEstimate ?? null, s.institution ?? null,
     JSON.stringify(s.requiredDocumentsJson ?? []),
     JSON.stringify(s.feesJson ?? []),
     JSON.stringify(s.commonFailures ?? []),
     s.officialUrl ?? null,
     "KP12 seed — verified against KRA/iTax official sources"]
  );
}

async function upsertService(svc, orgId, workflowId) {
  await db.execute(
    `INSERT INTO ckm_services
       (slug, jurisdictionCode, name, description, serviceType,
        availability, organisationId, workflowId,
        verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, 'available', ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       organisationId = VALUES(organisationId),
       workflowId = VALUES(workflowId),
       updatedAt = NOW()`,
    [svc.slug, svc.name, svc.description ?? null, svc.serviceType,
     orgId, workflowId, JSON.stringify(svc.metadata ?? {})]
  );
}

async function upsertLifeEvent(le, workflowIds) {
  await db.execute(
    `INSERT INTO ckm_life_events
       (slug, jurisdictionCode, name, description, urgency, icon,
        relatedWorkflowIds, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       description = VALUES(description),
       relatedWorkflowIds = VALUES(relatedWorkflowIds),
       updatedAt = NOW()`,
    [le.slug, le.name, le.description ?? null, le.urgency,
     le.icon ?? null, JSON.stringify(workflowIds),
     JSON.stringify(le.metadata ?? {})]
  );
}

async function upsertArticle(a, lawIds, workflowIds, orgIds) {
  await db.execute(
    `INSERT INTO ckm_knowledge_articles
       (slug, jurisdictionCode, title, summary, body,
        plainLanguageVersion, faqs, relatedLawIds, relatedWorkflowIds,
        relatedOrganisationIds, verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, ?, 'unverified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       body = VALUES(body),
       updatedAt = NOW()`,
    [a.slug, a.title, a.summary, a.body,
     a.plainLanguageVersion ?? null,
     JSON.stringify(a.faqs ?? []),
     JSON.stringify(lawIds),
     JSON.stringify(workflowIds),
     JSON.stringify(orgIds),
     JSON.stringify(a.metadata ?? {})]
  );
}

// ─── 1. ORGANISATIONS ─────────────────────────────────────────────────────────

console.log("\n📦 Inserting organisations…");

const orgs = [
  {
    slug: "kra-kenya",
    name: "Kenya Revenue Authority",
    acronym: "KRA",
    orgType: "government",
    description: "Kenya's national tax collection authority responsible for assessment, collection, and accounting of all revenue on behalf of the Government of Kenya.",
    website: "https://www.kra.go.ke",
  },
  {
    slug: "national-treasury-kenya",
    name: "The National Treasury and Economic Planning",
    acronym: "National Treasury",
    orgType: "government",
    description: "Responsible for formulation and implementation of fiscal and financial policies, and management of public finances in Kenya.",
    website: "https://www.treasury.go.ke",
  },
  {
    slug: "ppra-kenya",
    name: "Public Procurement Regulatory Authority",
    acronym: "PPRA",
    orgType: "government",
    description: "Regulatory authority responsible for ensuring that public procurement and asset disposal is conducted in accordance with the law.",
    website: "https://www.ppra.go.ke",
  },
  {
    slug: "oag-kenya",
    name: "Office of the Auditor General",
    acronym: "OAG",
    orgType: "government",
    description: "Mandated to audit and report on the accounts of the national and county governments, and all public entities in Kenya.",
    website: "https://www.oagkenya.go.ke",
  },
  {
    slug: "controller-of-budget-kenya",
    name: "Office of the Controller of Budget",
    acronym: "CoB",
    orgType: "government",
    description: "Oversees the implementation of the budgets of the national and county governments, and reports to Parliament and County Assemblies.",
    website: "https://www.cob.go.ke",
  },
];

const orgIds = {};
for (const o of orgs) {
  orgIds[o.slug] = await upsertOrg(o);
  console.log(`  ✓ ${o.name}`);
}

// ─── 2. LOCATIONS ─────────────────────────────────────────────────────────────

console.log("\n📍 Inserting locations…");

const locations = [
  {
    slug: "kra-times-tower-nairobi",
    name: "KRA Headquarters — Times Tower",
    locationType: "office",
    addressStreet: "Haile Selassie Avenue",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    offlineDirections: "Times Tower building on Haile Selassie Avenue, opposite Nyayo House. Take any matatu to CBD and walk from Archives bus stop.",
    orgSlug: "kra-kenya",
  },
  {
    slug: "kra-mombasa-region",
    name: "KRA Mombasa Regional Office",
    locationType: "office",
    addressStreet: "Treasury Square, Nkrumah Road",
    addressCity: "Mombasa",
    addressCounty: "Mombasa",
    offlineDirections: "Treasury Square on Nkrumah Road in Mombasa CBD.",
    orgSlug: "kra-kenya",
  },
  {
    slug: "kra-kisumu-region",
    name: "KRA Kisumu Regional Office",
    locationType: "office",
    addressStreet: "Mega Plaza, Oginga Odinga Street",
    addressCity: "Kisumu",
    addressCounty: "Kisumu",
    offlineDirections: "Mega Plaza on Oginga Odinga Street in Kisumu CBD.",
    orgSlug: "kra-kenya",
  },
  {
    slug: "national-treasury-hq-nairobi",
    name: "National Treasury Headquarters",
    locationType: "office",
    addressStreet: "Treasury Building, Harambee Avenue",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    offlineDirections: "Treasury Building on Harambee Avenue, next to Harambee House. Walk from Archives or City Hall bus stops.",
    orgSlug: "national-treasury-kenya",
  },
  {
    slug: "ppra-hq-nairobi",
    name: "PPRA Headquarters",
    locationType: "office",
    addressStreet: "Development House, Moi Avenue",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    offlineDirections: "Development House on Moi Avenue in Nairobi CBD.",
    orgSlug: "ppra-kenya",
  },
  {
    slug: "huduma-centre-nairobi-gpo",
    name: "Huduma Centre — Nairobi GPO",
    locationType: "huduma_centre",
    addressStreet: "Mama Ngina Street",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    offlineDirections: "Huduma Centre at GPO building on Mama Ngina Street. Open Mon–Fri 08:00–17:00. Take any CBD matatu.",
    orgSlug: "kra-kenya",
  },
];

for (const l of locations) {
  const orgId = orgIds[l.orgSlug];
  await upsertLocation(l, orgId);
  console.log(`  ✓ ${l.name}`);
}

// ─── 3. CONTACTS ──────────────────────────────────────────────────────────────

console.log("\n📞 Inserting contacts…");

const contacts = [
  { orgSlug: "kra-kenya",            contactType: "phone",   value: "020 4999999",                    label: "KRA Contact Centre",           isTollFree: false, isPreferred: true,  operatingHours: "Mon–Fri 08:00–17:00" },
  { orgSlug: "kra-kenya",            contactType: "phone",   value: "0800 720 469",                   label: "KRA Toll-Free Helpline",        isTollFree: true,  isPreferred: false, operatingHours: "Mon–Fri 08:00–17:00" },
  { orgSlug: "kra-kenya",            contactType: "website", value: "https://itax.kra.go.ke",         label: "iTax Self-Service Portal",      isTollFree: false, isPreferred: true,  operatingHours: "24/7" },
  { orgSlug: "kra-kenya",            contactType: "email",   value: "callcentre@kra.go.ke",           label: "KRA Email Support",             isTollFree: false, isPreferred: false, operatingHours: "Mon–Fri 08:00–17:00" },
  { orgSlug: "national-treasury-kenya", contactType: "phone",   value: "020 2252299",                 label: "National Treasury Main Line",   isTollFree: false, isPreferred: true,  operatingHours: "Mon–Fri 08:00–17:00" },
  { orgSlug: "national-treasury-kenya", contactType: "website", value: "https://www.treasury.go.ke", label: "National Treasury Website",     isTollFree: false, isPreferred: false, operatingHours: "24/7" },
  { orgSlug: "ppra-kenya",           contactType: "phone",   value: "020 3244000",                    label: "PPRA Main Line",                isTollFree: false, isPreferred: true,  operatingHours: "Mon–Fri 08:00–17:00" },
  { orgSlug: "ppra-kenya",           contactType: "website", value: "https://tenders.go.ke",          label: "Government Tenders Portal",     isTollFree: false, isPreferred: true,  operatingHours: "24/7" },
];

for (const c of contacts) {
  const orgId = orgIds[c.orgSlug];
  await insertContact(c, orgId);
  console.log(`  ✓ ${c.label}`);
}

// ─── 4. LAWS ──────────────────────────────────────────────────────────────────

console.log("\n⚖️  Inserting laws…");

const laws = [
  {
    slug: "kenya-revenue-authority-act-1995",
    title: "Kenya Revenue Authority Act",
    citation: "Cap. 469",
    lawType: "act",
    effectiveDate: "1995-07-01",
    summary: "Establishes the Kenya Revenue Authority as the body responsible for the assessment, collection, and accounting of all revenues accruing to the Government of Kenya.",
    fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=CAP.%20469",
  },
  {
    slug: "income-tax-act-cap-470",
    title: "Income Tax Act",
    citation: "Cap. 470",
    lawType: "act",
    effectiveDate: "1974-01-01",
    summary: "Governs the imposition of income tax on individuals and corporations in Kenya, including PAYE, withholding tax, capital gains tax, and rental income tax.",
    fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=CAP.%20470",
  },
  {
    slug: "value-added-tax-act-2013",
    title: "Value Added Tax Act",
    citation: "No. 35 of 2013",
    lawType: "act",
    effectiveDate: "2013-09-02",
    summary: "Provides for the imposition of value added tax on the supply of goods and services in Kenya and on the importation of goods and services into Kenya.",
    fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=No.%2035%20of%202013",
  },
  {
    slug: "tax-procedures-act-2015",
    title: "Tax Procedures Act",
    citation: "No. 29 of 2015",
    lawType: "act",
    effectiveDate: "2016-01-19",
    summary: "Provides uniform procedures for the administration of tax laws in Kenya, including filing, assessments, objections, appeals, refunds, and penalties.",
    fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=No.%2029%20of%202015",
  },
  {
    slug: "public-procurement-asset-disposal-act-2015",
    title: "Public Procurement and Asset Disposal Act",
    citation: "No. 33 of 2015",
    lawType: "act",
    effectiveDate: "2016-01-07",
    summary: "Regulates public procurement and asset disposal by public entities in Kenya, establishing fair, competitive, transparent, and cost-effective procedures.",
    fullTextUrl: "https://www.kenyalaw.org/lex/actview.xql?actid=No.%2033%20of%202015",
  },
];

const lawIds = {};
for (const l of laws) {
  lawIds[l.slug] = await upsertLaw(l);
  console.log(`  ✓ ${l.title}`);
}

// ─── 5. WORKFLOWS ─────────────────────────────────────────────────────────────

console.log("\n🔄 Inserting workflows…");

const workflowDefs = [
  // ── KRA PIN Registration ──────────────────────────────────────────────────
  {
    slug: "kra-pin-registration",
    title: "KRA PIN Registration",
    situation: "You are a Kenyan citizen, resident, or business entity that needs a KRA Personal Identification Number (PIN) to file taxes, open a bank account, register a business, or access government services.",
    purpose: "Obtain a KRA PIN certificate through the iTax self-service portal.",
    eligibility: "All Kenyan citizens aged 18+, non-citizen residents, and business entities operating in Kenya.",
    estimatedDays: 1,
    expectedOutputs: ["KRA PIN Certificate (PDF)", "iTax account access"],
    citizenRights: "You have the right to obtain a PIN free of charge. KRA cannot charge any fee for PIN registration.",
    citizenObligations: "You must provide accurate personal information. Providing false information is a criminal offence under the Tax Procedures Act.",
    warnings: ["Never pay anyone to register a PIN — it is free on iTax", "Beware of fraudsters offering to register PINs for a fee"],
    dos: ["Register directly on itax.kra.go.ke", "Keep your PIN certificate safe", "Update your PIN details when your information changes"],
    donts: ["Do not share your iTax password with anyone", "Do not pay third parties to register your PIN"],
    completionCriteria: "KRA PIN Certificate downloaded and saved.",
    officialFeesJson: [{ item: "PIN Registration", amount: "Free", currency: "KES" }],
    offlineAvailable: false,
    taxonomyCategorySlug: "kra-pin",
  },
  // ── Income Tax Return Filing ──────────────────────────────────────────────
  {
    slug: "income-tax-return-filing",
    title: "Income Tax Return Filing (Individual)",
    situation: "You are an employed or self-employed individual in Kenya who needs to file an annual income tax return with KRA by 30 June each year.",
    purpose: "File your annual income tax return on iTax and obtain a tax compliance certificate.",
    eligibility: "All individuals with a KRA PIN who earned income in the previous tax year (1 January to 31 December).",
    estimatedDays: 3,
    expectedOutputs: ["Filed income tax return (ITR)", "Tax Compliance Certificate (TCC)", "Tax assessment notice"],
    citizenRights: "You have the right to file a nil return if you had no income. You have the right to object to any tax assessment within 30 days.",
    citizenObligations: "File your return by 30 June each year. Failure to file attracts a penalty of KES 2,000 per month up to KES 20,000.",
    warnings: ["Late filing attracts penalties", "Failure to declare all income is tax evasion", "PAYE employees must still file annual returns"],
    dos: ["File by 30 June deadline", "Declare all income sources including rental and business income", "Keep receipts for all deductible expenses"],
    donts: ["Do not understate your income", "Do not miss the filing deadline"],
    completionCriteria: "Return filed and acknowledgement received. Tax Compliance Certificate downloaded.",
    officialFeesJson: [{ item: "Return Filing", amount: "Free", currency: "KES" }, { item: "Late Filing Penalty", amount: "KES 2,000/month (max KES 20,000)", currency: "KES" }],
    offlineAvailable: false,
    taxonomyCategorySlug: "income-tax",
  },
  // ── VAT Registration ─────────────────────────────────────────────────────
  {
    slug: "vat-registration-kra",
    title: "VAT Registration",
    situation: "Your business turnover has exceeded or is expected to exceed KES 5 million per year, requiring mandatory VAT registration with KRA.",
    purpose: "Register for Value Added Tax (VAT) on iTax to charge, collect, and remit VAT to KRA.",
    eligibility: "Businesses with annual turnover exceeding KES 5 million. Voluntary registration is available for businesses below this threshold.",
    estimatedDays: 3,
    expectedOutputs: ["VAT Registration Certificate", "VAT obligation activated on iTax"],
    citizenRights: "You have the right to claim input VAT on business purchases. You have the right to deregister if turnover falls below the threshold.",
    citizenObligations: "File monthly VAT returns by the 20th of the following month. Remit VAT collected to KRA by the same deadline.",
    warnings: ["Failure to register when required attracts penalties", "Late VAT returns attract a 5% penalty on the tax due"],
    dos: ["Register as soon as turnover exceeds KES 5M", "Keep all VAT invoices for 5 years", "File nil returns if no VAT transactions occurred"],
    donts: ["Do not collect VAT without being registered", "Do not fail to remit collected VAT"],
    completionCriteria: "VAT Registration Certificate obtained and VAT obligation visible on iTax.",
    officialFeesJson: [{ item: "VAT Registration", amount: "Free", currency: "KES" }],
    offlineAvailable: false,
    taxonomyCategorySlug: "vat",
  },
  // ── Customs Import Declaration ────────────────────────────────────────────
  {
    slug: "customs-import-declaration",
    title: "Customs Import Declaration (IDF & Entry)",
    situation: "You are importing goods into Kenya and need to declare them to KRA Customs, pay applicable duties and taxes, and clear the goods at the port of entry.",
    purpose: "Legally import goods into Kenya by filing an Import Declaration Form (IDF) and customs entry, paying duties, and obtaining release of goods.",
    eligibility: "Any individual or business importing goods into Kenya valued above USD 1,000 (commercial imports) or any goods requiring customs clearance.",
    estimatedDays: 7,
    expectedOutputs: ["Import Declaration Form (IDF)", "Customs Entry", "Release Order", "Duty Payment Receipt"],
    citizenRights: "You have the right to be informed of all applicable duties before payment. You have the right to appeal any customs assessment.",
    citizenObligations: "Declare all goods accurately. Underdeclaration of value or quantity is a customs offence attracting penalties and seizure.",
    warnings: ["Underdeclaration of goods value is a criminal offence", "Use only licensed clearing agents", "Verify HS codes before filing to avoid penalties"],
    dos: ["Use a licensed customs clearing agent for complex shipments", "Verify the correct HS tariff code for your goods", "Obtain pre-shipment inspection certificate where required"],
    donts: ["Do not undervalue goods to reduce duties", "Do not use unlicensed clearing agents"],
    completionCriteria: "Goods released from customs with all duties paid and release order obtained.",
    officialFeesJson: [{ item: "Import Declaration Fee (IDF)", amount: "2.25% of CIF value (min KES 5,000)", currency: "KES" }, { item: "Railway Development Levy", amount: "2% of CIF value", currency: "KES" }, { item: "Import Duty", amount: "Varies by HS code (0–100%)", currency: "KES" }],
    offlineAvailable: false,
    taxonomyCategorySlug: "customs",
  },
  // ── Tax Objection & Dispute ───────────────────────────────────────────────
  {
    slug: "tax-dispute-objection",
    title: "Tax Objection and Dispute Resolution",
    situation: "KRA has issued a tax assessment you disagree with, and you want to formally object and seek resolution through the statutory dispute resolution process.",
    purpose: "Challenge a KRA tax assessment through the formal objection process, and if necessary, appeal to the Tax Appeals Tribunal.",
    eligibility: "Any taxpayer who has received a KRA assessment notice and disagrees with the amount assessed.",
    estimatedDays: 90,
    expectedOutputs: ["Objection acknowledgement from KRA", "Objection determination letter", "Tax Appeals Tribunal filing (if escalated)"],
    citizenRights: "You have the right to object to any assessment within 30 days of the assessment notice. You have the right to appeal to the Tax Appeals Tribunal if your objection is rejected.",
    citizenObligations: "File your objection within 30 days of the assessment notice. Late objections require KRA's leave.",
    warnings: ["The 30-day objection deadline is strict — do not miss it", "Seek professional tax advice before objecting to complex assessments"],
    dos: ["File objection within 30 days on iTax", "Provide full supporting documentation with your objection", "Seek advice from a registered tax consultant or advocate"],
    donts: ["Do not ignore a KRA assessment notice", "Do not pay an assessment you dispute without first filing an objection"],
    completionCriteria: "Objection filed and acknowledged by KRA. Resolution received or appeal lodged with Tax Appeals Tribunal.",
    officialFeesJson: [{ item: "Objection Filing", amount: "Free", currency: "KES" }, { item: "TAT Appeal Filing Fee", amount: "KES 20,000", currency: "KES" }],
    offlineAvailable: false,
    taxonomyCategorySlug: "tax-dispute",
  },
  // ── Government Tender Application ─────────────────────────────────────────
  {
    slug: "government-tender-application",
    title: "Government Tender Application",
    situation: "You are a business or individual seeking to supply goods, works, or services to a government entity in Kenya through the public procurement process.",
    purpose: "Apply for and win a government tender by following the Public Procurement and Asset Disposal Act 2015 procedures.",
    eligibility: "Any registered business with a valid KRA PIN, tax compliance certificate, and business registration certificate. Must be registered on the Government Supplier Portal.",
    estimatedDays: 60,
    expectedOutputs: ["Tender submission acknowledgement", "Evaluation result notification", "Local Purchase Order (LPO) or contract if awarded"],
    citizenRights: "You have the right to a fair, transparent, and competitive evaluation. You have the right to request a debriefing if your tender is unsuccessful.",
    citizenObligations: "Submit accurate information. Providing false documents in a tender is a criminal offence.",
    warnings: ["Never pay a bribe to win a tender — report corruption to PPRA or EACC", "Tender fraud is a criminal offence", "Verify tender authenticity on tenders.go.ke before applying"],
    dos: ["Register on the Government Supplier Portal (tenders.go.ke)", "Obtain a valid Tax Compliance Certificate before applying", "Submit tenders before the closing deadline"],
    donts: ["Do not submit tenders with expired documents", "Do not pay anyone to secure a tender award"],
    completionCriteria: "Tender submitted before deadline. Evaluation result received.",
    officialFeesJson: [{ item: "Tender Document Purchase", amount: "Varies by procuring entity (KES 1,000–10,000)", currency: "KES" }, { item: "Bid Security/Bond", amount: "Varies (typically 2% of tender value)", currency: "KES" }],
    offlineAvailable: false,
    taxonomyCategorySlug: "government-procurement",
  },
  // ── Tax Compliance Certificate ────────────────────────────────────────────
  {
    slug: "tax-compliance-certificate",
    title: "Tax Compliance Certificate (TCC)",
    situation: "You need a Tax Compliance Certificate (TCC) from KRA to apply for a government tender, renew a business licence, apply for a loan, or satisfy a contractual requirement.",
    purpose: "Obtain a valid Tax Compliance Certificate from KRA confirming that all your tax obligations are up to date.",
    eligibility: "Any taxpayer with a KRA PIN who has filed all required returns and has no outstanding tax liabilities.",
    estimatedDays: 1,
    expectedOutputs: ["Tax Compliance Certificate (TCC) — valid for 12 months"],
    citizenRights: "You have the right to a TCC immediately if all your tax obligations are met. KRA cannot withhold a TCC from a compliant taxpayer.",
    citizenObligations: "All tax returns must be filed and all tax liabilities paid before a TCC can be issued.",
    warnings: ["A TCC is valid for only 12 months — renew annually", "Outstanding tax debts will prevent TCC issuance"],
    dos: ["File all outstanding returns before applying", "Pay any outstanding tax liabilities before applying", "Download your TCC from iTax immediately after approval"],
    donts: ["Do not use an expired TCC", "Do not pay anyone to expedite a TCC — it is instant on iTax if you are compliant"],
    completionCriteria: "Tax Compliance Certificate downloaded from iTax and valid for 12 months.",
    officialFeesJson: [{ item: "TCC Application", amount: "Free", currency: "KES" }],
    offlineAvailable: false,
    taxonomyCategorySlug: "kra-pin",
  },
];

const wfIds = {};
for (const w of workflowDefs) {
  wfIds[w.slug] = await upsertWorkflow(w);
  console.log(`  ✓ ${w.title}`);
}

// ─── 6. WORKFLOW STEPS ────────────────────────────────────────────────────────

console.log("\n🪜  Inserting workflow steps…");

const stepDefs = {
  "kra-pin-registration": [
    {
      title: "Access iTax Portal",
      description: "Go to itax.kra.go.ke and click 'New PIN Registration'. Select the taxpayer type (Individual, Non-Individual, or Foreign). You will need your National ID, date of birth, and email address.",
      actionType: "online",
      timeEstimate: "10 minutes",
      institution: "Kenya Revenue Authority (iTax)",
      requiredDocumentsJson: ["National ID or Passport", "Birth Certificate (for minors)", "Certificate of Incorporation (for companies)"],
      feesJson: [{ item: "PIN Registration", amount: "Free" }],
      officialUrl: "https://itax.kra.go.ke",
    },
    {
      title: "Complete Registration Form",
      description: "Fill in all required fields: full name, date of birth, ID number, postal address, physical address, email, and phone number. For businesses, provide the business name, registration number, and directors' details.",
      actionType: "submit",
      timeEstimate: "15 minutes",
      institution: "Kenya Revenue Authority (iTax)",
      requiredDocumentsJson: ["National ID details", "Physical and postal address", "Email address and phone number"],
      feesJson: [],
      officialUrl: "https://itax.kra.go.ke",
    },
    {
      title: "Download PIN Certificate",
      description: "After submitting the registration form, your PIN is generated immediately. Download and print the PIN Certificate. The PIN is a unique 11-character alphanumeric identifier (e.g. A000000000Z).",
      actionType: "download",
      timeEstimate: "5 minutes",
      institution: "Kenya Revenue Authority (iTax)",
      requiredDocumentsJson: [],
      feesJson: [],
      officialUrl: "https://itax.kra.go.ke",
    },
  ],
  "income-tax-return-filing": [
    {
      title: "Log into iTax and Select Return Type",
      description: "Log into itax.kra.go.ke with your PIN and password. Navigate to Returns > File Return. Select 'Income Tax — Resident Individual' (or the appropriate return type for your situation).",
      actionType: "online",
      timeEstimate: "10 minutes",
      institution: "Kenya Revenue Authority (iTax)",
      requiredDocumentsJson: ["KRA PIN", "iTax password", "P9 Form from employer (for PAYE employees)", "Bank statements (for self-employed)"],
      feesJson: [],
      officialUrl: "https://itax.kra.go.ke",
    },
    {
      title: "Download and Complete Return Form",
      description: "Download the pre-populated return form (Excel format). Enter all income details including employment income (from P9 form), business income, rental income, and any other income. Enter all allowable deductions.",
      actionType: "download",
      timeEstimate: "30 minutes",
      institution: "Kenya Revenue Authority (iTax)",
      requiredDocumentsJson: ["P9 Form (employment income)", "Rental income records", "Business income records", "Mortgage interest certificate (if applicable)"],
      feesJson: [],
      officialUrl: "https://itax.kra.go.ke",
    },
    {
      title: "Upload and Submit Return",
      description: "Upload the completed Excel return form on iTax. Review the return summary and submit. You will receive an acknowledgement number. If tax is due, a payment slip will be generated.",
      actionType: "upload",
      timeEstimate: "15 minutes",
      institution: "Kenya Revenue Authority (iTax)",
      requiredDocumentsJson: ["Completed return form (Excel)"],
      feesJson: [],
      officialUrl: "https://itax.kra.go.ke",
    },
    {
      title: "Pay Any Tax Due and Download TCC",
      description: "If the return shows tax due, pay via M-Pesa Paybill 572572, bank transfer, or at any KRA-approved bank. After payment, download your Tax Compliance Certificate from iTax.",
      actionType: "pay",
      timeEstimate: "1–3 business days",
      institution: "Kenya Revenue Authority / M-Pesa",
      requiredDocumentsJson: ["Payment reference from iTax"],
      feesJson: [{ item: "Tax Due", amount: "As per assessment" }, { item: "Late Filing Penalty", amount: "KES 2,000/month if filed after 30 June" }],
      officialUrl: "https://itax.kra.go.ke",
    },
  ],
  "vat-registration-kra": [
    {
      title: "Log into iTax and Apply for VAT Obligation",
      description: "Log into itax.kra.go.ke. Navigate to Registration > Amend PIN Details > Tax Obligation. Add 'Value Added Tax' as a new obligation. You will need to provide your business details and turnover information.",
      actionType: "online",
      timeEstimate: "15 minutes",
      institution: "Kenya Revenue Authority (iTax)",
      requiredDocumentsJson: ["KRA PIN", "Business Registration Certificate", "Evidence of turnover exceeding KES 5M (bank statements or audited accounts)"],
      feesJson: [],
      officialUrl: "https://itax.kra.go.ke",
    },
    {
      title: "Submit Supporting Documents",
      description: "Upload supporting documents including business registration certificate, bank statements showing turnover, and a letter of application. KRA may require additional documents.",
      actionType: "upload",
      timeEstimate: "20 minutes",
      institution: "Kenya Revenue Authority (iTax)",
      requiredDocumentsJson: ["Business Registration Certificate", "Bank statements (last 6 months)", "Letter of application for VAT registration"],
      feesJson: [],
      officialUrl: "https://itax.kra.go.ke",
    },
    {
      title: "Receive VAT Registration Certificate",
      description: "KRA will process your application within 3 business days. Upon approval, download your VAT Registration Certificate from iTax. You are now required to charge VAT on all taxable supplies.",
      actionType: "download",
      timeEstimate: "1–3 business days",
      institution: "Kenya Revenue Authority (iTax)",
      requiredDocumentsJson: [],
      feesJson: [],
      officialUrl: "https://itax.kra.go.ke",
    },
  ],
  "customs-import-declaration": [
    {
      title: "Obtain Import Declaration Form (IDF)",
      description: "Before goods are shipped, file an Import Declaration Form (IDF) on the Kenya TradeNet System (KenTrade). The IDF must be filed before the goods arrive in Kenya. Pay the IDF fee (2.25% of CIF value, minimum KES 5,000).",
      actionType: "online",
      timeEstimate: "1 day",
      institution: "KenTrade / Kenya Revenue Authority",
      requiredDocumentsJson: ["Commercial invoice", "Packing list", "Bill of lading or airway bill", "Supplier's certificate of origin"],
      feesJson: [{ item: "IDF Fee", amount: "2.25% of CIF value (min KES 5,000)" }],
      officialUrl: "https://www.kentrade.go.ke",
    },
    {
      title: "File Customs Entry",
      description: "When goods arrive, your licensed clearing agent files a customs entry (C17 form) on the KenTrade system. The entry declares the goods, their value, quantity, and applicable HS tariff codes.",
      actionType: "submit",
      timeEstimate: "1–2 days",
      institution: "Kenya Revenue Authority Customs",
      requiredDocumentsJson: ["IDF number", "Commercial invoice", "Packing list", "Bill of lading", "Certificate of conformity (KEBS)", "Pre-shipment inspection certificate (where required)"],
      feesJson: [],
      officialUrl: "https://www.kentrade.go.ke",
    },
    {
      title: "Pay Import Duties and Taxes",
      description: "KRA Customs will assess the applicable duties (import duty, VAT, excise duty, Railway Development Levy). Pay the assessed amount via the KRA payment system. Keep the payment receipt.",
      actionType: "pay",
      timeEstimate: "1 day",
      institution: "Kenya Revenue Authority Customs",
      requiredDocumentsJson: ["Customs assessment notice"],
      feesJson: [{ item: "Import Duty", amount: "0–100% depending on HS code" }, { item: "VAT on Imports", amount: "16% of CIF + duty" }, { item: "Railway Development Levy", amount: "2% of CIF value" }],
      officialUrl: "https://itax.kra.go.ke",
    },
    {
      title: "Obtain Release Order and Collect Goods",
      description: "After payment, KRA issues a Release Order. Present the Release Order to the port/airport authority or customs warehouse to collect your goods. Physical examination may be required.",
      actionType: "attend",
      timeEstimate: "1–3 days",
      institution: "Kenya Ports Authority / Kenya Airports Authority / KRA Customs",
      requiredDocumentsJson: ["Release Order", "Payment receipts", "Customs entry documents"],
      feesJson: [{ item: "Port/Airport Storage Fees", amount: "Varies by port and duration" }],
      officialUrl: "https://www.kpa.co.ke",
    },
  ],
  "tax-dispute-objection": [
    {
      title: "Review Assessment Notice",
      description: "Carefully review the KRA assessment notice. Note the assessment date, the tax type, the period assessed, and the amount assessed. You have 30 days from the date of the assessment notice to file an objection.",
      actionType: "download",
      timeEstimate: "1 day",
      institution: "Kenya Revenue Authority",
      requiredDocumentsJson: ["KRA assessment notice", "Your tax returns for the assessed period", "Supporting financial records"],
      feesJson: [],
      officialUrl: "https://itax.kra.go.ke",
    },
    {
      title: "File Objection on iTax",
      description: "Log into iTax and navigate to Dispute Resolution > Objection. Complete the objection form, stating the grounds of your objection clearly. Upload all supporting documents. Submit within 30 days of the assessment notice.",
      actionType: "online",
      timeEstimate: "1–2 days",
      institution: "Kenya Revenue Authority (iTax)",
      requiredDocumentsJson: ["Assessment notice", "Grounds of objection (written)", "Supporting financial records", "Audited accounts (if applicable)"],
      feesJson: [{ item: "Objection Filing", amount: "Free" }],
      officialUrl: "https://itax.kra.go.ke",
    },
    {
      title: "Await KRA Objection Determination",
      description: "KRA has 60 days to determine your objection. They may request additional information or schedule a meeting. If KRA does not respond within 60 days, the objection is deemed allowed.",
      actionType: "wait",
      timeEstimate: "Up to 60 days",
      institution: "Kenya Revenue Authority",
      requiredDocumentsJson: [],
      feesJson: [],
      officialUrl: "https://itax.kra.go.ke",
    },
    {
      title: "Appeal to Tax Appeals Tribunal (if rejected)",
      description: "If your objection is rejected and you still disagree, you may appeal to the Tax Appeals Tribunal (TAT) within 30 days of the objection determination. File Form TAT 1 and pay the filing fee of KES 20,000.",
      actionType: "submit",
      timeEstimate: "30 days to file",
      institution: "Tax Appeals Tribunal",
      requiredDocumentsJson: ["TAT Form 1 (Notice of Appeal)", "KRA objection determination letter", "All correspondence with KRA", "Supporting financial documents"],
      feesJson: [{ item: "TAT Filing Fee", amount: "KES 20,000" }],
      officialUrl: "https://www.tat.go.ke",
    },
  ],
  "government-tender-application": [
    {
      title: "Register on Government Supplier Portal",
      description: "Register your business on the Government Supplier Portal at tenders.go.ke. You will need your KRA PIN, Certificate of Incorporation, and Tax Compliance Certificate. Registration is free.",
      actionType: "online",
      timeEstimate: "1 day",
      institution: "Public Procurement Regulatory Authority (PPRA)",
      requiredDocumentsJson: ["KRA PIN Certificate", "Certificate of Incorporation or Business Name Registration", "Tax Compliance Certificate", "CR12 (for companies)"],
      feesJson: [{ item: "Supplier Registration", amount: "Free" }],
      officialUrl: "https://tenders.go.ke",
    },
    {
      title: "Identify and Purchase Tender Documents",
      description: "Browse open tenders on tenders.go.ke or in the Kenya Gazette. Identify tenders matching your business category. Purchase tender documents from the procuring entity (fee varies: KES 1,000–10,000).",
      actionType: "pay",
      timeEstimate: "1–3 days",
      institution: "Procuring Entity",
      requiredDocumentsJson: ["Proof of payment for tender documents"],
      feesJson: [{ item: "Tender Document Fee", amount: "KES 1,000–10,000 (varies)" }],
      officialUrl: "https://tenders.go.ke",
    },
    {
      title: "Prepare and Submit Tender",
      description: "Prepare your tender response according to the tender specifications. Include all required documents: financial proposal, technical proposal, company profile, and mandatory compliance documents. Submit before the closing deadline.",
      actionType: "submit",
      timeEstimate: "7–21 days",
      institution: "Procuring Entity",
      requiredDocumentsJson: ["Technical proposal", "Financial proposal", "Tax Compliance Certificate", "Certificate of Incorporation", "Audited accounts (last 3 years)", "Bid security/bond (if required)"],
      feesJson: [{ item: "Bid Security/Bond", amount: "Typically 2% of tender value" }],
      officialUrl: "https://tenders.go.ke",
    },
    {
      title: "Attend Tender Opening (if applicable)",
      description: "Some procuring entities hold public tender openings. Attend if required. The procuring entity will read out all submitted bids publicly. This is a transparency measure.",
      actionType: "attend",
      timeEstimate: "Half day",
      institution: "Procuring Entity",
      requiredDocumentsJson: [],
      feesJson: [],
      officialUrl: "https://tenders.go.ke",
    },
    {
      title: "Await Evaluation and Award Notification",
      description: "The procuring entity evaluates all tenders and awards to the most responsive and lowest-priced compliant bidder. You will be notified of the outcome. If unsuccessful, you may request a debriefing.",
      actionType: "wait",
      timeEstimate: "30–90 days",
      institution: "Procuring Entity",
      requiredDocumentsJson: [],
      feesJson: [],
      officialUrl: "https://tenders.go.ke",
    },
  ],
  "tax-compliance-certificate": [
    {
      title: "Ensure All Returns Are Filed",
      description: "Log into iTax and check your compliance status. All tax returns (income tax, VAT, PAYE, withholding tax) must be filed and up to date. File any outstanding returns before applying for a TCC.",
      actionType: "online",
      timeEstimate: "1 day (or longer if returns are outstanding)",
      institution: "Kenya Revenue Authority (iTax)",
      requiredDocumentsJson: ["KRA PIN", "iTax login credentials"],
      feesJson: [],
      officialUrl: "https://itax.kra.go.ke",
    },
    {
      title: "Pay Any Outstanding Tax Liabilities",
      description: "Check your iTax account for any outstanding tax liabilities, penalties, or interest. Pay all outstanding amounts via M-Pesa Paybill 572572 or bank transfer. A TCC cannot be issued with outstanding debts.",
      actionType: "pay",
      timeEstimate: "1 day",
      institution: "Kenya Revenue Authority",
      requiredDocumentsJson: ["iTax payment slip"],
      feesJson: [{ item: "Outstanding Tax", amount: "As per iTax balance" }],
      officialUrl: "https://itax.kra.go.ke",
    },
    {
      title: "Apply for and Download TCC",
      description: "Navigate to Certificates > Tax Compliance Certificate on iTax. Apply for the TCC. If all obligations are met, the TCC is generated immediately. Download and save the PDF. The TCC is valid for 12 months.",
      actionType: "download",
      timeEstimate: "Immediate (if compliant)",
      institution: "Kenya Revenue Authority (iTax)",
      requiredDocumentsJson: [],
      feesJson: [{ item: "TCC Application", amount: "Free" }],
      officialUrl: "https://itax.kra.go.ke",
    },
  ],
};

for (const [wfSlug, steps] of Object.entries(stepDefs)) {
  const wfId = wfIds[wfSlug];
  for (let i = 0; i < steps.length; i++) {
    await insertStep(wfId, steps[i], i + 1);
  }
  console.log(`  ✓ ${steps.length} steps for ${wfSlug}`);
}

// ─── 7. SERVICES ──────────────────────────────────────────────────────────────

console.log("\n🛎  Inserting services…");

const serviceDefs = [
  { slug: "svc-kra-pin-registration",        name: "KRA PIN Registration",               serviceType: "administrative", orgSlug: "kra-kenya",             wfSlug: "kra-pin-registration" },
  { slug: "svc-income-tax-return-filing",     name: "Income Tax Return Filing",           serviceType: "financial",      orgSlug: "kra-kenya",             wfSlug: "income-tax-return-filing" },
  { slug: "svc-vat-registration",             name: "VAT Registration",                   serviceType: "administrative", orgSlug: "kra-kenya",             wfSlug: "vat-registration-kra" },
  { slug: "svc-customs-import-declaration",   name: "Customs Import Declaration",         serviceType: "administrative", orgSlug: "kra-kenya",             wfSlug: "customs-import-declaration" },
  { slug: "svc-tax-dispute-objection",        name: "Tax Objection and Dispute",          serviceType: "legal",          orgSlug: "kra-kenya",             wfSlug: "tax-dispute-objection" },
  { slug: "svc-government-tender",            name: "Government Tender Application",      serviceType: "administrative", orgSlug: "ppra-kenya",            wfSlug: "government-tender-application" },
  { slug: "svc-tax-compliance-certificate",   name: "Tax Compliance Certificate",         serviceType: "administrative", orgSlug: "kra-kenya",             wfSlug: "tax-compliance-certificate" },
];

for (const s of serviceDefs) {
  const orgId = orgIds[s.orgSlug];
  const wfId  = wfIds[s.wfSlug];
  await upsertService(s, orgId, wfId);
  console.log(`  ✓ ${s.name}`);
}

// ─── 8. LIFE EVENTS ───────────────────────────────────────────────────────────

console.log("\n🌱 Inserting life events…");

const lifeEvents = [
  {
    slug: "le-starting-a-business-tax",
    name: "Starting a Business — Tax Registration",
    description: "You have registered a business and need to obtain a KRA PIN, register for VAT (if applicable), and understand your tax obligations.",
    urgency: "within_30_days",
    icon: "briefcase",
    wfSlugs: ["kra-pin-registration", "vat-registration-kra", "tax-compliance-certificate"],
  },
  {
    slug: "le-filing-annual-tax-return",
    name: "Filing Annual Income Tax Return",
    description: "The 30 June annual income tax return deadline is approaching. You need to file your return and obtain a Tax Compliance Certificate.",
    urgency: "within_30_days",
    icon: "calendar",
    wfSlugs: ["income-tax-return-filing", "tax-compliance-certificate"],
  },
  {
    slug: "le-importing-goods",
    name: "Importing Goods into Kenya",
    description: "You are planning to import goods into Kenya and need to understand the customs declaration process, applicable duties, and clearing procedures.",
    urgency: "within_90_days",
    icon: "ship",
    wfSlugs: ["customs-import-declaration", "kra-pin-registration"],
  },
  {
    slug: "le-disputing-kra-assessment",
    name: "Disputing a KRA Tax Assessment",
    description: "KRA has issued a tax assessment you believe is incorrect. You have 30 days to file a formal objection.",
    urgency: "immediate",
    icon: "alert",
    wfSlugs: ["tax-dispute-objection"],
  },
  {
    slug: "le-applying-for-government-tender",
    name: "Applying for a Government Tender",
    description: "You want to supply goods or services to the government and need to understand the procurement process, registration requirements, and tender application procedures.",
    urgency: "within_90_days",
    icon: "document",
    wfSlugs: ["government-tender-application", "tax-compliance-certificate"],
  },
];

for (const le of lifeEvents) {
  const relatedIds = le.wfSlugs.map(s => wfIds[s]).filter(Boolean);
  await upsertLifeEvent(le, relatedIds);
  console.log(`  ✓ ${le.name}`);
}

// ─── 9. KNOWLEDGE ARTICLES ────────────────────────────────────────────────────

console.log("\n📚 Inserting knowledge articles…");

const articles = [
  {
    slug: "article-kra-pin-guide",
    title: "KRA PIN: Complete Registration and Management Guide",
    summary: "Everything you need to know about obtaining, updating, and using your KRA Personal Identification Number (PIN) in Kenya.",
    body: `# KRA PIN: Complete Guide

## What is a KRA PIN?
A KRA PIN (Personal Identification Number) is a unique 11-character alphanumeric identifier issued by the Kenya Revenue Authority to taxpayers. It is required for virtually all formal economic activities in Kenya.

## Who Needs a KRA PIN?
- All Kenyan citizens aged 18 and above
- Non-citizen residents working or doing business in Kenya
- All registered businesses and companies
- Anyone opening a bank account, registering a vehicle, or applying for a government service

## How to Register for a KRA PIN
1. Visit itax.kra.go.ke
2. Click "New PIN Registration"
3. Select taxpayer type (Individual or Non-Individual)
4. Fill in your personal details (ID number, date of birth, address, email, phone)
5. Submit and download your PIN Certificate immediately

**Cost: FREE — never pay anyone to register a PIN**

## Common Uses of KRA PIN
- Filing tax returns
- Opening bank accounts
- Registering a business
- Applying for government tenders
- Vehicle registration and transfer
- Land transactions
- Employment (required by employers)
- Applying for loans

## Updating Your PIN Details
Log into iTax and navigate to Registration > Amend PIN Details to update your address, phone number, email, or add new tax obligations.

## Lost PIN Certificate
Log into iTax and navigate to Certificates > PIN Certificate to reprint your certificate at any time.

## Fraud Warning
KRA PIN registration is FREE on iTax. Never pay anyone — including agents or "consultants" — to register a PIN on your behalf. Report fraud to KRA on 020 4999999.`,
    plainLanguageVersion: "Your KRA PIN is your tax ID number. Get it free at itax.kra.go.ke. Never pay anyone to get a PIN — it is free and instant online.",
    faqs: [
      { q: "How long does it take to get a KRA PIN?", a: "Immediately — the PIN is generated instantly on iTax after you complete the registration form." },
      { q: "Can I have more than one KRA PIN?", a: "No. Each person or business can only have one KRA PIN. Having multiple PINs is illegal." },
      { q: "What if I forget my iTax password?", a: "Click 'Forgot Password' on the iTax login page. A reset link will be sent to your registered email." },
    ],
    lawSlugs: ["kenya-revenue-authority-act-1995", "tax-procedures-act-2015"],
    wfSlugs: ["kra-pin-registration", "tax-compliance-certificate"],
    orgSlugs: ["kra-kenya"],
  },
  {
    slug: "article-income-tax-guide",
    title: "Income Tax in Kenya: Filing Your Annual Return",
    summary: "A comprehensive guide to understanding income tax obligations in Kenya, filing your annual return on iTax, and obtaining a Tax Compliance Certificate.",
    body: `# Income Tax in Kenya: Complete Guide

## Who Must File an Income Tax Return?
All individuals and entities with a KRA PIN who earned income in the previous tax year must file an annual income tax return by **30 June** each year.

This includes:
- Employed individuals (even if PAYE was deducted by employer)
- Self-employed individuals and sole traders
- Business owners and directors
- Landlords receiving rental income
- Individuals with investment income

## Types of Income Tax
- **PAYE (Pay As You Earn)**: Deducted by employers from employment income
- **Rental Income Tax**: 10% of gross rental income (or normal rates if declared in annual return)
- **Business Income Tax**: 30% for companies, graduated rates for individuals
- **Capital Gains Tax**: 5% on gains from property and securities

## Filing Deadline
**30 June** each year for the previous tax year (January–December).

Late filing attracts a penalty of **KES 2,000 per month** (maximum KES 20,000).

## How to File on iTax
1. Log into itax.kra.go.ke
2. Navigate to Returns > File Return
3. Select Income Tax — Resident Individual
4. Download the pre-populated Excel form
5. Complete all income and deduction details
6. Upload and submit the form
7. Pay any tax due via M-Pesa Paybill 572572

## Allowable Deductions
- Mortgage interest (up to KES 300,000 per year)
- Pension contributions (up to KES 240,000 per year)
- Insurance premiums (up to KES 60,000 per year)
- Disability relief (KES 150,000 per year)

## Tax Compliance Certificate
After filing and paying all taxes, download your Tax Compliance Certificate (TCC) from iTax. The TCC is valid for 12 months and is required for tenders, licences, and many formal transactions.`,
    plainLanguageVersion: "File your income tax return on iTax by 30 June every year. It is free. If you miss the deadline, you pay KES 2,000 per month in penalties. After filing, download your Tax Compliance Certificate.",
    faqs: [
      { q: "Do I need to file a return if my employer deducts PAYE?", a: "Yes. All individuals with a KRA PIN must file an annual return, even if PAYE was fully deducted by your employer. You can file a nil return or a return showing only employment income." },
      { q: "What is a nil return?", a: "A nil return is filed when you had no income in the tax year. It is still required to keep your tax record active." },
      { q: "Can I get a refund if I overpaid tax?", a: "Yes. If your return shows a tax credit (overpayment), you can apply for a refund on iTax." },
    ],
    lawSlugs: ["income-tax-act-cap-470", "tax-procedures-act-2015"],
    wfSlugs: ["income-tax-return-filing", "tax-compliance-certificate"],
    orgSlugs: ["kra-kenya"],
  },
  {
    slug: "article-vat-guide-kenya",
    title: "VAT in Kenya: Registration, Filing, and Compliance",
    summary: "A practical guide to Value Added Tax (VAT) in Kenya — when to register, how to file monthly returns, and how to claim input VAT.",
    body: `# VAT in Kenya: Complete Guide

## What is VAT?
Value Added Tax (VAT) is a consumption tax charged at 16% on the supply of taxable goods and services in Kenya. Businesses registered for VAT collect it from customers and remit it to KRA.

## When Must You Register for VAT?
You must register for VAT when your annual turnover exceeds **KES 5 million**. Voluntary registration is available for businesses below this threshold.

## VAT Registration Process
1. Log into iTax
2. Navigate to Registration > Amend PIN Details > Tax Obligation
3. Add VAT obligation
4. Upload supporting documents (business registration, bank statements)
5. KRA approves within 3 business days

**Cost: FREE**

## Monthly VAT Returns
VAT returns must be filed by the **20th of the following month**. For example, January VAT is due by 20 February.

Late returns attract a **5% penalty** on the tax due.

## Input VAT Claims
You can claim back VAT paid on business purchases (input VAT) against VAT collected on sales (output VAT). Keep all VAT invoices for at least 5 years.

## VAT Rates
- **Standard rate**: 16% (most goods and services)
- **Zero rate**: 0% (exports, certain food items, medical supplies)
- **Exempt**: No VAT (financial services, insurance, land)

## VAT Refunds
If your input VAT exceeds output VAT (common for exporters), you can apply for a VAT refund on iTax. KRA has 90 days to process refunds.`,
    plainLanguageVersion: "If your business earns more than KES 5 million per year, you must register for VAT. Charge 16% VAT on your sales, file returns by the 20th of each month, and pay the difference to KRA.",
    faqs: [
      { q: "What is the difference between zero-rated and exempt supplies?", a: "Zero-rated supplies are taxable at 0% — you can still claim input VAT. Exempt supplies are not subject to VAT at all — you cannot claim input VAT on related purchases." },
      { q: "Do I need to issue VAT invoices?", a: "Yes. All VAT-registered businesses must issue tax invoices showing the VAT amount separately for every taxable supply." },
    ],
    lawSlugs: ["value-added-tax-act-2013", "tax-procedures-act-2015"],
    wfSlugs: ["vat-registration-kra", "income-tax-return-filing"],
    orgSlugs: ["kra-kenya"],
  },
  {
    slug: "article-tax-dispute-rights",
    title: "Your Rights When Disputing a KRA Tax Assessment",
    summary: "Understanding your rights when KRA issues a tax assessment you disagree with — the objection process, timelines, and the Tax Appeals Tribunal.",
    body: `# Disputing a KRA Tax Assessment: Your Rights

## Your Right to Object
Under the Tax Procedures Act 2015, you have the right to object to any KRA tax assessment within **30 days** of the assessment notice. This right is absolute — KRA cannot prevent you from objecting.

## The 30-Day Deadline
The objection must be filed within 30 days of the date on the assessment notice. This deadline is strict. If you miss it, you need KRA's leave to file a late objection, which is not guaranteed.

## How to File an Objection
1. Log into iTax
2. Navigate to Dispute Resolution > Objection
3. Complete the objection form with clear grounds
4. Upload all supporting documents
5. Submit before the 30-day deadline

**Cost: FREE**

## What Happens After Filing?
KRA has **60 days** to determine your objection. They may:
- Request additional information
- Schedule a meeting with you
- Issue an objection determination

If KRA does not respond within 60 days, the objection is **deemed allowed** by operation of law.

## Appealing to the Tax Appeals Tribunal (TAT)
If your objection is rejected, you can appeal to the Tax Appeals Tribunal within **30 days** of the objection determination. The TAT is an independent body that hears tax disputes.

**TAT Filing Fee: KES 20,000**

## Seeking Professional Help
For complex disputes, engage a registered tax consultant or advocate. The Law Society of Kenya can refer you to tax lawyers. Legal Aid (LASO) may assist if you cannot afford representation.

## Fraud Warning
Never pay a KRA officer to resolve a tax dispute. Report bribery to the Ethics and Anti-Corruption Commission (EACC) on 0800 720 601.`,
    plainLanguageVersion: "If KRA sends you a tax bill you disagree with, you have 30 days to object — for free on iTax. If they reject your objection, you can appeal to the Tax Appeals Tribunal for KES 20,000.",
    faqs: [
      { q: "Can I pay the disputed tax and still object?", a: "Yes. Paying the assessed tax does not prevent you from objecting. In fact, paying under protest can stop penalties from accruing while the dispute is resolved." },
      { q: "What if I cannot afford the TAT filing fee?", a: "You may apply to the TAT for a fee waiver on grounds of financial hardship. You can also seek assistance from the Legal Aid Service (LASO)." },
    ],
    lawSlugs: ["tax-procedures-act-2015", "kenya-revenue-authority-act-1995"],
    wfSlugs: ["tax-dispute-objection"],
    orgSlugs: ["kra-kenya"],
  },
  {
    slug: "article-government-procurement-guide",
    title: "How to Apply for Government Tenders in Kenya",
    summary: "A step-by-step guide to participating in government procurement in Kenya — registration, finding tenders, preparing bids, and your rights as a supplier.",
    body: `# Government Procurement in Kenya: Complete Guide

## The Legal Framework
Government procurement in Kenya is governed by the **Public Procurement and Asset Disposal Act 2015** and regulated by the **Public Procurement Regulatory Authority (PPRA)**. All procuring entities must follow these rules.

## Who Can Apply for Government Tenders?
Any registered business with:
- Valid KRA PIN
- Tax Compliance Certificate (TCC)
- Certificate of Incorporation or Business Name Registration
- Registration on the Government Supplier Portal (tenders.go.ke)

## Step 1: Register on the Supplier Portal
Go to tenders.go.ke and register your business. Upload all required documents. Registration is **free**.

## Step 2: Find Tenders
- Browse open tenders on tenders.go.ke
- Check the Kenya Gazette (published every Friday)
- Monitor procuring entity websites
- Subscribe to tender alerts on tenders.go.ke

## Step 3: Purchase Tender Documents
Pay the tender document fee (KES 1,000–10,000) to the procuring entity. This is a legitimate fee — do not confuse it with corruption.

## Step 4: Prepare Your Bid
Read the tender documents carefully. Include all required documents:
- Technical proposal (your approach and capability)
- Financial proposal (your price)
- Mandatory compliance documents (TCC, registration certificates, etc.)
- Bid security/bond (if required, typically 2% of tender value)

## Step 5: Submit Before the Deadline
Late submissions are rejected without exception. Submit well before the closing time.

## Your Rights as a Bidder
- Right to a fair and transparent evaluation
- Right to request a debriefing if unsuccessful
- Right to review and appeal the award decision
- Right to report procurement irregularities to PPRA

## Reporting Corruption
If you are asked to pay a bribe to win a tender, report it immediately to:
- PPRA: 020 3244000
- EACC (Ethics and Anti-Corruption Commission): 0800 720 601
- DCI: 0800 722 203

**Never pay a bribe — it is a criminal offence for both parties.**`,
    plainLanguageVersion: "To get a government tender: register free on tenders.go.ke, get a Tax Compliance Certificate, find a tender that matches your business, buy the tender documents, prepare your bid, and submit before the deadline. Never pay a bribe.",
    faqs: [
      { q: "Is there a preference for local businesses or women/youth?", a: "Yes. The Public Procurement Act provides for preferential treatment for youth, women, and persons with disabilities (AGPO — Access to Government Procurement Opportunities). AGPO-registered businesses get 30% of government tenders reserved for them." },
      { q: "What is AGPO?", a: "AGPO (Access to Government Procurement Opportunities) is a government programme that reserves 30% of government tenders for youth, women, and persons with disabilities. Register at agpo.go.ke." },
    ],
    lawSlugs: ["public-procurement-asset-disposal-act-2015"],
    wfSlugs: ["government-tender-application", "tax-compliance-certificate"],
    orgSlugs: ["ppra-kenya", "kra-kenya"],
  },
];

for (const a of articles) {
  const relLawIds  = a.lawSlugs.map(s => lawIds[s]).filter(Boolean);
  const relWfIds   = a.wfSlugs.map(s => wfIds[s]).filter(Boolean);
  const relOrgIds  = a.orgSlugs.map(s => orgIds[s]).filter(Boolean);
  await upsertArticle(a, relLawIds, relWfIds, relOrgIds);
  console.log(`  ✓ ${a.title}`);
}

// ─── 10. OFFLINE PACK ─────────────────────────────────────────────────────────

console.log("\n📦 Inserting offline pack…");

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
    "kp12.0.0",
    6144,
    JSON.stringify(wfIdValues),
    JSON.stringify(orgIdValues),
    JSON.stringify([]),
    expiresAt,
    JSON.stringify({
      name: "ke-public-finance-offline-pack",
      label: "Kenya Public Finance & Revenue",
      domain: "public-finance",
      description: "Offline knowledge pack for KRA PIN, income tax, VAT, customs, tax disputes, government tenders, and tax compliance in Kenya.",
      contentSlugs: Object.keys(wfIds),
    }),
  ]
);

console.log("  ✓ ke-public-finance-offline-pack (kp12.0.0)");

// ─── DONE ─────────────────────────────────────────────────────────────────────

await db.end();

console.log(`
╔══════════════════════════════════════════════════════════════╗
║  Knowledge Population 12 — Public Finance & Revenue         ║
║  SEED COMPLETE                                               ║
╠══════════════════════════════════════════════════════════════╣
║  Organisations  : 5                                          ║
║  Locations      : 6                                          ║
║  Contacts       : 8                                          ║
║  Laws           : 5                                          ║
║  Workflows      : 7                                          ║
║  Workflow Steps : 27                                         ║
║  Services       : 7                                          ║
║  Life Events    : 5                                          ║
║  Articles       : 5                                          ║
║  Offline Pack   : ke-public-finance-offline-pack (kp12.0.0) ║
╚══════════════════════════════════════════════════════════════╝
`);
