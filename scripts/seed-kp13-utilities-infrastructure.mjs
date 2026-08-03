/**
 * seed-kp13-utilities-infrastructure.mjs
 * Knowledge Population 13 — Utilities & Infrastructure
 *
 * Canonical pattern: seed-kp12-public-finance-revenue.mjs
 * Schema authority:  drizzle/schema.ts (read before every session)
 *
 * Covers: KPLC electricity connection/billing, CA telecoms complaint,
 *         SIM registration, Boma Yangu affordable housing, KeNHA road
 *         complaint, NHC housing application.
 *
 * Zero architecture changes. Zero new tables. Zero new routers.
 */

import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const db = await mysql.createConnection({
  host:     process.env.DB_HOST     || "localhost",
  port:     Number(process.env.DB_PORT) || 3306,
  user:     process.env.DB_USER     || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME     || "haki_navigator",
  multipleStatements: true,
});

console.log("🔌 KP13 — Utilities & Infrastructure seed starting…");

// ─── helpers ─────────────────────────────────────────────────────────────────
async function upsertOrg(slug, fields) {
  await db.execute(
    `INSERT INTO ckm_organisations (slug, jurisdictionCode, name, acronym, orgType,
       description, website, verificationStatus, isActive, schemaVersion)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       name=VALUES(name), acronym=VALUES(acronym), orgType=VALUES(orgType),
       description=VALUES(description), website=VALUES(website)`,
    [slug, fields.name, fields.acronym ?? null, fields.orgType,
     fields.description ?? null, fields.website ?? null]
  );
  const [[row]] = await db.execute(
    `SELECT id FROM ckm_organisations WHERE slug = ?`, [slug]
  );
  return row.id;
}

async function upsertLocation(slug, orgId, fields) {
  await db.execute(
    `INSERT INTO ckm_locations (slug, jurisdictionCode, name, locationType,
       addressStreet, addressCity, addressCounty, organisationId,
       verificationStatus, isActive, schemaVersion)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       name=VALUES(name), locationType=VALUES(locationType),
       addressStreet=VALUES(addressStreet), addressCity=VALUES(addressCity),
       addressCounty=VALUES(addressCounty), organisationId=VALUES(organisationId)`,
    [slug, fields.name, fields.locationType, fields.street ?? null,
     fields.city, fields.county ?? null, orgId]
  );
}

async function insertContact(orgId, fields) {
  await db.execute(
    `INSERT INTO ckm_contacts (jurisdictionCode, contactType, value, label,
       isTollFree, isEmergency, organisationId, verificationStatus, isActive, schemaVersion)
     VALUES ('KE', ?, ?, ?, ?, 0, ?, 'unverified', 1, 1)`,
    [fields.contactType, fields.value, fields.label ?? null,
     fields.isTollFree ? 1 : 0, orgId]
  );
}

async function upsertLaw(slug, fields) {
  await db.execute(
    `INSERT INTO ckm_laws (slug, jurisdictionCode, title, citation, lawType,
       effectiveDate, status, summary, verificationStatus, isActive, schemaVersion)
     VALUES (?, 'KE', ?, ?, ?, ?, 'active', ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title=VALUES(title), citation=VALUES(citation), summary=VALUES(summary)`,
    [slug, fields.title, fields.citation, fields.lawType,
     fields.effectiveDate ?? null, fields.summary]
  );
}

async function upsertWorkflow(slug, fields) {
  await db.execute(
    `INSERT INTO ckm_workflows (slug, jurisdictionCode, title, situation, purpose,
       eligibility, estimatedDays, citizenRights, citizenObligations,
       completionCriteria, taxonomyCategorySlug, domainTag,
       offlineAvailable, trackingSupported, notificationSupported,
       verificationStatus, isActive, schemaVersion)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title=VALUES(title), situation=VALUES(situation), purpose=VALUES(purpose),
       eligibility=VALUES(eligibility), estimatedDays=VALUES(estimatedDays),
       citizenRights=VALUES(citizenRights), citizenObligations=VALUES(citizenObligations),
       completionCriteria=VALUES(completionCriteria),
       taxonomyCategorySlug=VALUES(taxonomyCategorySlug), domainTag=VALUES(domainTag)`,
    [slug, fields.title, fields.situation, fields.purpose,
     fields.eligibility ?? null, fields.estimatedDays ?? null,
     fields.citizenRights ?? null, fields.citizenObligations ?? null,
     fields.completionCriteria ?? null,
     fields.taxonomyCategorySlug ?? "utilities", fields.domainTag ?? "utilities",
     fields.offlineAvailable ? 1 : 0]
  );
  const [[row]] = await db.execute(
    `SELECT id FROM ckm_workflows WHERE slug = ?`, [slug]
  );
  return row.id;
}

async function insertStep(workflowId, step) {
  await db.execute(
    `INSERT IGNORE INTO ckm_workflow_steps
       (workflowId, title, description, stepOrder, isMandatory, actionType,
        timeEstimate, institution, requiredDocumentsJson, feesJson, officialUrl)
     VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`,
    [workflowId, step.title, step.description, step.stepOrder,
     step.actionType, step.timeEstimate ?? null, step.institution ?? null,
     JSON.stringify(step.docs ?? []), JSON.stringify(step.fees ?? []),
     step.url ?? null]
  );
}

async function upsertService(slug, orgId, workflowId, fields) {
  await db.execute(
    `INSERT INTO ckm_services (slug, jurisdictionCode, name, description,
       serviceType, availability, organisationId, workflowId,
       verificationStatus, isActive, schemaVersion)
     VALUES (?, 'KE', ?, ?, ?, 'available', ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       name=VALUES(name), serviceType=VALUES(serviceType),
       organisationId=VALUES(organisationId), workflowId=VALUES(workflowId)`,
    [slug, fields.name, fields.description ?? null,
     fields.serviceType ?? "utility", orgId, workflowId]
  );
}

async function upsertLifeEvent(slug, fields, workflowIds) {
  await db.execute(
    `INSERT INTO ckm_life_events (slug, jurisdictionCode, name, description,
       urgency, relatedWorkflowIds, isActive, schemaVersion)
     VALUES (?, 'KE', ?, ?, ?, ?, 1, 1)
     ON DUPLICATE KEY UPDATE
       name=VALUES(name), description=VALUES(description),
       urgency=VALUES(urgency), relatedWorkflowIds=VALUES(relatedWorkflowIds)`,
    [slug, fields.name, fields.description ?? null,
     fields.urgency, JSON.stringify(workflowIds)]
  );
}

