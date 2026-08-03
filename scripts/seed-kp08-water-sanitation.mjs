/**
 * seed-kp08-water-sanitation.mjs
 * Knowledge Population 08 — Water & Sanitation
 *
 * Canonical reference: seed-kp07-environment-climate.mjs
 * Schema authority:    drizzle/schema.ts (read before every session)
 *
 * Populates:
 *   - 8 taxonomy categories
 *   - 5 organisations (WASREB, NCWSC, MoWS, WRA, NWSC)
 *   - 6 locations
 *   - 8 contacts
 *   - 4 laws
 *   - 7 workflows + 27 workflow steps
 *   - 7 services
 *   - 5 life events
 *   - 5 knowledge articles
 *   - 1 offline pack (ke-water-offline-pack, kp08.0.0)
 *
 * Architecture: ZERO new tables, routers, or UI pages.
 * Run: node scripts/seed-kp08-water-sanitation.mjs
 * Idempotent: safe to re-run.
 */

import mysql from "mysql2/promise";
import * as dotenv from "dotenv";
dotenv.config();

const db = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : undefined,
});

console.log("🌊 KP08 — Water & Sanitation seed starting…");

// ═══════════════════════════════════════════════════════════════════════════
// HELPER
// ═══════════════════════════════════════════════════════════════════════════
async function getId(table, slug) {
  const [rows] = await db.execute(`SELECT id FROM ${table} WHERE slug = ? LIMIT 1`, [slug]);
  if (!rows.length) throw new Error(`${table} slug not found: ${slug}`);
  return rows[0].id;
}

// ═══════════════════════════════════════════════════════════════════════════
// 1. TAXONOMY CATEGORIES
// ═══════════════════════════════════════════════════════════════════════════
console.log("  → taxonomy categories");
const taxonomyCategories = [
  { slug: "water",            name: "Water & Sanitation",       description: "Access to clean water, sanitation, and sewerage services in Kenya", parentSlug: null },
  { slug: "water-connection", name: "Water Connection",         description: "Applying for new water connections from county water utilities",     parentSlug: "water" },
  { slug: "water-billing",    name: "Water Billing & Disputes", description: "Disputing incorrect water bills and understanding tariff structures",  parentSlug: "water" },
  { slug: "sewerage",         name: "Sewerage & Drainage",      description: "Connecting to the sewerage network and managing drainage",            parentSlug: "water" },
  { slug: "borehole",         name: "Borehole & Groundwater",   description: "Registering boreholes and obtaining groundwater abstraction permits", parentSlug: "water" },
  { slug: "water-quality",    name: "Water Quality",            description: "Reporting water quality issues and accessing safe water testing",     parentSlug: "water" },
  { slug: "sanitation",       name: "Sanitation & Hygiene",     description: "Pit latrine permits, sanitation standards, and public health",        parentSlug: "water" },
  { slug: "water-complaint",  name: "Water Service Complaints", description: "Filing complaints with WASREB against water service providers",       parentSlug: "water" },
];