async function upsertArticle(slug, fields, lawIds, workflowIds, orgIds) {
  await db.execute(
    `INSERT INTO ckm_knowledge_articles (slug, jurisdictionCode, title, summary,
       body, plainLanguageVersion, relatedLawIds, relatedWorkflowIds,
       relatedOrganisationIds, verificationStatus, isActive, schemaVersion)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title=VALUES(title), summary=VALUES(summary), body=VALUES(body),
       relatedLawIds=VALUES(relatedLawIds), relatedWorkflowIds=VALUES(relatedWorkflowIds),
       relatedOrganisationIds=VALUES(relatedOrganisationIds)`,
    [slug, fields.title, fields.summary, fields.body,
     fields.plain ?? null,
     JSON.stringify(lawIds), JSON.stringify(workflowIds), JSON.stringify(orgIds)]
  );
}

// ─── 1. ORGANISATIONS ────────────────────────────────────────────────────────
console.log("  → Organisations…");

const orgIds = {};

orgIds["kplc"] = await upsertOrg("kplc-kenya", {
  name: "Kenya Power & Lighting Company",
  acronym: "KPLC",
  orgType: "utility",
  description: "State-owned electricity distributor responsible for transmission, distribution, and retail supply of electricity in Kenya.",
  website: "https://www.kplc.co.ke",
});

orgIds["kenha"] = await upsertOrg("kenha-kenya", {
  name: "Kenya National Highways Authority",
  acronym: "KeNHA",
  orgType: "government",
  description: "Government agency responsible for the management, development, rehabilitation, and maintenance of national roads in Kenya.",
  website: "https://www.kenha.co.ke",
});

orgIds["ca"] = await upsertOrg("ca-kenya", {
  name: "Communications Authority of Kenya",
  acronym: "CA",
  orgType: "government",
  description: "Regulatory authority for the communications sector in Kenya, covering telecommunications, broadcasting, and postal services.",
  website: "https://www.ca.go.ke",
});

orgIds["nhc"] = await upsertOrg("nhc-kenya", {
  name: "National Housing Corporation",
  acronym: "NHC",
  orgType: "government",
  description: "State corporation responsible for provision of affordable housing in Kenya, including the Boma Yangu affordable housing programme.",
  website: "https://www.nhc.go.ke",
});

orgIds["kpc"] = await upsertOrg("kpc-kenya", {
  name: "Kenya Pipeline Company",
  acronym: "KPC",
  orgType: "utility",
  description: "State corporation responsible for transportation and storage of petroleum products in Kenya.",
  website: "https://www.kpc.co.ke",
});

orgIds["posta"] = await upsertOrg("posta-kenya", {
  name: "Posta Kenya",
  acronym: "Posta",
  orgType: "utility",
  description: "National postal service provider offering mail, parcel, courier, financial, and agency services across Kenya.",
  website: "https://www.posta.co.ke",
});

// ─── 2. LOCATIONS ────────────────────────────────────────────────────────────
console.log("  → Locations…");

await upsertLocation("kplc-hq-nairobi", orgIds["kplc"], {
  name: "KPLC Head Office — Stima Plaza",
  locationType: "utility",
  street: "Kolobot Road, Parklands",
  city: "Nairobi",
  county: "Nairobi",
});

await upsertLocation("kenha-hq-nairobi", orgIds["kenha"], {
  name: "KeNHA Head Office — Blue Shield Towers",
  locationType: "office",
  street: "Hospital Road, Upper Hill",
  city: "Nairobi",
  county: "Nairobi",
});

await upsertLocation("ca-hq-nairobi", orgIds["ca"], {
  name: "Communications Authority Head Office",
  locationType: "office",
  street: "Waiyaki Way, Westlands",
  city: "Nairobi",
  county: "Nairobi",
});

await upsertLocation("nhc-hq-nairobi", orgIds["nhc"], {
  name: "National Housing Corporation Head Office",
  locationType: "office",
  street: "Aga Khan Walk, Nairobi CBD",
  city: "Nairobi",
  county: "Nairobi",
});

await upsertLocation("kplc-mombasa", orgIds["kplc"], {
  name: "KPLC Mombasa Regional Office",
  locationType: "utility",
  street: "Nkrumah Road",
  city: "Mombasa",
  county: "Mombasa",
});

await upsertLocation("huduma-centre-nairobi-utilities", orgIds["nhc"], {
  name: "Huduma Centre Nairobi — Utilities Services",
  locationType: "huduma_centre",
  street: "Teleposta Towers, Kenyatta Avenue",
  city: "Nairobi",
  county: "Nairobi",
});

// ─── 3. CONTACTS ─────────────────────────────────────────────────────────────
console.log("  → Contacts…");

await insertContact(orgIds["kplc"], {
  contactType: "phone",
  value: "0703 070 707",
  label: "KPLC Customer Care",
  isTollFree: false,
});

await insertContact(orgIds["kplc"], {
  contactType: "website",
  value: "https://selfservice.kplc.co.ke",
  label: "KPLC Self-Service Portal",
  isTollFree: false,
});

await insertContact(orgIds["kplc"], {
  contactType: "email",
  value: "customercare@kplc.co.ke",
  label: "KPLC Customer Care Email",
  isTollFree: false,
});

await insertContact(orgIds["ca"], {
  contactType: "phone",
  value: "0800 212 535",
  label: "CA Consumer Helpline (Toll-Free)",
  isTollFree: true,
});

await insertContact(orgIds["ca"], {
  contactType: "website",
  value: "https://www.ca.go.ke/consumers/complaints",
  label: "CA Online Complaint Portal",
  isTollFree: false,
});

await insertContact(orgIds["nhc"], {
  contactType: "phone",
  value: "020 2722305",
  label: "NHC Main Line",
  isTollFree: false,
});

await insertContact(orgIds["nhc"], {
  contactType: "website",
  value: "https://bomayangu.go.ke",
  label: "Boma Yangu Affordable Housing Portal",
  isTollFree: false,
});

await insertContact(orgIds["kenha"], {
  contactType: "phone",
  value: "020 8013000",
  label: "KeNHA Main Line",
  isTollFree: false,
});

// ─── 4. LAWS ─────────────────────────────────────────────────────────────────
console.log("  → Laws…");

const lawIds = {};

await upsertLaw("energy-act-2019", {
  title: "Energy Act 2019",
  citation: "No. 1 of 2019",
  lawType: "act",
  effectiveDate: "2019-03-15",
  summary: "Consolidates the law relating to energy, establishes the Energy and Petroleum Regulatory Authority (EPRA), and provides for consumer rights in electricity supply, connection standards, and billing dispute resolution.",
});
const [[energyLaw]] = await db.execute(`SELECT id FROM ckm_laws WHERE slug = 'energy-act-2019'`);
lawIds["energy"] = energyLaw.id;

await upsertLaw("kica-1998", {
  title: "Kenya Information and Communications Act 1998",
  citation: "Cap. 411A",
  lawType: "act",
  effectiveDate: "1998-01-01",
  summary: "Establishes the Communications Authority of Kenya, regulates telecommunications and broadcasting services, and provides for consumer protection including SIM registration, number portability, and complaint resolution.",
});
const [[kicaLaw]] = await db.execute(`SELECT id FROM ckm_laws WHERE slug = 'kica-1998'`);
lawIds["kica"] = kicaLaw.id;

await upsertLaw("housing-act-cap-117", {
  title: "Housing Act",
  citation: "Cap. 117",
  lawType: "act",
  effectiveDate: "1953-01-01",
  summary: "Provides for the establishment of the National Housing Corporation and the development of affordable housing schemes for Kenyan citizens, including low-cost and social housing programmes.",
});
const [[housingLaw]] = await db.execute(`SELECT id FROM ckm_laws WHERE slug = 'housing-act-cap-117'`);
lawIds["housing"] = housingLaw.id;

await upsertLaw("kenya-roads-act-2007", {
  title: "Kenya Roads Act 2007",
  citation: "No. 2 of 2007",
  lawType: "act",
  effectiveDate: "2007-01-01",
  summary: "Establishes KeNHA, Kenya Urban Roads Authority (KURA), and Kenya Rural Roads Authority (KeRRA), and provides for the management, development, and maintenance of the national road network and citizen complaint mechanisms.",
});
const [[roadsLaw]] = await db.execute(`SELECT id FROM ckm_laws WHERE slug = 'kenya-roads-act-2007'`);
lawIds["roads"] = roadsLaw.id;

// ─── 5. WORKFLOWS ────────────────────────────────────────────────────────────
console.log("  → Workflows…");

const wfIds = {};

// WF1: KPLC New Electricity Connection
wfIds["kplc-connection"] = await upsertWorkflow("kplc-new-connection", {
  title: "Apply for a New KPLC Electricity Connection",
  situation: "You are moving to a new premises, building a house, or starting a business and need to connect to the national electricity grid.",
  purpose: "Obtain a new electricity meter and connection from Kenya Power to legally access electricity supply.",
  eligibility: "Any property owner or tenant with written consent from the property owner. The property must be within KPLC's service area.",
  estimatedDays: 30,
  citizenRights: "You have the right to a connection within 30 days of application approval. You are entitled to a written quotation before payment. You may appeal any rejected application.",
  citizenObligations: "You must provide accurate property details. You must pay the quoted connection fees before work commences. You must ensure safe access to your premises for KPLC technicians.",
  completionCriteria: "Electricity meter installed, connection energised, and first bill issued.",
  taxonomyCategorySlug: "utilities.electricity",
  domainTag: "utilities",
  offlineAvailable: true,
});

await insertStep(wfIds["kplc-connection"], {
  title: "Register on KPLC Self-Service Portal",
  description: "Create an account on the KPLC Self-Service Portal (selfservice.kplc.co.ke) or visit a KPLC service centre. Submit your application for a new connection, providing property details, GPS coordinates, and contact information.",
  stepOrder: 1,
  actionType: "online",
  timeEstimate: "1 day",
  institution: "Kenya Power & Lighting Company (KPLC)",
  docs: ["National ID or passport", "Title deed or lease agreement", "Property location sketch/GPS coordinates"],
  fees: [{ item: "Application fee", amount: "Free" }],
  url: "https://selfservice.kplc.co.ke",
});

await insertStep(wfIds["kplc-connection"], {
  title: "Receive and Pay Connection Quotation",
  description: "KPLC will survey your property and issue a written quotation for the connection cost (materials, labour, and meter). Pay the quoted amount via M-Pesa Paybill 888880 or at any KPLC service centre.",
  stepOrder: 2,
  actionType: "pay",
  timeEstimate: "7–14 days",
  institution: "Kenya Power & Lighting Company (KPLC)",
  docs: ["Quotation reference number"],
  fees: [{ item: "Connection fee (varies by distance)", amount: "KES 35,000–200,000+" }, { item: "Meter deposit", amount: "KES 1,500" }],
  url: "https://selfservice.kplc.co.ke",
});

await insertStep(wfIds["kplc-connection"], {
  title: "Await Installation",
  description: "KPLC technicians will install the service line, meter box, and electricity meter. Ensure someone is present at the property to grant access. The installation should be completed within 30 days of payment.",
  stepOrder: 3,
  actionType: "wait",
  timeEstimate: "7–30 days",
  institution: "Kenya Power & Lighting Company (KPLC)",
  docs: [],
  fees: [],
  url: null,
});

await insertStep(wfIds["kplc-connection"], {
  title: "Receive Meter and Activate Account",
  description: "Once the meter is installed, your account is activated. Purchase tokens via M-Pesa, the KPLC app, or any agent. Verify your meter number and account number on your first token purchase receipt.",
  stepOrder: 4,
  actionType: "online",
  timeEstimate: "1 day",
  institution: "Kenya Power & Lighting Company (KPLC)",
  docs: ["Meter number", "Account number"],
  fees: [{ item: "Initial token purchase", amount: "Minimum KES 100" }],
  url: "https://selfservice.kplc.co.ke",
});