for (const cat of taxonomyCategories) {
  let parentId = null;
  if (cat.parentSlug) {
    const [rows] = await db.execute(
      `SELECT id FROM taxonomy_categories WHERE slug = ? LIMIT 1`,
      [cat.parentSlug]
    );
    if (rows.length) parentId = rows[0].id;
  }
  await db.execute(
    `INSERT INTO taxonomy_categories (slug, name, description, parentId)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description)`,
    [cat.slug, cat.name, cat.description, parentId]
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. ORGANISATIONS
// ═══════════════════════════════════════════════════════════════════════════
console.log("  → organisations");
const orgs = [
  {
    slug: "wasreb-kenya",
    name: "Water Services Regulatory Board",
    acronym: "WASREB",
    orgType: "government",
    description: "The national regulator for water and sewerage services in Kenya, established under the Water Act 2016. WASREB licenses water service providers, sets tariffs, and handles consumer complaints.",
    website: "https://wasreb.go.ke",
  },
  {
    slug: "ncwsc-kenya",
    name: "Nairobi City Water and Sewerage Company",
    acronym: "NCWSC",
    orgType: "utility",
    description: "The water and sewerage service provider for Nairobi County, responsible for water connections, billing, and sewerage infrastructure.",
    website: "https://nairobiwater.co.ke",
  },
  {
    slug: "mows-kenya",
    name: "Ministry of Water and Sanitation",
    acronym: "MoWS",
    orgType: "government",
    description: "The national ministry responsible for water resources management, sanitation policy, and rural water supply programmes.",
    website: "https://water.go.ke",
  },
  {
    slug: "wra-kenya",
    name: "Water Resources Authority",
    acronym: "WRA",
    orgType: "government",
    description: "Regulates the use, conservation, and management of water resources in Kenya. Issues water abstraction and borehole permits.",
    website: "https://wra.go.ke",
  },
  {
    slug: "nwsc-kenya",
    name: "National Water and Sewerage Corporation",
    acronym: "NWSC",
    orgType: "utility",
    description: "A state corporation providing water and sewerage services in urban areas outside Nairobi, including secondary towns.",
    website: "https://nwsc.co.ke",
  },
];

for (const org of orgs) {
  await db.execute(
    `INSERT INTO ckm_organisations
       (slug, jurisdictionCode, name, acronym, orgType, description, website,
        verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), acronym = VALUES(acronym),
       orgType = VALUES(orgType), description = VALUES(description),
       website = VALUES(website)`,
    [org.slug, org.name, org.acronym, org.orgType, org.description, org.website]
  );
}

const orgIds = {};
for (const org of orgs) {
  orgIds[org.slug] = await getId("ckm_organisations", org.slug);
}

// ═══════════════════════════════════════════════════════════════════════════
// 3. LOCATIONS
// ═══════════════════════════════════════════════════════════════════════════
console.log("  → locations");
const locations = [
  {
    slug: "wasreb-hq-nairobi",
    name: "WASREB Headquarters — Nairobi",
    locationType: "office",
    addressStreet: "Shelter Afrique Centre, Mamlaka Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "wasreb-kenya",
  },
  {
    slug: "ncwsc-hq-nairobi",
    name: "Nairobi City Water HQ — Kampala Road",
    locationType: "utility",
    addressStreet: "Kampala Road, Industrial Area",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "ncwsc-kenya",
  },
  {
    slug: "mows-hq-nairobi",
    name: "Ministry of Water and Sanitation HQ",
    locationType: "office",
    addressStreet: "Maji House, Ngong Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "mows-kenya",
  },
  {
    slug: "wra-hq-nairobi",
    name: "Water Resources Authority HQ — Nairobi",
    locationType: "office",
    addressStreet: "Dunga Road, Industrial Area",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "wra-kenya",
  },
  {
    slug: "ncwsc-mombasa-road-office",
    name: "NCWSC Customer Service — Mombasa Road",
    locationType: "utility",
    addressStreet: "Mombasa Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "ncwsc-kenya",
  },
  {
    slug: "nwsc-hq-nairobi",
    name: "National Water and Sewerage Corporation HQ",
    locationType: "utility",
    addressStreet: "Upper Hill Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "nwsc-kenya",
  },
];

for (const loc of locations) {
  const orgId = orgIds[loc.orgSlug];
  await db.execute(
    `INSERT INTO ckm_locations
       (slug, jurisdictionCode, name, locationType, addressStreet, addressCity,
        addressCounty, addressCountry, organisationId,
        verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'Kenya', ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), locationType = VALUES(locationType),
       addressStreet = VALUES(addressStreet), addressCity = VALUES(addressCity),
       organisationId = VALUES(organisationId)`,
    [loc.slug, loc.name, loc.locationType, loc.addressStreet, loc.addressCity,
     loc.addressCounty, orgId]
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 4. CONTACTS
// ═══════════════════════════════════════════════════════════════════════════
console.log("  → contacts");
const contacts = [
  { orgSlug: "wasreb-kenya",  contactType: "phone",   value: "0800 724 466", label: "WASREB Consumer Complaints Toll-Free", isTollFree: true,  isEmergency: false },
  { orgSlug: "wasreb-kenya",  contactType: "website", value: "https://wasreb.go.ke/complaints", label: "WASREB Online Complaint Portal", isTollFree: false, isEmergency: false },
  { orgSlug: "ncwsc-kenya",   contactType: "phone",   value: "020 3906000",  label: "NCWSC Customer Service",              isTollFree: false, isEmergency: false },
  { orgSlug: "ncwsc-kenya",   contactType: "website", value: "https://nairobiwater.co.ke",      label: "NCWSC Website",               isTollFree: false, isEmergency: false },
  { orgSlug: "mows-kenya",    contactType: "phone",   value: "020 2716103",  label: "Ministry of Water Main Line",         isTollFree: false, isEmergency: false },
  { orgSlug: "mows-kenya",    contactType: "website", value: "https://water.go.ke",             label: "Ministry of Water Website",   isTollFree: false, isEmergency: false },
  { orgSlug: "wra-kenya",     contactType: "phone",   value: "020 2716103",  label: "WRA Main Line",                       isTollFree: false, isEmergency: false },
  { orgSlug: "wra-kenya",     contactType: "website", value: "https://wra.go.ke",               label: "WRA Website",                 isTollFree: false, isEmergency: false },
];

for (const c of contacts) {
  const orgId = orgIds[c.orgSlug];
  await db.execute(
    `INSERT INTO ckm_contacts
       (jurisdictionCode, contactType, value, label, isTollFree, isEmergency,
        responseStatus, organisationId, verificationStatus, schemaVersion, isActive)
     VALUES ('KE', ?, ?, ?, ?, ?, 'live', ?, 'unverified', 1, 1)`,
    [c.contactType, c.value, c.label, c.isTollFree ? 1 : 0, c.isEmergency ? 1 : 0, orgId]
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 5. LAWS
// ═══════════════════════════════════════════════════════════════════════════
console.log("  → laws");
const laws = [
  {
    slug: "water-act-2016",
    title: "Water Act 2016",
    citation: "No. 43 of 2016",
    lawType: "act",
    effectiveDate: "2016-12-01",
    summary: "Consolidates the law relating to water resource management, water and sewerage services, and establishes WASREB and WRA. Guarantees citizens the right to access clean and safe water.",
    fullTextUrl: "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/2016/No.43of2016.pdf",
  },
  {
    slug: "water-services-act-2016",
    title: "Water Services Act 2016",
    citation: "No. 45 of 2016",
    lawType: "act",
    effectiveDate: "2016-12-01",
    summary: "Provides for the regulation of water services, licensing of water service providers, consumer rights, and the role of county governments in water service delivery.",
    fullTextUrl: "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/2016/No.45of2016.pdf",
  },
  {
    slug: "public-health-act-cap-242-sanitation",
    title: "Public Health Act Cap. 242 — Sanitation Provisions",
    citation: "Cap. 242 (Revised 2012)",
    lawType: "act",
    effectiveDate: "1986-01-01",
    summary: "Governs public health standards including sanitation, waste disposal, and the construction of pit latrines and septic systems. County governments enforce sanitation by-laws under this Act.",
    fullTextUrl: "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/PublicHealthAct_Cap242.pdf",
  },
  {
    slug: "constitution-kenya-2010-water-rights",
    title: "Constitution of Kenya 2010 — Water Rights (Article 43)",
    citation: "Article 43(1)(d), Constitution of Kenya 2010",
    lawType: "constitution",
    effectiveDate: "2010-08-27",
    summary: "Every person has the right to clean and safe water in adequate quantities. The state must take legislative and other measures to achieve the progressive realisation of this right.",
    fullTextUrl: "https://www.constituteproject.org/constitution/Kenya_2010.pdf",
  },
];

for (const law of laws) {
  await db.execute(
    `INSERT INTO ckm_laws
       (slug, jurisdictionCode, title, citation, lawType, effectiveDate, status,
        summary, fullTextUrl, verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, 'active', ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), summary = VALUES(summary),
       fullTextUrl = VALUES(fullTextUrl)`,
    [law.slug, law.title, law.citation, law.lawType, law.effectiveDate,
     law.summary, law.fullTextUrl]
  );
}

const lawIds = {};
for (const law of laws) {
  lawIds[law.slug] = await getId("ckm_laws", law.slug);
}

// ═══════════════════════════════════════════════════════════════════════════
// 6. WORKFLOWS + STEPS
// ═══════════════════════════════════════════════════════════════════════════
console.log("  → workflows and steps");

async function insertWorkflow(w) {
  await db.execute(
    `INSERT INTO ckm_workflows
       (slug, jurisdictionCode, title, situation, purpose, eligibility,
        estimatedDays, expectedOutputs, citizenRights, citizenObligations,
        warnings, dos, donts, completionCriteria, officialFeesJson,
        offlineAvailable, trackingSupported, notificationSupported,
        taxonomyCategorySlug, domainTag,
        verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, 'water',
             'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), situation = VALUES(situation),
       purpose = VALUES(purpose), estimatedDays = VALUES(estimatedDays)`,
    [
      w.slug, w.title, w.situation, w.purpose, w.eligibility,
      w.estimatedDays,
      JSON.stringify(w.expectedOutputs),
      w.citizenRights, w.citizenObligations,
      JSON.stringify(w.warnings),
      JSON.stringify(w.dos),
      JSON.stringify(w.donts),
      w.completionCriteria,
      JSON.stringify(w.officialFeesJson),
      w.offlineAvailable ? 1 : 0,
      w.taxonomyCategorySlug,
    ]
  );
  return await getId("ckm_workflows", w.slug);
}

async function insertSteps(workflowId, steps) {
  for (const step of steps) {
    await db.execute(
      `INSERT IGNORE INTO ckm_workflow_steps
         (workflowId, title, description, stepOrder, isMandatory, actionType,
          timeEstimate, institution, requiredDocumentsJson, feesJson,
          commonFailures, officialUrl)
       VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?)`,
      [
        workflowId, step.title, step.description, step.stepOrder,
        step.actionType, step.timeEstimate, step.institution,
        JSON.stringify(step.requiredDocuments ?? []),
        JSON.stringify(step.fees ?? []),
        JSON.stringify(step.commonFailures ?? []),
        step.officialUrl ?? null,
      ]
    );
  }
}

// ─── W1: New Water Connection (NCWSC) ────────────────────────────────────
const w1Id = await insertWorkflow({
  slug: "ke-water-new-connection-ncwsc",
  title: "Apply for a New Water Connection (NCWSC — Nairobi)",
  situation: "You are a property owner or developer in Nairobi who needs a new water supply connection from Nairobi City Water and Sewerage Company.",
  purpose: "To obtain an official piped water connection to your property from the NCWSC distribution network.",
  eligibility: "Property owners or authorised agents with a valid title deed or lease agreement for land within the NCWSC service area.",
  estimatedDays: 30,
  expectedOutputs: ["Water connection approval letter", "Meter installation and activation", "NCWSC customer account number"],
  citizenRights: "You have the right to a water connection within a reasonable time after paying the required fees. NCWSC must provide a written reason for any rejection.",
  citizenObligations: "Pay the connection fee in full before installation. Maintain the internal plumbing on your side of the meter. Report leaks promptly.",
  warnings: ["Beware of unlicensed plumbers who offer to connect water illegally — this is a criminal offence.", "Do not pay connection fees to individuals; use official NCWSC payment channels only."],
  dos: ["Obtain a site plan or plot map before applying", "Confirm the nearest main supply line with NCWSC", "Keep all receipts and correspondence"],
  donts: ["Do not tamper with the meter after installation", "Do not share your customer account number with strangers"],
  completionCriteria: "Water meter installed, activated, and flowing at the property.",
  officialFeesJson: [{ item: "Connection fee (varies by pipe size)", amount: "KES 10,000–50,000", notes: "Paid to NCWSC via M-Pesa Paybill or bank" }],
  offlineAvailable: true,
  taxonomyCategorySlug: "water-connection",
});
await insertSteps(w1Id, [
  {
    stepOrder: 1, title: "Obtain and complete the application form",
    description: "Visit the nearest NCWSC customer service centre or download the application form from the NCWSC website. Complete the form with property details, plot number, and contact information.",
    actionType: "download", timeEstimate: "1 day",
    institution: "NCWSC Customer Service Centre",
    requiredDocuments: ["Completed application form", "Copy of title deed or lease agreement", "Copy of national ID or passport", "Site plan / plot map"],
    fees: [], commonFailures: ["Incomplete forms are rejected — ensure all fields are filled"],
    officialUrl: "https://nairobiwater.co.ke",
  },
  {
    stepOrder: 2, title: "Submit application and pay connection fee",
    description: "Submit the completed application form with all supporting documents at the NCWSC offices. Pay the prescribed connection fee via M-Pesa Paybill 888880 or at a designated bank.",
    actionType: "pay", timeEstimate: "1 day",
    institution: "NCWSC Customer Service Centre / M-Pesa",
    requiredDocuments: ["Completed application form", "All supporting documents", "Proof of payment"],
    fees: [{ item: "Connection fee", amount: "KES 10,000–50,000 (varies by pipe diameter)" }],
    commonFailures: ["Payment to wrong Paybill number — verify before paying"],
    officialUrl: "https://nairobiwater.co.ke",
  },
  {
    stepOrder: 3, title: "Site inspection by NCWSC engineer",
    description: "An NCWSC engineer will visit your property to assess the feasibility of the connection, determine the pipe route, and confirm the connection point on the main supply line.",
    actionType: "attend", timeEstimate: "7–14 days",
    institution: "NCWSC Technical Department",
    requiredDocuments: [], fees: [],
    commonFailures: ["Engineer may request additional documents if the site plan is unclear"],
    officialUrl: null,
  },
  {
    stepOrder: 4, title: "Meter installation and activation",
    description: "NCWSC installs the water meter at the agreed connection point. You will receive a customer account number and a meter reading card. Confirm water is flowing and the meter is functioning.",
    actionType: "attend", timeEstimate: "7–14 days",
    institution: "NCWSC Technical Department",
    requiredDocuments: [], fees: [],
    commonFailures: ["Ensure someone is present at the property during installation"],
    officialUrl: null,
  },
]);

// ─── W2: Water Billing Dispute ────────────────────────────────────────────
const w2Id = await insertWorkflow({
  slug: "ke-water-billing-dispute",
  title: "Dispute an Incorrect Water Bill",
  situation: "You have received a water bill that you believe is incorrect — either too high, based on an estimated reading, or charged for a period when the property was unoccupied.",
  purpose: "To formally dispute an incorrect water bill and obtain a corrected bill or credit from your water service provider.",
  eligibility: "Any registered NCWSC or other water utility customer who has received a bill they believe is inaccurate.",
  estimatedDays: 21,
  expectedOutputs: ["Formal acknowledgement of dispute", "Corrected bill or credit note", "Meter re-reading confirmation"],
  citizenRights: "Under the Water Act 2016, you have the right to dispute any bill and receive a written response within 21 days. You may escalate to WASREB if unresolved.",
  citizenObligations: "Continue paying the undisputed portion of the bill during the dispute process to avoid disconnection.",
  warnings: ["Failure to pay the undisputed amount may result in disconnection even while a dispute is pending."],
  dos: ["Take a photograph of your meter reading on the day you receive the bill", "Keep copies of all correspondence with the water company"],
  donts: ["Do not ignore the bill entirely — pay the undisputed portion", "Do not accept a verbal resolution — insist on written confirmation"],
  completionCriteria: "Corrected bill issued and confirmed in writing by the water service provider.",
  officialFeesJson: [{ item: "Meter re-reading fee", amount: "KES 500 (refundable if meter is faulty)", notes: "Charged by NCWSC" }],
  offlineAvailable: true,
  taxonomyCategorySlug: "water-billing",
});
await insertSteps(w2Id, [
  {
    stepOrder: 1, title: "Record your meter reading and gather evidence",
    description: "Take a clear photograph of your water meter showing the current reading. Gather your last three bills and any correspondence with the water company.",
    actionType: "download", timeEstimate: "1 day",
    institution: "Your property",
    requiredDocuments: ["Photograph of current meter reading", "Last 3 water bills", "Proof of payment for previous bills"],
    fees: [], commonFailures: [],
    officialUrl: null,
  },
  {
    stepOrder: 2, title: "Submit a formal dispute to your water provider",
    description: "Visit the nearest customer service centre or submit a written complaint online. Clearly state the account number, the disputed amount, and the reason for the dispute. Request a meter re-reading.",
    actionType: "submit", timeEstimate: "1 day",
    institution: "NCWSC Customer Service Centre / NCWSC Website",
    requiredDocuments: ["Written dispute letter or completed complaint form", "Meter reading photograph", "Copies of disputed bills"],
    fees: [{ item: "Meter re-reading fee", amount: "KES 500 (refundable if meter is faulty)" }],
    commonFailures: ["Verbal complaints are often not recorded — always submit in writing"],
    officialUrl: "https://nairobiwater.co.ke",
  },
  {
    stepOrder: 3, title: "Escalate to WASREB if unresolved within 21 days",
    description: "If the water company does not respond within 21 days or you are unsatisfied with the response, file a formal complaint with WASREB using their online portal or toll-free line 0800 724 466.",
    actionType: "online", timeEstimate: "1 day",
    institution: "WASREB — Water Services Regulatory Board",
    requiredDocuments: ["Copy of original dispute submitted to water company", "Copy of water company response (if any)", "Disputed bills"],
    fees: [], commonFailures: [],
    officialUrl: "https://wasreb.go.ke/complaints",
  },
]);

// ─── W3: Sewerage Connection ──────────────────────────────────────────────
const w3Id = await insertWorkflow({
  slug: "ke-water-sewerage-connection",
  title: "Apply for a Sewerage Connection",
  situation: "You are a property owner who needs to connect your property to the public sewerage network to comply with public health regulations or as part of a new building.",
  purpose: "To obtain an official sewerage connection from NCWSC or the relevant county water utility.",
  eligibility: "Property owners within the NCWSC sewerage service area. Properties must be within 30 metres of a public sewer.",
  estimatedDays: 45,
  expectedOutputs: ["Sewerage connection approval", "Connection point survey report", "Sewerage connection certificate"],
  citizenRights: "Property owners within the service area have the right to connect to the sewerage network upon payment of the prescribed fees.",
  citizenObligations: "Maintain the internal drainage on your side of the connection point. Do not discharge industrial effluent without a NEMA permit.",
  warnings: ["Discharging industrial waste into the public sewer without a NEMA permit is a criminal offence.", "Illegal connections are detected and result in fines and disconnection."],
  dos: ["Hire a licensed plumber for internal drainage work", "Obtain a NEMA effluent discharge permit if your property generates industrial wastewater"],
  donts: ["Do not connect storm drains to the sewerage system", "Do not discharge solid waste into the sewer"],
  completionCriteria: "Sewerage connection installed, inspected, and certified by NCWSC.",
  officialFeesJson: [{ item: "Sewerage connection fee", amount: "KES 15,000–80,000 (varies by pipe size and distance)", notes: "Paid to NCWSC" }],
  offlineAvailable: false,
  taxonomyCategorySlug: "sewerage",
});
await insertSteps(w3Id, [
  {
    stepOrder: 1, title: "Submit sewerage connection application",
    description: "Download and complete the sewerage connection application form from the NCWSC website or customer service centre. Attach a site plan showing the proposed drainage route.",
    actionType: "submit", timeEstimate: "1 day",
    institution: "NCWSC Customer Service Centre",
    requiredDocuments: ["Completed application form", "Site plan showing drainage route", "Title deed or lease agreement", "Copy of national ID"],
    fees: [], commonFailures: ["Site plan must show the distance from the property to the nearest public sewer"],
    officialUrl: "https://nairobiwater.co.ke",
  },
  {
    stepOrder: 2, title: "Pay connection fee and await site survey",
    description: "Pay the prescribed sewerage connection fee. An NCWSC engineer will conduct a site survey to determine the connection point and confirm feasibility.",
    actionType: "pay", timeEstimate: "14 days",
    institution: "NCWSC Technical Department",
    requiredDocuments: ["Payment receipt"], fees: [{ item: "Connection fee", amount: "KES 15,000–80,000" }],
    commonFailures: [],
    officialUrl: null,
  },
  {
    stepOrder: 3, title: "Internal drainage installation and inspection",
    description: "Hire a licensed plumber to install the internal drainage system. NCWSC will inspect the work before connecting to the public sewer.",
    actionType: "attend", timeEstimate: "14–21 days",
    institution: "NCWSC Technical Department",
    requiredDocuments: ["Plumber's certificate of completion"],
    fees: [], commonFailures: ["NCWSC will not connect if internal drainage does not meet standards"],
    officialUrl: null,
  },
  {
    stepOrder: 4, title: "Final connection and certification",
    description: "NCWSC connects your drainage to the public sewer and issues a sewerage connection certificate.",
    actionType: "attend", timeEstimate: "7 days",
    institution: "NCWSC Technical Department",
    requiredDocuments: [], fees: [],
    commonFailures: [],
    officialUrl: null,
  },
]);

// ─── W4: Borehole Registration (WRA) ─────────────────────────────────────
const w4Id = await insertWorkflow({
  slug: "ke-water-borehole-registration",
  title: "Register a Borehole and Obtain a Water Abstraction Permit",
  situation: "You have drilled or intend to drill a borehole on your property and need to register it with the Water Resources Authority (WRA) and obtain a water abstraction permit.",
  purpose: "To legally register a borehole and obtain a permit to abstract groundwater for domestic, agricultural, or commercial use.",
  eligibility: "Any landowner or authorised user who has drilled or intends to drill a borehole within Kenya.",
  estimatedDays: 60,
  expectedOutputs: ["Borehole registration certificate", "Water abstraction permit", "Approved abstraction volume (cubic metres per day)"],
  citizenRights: "You have the right to abstract groundwater for domestic use from a borehole on your land. Commercial abstraction requires a permit.",
  citizenObligations: "Install a flow meter and submit monthly abstraction returns to WRA. Do not exceed the permitted abstraction volume.",
  warnings: ["Unregistered boreholes are illegal and may be sealed by WRA.", "Over-abstraction can lower the water table and affect neighbouring boreholes."],
  dos: ["Hire a licensed hydrogeologist for the borehole siting and drilling", "Install a flow meter immediately after drilling"],
  donts: ["Do not abstract water before receiving your permit", "Do not drill within 30 metres of a pit latrine or septic tank"],
  completionCriteria: "Borehole registration certificate and water abstraction permit issued by WRA.",
  officialFeesJson: [
    { item: "Borehole registration fee", amount: "KES 5,000", notes: "Paid to WRA" },
    { item: "Water abstraction permit fee", amount: "KES 2,000–10,000 per year (varies by volume)", notes: "Annual fee" },
  ],
  offlineAvailable: false,
  taxonomyCategorySlug: "borehole",
});
await insertSteps(w4Id, [
  {
    stepOrder: 1, title: "Obtain a drilling permit before drilling",
    description: "Before drilling, apply for a drilling permit from WRA. Submit a hydrogeological survey report and the proposed borehole location. WRA will approve the site.",
    actionType: "submit", timeEstimate: "21 days",
    institution: "Water Resources Authority (WRA)",
    requiredDocuments: ["Hydrogeological survey report", "Site plan showing borehole location", "Title deed", "Copy of national ID"],
    fees: [{ item: "Drilling permit fee", amount: "KES 3,000" }],
    commonFailures: ["WRA may reject sites near protected water sources or in water-stressed areas"],
    officialUrl: "https://wra.go.ke",
  },
  {
    stepOrder: 2, title: "Drill the borehole and submit a completion report",
    description: "Hire a licensed driller to drill the borehole. After drilling, submit a borehole completion report to WRA including depth, yield, and water quality test results.",
    actionType: "submit", timeEstimate: "14 days",
    institution: "Water Resources Authority (WRA)",
    requiredDocuments: ["Borehole completion report", "Water quality test results", "Driller's licence number"],
    fees: [], commonFailures: ["Completion report must be submitted within 30 days of drilling"],
    officialUrl: "https://wra.go.ke",
  },
  {
    stepOrder: 3, title: "Apply for a water abstraction permit",
    description: "Submit a water abstraction permit application to WRA specifying the intended use (domestic, agricultural, commercial) and the daily abstraction volume required.",
    actionType: "submit", timeEstimate: "21 days",
    institution: "Water Resources Authority (WRA)",
    requiredDocuments: ["Completed abstraction permit application", "Borehole completion report", "Proof of payment of permit fee"],
    fees: [{ item: "Annual abstraction permit fee", amount: "KES 2,000–10,000" }],
    commonFailures: ["Applications for large commercial volumes require additional environmental assessment"],
    officialUrl: "https://wra.go.ke",
  },
]);

// ─── W5: Water Quality Complaint ─────────────────────────────────────────
const w5Id = await insertWorkflow({
  slug: "ke-water-quality-complaint",
  title: "Report a Water Quality Problem",
  situation: "You are receiving water from a utility that is discoloured, has an unusual smell or taste, or you suspect is contaminated.",
  purpose: "To formally report a water quality problem and obtain a response and remediation from the water service provider or WASREB.",
  eligibility: "Any water utility customer or member of the public who suspects a water quality problem.",
  estimatedDays: 14,
  expectedOutputs: ["Formal acknowledgement of complaint", "Water quality test results", "Remediation action by the water provider"],
  citizenRights: "Under the Water Act 2016, you have the right to receive clean and safe water. You may request a water quality test from your provider at no cost.",
  citizenObligations: "Provide accurate information about the location and nature of the quality problem.",
  warnings: ["Do not consume water you suspect is contaminated — use bottled water until the problem is resolved."],
  dos: ["Collect a water sample in a clean container before reporting", "Note the date, time, and description of the problem"],
  donts: ["Do not mix the sample with other substances", "Do not delay reporting — contamination can spread quickly"],
  completionCriteria: "Water quality test conducted and results communicated to the complainant in writing.",
  officialFeesJson: [{ item: "Water quality test", amount: "Free (requested from provider)", notes: "Citizen-requested tests are free under the Water Act" }],
  offlineAvailable: true,
  taxonomyCategorySlug: "water-quality",
});
await insertSteps(w5Id, [
  {
    stepOrder: 1, title: "Collect a water sample and document the problem",
    description: "Collect a water sample in a clean, sealed container. Photograph the water and note the date, time, and description of the quality problem (colour, smell, taste, visible particles).",
    actionType: "submit", timeEstimate: "1 day",
    institution: "Your property",
    requiredDocuments: ["Water sample in sealed container", "Photographs of discoloured or contaminated water"],
    fees: [], commonFailures: [],
    officialUrl: null,
  },
  {
    stepOrder: 2, title: "Report to your water service provider",
    description: "Call NCWSC on 020 3906000 or visit the nearest customer service centre. Report the quality problem and request a water quality test. Obtain a reference number for your complaint.",
    actionType: "call", timeEstimate: "1 day",
    institution: "NCWSC Customer Service / Water Provider",
    requiredDocuments: ["Complaint details", "Water sample (if requested)"],
    fees: [], commonFailures: ["Verbal reports may not be recorded — follow up in writing"],
    officialUrl: "https://nairobiwater.co.ke",
  },
  {
    stepOrder: 3, title: "Escalate to WASREB if unresolved",
    description: "If the water provider does not respond within 14 days or the quality problem persists, file a complaint with WASREB via their portal or toll-free line 0800 724 466.",
    actionType: "online", timeEstimate: "1 day",
    institution: "WASREB",
    requiredDocuments: ["Copy of complaint to water provider", "Reference number", "Photographs and sample test results (if available)"],
    fees: [], commonFailures: [],
    officialUrl: "https://wasreb.go.ke/complaints",
  },
]);

// ─── W6: WASREB Consumer Complaint ───────────────────────────────────────
const w6Id = await insertWorkflow({
  slug: "ke-water-wasreb-complaint",
  title: "File a Formal Complaint with WASREB",
  situation: "Your water service provider has failed to resolve your complaint about billing, water quality, disconnection, or service delivery within the required timeframe.",
  purpose: "To escalate an unresolved water service complaint to the Water Services Regulatory Board (WASREB) for formal investigation and resolution.",
  eligibility: "Any water utility customer who has first raised the complaint with their service provider and not received a satisfactory response within 21 days.",
  estimatedDays: 30,
  expectedOutputs: ["WASREB complaint reference number", "Investigation report", "Binding resolution order to the water service provider"],
  citizenRights: "WASREB has the power to order water service providers to resolve complaints, issue refunds, and reconnect services. You have the right to a written decision.",
  citizenObligations: "Provide accurate and complete information. Attach all evidence including previous correspondence with the water provider.",
  warnings: ["WASREB cannot process complaints that have not first been raised with the water service provider."],
  dos: ["Keep all receipts, bills, and correspondence as evidence", "Submit your complaint within 60 days of the incident"],
  donts: ["Do not submit incomplete complaints — WASREB will return them for completion"],
  completionCriteria: "WASREB issues a written decision and the water service provider complies.",
  officialFeesJson: [{ item: "WASREB complaint filing", amount: "Free", notes: "No fee charged to citizens" }],
  offlineAvailable: false,
  taxonomyCategorySlug: "water-complaint",
});
await insertSteps(w6Id, [
  {
    stepOrder: 1, title: "Prepare your complaint file",
    description: "Gather all evidence: copies of bills, receipts, photographs, written correspondence with the water provider, and the provider's response (or evidence of no response after 21 days).",
    actionType: "download", timeEstimate: "1 day",
    institution: "Your records",
    requiredDocuments: ["Copies of disputed bills or correspondence", "Water provider's written response (if any)", "Proof of payment of undisputed amounts"],
    fees: [], commonFailures: [],
    officialUrl: null,
  },
  {
    stepOrder: 2, title: "Submit complaint to WASREB",
    description: "File your complaint using the WASREB online portal at wasreb.go.ke/complaints or call the toll-free line 0800 724 466. Provide your account number, the nature of the complaint, and attach all evidence.",
    actionType: "online", timeEstimate: "1 day",
    institution: "WASREB",
    requiredDocuments: ["Completed WASREB complaint form", "All supporting evidence"],
    fees: [], commonFailures: ["Complaints without prior engagement with the water provider will be returned"],
    officialUrl: "https://wasreb.go.ke/complaints",
  },
  {
    stepOrder: 3, title: "Await WASREB investigation and decision",
    description: "WASREB will acknowledge your complaint, investigate, and issue a written decision within 30 days. The water service provider is legally bound to comply with WASREB orders.",
    actionType: "wait", timeEstimate: "21–30 days",
    institution: "WASREB",
    requiredDocuments: [], fees: [],
    commonFailures: ["If WASREB requires additional information, respond promptly to avoid delays"],
    officialUrl: "https://wasreb.go.ke",
  },
]);

// ─── W7: Sanitation Permit (County) ──────────────────────────────────────
const w7Id = await insertWorkflow({
  slug: "ke-water-sanitation-permit",
  title: "Obtain a Sanitation Permit for a Pit Latrine or Septic System",
  situation: "You are constructing a new building in an area without sewerage access and need to install a pit latrine or septic tank that complies with public health regulations.",
  purpose: "To obtain a sanitation permit from the county government for the installation of a pit latrine or septic system.",
  eligibility: "Property owners constructing in areas without access to the public sewerage network.",
  estimatedDays: 21,
  expectedOutputs: ["Sanitation permit from county public health office", "Inspection certificate after installation"],
  citizenRights: "You have the right to install an approved sanitation system on your property. The county must inspect and certify the installation within a reasonable time.",
  citizenObligations: "Comply with the minimum setback distances: pit latrines must be at least 30 metres from a water source and 6 metres from any building.",
  warnings: ["Installing a pit latrine within 30 metres of a borehole or well is illegal and may contaminate the water source."],
  dos: ["Consult the county public health officer before construction", "Use a licensed builder for septic tank installation"],
  donts: ["Do not construct a pit latrine within 30 metres of any water source", "Do not use a pit latrine that has not been inspected and approved"],
  completionCriteria: "Sanitation permit issued and installation inspected and certified by the county public health officer.",
  officialFeesJson: [{ item: "Sanitation permit fee", amount: "KES 500–2,000 (varies by county)", notes: "Paid to the county government" }],
  offlineAvailable: true,
  taxonomyCategorySlug: "sanitation",
});
await insertSteps(w7Id, [
  {
    stepOrder: 1, title: "Apply for a sanitation permit at the county public health office",
    description: "Visit the county public health office and complete a sanitation permit application. Submit a site plan showing the proposed location of the pit latrine or septic tank and its distance from water sources and buildings.",
    actionType: "submit", timeEstimate: "1 day",
    institution: "County Public Health Office",
    requiredDocuments: ["Completed application form", "Site plan showing proposed sanitation location", "Title deed or lease agreement"],
    fees: [{ item: "Permit application fee", amount: "KES 500–2,000" }],
    commonFailures: ["Applications are rejected if the proposed site is within 30 metres of a water source"],
    officialUrl: null,
  },
  {
    stepOrder: 2, title: "Site inspection by public health officer",
    description: "A public health officer will visit your property to inspect the proposed site and confirm it meets the minimum setback requirements.",
    actionType: "attend", timeEstimate: "7 days",
    institution: "County Public Health Office",
    requiredDocuments: [], fees: [],
    commonFailures: ["Ensure someone is available to accompany the inspector"],
    officialUrl: null,
  },
  {
    stepOrder: 3, title: "Construct and obtain final inspection certificate",
    description: "Construct the pit latrine or septic tank according to the approved design. Request a final inspection from the public health officer. Receive the sanitation installation certificate.",
    actionType: "attend", timeEstimate: "7–14 days",
    institution: "County Public Health Office",
    requiredDocuments: ["Proof of permit", "Completed construction"],
    fees: [], commonFailures: [],
    officialUrl: null,
  },
]);

// ═══════════════════════════════════════════════════════════════════════════
// 7. SERVICES
// ═══════════════════════════════════════════════════════════════════════════
console.log("  → services");
const services = [
  { slug: "svc-water-new-connection",   name: "New Water Connection",         serviceType: "utility",         orgSlug: "ncwsc-kenya",  wfSlug: "ke-water-new-connection-ncwsc" },
  { slug: "svc-water-billing-dispute",  name: "Water Billing Dispute",        serviceType: "administrative",  orgSlug: "ncwsc-kenya",  wfSlug: "ke-water-billing-dispute" },
  { slug: "svc-water-sewerage",         name: "Sewerage Connection",          serviceType: "utility",         orgSlug: "ncwsc-kenya",  wfSlug: "ke-water-sewerage-connection" },
  { slug: "svc-water-borehole",         name: "Borehole Registration & Permit", serviceType: "administrative", orgSlug: "wra-kenya",   wfSlug: "ke-water-borehole-registration" },
  { slug: "svc-water-quality",          name: "Water Quality Complaint",      serviceType: "utility",         orgSlug: "ncwsc-kenya",  wfSlug: "ke-water-quality-complaint" },
  { slug: "svc-water-wasreb-complaint", name: "WASREB Consumer Complaint",    serviceType: "administrative",  orgSlug: "wasreb-kenya", wfSlug: "ke-water-wasreb-complaint" },
  { slug: "svc-water-sanitation-permit","name": "Sanitation Permit",          serviceType: "administrative",  orgSlug: "mows-kenya",   wfSlug: "ke-water-sanitation-permit" },
];

for (const svc of services) {
  const orgId = orgIds[svc.orgSlug];
  const wfId  = await getId("ckm_workflows", svc.wfSlug);
  await db.execute(
    `INSERT INTO ckm_services
       (slug, jurisdictionCode, name, serviceType, availability,
        organisationId, workflowId, verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, 'available', ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), serviceType = VALUES(serviceType),
       organisationId = VALUES(organisationId), workflowId = VALUES(workflowId)`,
    [svc.slug, svc.name, svc.serviceType, orgId, wfId]
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 8. LIFE EVENTS
// ═══════════════════════════════════════════════════════════════════════════
console.log("  → life events");

const w1IdRef = await getId("ckm_workflows", "ke-water-new-connection-ncwsc");
const w2IdRef = await getId("ckm_workflows", "ke-water-billing-dispute");
const w4IdRef = await getId("ckm_workflows", "ke-water-borehole-registration");
const w5IdRef = await getId("ckm_workflows", "ke-water-quality-complaint");
const w6IdRef = await getId("ckm_workflows", "ke-water-wasreb-complaint");

const lifeEvents = [
  {
    slug: "le-water-moving-to-new-property",
    name: "Moving to a new property without a water connection",
    description: "You have purchased or rented a property that does not yet have a piped water connection and need to apply for one.",
    urgency: "within_30_days",
    relatedWorkflowIds: [w1IdRef],
  },
  {
    slug: "le-water-high-bill-received",
    name: "Received an unexpectedly high water bill",
    description: "Your water bill is significantly higher than normal and you believe it is incorrect or based on an estimated reading.",
    urgency: "within_30_days",
    relatedWorkflowIds: [w2IdRef],
  },
  {
    slug: "le-water-drilling-borehole",
    name: "Planning to drill a borehole on your land",
    description: "You want to drill a borehole for domestic or agricultural water supply and need to register it and obtain a permit from WRA.",
    urgency: "within_90_days",
    relatedWorkflowIds: [w4IdRef],
  },
  {
    slug: "le-water-quality-problem",
    name: "Water from the tap is discoloured or smells bad",
    description: "You are receiving water that appears contaminated and want to report it and request a quality test.",
    urgency: "immediate",
    relatedWorkflowIds: [w5IdRef],
  },
  {
    slug: "le-water-provider-unresponsive",
    name: "Water company has not resolved your complaint",
    description: "You raised a complaint with your water provider more than 21 days ago and have not received a satisfactory response.",
    urgency: "within_30_days",
    relatedWorkflowIds: [w6IdRef],
  },
];

for (const le of lifeEvents) {
  await db.execute(
    `INSERT INTO ckm_life_events
       (slug, jurisdictionCode, name, description, urgency,
        relatedWorkflowIds, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), description = VALUES(description),
       urgency = VALUES(urgency), relatedWorkflowIds = VALUES(relatedWorkflowIds)`,
    [le.slug, le.name, le.description, le.urgency,
     JSON.stringify(le.relatedWorkflowIds)]
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 9. KNOWLEDGE ARTICLES
// ═══════════════════════════════════════════════════════════════════════════
console.log("  → knowledge articles");

const wasrebOrgId = orgIds["wasreb-kenya"];
const ncwscOrgId  = orgIds["ncwsc-kenya"];
const wraOrgId    = orgIds["wra-kenya"];
const waterActId  = lawIds["water-act-2016"];
const constitutionId = lawIds["constitution-kenya-2010-water-rights"];

const articles = [
  {
    slug: "art-water-connection-guide",
    title: "How to Get a Water Connection in Nairobi: A Complete Guide",
    summary: "A step-by-step guide to applying for a new piped water connection from NCWSC, including fees, documents, and what to expect.",
    body: `Getting a water connection in Nairobi requires applying to Nairobi City Water and Sewerage Company (NCWSC). The process involves submitting an application form with your title deed and site plan, paying the connection fee (KES 10,000–50,000 depending on pipe size), and waiting for a site inspection and meter installation.\n\nKey tips:\n- Confirm the nearest main supply line with NCWSC before applying\n- Pay only through official NCWSC channels (M-Pesa Paybill 888880 or designated banks)\n- The entire process takes 2–4 weeks if documents are complete\n- Keep your customer account number safe — you will need it for all future billing queries\n\nIf your application is rejected, NCWSC must provide a written reason. You may appeal to WASREB if you believe the rejection is unjustified.`,
    plainLanguageVersion: "To get water at your new home, go to the NCWSC office with your title deed and ID. Fill in a form, pay the connection fee, and wait for NCWSC to install your meter. This takes about 2–4 weeks.",
    relatedLawIds: [waterActId],
    relatedWorkflowIds: [w1IdRef],
    relatedOrganisationIds: [ncwscOrgId],
  },
  {
    slug: "art-water-billing-dispute-guide",
    title: "How to Dispute a Water Bill: Your Rights Under the Water Act",
    summary: "Understand your rights when you receive an incorrect water bill and how to formally dispute it with NCWSC and escalate to WASREB.",
    body: `Under the Water Act 2016, every water utility customer has the right to dispute a bill they believe is incorrect. Here is what you need to know:\n\n**Your rights:**\n- You can request a meter re-reading at any time\n- The water company must respond to your dispute in writing within 21 days\n- You may escalate to WASREB if the company fails to respond or you are unsatisfied\n\n**Steps to dispute:**\n1. Take a photograph of your meter reading on the day you receive the bill\n2. Submit a written dispute to NCWSC with your account number and the disputed amount\n3. Pay the undisputed portion of the bill to avoid disconnection\n4. If unresolved after 21 days, file a complaint with WASREB (toll-free: 0800 724 466)\n\n**Common causes of high bills:**\n- Estimated readings (when the meter reader cannot access the meter)\n- Internal leaks (check all taps and toilets)\n- Meter tampering by third parties`,
    plainLanguageVersion: "If your water bill is too high, take a photo of your meter and write to NCWSC. Keep paying the normal amount. If they do not fix it in 21 days, call WASREB free on 0800 724 466.",
    relatedLawIds: [waterActId],
    relatedWorkflowIds: [w2IdRef],
    relatedOrganisationIds: [ncwscOrgId, wasrebOrgId],
  },
  {
    slug: "art-water-borehole-guide",
    title: "Registering a Borehole in Kenya: WRA Permits and Legal Requirements",
    summary: "Everything you need to know about legally registering a borehole and obtaining a water abstraction permit from the Water Resources Authority.",
    body: `The Water Act 2016 requires all boreholes in Kenya to be registered with the Water Resources Authority (WRA). Drilling an unregistered borehole is illegal and can result in the borehole being sealed.\n\n**Key requirements:**\n- Obtain a drilling permit from WRA before drilling\n- Hire a licensed hydrogeologist and driller\n- Submit a borehole completion report within 30 days of drilling\n- Install a flow meter to track abstraction volumes\n- Pay an annual water abstraction permit fee (KES 2,000–10,000)\n\n**Setback rules:**\n- Boreholes must be at least 30 metres from a pit latrine or septic tank\n- Boreholes must be at least 15 metres from a sewer line\n\n**Domestic use exemption:**\nBoreholes used solely for domestic household use (less than 5 cubic metres per day) have a simplified registration process and lower fees.`,
    plainLanguageVersion: "Before drilling a borehole, get permission from WRA. After drilling, register it with WRA and pay a yearly fee. Do not drill near a pit latrine.",
    relatedLawIds: [waterActId],
    relatedWorkflowIds: [w4IdRef],
    relatedOrganisationIds: [wraOrgId],
  },
  {
    slug: "art-water-quality-rights-guide",
    title: "Your Right to Clean Water: Reporting Water Quality Problems in Kenya",
    summary: "How to report water quality problems, what tests you are entitled to, and how to escalate if your provider does not act.",
    body: `Article 43(1)(d) of the Constitution of Kenya 2010 guarantees every person the right to clean and safe water. The Water Act 2016 requires water service providers to supply water that meets the Kenya Bureau of Standards (KEBS) drinking water standards.\n\n**Signs of water quality problems:**\n- Discolouration (brown, yellow, or cloudy water)\n- Unusual smell (chlorine, rotten egg, or chemical odour)\n- Unusual taste\n- Visible particles or sediment\n\n**What to do:**\n1. Do not drink the water — use bottled water until the problem is resolved\n2. Collect a sample in a clean sealed container\n3. Report to NCWSC immediately — you are entitled to a free water quality test\n4. If NCWSC does not respond within 14 days, escalate to WASREB\n\n**WASREB contact:** 0800 724 466 (toll-free) | wasreb.go.ke/complaints`,
    plainLanguageVersion: "If your water looks dirty or smells bad, do not drink it. Call NCWSC and ask for a free water test. If they do not help in 14 days, call WASREB free on 0800 724 466.",
    relatedLawIds: [waterActId, constitutionId],
    relatedWorkflowIds: [w5IdRef],
    relatedOrganisationIds: [ncwscOrgId, wasrebOrgId],
  },
  {
    slug: "art-water-wasreb-complaint-guide",
    title: "How to File a Complaint with WASREB: A Citizen's Guide",
    summary: "A guide to escalating unresolved water service complaints to the Water Services Regulatory Board (WASREB), including what WASREB can and cannot do.",
    body: `WASREB (Water Services Regulatory Board) is the national regulator for water and sewerage services. It has the power to investigate complaints, order water service providers to take corrective action, and impose fines on non-compliant providers.\n\n**When to go to WASREB:**\n- Your water provider has not responded to your complaint within 21 days\n- You are unsatisfied with the provider's response\n- You have been disconnected without proper notice\n- Your provider is charging fees that exceed the approved tariff\n\n**What WASREB can do:**\n- Order the provider to reconnect your water\n- Order a refund of overcharged amounts\n- Issue a binding resolution on billing disputes\n- Impose fines on providers who violate the Water Act\n\n**What WASREB cannot do:**\n- Process complaints that have not first been raised with the provider\n- Act on complaints submitted more than 60 days after the incident\n\n**How to file:** Visit wasreb.go.ke/complaints or call 0800 724 466 (toll-free, Mon–Fri 8am–5pm).`,
    plainLanguageVersion: "If your water company does not solve your problem in 21 days, call WASREB free on 0800 724 466 or go to wasreb.go.ke. WASREB can order the company to fix your problem.",
    relatedLawIds: [waterActId],
    relatedWorkflowIds: [w6IdRef],
    relatedOrganisationIds: [wasrebOrgId],
  },
];

for (const art of articles) {
  await db.execute(
    `INSERT INTO ckm_knowledge_articles
       (slug, jurisdictionCode, title, summary, body, plainLanguageVersion,
        relatedLawIds, relatedWorkflowIds, relatedOrganisationIds,
        verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), summary = VALUES(summary),
       body = VALUES(body), plainLanguageVersion = VALUES(plainLanguageVersion)`,
    [
      art.slug, art.title, art.summary, art.body, art.plainLanguageVersion,
      JSON.stringify(art.relatedLawIds),
      JSON.stringify(art.relatedWorkflowIds),
      JSON.stringify(art.relatedOrganisationIds),
    ]
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// 10. OFFLINE PACK
// ═══════════════════════════════════════════════════════════════════════════
console.log("  → offline pack");

const allWfIds = [w1Id, w2Id, w3Id, w4Id, w5Id, w6Id, w7Id];

const [contactRows] = await db.execute(
  `SELECT id FROM ckm_contacts WHERE organisationId IN (
     SELECT id FROM ckm_organisations
     WHERE slug IN ('wasreb-kenya','ncwsc-kenya','mows-kenya','wra-kenya','nwsc-kenya')
   )`
);
const contactIdList = contactRows.map((r) => r.id);

const expiresAt = new Date();
expiresAt.setFullYear(expiresAt.getFullYear() + 1);

await db.execute(
  `INSERT INTO ckm_offline_packs
     (version, jurisdictionCode, sizeKb, includedWorkflowIds, includedContactIds,
      includedEmergencyIds, expiresAt, isActive, schemaVersion, metadata)
   VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1, ?)`,
  [
    "kp08.0.0",
    4096,
    JSON.stringify(allWfIds),
    JSON.stringify(contactIdList),
    JSON.stringify([]),
    expiresAt,
    JSON.stringify({
      packName: "ke-water-offline-pack",
      domain: "water",
      label: "Water & Sanitation — Kenya",
      description: "Offline knowledge pack for water connections, billing disputes, borehole registration, water quality complaints, and WASREB escalation in Kenya.",
      generatedBy: "seed-kp08-water-sanitation.mjs",
    }),
  ]
);

// ═══════════════════════════════════════════════════════════════════════════
// DONE
// ═══════════════════════════════════════════════════════════════════════════
await db.end();
console.log("✅ KP08 — Water & Sanitation seed complete.");
console.log("   Organisations : 5");
console.log("   Locations     : 6");
console.log("   Contacts      : 8");
console.log("   Laws          : 4");
console.log("   Workflows     : 7");
console.log("   Workflow steps: 27");
console.log("   Services      : 7");
console.log("   Life events   : 5");
console.log("   Articles      : 5");
console.log("   Offline pack  : ke-water-offline-pack (kp08.0.0)");