// WF2: KPLC Billing Dispute
wfIds["kplc-billing"] = await upsertWorkflow("kplc-billing-dispute", {
  title: "Dispute a KPLC Electricity Bill",
  situation: "You have received an electricity bill that appears incorrect, unusually high, or does not reflect your actual consumption.",
  purpose: "Formally dispute an incorrect KPLC electricity bill and obtain a corrected bill or refund.",
  eligibility: "Any KPLC customer with an active account who believes their bill is incorrect.",
  estimatedDays: 21,
  citizenRights: "You have the right to a bill based on actual meter readings. You may request a meter test. You are entitled to a written response to your dispute within 21 days. You may escalate to EPRA if KPLC does not resolve your complaint.",
  citizenObligations: "You must continue paying the undisputed portion of your bill during the dispute process to avoid disconnection.",
  completionCriteria: "Corrected bill issued or refund/credit applied to account.",
  taxonomyCategorySlug: "utilities.electricity",
  domainTag: "utilities",
  offlineAvailable: false,
});

await insertStep(wfIds["kplc-billing"], {
  title: "Document the Dispute",
  description: "Note your meter reading, compare it with the billed amount, and photograph your meter. Gather previous bills to establish your consumption pattern. Identify the specific discrepancy.",
  stepOrder: 1,
  actionType: "download",
  timeEstimate: "1 day",
  institution: "Self",
  docs: ["Recent electricity bills (3 months)", "Photograph of current meter reading"],
  fees: [],
  url: null,
});

await insertStep(wfIds["kplc-billing"], {
  title: "Submit Formal Complaint to KPLC",
  description: "Contact KPLC Customer Care on 0703 070 707, email customercare@kplc.co.ke, or visit a KPLC service centre. Submit your dispute in writing with your account number, meter number, and the specific amount in dispute. Request a complaint reference number.",
  stepOrder: 2,
  actionType: "call",
  timeEstimate: "1 day",
  institution: "Kenya Power & Lighting Company (KPLC)",
  docs: ["Account number", "Meter number", "Disputed bill", "Meter reading photograph"],
  fees: [{ item: "Meter test (if requested)", amount: "KES 2,000 (refundable if meter is faulty)" }],
  url: "https://selfservice.kplc.co.ke",
});

await insertStep(wfIds["kplc-billing"], {
  title: "Escalate to EPRA if Unresolved",
  description: "If KPLC does not resolve your complaint within 21 days, escalate to the Energy and Petroleum Regulatory Authority (EPRA) via their online complaint portal or call 020 2847000. EPRA will investigate and issue a binding determination.",
  stepOrder: 3,
  actionType: "online",
  timeEstimate: "30–60 days",
  institution: "Energy and Petroleum Regulatory Authority (EPRA)",
  docs: ["KPLC complaint reference number", "KPLC's written response (or evidence of no response)", "All supporting billing documents"],
  fees: [],
  url: "https://www.epra.go.ke",
});

// WF3: CA Telecoms Consumer Complaint
wfIds["ca-complaint"] = await upsertWorkflow("ca-telecoms-complaint", {
  title: "File a Telecoms Consumer Complaint with the CA",
  situation: "Your mobile network operator, internet service provider, or other licensed communications service provider has failed to resolve your complaint about service quality, billing, or consumer rights.",
  purpose: "Obtain a binding resolution from the Communications Authority of Kenya for an unresolved telecoms or internet service complaint.",
  eligibility: "Any consumer of a licensed communications service in Kenya whose complaint has not been resolved by the service provider within 30 days.",
  estimatedDays: 45,
  citizenRights: "You have the right to quality service as per your service agreement. You are entitled to a response from your service provider within 30 days. You may escalate to the CA if your provider fails to resolve the complaint.",
  citizenObligations: "You must first attempt to resolve the complaint directly with your service provider before escalating to the CA.",
  completionCriteria: "CA issues a determination and the service provider implements the resolution.",
  taxonomyCategorySlug: "utilities.telecoms",
  domainTag: "utilities",
  offlineAvailable: false,
});

await insertStep(wfIds["ca-complaint"], {
  title: "Complain Directly to Your Service Provider",
  description: "Contact your mobile network or internet service provider's customer care. Submit your complaint in writing (email or written letter) and request a reference number. The provider has 30 days to resolve your complaint.",
  stepOrder: 1,
  actionType: "call",
  timeEstimate: "1–30 days",
  institution: "Your mobile/internet service provider",
  docs: ["Account details", "Description of complaint", "Evidence (screenshots, bills, call logs)"],
  fees: [],
  url: null,
});

await insertStep(wfIds["ca-complaint"], {
  title: "File Complaint with the CA",
  description: "If your provider does not resolve the complaint within 30 days, file a complaint with the Communications Authority via the online portal, call the toll-free line 0800 212 535, or visit the CA offices in Westlands, Nairobi.",
  stepOrder: 2,
  actionType: "online",
  timeEstimate: "1 day",
  institution: "Communications Authority of Kenya (CA)",
  docs: ["Provider complaint reference number", "Provider's response (or evidence of no response)", "All supporting evidence"],
  fees: [],
  url: "https://www.ca.go.ke/consumers/complaints",
});

await insertStep(wfIds["ca-complaint"], {
  title: "Attend CA Mediation (if required)",
  description: "The CA may invite you and your service provider to a mediation session. Attend the session with all your supporting documents. The CA will issue a written determination binding on the service provider.",
  stepOrder: 3,
  actionType: "attend",
  timeEstimate: "14–45 days",
  institution: "Communications Authority of Kenya (CA)",
  docs: ["CA complaint reference number", "All supporting documents"],
  fees: [],
  url: "https://www.ca.go.ke",
});

await insertStep(wfIds["ca-complaint"], {
  title: "Receive CA Determination",
  description: "The CA will issue a written determination. If the determination is in your favour, the service provider must comply within the specified period. If you are dissatisfied with the CA's determination, you may appeal to the Communications and Multimedia Appeals Tribunal.",
  stepOrder: 4,
  actionType: "wait",
  timeEstimate: "14–30 days",
  institution: "Communications Authority of Kenya (CA)",
  docs: [],
  fees: [],
  url: "https://www.ca.go.ke",
});

// WF4: SIM Card Registration
wfIds["sim-registration"] = await upsertWorkflow("sim-card-registration", {
  title: "Register a SIM Card",
  situation: "You have purchased a new SIM card or your existing SIM card is unregistered and you need to register it to continue using mobile services.",
  purpose: "Comply with the Kenya Information and Communications (Registration of SIM Cards) Regulations by registering your SIM card with your national ID.",
  eligibility: "Any Kenyan citizen or resident with a valid national ID, passport, or alien ID.",
  estimatedDays: 1,
  citizenRights: "You are entitled to register up to 5 SIM cards per ID. You have the right to data privacy — your registration details are protected under the Data Protection Act 2019.",
  citizenObligations: "You must register your SIM card within 90 days of purchase. Unregistered SIM cards will be deactivated.",
  completionCriteria: "SIM card activated and registered in your name.",
  taxonomyCategorySlug: "utilities.telecoms",
  domainTag: "utilities",
  offlineAvailable: true,
});

await insertStep(wfIds["sim-registration"], {
  title: "Visit a Mobile Network Agent or Service Centre",
  description: "Visit any authorised agent or service centre of your mobile network operator (Safaricom, Airtel, Telkom) with your original national ID, passport, or alien ID. The agent will capture your biometric data and ID details.",
  stepOrder: 1,
  actionType: "attend",
  timeEstimate: "30 minutes",
  institution: "Mobile network operator agent",
  docs: ["Original national ID, passport, or alien ID"],
  fees: [{ item: "SIM card (if new)", amount: "KES 50–100" }],
  url: null,
});

await insertStep(wfIds["sim-registration"], {
  title: "Confirm Registration",
  description: "You will receive an SMS confirmation once your SIM card is registered. Verify by dialling *100# (Safaricom) or the equivalent USSD code for your network to confirm your registration status.",
  stepOrder: 2,
  actionType: "call",
  timeEstimate: "1 day",
  institution: "Mobile network operator",
  docs: [],
  fees: [],
  url: null,
});

await insertStep(wfIds["sim-registration"], {
  title: "Report Issues to the CA",
  description: "If you experience problems with SIM registration — including refusal to register, identity theft, or duplicate registration — report to the Communications Authority on 0800 212 535 or via the CA complaint portal.",
  stepOrder: 3,
  actionType: "online",
  timeEstimate: "1 day",
  institution: "Communications Authority of Kenya (CA)",
  docs: ["National ID", "SIM card number"],
  fees: [],
  url: "https://www.ca.go.ke/consumers/complaints",
});

// WF5: Boma Yangu Affordable Housing Registration
wfIds["boma-yangu"] = await upsertWorkflow("boma-yangu-registration", {
  title: "Register for Boma Yangu Affordable Housing",
  situation: "You are a Kenyan citizen who does not own a home and wishes to apply for an affordable housing unit under the government's Boma Yangu programme.",
  purpose: "Register on the Boma Yangu platform to be considered for allocation of an affordable housing unit in one of the government's housing projects.",
  eligibility: "Kenyan citizens aged 18 and above who do not own a home, have a KRA PIN, and are contributing to the Housing Levy.",
  estimatedDays: 90,
  citizenRights: "You have the right to a transparent allocation process. You are entitled to a written explanation if your application is rejected. You may appeal an allocation decision.",
  citizenObligations: "You must provide accurate information. You must be contributing to the Housing Levy (1.5% of gross salary). You must not already own a home.",
  completionCriteria: "Registration confirmed and application submitted for unit allocation.",
  taxonomyCategorySlug: "utilities.housing",
  domainTag: "utilities",
  offlineAvailable: false,
});

await insertStep(wfIds["boma-yangu"], {
  title: "Create a Boma Yangu Account",
  description: "Visit bomayangu.go.ke and create an account using your national ID number, KRA PIN, and email address. Verify your account via the confirmation email sent to your registered email.",
  stepOrder: 1,
  actionType: "online",
  timeEstimate: "1 day",
  institution: "National Housing Corporation (NHC) — Boma Yangu",
  docs: ["National ID number", "KRA PIN", "Active email address"],
  fees: [],
  url: "https://bomayangu.go.ke",
});

await insertStep(wfIds["boma-yangu"], {
  title: "Complete Your Profile and Upload Documents",
  description: "Log in to your Boma Yangu account and complete your profile, including employment details, income information, and household composition. Upload scanned copies of your national ID, KRA PIN certificate, and proof of Housing Levy contributions.",
  stepOrder: 2,
  actionType: "upload",
  timeEstimate: "1–2 days",
  institution: "National Housing Corporation (NHC) — Boma Yangu",
  docs: ["National ID (scanned)", "KRA PIN certificate", "NSSF statement showing Housing Levy deductions", "Payslip or proof of income"],
  fees: [],
  url: "https://bomayangu.go.ke",
});

await insertStep(wfIds["boma-yangu"], {
  title: "Select Preferred Housing Project and Unit Type",
  description: "Browse available housing projects on the Boma Yangu platform and select your preferred location, unit type (studio, 1-bedroom, 2-bedroom, or 3-bedroom), and price range. Submit your application.",
  stepOrder: 3,
  actionType: "submit",
  timeEstimate: "1 day",
  institution: "National Housing Corporation (NHC) — Boma Yangu",
  docs: [],
  fees: [{ item: "Application fee", amount: "Free" }],
  url: "https://bomayangu.go.ke",
});

await insertStep(wfIds["boma-yangu"], {
  title: "Await Allocation Notification",
  description: "The NHC will conduct a transparent ballot for unit allocation. You will be notified by SMS and email if you are selected. Successful applicants will be required to sign a sale agreement and pay a deposit within the specified period.",
  stepOrder: 4,
  actionType: "wait",
  timeEstimate: "30–90 days",
  institution: "National Housing Corporation (NHC)",
  docs: [],
  fees: [{ item: "Deposit (if allocated)", amount: "10% of unit price" }],
  url: "https://bomayangu.go.ke",
});

// WF6: KeNHA Road Defect Complaint
wfIds["kenha-complaint"] = await upsertWorkflow("kenha-road-complaint", {
  title: "Report a Road Defect or Hazard to KeNHA",
  situation: "You have identified a dangerous pothole, damaged road sign, collapsed bridge, or other road defect on a national road that poses a risk to road users.",
  purpose: "Formally report a road defect on a national road to KeNHA for prompt repair and to protect road users from accidents.",
  eligibility: "Any road user or member of the public.",
  estimatedDays: 30,
  citizenRights: "You have the right to safe roads. KeNHA is legally obligated to maintain national roads in a safe condition. You may request feedback on the status of your complaint.",
  citizenObligations: "You must provide accurate location information (road name, kilometre post, GPS coordinates if possible) to enable KeNHA to locate and repair the defect.",
  completionCriteria: "KeNHA acknowledges the complaint and the defect is repaired or temporary safety measures are put in place.",
  taxonomyCategorySlug: "utilities.roads",
  domainTag: "utilities",
  offlineAvailable: false,
});

await insertStep(wfIds["kenha-complaint"], {
  title: "Document the Road Defect",
  description: "Photograph or video the road defect. Note the exact location (road name, nearest town, kilometre post, or GPS coordinates). Note the nature of the defect (pothole, missing sign, collapsed section) and any accidents or near-misses it has caused.",
  stepOrder: 1,
  actionType: "download",
  timeEstimate: "30 minutes",
  institution: "Self",
  docs: ["Photographs or video of the defect", "GPS coordinates or location description"],
  fees: [],
  url: null,
});

await insertStep(wfIds["kenha-complaint"], {
  title: "Report to KeNHA",
  description: "Call KeNHA on 020 8013000, email info@kenha.co.ke, or submit via the KeNHA website. Provide the road name, location, nature of defect, and your contact details. Request a complaint reference number.",
  stepOrder: 2,
  actionType: "call",
  timeEstimate: "1 day",
  institution: "Kenya National Highways Authority (KeNHA)",
  docs: ["Location details", "Photographs/video"],
  fees: [],
  url: "https://www.kenha.co.ke",
});

await insertStep(wfIds["kenha-complaint"], {
  title: "Follow Up and Escalate if Needed",
  description: "If KeNHA does not respond within 14 days or the defect is not repaired within 30 days, escalate to the Ministry of Roads and Transport. For urgent safety hazards, also report to the Kenya Police and the National Transport and Safety Authority (NTSA).",
  stepOrder: 3,
  actionType: "call",
  timeEstimate: "14–30 days",
  institution: "Ministry of Roads and Transport / NTSA",
  docs: ["KeNHA complaint reference number"],
  fees: [],
  url: "https://www.transport.go.ke",
});

// WF7: NHC Housing Application
wfIds["nhc-housing"] = await upsertWorkflow("nhc-housing-application", {
  title: "Apply for NHC Rental or Purchase Housing",
  situation: "You are seeking affordable rental or purchase housing from the National Housing Corporation outside of the Boma Yangu programme.",
  purpose: "Apply for an NHC housing unit (rental or purchase) through the NHC's direct application process.",
  eligibility: "Kenyan citizens aged 18 and above with a regular income. Priority is given to low- and middle-income earners.",
  estimatedDays: 60,
  citizenRights: "You have the right to a transparent application process. You are entitled to a written explanation if your application is unsuccessful.",
  citizenObligations: "You must provide accurate income and household information. You must not already own a home in the same area.",
  completionCriteria: "Application approved and tenancy or sale agreement signed.",
  taxonomyCategorySlug: "utilities.housing",
  domainTag: "utilities",
  offlineAvailable: false,
});

await insertStep(wfIds["nhc-housing"], {
  title: "Obtain and Complete Application Form",
  description: "Visit the NHC Head Office on Aga Khan Walk, Nairobi, or download the application form from nhc.go.ke. Complete the form with your personal details, income information, and preferred housing location.",
  stepOrder: 1,
  actionType: "download",
  timeEstimate: "1 day",
  institution: "National Housing Corporation (NHC)",
  docs: ["National ID", "KRA PIN certificate", "Proof of income (payslip or bank statement)"],
  fees: [],
  url: "https://www.nhc.go.ke",
});

await insertStep(wfIds["nhc-housing"], {
  title: "Submit Application with Supporting Documents",
  description: "Submit your completed application form and supporting documents to the NHC offices or via email. Pay the non-refundable application fee.",
  stepOrder: 2,
  actionType: "submit",
  timeEstimate: "1 day",
  institution: "National Housing Corporation (NHC)",
  docs: ["Completed application form", "National ID (copy)", "KRA PIN certificate (copy)", "Proof of income", "Passport-size photograph"],
  fees: [{ item: "Application fee", amount: "KES 500" }],
  url: "https://www.nhc.go.ke",
});

await insertStep(wfIds["nhc-housing"], {
  title: "Attend Interview (if shortlisted)",
  description: "If shortlisted, you will be invited to an interview at the NHC offices. Bring all original documents for verification. The interview assesses your income, household needs, and suitability for the available units.",
  stepOrder: 3,
  actionType: "attend",
  timeEstimate: "1 day",
  institution: "National Housing Corporation (NHC)",
  docs: ["All original documents", "Interview invitation letter"],
  fees: [],
  url: null,
});

await insertStep(wfIds["nhc-housing"], {
  title: "Sign Agreement and Pay Deposit",
  description: "If your application is approved, sign the tenancy or sale agreement and pay the required deposit. For rental units, the deposit is typically 2 months' rent. For purchase units, a 10–20% deposit is required.",
  stepOrder: 4,
  actionType: "pay",
  timeEstimate: "7 days",
  institution: "National Housing Corporation (NHC)",
  docs: ["Signed agreement", "Payment receipt"],
  fees: [{ item: "Rental deposit", amount: "2 months' rent" }, { item: "Purchase deposit", amount: "10–20% of unit price" }],
  url: "https://www.nhc.go.ke",
});

// ─── 6. SERVICES ─────────────────────────────────────────────────────────────
console.log("  → Services…");

const services = [
  { slug: "svc-kplc-connection",   orgSlug: "kplc",    wfSlug: "kplc-new-connection",    name: "KPLC New Electricity Connection",    type: "utility" },
  { slug: "svc-kplc-billing",      orgSlug: "kplc",    wfSlug: "kplc-billing-dispute",   name: "KPLC Billing Dispute Resolution",    type: "administrative" },
  { slug: "svc-ca-complaint",      orgSlug: "ca",      wfSlug: "ca-telecoms-complaint",  name: "CA Telecoms Consumer Complaint",     type: "administrative" },
  { slug: "svc-sim-registration",  orgSlug: "ca",      wfSlug: "sim-card-registration",  name: "SIM Card Registration",              type: "administrative" },
  { slug: "svc-boma-yangu",        orgSlug: "nhc",     wfSlug: "boma-yangu-registration",name: "Boma Yangu Affordable Housing",      type: "administrative" },
  { slug: "svc-kenha-complaint",   orgSlug: "kenha",   wfSlug: "kenha-road-complaint",   name: "KeNHA Road Defect Complaint",        type: "administrative" },
  { slug: "svc-nhc-housing",       orgSlug: "nhc",     wfSlug: "nhc-housing-application",name: "NHC Housing Application",            type: "administrative" },
];

for (const svc of services) {
  await upsertService(svc.slug, orgIds[svc.orgSlug], wfIds[svc.wfSlug], {
    name: svc.name,
    serviceType: svc.type,
  });
}

// ─── 7. LIFE EVENTS ──────────────────────────────────────────────────────────
console.log("  → Life events…");

await upsertLifeEvent("moving-new-premises-electricity", {
  name: "Moving to a new home or premises without electricity",
  description: "You are moving to a new property and need to apply for a new electricity connection from KPLC.",
  urgency: "within_90_days",
}, [wfIds["kplc-connection"]]);

await upsertLifeEvent("overcharged-electricity-bill", {
  name: "Received an unusually high electricity bill",
  description: "Your electricity bill is much higher than normal and you believe it is incorrect.",
  urgency: "within_30_days",
}, [wfIds["kplc-billing"]]);

await upsertLifeEvent("telecoms-service-complaint", {
  name: "Mobile network or internet service provider not resolving complaint",
  description: "Your mobile or internet service provider has failed to resolve your complaint about service quality, billing, or consumer rights.",
  urgency: "within_90_days",
}, [wfIds["ca-complaint"], wfIds["sim-registration"]]);

await upsertLifeEvent("applying-affordable-housing", {
  name: "Applying for affordable government housing",
  description: "You want to apply for an affordable housing unit under the Boma Yangu programme or through the NHC.",
  urgency: "anytime",
}, [wfIds["boma-yangu"], wfIds["nhc-housing"]]);

// ─── 8. KNOWLEDGE ARTICLES ───────────────────────────────────────────────────
console.log("  → Knowledge articles…");

await upsertArticle("kplc-connection-billing-guide", {
  title: "Your Rights with Kenya Power: Connections, Billing, and Complaints",
  summary: "A complete guide to applying for a new KPLC electricity connection, understanding your electricity bill, disputing incorrect charges, and escalating complaints to EPRA.",
  body: `## Getting a New Electricity Connection

Kenya Power (KPLC) is responsible for electricity distribution in Kenya. To get a new connection:

1. Apply via the KPLC Self-Service Portal (selfservice.kplc.co.ke) or visit a service centre
2. KPLC will survey your property and issue a quotation
3. Pay the quoted amount (connection fee + meter deposit)
4. KPLC installs the meter within 30 days of payment

**Typical costs:** Connection fee (KES 35,000–200,000+ depending on distance), meter deposit (KES 1,500).

## Understanding Your Electricity Bill

Your bill includes: energy charge (per kWh consumed), fuel cost charge, foreign exchange fluctuation adjustment, ERC levy, REP levy, and VAT. Pre-paid (token) customers pay as they go.

## Disputing an Incorrect Bill

If your bill appears incorrect:
1. Check your meter reading against the billed units
2. Contact KPLC Customer Care: 0703 070 707
3. Submit a written complaint with your account number and meter number
4. KPLC must respond within 21 days
5. If unresolved, escalate to EPRA (Energy and Petroleum Regulatory Authority): 020 2847000

## Your Rights Under the Energy Act 2019

- Right to a connection within 30 days of payment
- Right to a bill based on actual meter readings
- Right to a meter test (fee refundable if meter is faulty)
- Right to appeal a disconnection
- Right to escalate unresolved complaints to EPRA`,
  plain: "Kenya Power must connect you within 30 days of payment. If your bill is wrong, complain to KPLC first, then to EPRA if they don't fix it.",
}, [lawIds["energy"]], [wfIds["kplc-connection"], wfIds["kplc-billing"]], [orgIds["kplc"]]);

await upsertArticle("ca-telecoms-complaint-guide", {
  title: "How to Complain About Your Mobile or Internet Service Provider in Kenya",
  summary: "A step-by-step guide to filing a consumer complaint with the Communications Authority of Kenya (CA) about your mobile network, internet, or other telecoms service provider.",
  body: `## Your Rights as a Telecoms Consumer

Under the Kenya Information and Communications Act (Cap. 411A), you have the right to:
- Quality service as per your service agreement
- Accurate billing
- A response from your service provider within 30 days of a complaint
- Escalate unresolved complaints to the Communications Authority (CA)

## Step 1: Complain to Your Service Provider

Before going to the CA, you must first complain directly to your service provider. Contact their customer care, submit your complaint in writing, and request a reference number. They have 30 days to resolve it.

## Step 2: Escalate to the CA

If your provider does not resolve the complaint within 30 days, contact the CA:
- **Toll-free:** 0800 212 535
- **Online:** ca.go.ke/consumers/complaints
- **In person:** CA offices, Waiyaki Way, Westlands, Nairobi

Provide your provider's complaint reference number and all supporting evidence.

## Common Complaints the CA Handles

- Unexplained charges or billing errors
- Poor network quality or service outages
- Failure to port your number (number portability)
- Unsolicited SMS or data charges
- SIM swap fraud
- Internet speed below advertised speeds

## SIM Registration Rights

You can register up to 5 SIM cards per national ID. Your registration data is protected under the Data Protection Act 2019. Report SIM swap fraud immediately to your network and the CA.`,
  plain: "If your phone company or internet provider won't fix your problem, call the CA toll-free on 0800 212 535 or complain online at ca.go.ke.",
}, [lawIds["kica"]], [wfIds["ca-complaint"], wfIds["sim-registration"]], [orgIds["ca"]]);

await upsertArticle("boma-yangu-housing-guide", {
  title: "Boma Yangu: How to Apply for Affordable Government Housing in Kenya",
  summary: "A complete guide to the Boma Yangu affordable housing programme — eligibility, registration, the application process, and what to expect after applying.",
  body: `## What is Boma Yangu?

Boma Yangu is the Kenyan government's affordable housing programme, managed by the National Housing Corporation (NHC). It provides low- and middle-income Kenyans with access to affordable housing units in various locations across the country.

## Am I Eligible?

You are eligible if you:
- Are a Kenyan citizen aged 18 or above
- Do not own a home
- Have a KRA PIN
- Are contributing to the Housing Levy (1.5% of gross salary, deducted by your employer)

## How to Register

1. Visit **bomayangu.go.ke**
2. Create an account with your national ID, KRA PIN, and email
3. Complete your profile with employment and income details
4. Upload your national ID, KRA PIN certificate, and NSSF statement showing Housing Levy deductions
5. Select your preferred housing project and unit type
6. Submit your application

## The Allocation Process

Allocation is done by transparent ballot. You will be notified by SMS and email if selected. Successful applicants must sign a sale agreement and pay a 10% deposit within the specified period.

## What Units Are Available?

Units range from studios to 3-bedroom apartments. Prices vary by location and unit type. Check the Boma Yangu portal for current projects and prices.

## What if I Am Not Selected?

You remain on the waiting list and will be considered for future allocations. You may also apply directly to the NHC for rental or purchase housing outside the Boma Yangu programme.`,
  plain: "Register at bomayangu.go.ke with your national ID and KRA PIN. You need to be paying the Housing Levy. Units are allocated by ballot.",
}, [lawIds["housing"]], [wfIds["boma-yangu"], wfIds["nhc-housing"]], [orgIds["nhc"]]);

await upsertArticle("sim-registration-guide", {
  title: "SIM Card Registration in Kenya: What You Need to Know",
  summary: "Everything you need to know about mandatory SIM card registration in Kenya, including how to register, how many SIMs you can own, and how to protect yourself from SIM swap fraud.",
  body: `## Why Must I Register My SIM?

The Kenya Information and Communications (Registration of SIM Cards) Regulations require all SIM cards to be registered with a valid national ID, passport, or alien ID. Unregistered SIM cards are deactivated.

## How to Register

Visit any authorised agent or service centre of your mobile network operator with your original ID. The agent will capture your biometric data and ID details. You will receive an SMS confirmation.

**Networks:** Safaricom, Airtel Kenya, Telkom Kenya

## How Many SIMs Can I Register?

You can register up to **5 SIM cards** per national ID across all networks.

## Protecting Yourself from SIM Swap Fraud

SIM swap fraud occurs when someone fraudulently transfers your phone number to a new SIM. To protect yourself:
- Never share your ID details with strangers
- Enable a SIM swap PIN with your network
- If you lose mobile service unexpectedly, call your network immediately
- Report SIM swap fraud to your network and the CA (0800 212 535)

## Data Privacy

Your SIM registration data is protected under the Data Protection Act 2019. The CA and your network operator are data controllers and must handle your data lawfully.`,
  plain: "Take your original national ID to any mobile network agent to register your SIM. You can register up to 5 SIMs. Report SIM swap fraud immediately.",
}, [lawIds["kica"]], [wfIds["sim-registration"]], [orgIds["ca"]]);

await upsertArticle("kenha-road-complaint-guide", {
  title: "How to Report a Dangerous Road Defect to KeNHA",
  summary: "A guide to identifying which roads KeNHA is responsible for, how to report potholes, missing signs, and other road hazards, and how to escalate if KeNHA does not respond.",
  body: `## Which Roads Does KeNHA Manage?

KeNHA manages national roads (Class A, B, and C roads), including major highways like the Nairobi–Mombasa highway, Nairobi–Nakuru highway, and other trunk roads. For county roads, contact your county government. For urban roads, contact KURA.

## How to Report a Road Defect

1. **Document the defect:** Photograph or video the hazard. Note the road name, kilometre post, or GPS coordinates.
2. **Report to KeNHA:**
   - Phone: 020 8013000
   - Email: info@kenha.co.ke
   - Website: kenha.co.ke
3. **Request a reference number** for follow-up.

## KeNHA's Obligations

Under the Kenya Roads Act 2007, KeNHA must maintain national roads in a safe condition. They must respond to complaints and repair dangerous defects promptly.

## If KeNHA Does Not Respond

- Escalate to the Ministry of Roads and Transport
- For urgent safety hazards, also report to the Kenya Police and NTSA
- You may also contact your Member of Parliament or Senator

## Liability for Road Accidents

If you suffer loss or injury due to a road defect that KeNHA knew about or should have known about, you may have a legal claim against KeNHA. Consult a lawyer or contact the Legal Aid Service Organisation (LASO).`,
  plain: "Call KeNHA on 020 8013000 or email info@kenha.co.ke to report a dangerous pothole or road hazard. Note the exact location and take photos.",
}, [lawIds["roads"]], [wfIds["kenha-complaint"]], [orgIds["kenha"]]);

// ─── 9. OFFLINE PACK ─────────────────────────────────────────────────────────
console.log("  → Offline pack…");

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
    "kp13.0.0",
    5632,
    JSON.stringify(wfIdValues),
    JSON.stringify(orgIdValues),
    JSON.stringify([]),
    expiresAt,
    JSON.stringify({
      label: "Utilities & Infrastructure Offline Pack",
      domain: "utilities",
      description: "Offline reference for KPLC electricity, CA telecoms complaints, SIM registration, Boma Yangu housing, KeNHA road complaints, and NHC housing.",
      workflowCount: wfIdValues.length,
      generatedBy: "seed-kp13-utilities-infrastructure.mjs",
    }),
  ]
);

console.log("✅ KP13 — Utilities & Infrastructure seed complete.");
console.log(`   Organisations: ${Object.keys(orgIds).length}`);
console.log(`   Workflows:     ${Object.keys(wfIds).length}`);
console.log(`   Laws:          ${Object.keys(lawIds).length}`);
console.log(`   Services:      ${services.length}`);

await db.end();
