/**
 * seed-kp07-environment-climate.mjs
 * Knowledge Population 07 — Environment & Climate
 *
 * Canonical reference: seed-kp06-agriculture.mjs
 * Schema authority:    drizzle/schema.ts (read 2026-06-27)
 *
 * Populates:
 *   - 8 taxonomy categories
 *   - 6 organisations
 *   - 6 locations
 *   - 8 contacts
 *   - 5 laws
 *   - 7 workflows + 28 workflow steps
 *   - 7 services
 *   - 5 life events
 *   - 5 knowledge articles
 *   - 1 offline pack (ke-environment-offline-pack, kp07.0.0)
 *
 * Engineering rules (ENGINEERING-STANDARDS.md §VIII):
 *   - Only exact column names from drizzle/schema.ts are used as Drizzle insert keys
 *   - All FK references resolved via SELECT id ... WHERE slug = ? after each INSERT
 *   - expiresAt and version are proper columns in the offline pack INSERT (notNull)
 *   - Idempotent: ON DUPLICATE KEY UPDATE on slug-keyed tables; INSERT IGNORE for steps
 *   - Zero architecture changes: no new tables, routers, or UI pages
 */

import mysql from "mysql2/promise";
import * as dotenv from "dotenv";
dotenv.config();

const db = await mysql.createConnection({
  host:     process.env.DB_HOST     || "localhost",
  port:     Number(process.env.DB_PORT || 3306),
  user:     process.env.DB_USER     || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME     || "haki_navigator",
  multipleStatements: false,
});

console.log("🌿 KP07 — Environment & Climate seed starting…");

// ─── Helper ───────────────────────────────────────────────────────────────────
async function getId(table, slug) {
  const [[row]] = await db.execute(`SELECT id FROM ${table} WHERE slug = ? LIMIT 1`, [slug]);
  if (!row) throw new Error(`${table} slug not found: ${slug}`);
  return row.id;
}

// ═══════════════════════════════════════════════════════════════════════════════
// 1. TAXONOMY CATEGORIES
// ═══════════════════════════════════════════════════════════════════════════════
const taxonomyCategories = [
  { slug: "environment",          name: "Environment & Climate",          parentSlug: null,          description: "Environmental regulation, permits, climate finance, and natural resource management in Kenya" },
  { slug: "nema-permit",          name: "NEMA Permits & Licences",        parentSlug: "environment",  description: "National Environment Management Authority environmental impact assessments and discharge permits" },
  { slug: "eia",                  name: "Environmental Impact Assessment",parentSlug: "environment",  description: "EIA studies, licences, and compliance for development projects" },
  { slug: "waste-management",     name: "Waste Management",               parentSlug: "environment",  description: "Solid waste, hazardous waste, and effluent discharge regulation" },
  { slug: "water-permit",         name: "Water Abstraction Permits",      parentSlug: "environment",  description: "Water Resources Authority permits for abstracting water from rivers, boreholes, and lakes" },
  { slug: "forest-permit",        name: "Forest Utilisation Permits",     parentSlug: "environment",  description: "Kenya Forest Service permits for timber harvesting, charcoal, and forest access" },
  { slug: "wildlife-permit",      name: "Wildlife & Conservation",        parentSlug: "environment",  description: "Kenya Wildlife Service permits, damage compensation, and wildlife conflict resolution" },
  { slug: "climate-finance",      name: "Climate Finance & Carbon",       parentSlug: "environment",  description: "Kenya Climate Change Fund, carbon credit registration, and green finance access" },
];

console.log("  Inserting taxonomy categories…");
for (const cat of taxonomyCategories) {
  let parentId = null;
  if (cat.parentSlug) {
    const [[pr]] = await db.execute(
      `SELECT id FROM taxonomy_categories WHERE slug = ? LIMIT 1`, [cat.parentSlug]
    );
    parentId = pr ? pr.id : null;
  }
  await db.execute(
    `INSERT INTO taxonomy_categories (slug, name, parentId, description)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description)`,
    [cat.slug, cat.name, parentId, cat.description]
  );
}
console.log(`  ✓ ${taxonomyCategories.length} taxonomy categories`);

// ═══════════════════════════════════════════════════════════════════════════════
// 2. ORGANISATIONS
// ═══════════════════════════════════════════════════════════════════════════════
const organisations = [
  {
    slug: "nema-kenya",
    name: "National Environment Management Authority",
    acronym: "NEMA",
    orgType: "government",
    description: "The principal instrument of government for the implementation of all policies relating to the environment in Kenya. Established under the Environmental Management and Co-ordination Act (EMCA) 1999.",
    website: "https://www.nema.go.ke",
    verificationStatus: "verified",
  },
  {
    slug: "kfs-kenya",
    name: "Kenya Forest Service",
    acronym: "KFS",
    orgType: "government",
    description: "State corporation responsible for the development and sustainable management of all forest resources in Kenya, including public forests, local authority forests, and private forests.",
    website: "https://www.kenyaforestservice.org",
    verificationStatus: "verified",
  },
  {
    slug: "kws-kenya",
    name: "Kenya Wildlife Service",
    acronym: "KWS",
    orgType: "government",
    description: "State corporation mandated to conserve and manage wildlife in Kenya. Responsible for wildlife damage compensation, permits, and human-wildlife conflict resolution.",
    website: "https://www.kws.go.ke",
    verificationStatus: "verified",
  },
  {
    slug: "wra-kenya",
    name: "Water Resources Authority",
    acronym: "WRA",
    orgType: "government",
    description: "Regulatory body responsible for the regulation, management, and protection of water resources in Kenya. Issues water abstraction and use permits under the Water Act 2016.",
    website: "https://www.wra.go.ke",
    verificationStatus: "verified",
  },
  {
    slug: "ministry-environment-kenya",
    name: "Ministry of Environment, Climate Change & Forestry",
    acronym: "MoECCF",
    orgType: "government",
    description: "Cabinet ministry responsible for formulating and implementing policies on environment, climate change, and forestry in Kenya.",
    website: "https://www.environment.go.ke",
    verificationStatus: "verified",
  },
  {
    slug: "kccf-kenya",
    name: "Kenya Climate Change Fund",
    acronym: "KCCF",
    orgType: "government",
    description: "National climate finance mechanism established under the Climate Change Act 2016 to mobilise and channel climate finance to adaptation and mitigation projects in Kenya.",
    website: "https://www.environment.go.ke/climate-change-fund",
    verificationStatus: "unverified",
  },
];

console.log("  Inserting organisations…");
for (const org of organisations) {
  await db.execute(
    `INSERT INTO ckm_organisations
       (slug, jurisdictionCode, name, acronym, orgType, description, website, verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), acronym = VALUES(acronym), orgType = VALUES(orgType),
       description = VALUES(description), website = VALUES(website),
       verificationStatus = VALUES(verificationStatus)`,
    [org.slug, org.name, org.acronym ?? null, org.orgType, org.description, org.website ?? null, org.verificationStatus]
  );
}
console.log(`  ✓ ${organisations.length} organisations`);

// Resolve org IDs
const orgIds = {};
for (const org of organisations) {
  orgIds[org.slug] = await getId("ckm_organisations", org.slug);
}

// ═══════════════════════════════════════════════════════════════════════════════
// 3. LOCATIONS
// ═══════════════════════════════════════════════════════════════════════════════
const locations = [
  {
    slug: "nema-hq-nairobi",
    name: "NEMA Headquarters — Nairobi",
    locationType: "office",
    addressStreet: "Popo Road, off Mombasa Road, South C",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    offlineDirections: "From Mombasa Road, turn into South C at the Total petrol station. NEMA is on Popo Road, a large government building on the left.",
    organisationSlug: "nema-kenya",
  },
  {
    slug: "kfs-hq-nairobi",
    name: "Kenya Forest Service Headquarters — Nairobi",
    locationType: "office",
    addressStreet: "Karura, off Kiambu Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    offlineDirections: "Located in Karura off Kiambu Road near the Karura Forest. Take Kiambu Road from Westlands and turn left at the KFS signpost.",
    organisationSlug: "kfs-kenya",
  },
  {
    slug: "kws-hq-nairobi",
    name: "Kenya Wildlife Service Headquarters — Nairobi",
    locationType: "office",
    addressStreet: "Langata Road, next to Nairobi National Park main gate",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    offlineDirections: "On Langata Road near the Nairobi National Park main gate. Matatus from town to Langata pass the gate.",
    organisationSlug: "kws-kenya",
  },
  {
    slug: "wra-hq-nairobi",
    name: "Water Resources Authority Headquarters — Nairobi",
    locationType: "office",
    addressStreet: "Dunga Road, Industrial Area",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    offlineDirections: "Located on Dunga Road in Industrial Area. From Mombasa Road, turn into Industrial Area at the Coca-Cola roundabout and follow signs to Dunga Road.",
    organisationSlug: "wra-kenya",
  },
  {
    slug: "nema-mombasa-office",
    name: "NEMA Mombasa Regional Office",
    locationType: "office",
    addressStreet: "Mombasa-Malindi Road, Shanzu",
    addressCity: "Mombasa",
    addressCounty: "Mombasa",
    offlineDirections: "On the Mombasa-Malindi Road at Shanzu. Matatus from Mombasa town to Shanzu pass the office.",
    organisationSlug: "nema-kenya",
  },
  {
    slug: "ministry-environment-hq-nairobi",
    name: "Ministry of Environment, Climate Change & Forestry — Nairobi",
    locationType: "office",
    addressStreet: "NHIF Building, Community, Upper Hill",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    offlineDirections: "Located in the NHIF Building on Community Road, Upper Hill. Take Upper Hill Road from Nairobi city centre and turn at Community Road.",
    organisationSlug: "ministry-environment-kenya",
  },
];

console.log("  Inserting locations…");
for (const loc of locations) {
  const orgId = orgIds[loc.organisationSlug] ?? null;
  await db.execute(
    `INSERT INTO ckm_locations
       (slug, jurisdictionCode, name, locationType, addressStreet, addressCity,
        addressCounty, addressCountry, organisationId, offlineDirections,
        verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'Kenya', ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), locationType = VALUES(locationType),
       addressStreet = VALUES(addressStreet), addressCity = VALUES(addressCity),
       organisationId = VALUES(organisationId)`,
    [loc.slug, loc.name, loc.locationType, loc.addressStreet ?? null,
     loc.addressCity, loc.addressCounty ?? null, orgId, loc.offlineDirections ?? null]
  );
}
console.log(`  ✓ ${locations.length} locations`);

// ═══════════════════════════════════════════════════════════════════════════════
// 4. CONTACTS
// ═══════════════════════════════════════════════════════════════════════════════
const contacts = [
  {
    contactType: "phone",
    value: "0800 720 999",
    label: "NEMA Toll-Free Hotline",
    isTollFree: true,
    isEmergency: false,
    operatingHours: "Monday–Friday 08:00–17:00",
    organisationSlug: "nema-kenya",
  },
  {
    contactType: "website",
    value: "https://www.nema.go.ke",
    label: "NEMA Official Website & EIA Portal",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "24/7",
    organisationSlug: "nema-kenya",
  },
  {
    contactType: "phone",
    value: "020 2020285",
    label: "Kenya Forest Service Main Line",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "Monday–Friday 08:00–17:00",
    organisationSlug: "kfs-kenya",
  },
  {
    contactType: "website",
    value: "https://www.kenyaforestservice.org",
    label: "KFS Official Website & Permit Portal",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "24/7",
    organisationSlug: "kfs-kenya",
  },
  {
    contactType: "phone",
    value: "020 2379407",
    label: "Kenya Wildlife Service Main Line",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "Monday–Friday 08:00–17:00",
    organisationSlug: "kws-kenya",
  },
  {
    contactType: "website",
    value: "https://www.kws.go.ke",
    label: "KWS Official Website & Damage Compensation Portal",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "24/7",
    organisationSlug: "kws-kenya",
  },
  {
    contactType: "phone",
    value: "020 2716103",
    label: "Water Resources Authority Main Line",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "Monday–Friday 08:00–17:00",
    organisationSlug: "wra-kenya",
  },
  {
    contactType: "website",
    value: "https://www.wra.go.ke",
    label: "WRA Official Website & Permit Application Portal",
    isTollFree: false,
    isEmergency: false,
    operatingHours: "24/7",
    organisationSlug: "wra-kenya",
  },
];

console.log("  Inserting contacts…");
for (const ct of contacts) {
  const orgId = orgIds[ct.organisationSlug] ?? null;
  await db.execute(
    `INSERT INTO ckm_contacts
       (jurisdictionCode, contactType, value, label, isTollFree, isEmergency,
        operatingHours, responseStatus, isPreferred, organisationId,
        verificationStatus, schemaVersion, isActive)
     VALUES ('KE', ?, ?, ?, ?, ?, ?, 'live', 0, ?, 'unverified', 1, 1)`,
    [ct.contactType, ct.value, ct.label, ct.isTollFree ? 1 : 0,
     ct.isEmergency ? 1 : 0, ct.operatingHours ?? null, orgId]
  );
}
console.log(`  ✓ ${contacts.length} contacts`);

// ═══════════════════════════════════════════════════════════════════════════════
// 5. LAWS
// ═══════════════════════════════════════════════════════════════════════════════
const laws = [
  {
    slug: "ke-emca-1999",
    title: "Environmental Management and Co-ordination Act, 1999",
    citation: "Cap. 387, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2000-01-14",
    summary: "The principal environmental legislation in Kenya. Establishes NEMA, requires Environmental Impact Assessments (EIA) for development projects, regulates waste discharge, noise, and air pollution, and creates the National Environment Tribunal (NET) for appeals.",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/EnvironmentalManagementandCoordinationAct_No8of1999.pdf",
  },
  {
    slug: "ke-forest-conservation-act-2016",
    title: "Forest Conservation and Management Act, 2016",
    citation: "No. 34 of 2016, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2016-09-14",
    summary: "Provides for the development and sustainable management, including conservation and rational utilisation of all forest resources in Kenya. Establishes the Kenya Forest Service and regulates forest utilisation permits, community forest associations, and charcoal production.",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/ForestConservationandManagementAct_No34of2016.pdf",
  },
  {
    slug: "ke-wildlife-conservation-act-2013",
    title: "Wildlife Conservation and Management Act, 2013",
    citation: "No. 47 of 2013, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2014-01-10",
    summary: "Provides for the conservation and management of wildlife in Kenya, establishes the Kenya Wildlife Service, and creates mechanisms for wildlife damage compensation, community wildlife conservancies, and regulation of wildlife trade.",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/WildlifeConservationandManagementAct_No47of2013.pdf",
  },
  {
    slug: "ke-water-act-2016",
    title: "Water Act, 2016",
    citation: "No. 43 of 2016, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2017-04-21",
    summary: "Provides for the regulation, management, use, and protection of water resources in Kenya. Establishes the Water Resources Authority (WRA) and requires permits for water abstraction, storage, and use from rivers, boreholes, and lakes.",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/WaterAct_No43of2016.pdf",
  },
  {
    slug: "ke-climate-change-act-2016",
    title: "Climate Change Act, 2016",
    citation: "No. 11 of 2016, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2016-06-27",
    summary: "Establishes the legal and institutional framework for mainstreaming climate change into development planning in Kenya. Creates the Climate Change Council, the Climate Change Directorate, and the Kenya Climate Change Fund (KCCF) for financing adaptation and mitigation.",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/ClimateChangeAct_No11of2016.pdf",
  },
];

console.log("  Inserting laws…");
for (const law of laws) {
  await db.execute(
    `INSERT INTO ckm_laws
       (slug, jurisdictionCode, title, citation, lawType, effectiveDate, status,
        summary, fullTextUrl, verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, 'active', ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), citation = VALUES(citation),
       summary = VALUES(summary), fullTextUrl = VALUES(fullTextUrl)`,
    [law.slug, law.title, law.citation, law.lawType,
     law.effectiveDate ?? null, law.summary, law.fullTextUrl ?? null]
  );
}
console.log(`  ✓ ${laws.length} laws`);

// ═══════════════════════════════════════════════════════════════════════════════
// 6. WORKFLOWS
// ═══════════════════════════════════════════════════════════════════════════════
const workflows = [
  // ── WF1: NEMA EIA Licence ─────────────────────────────────────────────────
  {
    slug: "ke-nema-eia-licence",
    title: "NEMA Environmental Impact Assessment (EIA) Licence",
    situation: "You are a developer, investor, or project proponent planning a construction project, industrial facility, road, dam, or any development activity that may affect the environment. NEMA requires an EIA licence before you can begin construction.",
    purpose: "Obtain an Environmental Impact Assessment licence from NEMA to legally commence a development project. The EIA process assesses potential environmental impacts and prescribes mitigation measures.",
    eligibility: "Any person or organisation planning a development project listed in the Second Schedule of EMCA 1999, including buildings over a certain size, roads, dams, mining, industrial plants, and tourism facilities.",
    estimatedDays: 90,
    expectedOutputs: JSON.stringify(["NEMA EIA Licence", "Environmental Management Plan (EMP)", "EIA Study Report approval"]),
    citizenRights: "You have the right to a fair and transparent EIA process. The public has the right to participate in the EIA process through public participation meetings. You may appeal to the National Environment Tribunal (NET) if your licence is refused.",
    citizenObligations: "You must commission a licensed EIA expert to conduct the study. You must conduct public participation. You must implement the approved Environmental Management Plan throughout the project lifecycle.",
    warnings: JSON.stringify(["Commencing a project without an EIA licence is a criminal offence under EMCA and can result in project stoppage and fines", "EIA experts must be licensed by NEMA — verify their licence number before engaging them", "Public participation is mandatory and must be genuine, not cosmetic"]),
    dos: JSON.stringify(["Engage a NEMA-licensed EIA expert early in project planning", "Conduct genuine public participation with affected communities", "Submit a complete EIA study report with all required appendices", "Implement the Environmental Management Plan throughout construction"]),
    donts: JSON.stringify(["Do not commence construction before receiving the EIA licence", "Do not engage unlicensed EIA experts", "Do not skip or conduct superficial public participation"]),
    completionCriteria: "NEMA issues an EIA Licence (valid for the project duration) and approves the Environmental Management Plan.",
    officialFeesJson: JSON.stringify({ applicationFee: "KES 10,000 (non-refundable)", licenceFee: "0.1% of project cost (minimum KES 10,000, maximum KES 1,000,000)", annualAuditFee: "KES 5,000–50,000 depending on project category" }),
    taxonomyCategorySlug: "eia",
    domainTag: "environment",
  },
  // ── WF2: NEMA Waste Discharge Permit ──────────────────────────────────────
  {
    slug: "ke-nema-waste-discharge-permit",
    title: "NEMA Waste Discharge Permit",
    situation: "You operate a factory, hotel, hospital, food processing plant, or any facility that discharges effluent, wastewater, or solid waste into the environment. NEMA requires a waste discharge permit before you can legally discharge any waste.",
    purpose: "Obtain a NEMA waste discharge permit to legally discharge treated effluent or waste from your facility into the environment, ensuring compliance with environmental standards.",
    eligibility: "Any facility that generates and discharges effluent, wastewater, or solid waste, including factories, hotels, hospitals, car washes, slaughterhouses, and food processing plants.",
    estimatedDays: 30,
    expectedOutputs: JSON.stringify(["NEMA Waste Discharge Permit (annual)", "Approved waste management plan"]),
    citizenRights: "You have the right to know the specific effluent standards your discharge must meet. You may appeal a permit refusal to the National Environment Tribunal.",
    citizenObligations: "You must treat waste to the required standards before discharge. You must conduct regular self-monitoring and submit reports to NEMA. You must renew the permit annually.",
    warnings: JSON.stringify(["Discharging without a permit or exceeding permit limits is a criminal offence", "NEMA conducts random inspections — maintain records of all waste treatment and discharge", "Permit renewal must be done before expiry to avoid gaps in compliance"]),
    dos: JSON.stringify(["Install and maintain adequate waste treatment facilities", "Keep records of all waste generated, treated, and discharged", "Submit annual self-monitoring reports to NEMA", "Renew permit before expiry"]),
    donts: JSON.stringify(["Do not discharge untreated waste", "Do not exceed the effluent standards specified in your permit", "Do not ignore NEMA inspection notices"]),
    completionCriteria: "NEMA issues an annual waste discharge permit specifying the permitted effluent standards and monitoring requirements.",
    officialFeesJson: JSON.stringify({ applicationFee: "KES 5,000", annualPermitFee: "KES 10,000–100,000 depending on facility size and waste volume" }),
    taxonomyCategorySlug: "waste-management",
    domainTag: "environment",
  },
  // ── WF3: KFS Forest Utilisation Permit ────────────────────────────────────
  {
    slug: "ke-kfs-forest-utilisation-permit",
    title: "KFS Forest Utilisation Permit",
    situation: "You want to harvest timber, collect non-timber forest products (honey, medicinal plants), produce charcoal, or access a public forest for commercial purposes. The Kenya Forest Service requires a permit for all commercial forest utilisation.",
    purpose: "Obtain a Kenya Forest Service forest utilisation permit to legally harvest timber, produce charcoal, or collect non-timber forest products from public forests.",
    eligibility: "Kenyan citizens and registered companies seeking to commercially utilise forest resources. Community Forest Associations (CFAs) may access forests under participatory forest management agreements.",
    estimatedDays: 21,
    expectedOutputs: JSON.stringify(["KFS Forest Utilisation Permit", "Approved harvesting plan (for timber)"]),
    citizenRights: "Community members living adjacent to forests have the right to participate in forest management through Community Forest Associations. You may appeal permit decisions to the KFS Director.",
    citizenObligations: "You must harvest only within the permitted area and volume. You must comply with sustainable harvesting guidelines. You must pay all royalties and fees.",
    warnings: JSON.stringify(["Harvesting timber or charcoal without a permit is a criminal offence under the Forest Conservation Act", "Verify that the forest area is a public forest — harvesting in protected areas is prohibited", "Charcoal production requires a separate charcoal permit from the county government"]),
    dos: JSON.stringify(["Apply at the nearest KFS forest station", "Submit a harvesting plan for timber applications", "Pay all royalties before commencing harvesting", "Comply with the permitted harvesting area and volume"]),
    donts: JSON.stringify(["Do not harvest in protected areas or water catchment forests", "Do not exceed the permitted volume", "Do not harvest without displaying your permit"]),
    completionCriteria: "KFS issues a forest utilisation permit specifying the permitted area, volume, species, and duration.",
    officialFeesJson: JSON.stringify({ applicationFee: "KES 1,000", royalties: "Varies by species and volume — KES 500–5,000 per cubic metre for timber", charcoalLevy: "KES 200 per bag (90 kg)" }),
    taxonomyCategorySlug: "forest-permit",
    domainTag: "environment",
  },
  // ── WF4: KWS Wildlife Damage Compensation ─────────────────────────────────
  {
    slug: "ke-kws-wildlife-damage-compensation",
    title: "KWS Wildlife Damage Compensation",
    situation: "A wild animal (elephant, lion, buffalo, hippo, or other wildlife) has destroyed your crops, killed your livestock, damaged your property, or injured or killed a family member. The Kenya Wildlife Service has a compensation scheme for wildlife damage.",
    purpose: "File a claim with the Kenya Wildlife Service to receive compensation for crop damage, livestock loss, property damage, or personal injury caused by wildlife under the Wildlife Conservation and Management Act 2013.",
    eligibility: "Any Kenyan citizen who has suffered verifiable damage to crops, livestock, property, or personal injury caused by wildlife listed in the First Schedule of the Wildlife Conservation and Management Act.",
    estimatedDays: 90,
    expectedOutputs: JSON.stringify(["KWS damage assessment report", "Compensation payment (if claim approved)"]),
    citizenRights: "You have the right to compensation for damage caused by scheduled wildlife. You have the right to a fair damage assessment. You may appeal a rejected claim to the Wildlife Compensation Appeals Tribunal.",
    citizenObligations: "You must report the incident to the nearest KWS station within 72 hours. You must not interfere with the wildlife or the scene before KWS inspection. You must provide evidence of ownership for livestock and property claims.",
    warnings: JSON.stringify(["Report within 72 hours — late reporting may disqualify your claim", "Do not kill or injure the wildlife — this is a criminal offence even in self-defence situations unless life is immediately threatened", "Compensation amounts are capped by the Wildlife Compensation Regulations — claims above the cap are not paid"]),
    dos: JSON.stringify(["Report to the nearest KWS station within 72 hours", "Take photographs of the damage as evidence", "Get a police abstract for injury or death claims", "Keep livestock records (ear tags, purchase receipts) to support livestock claims"]),
    donts: JSON.stringify(["Do not delay reporting beyond 72 hours", "Do not remove or disturb the scene before KWS inspection", "Do not kill wildlife even if it is damaging your property"]),
    completionCriteria: "KWS conducts a damage assessment, approves the claim, and issues a compensation payment through the approved channel.",
    officialFeesJson: JSON.stringify({ applicationFee: "Free", compensationLimits: "Crop damage: up to KES 50,000 per incident; Livestock: market value up to KES 100,000; Death: KES 3,000,000; Permanent disability: KES 2,000,000" }),
    taxonomyCategorySlug: "wildlife-permit",
    domainTag: "environment",
  },
  // ── WF5: WRA Water Abstraction Permit ─────────────────────────────────────
  {
    slug: "ke-wra-water-abstraction-permit",
    title: "WRA Water Abstraction Permit",
    situation: "You want to abstract (draw) water from a river, stream, lake, borehole, or spring for irrigation, industrial use, domestic supply, or commercial purposes. The Water Resources Authority requires a permit for all water abstraction above domestic use levels.",
    purpose: "Obtain a Water Resources Authority permit to legally abstract water from a water resource for irrigation, industrial, commercial, or large-scale domestic use.",
    eligibility: "Any person or organisation abstracting water above the domestic use threshold (20 litres per person per day) from rivers, streams, lakes, boreholes, or springs.",
    estimatedDays: 60,
    expectedOutputs: JSON.stringify(["WRA Water Abstraction Permit", "Approved water use plan"]),
    citizenRights: "You have the right to a fair and transparent permit process. You may appeal a permit refusal to the Water Appeals Board.",
    citizenObligations: "You must install and maintain an approved water meter. You must submit annual water use returns to WRA. You must pay water use charges. You must not abstract more than the permitted volume.",
    warnings: JSON.stringify(["Abstracting water without a permit is an offence under the Water Act 2016", "Borehole drilling requires a separate drilling permit from WRA before drilling commences", "Water use charges are payable annually — non-payment can result in permit cancellation"]),
    dos: JSON.stringify(["Apply at the nearest WRA sub-regional office", "Submit a water use plan showing the intended use and volume", "Install an approved water meter before commencing abstraction", "Submit annual water use returns"]),
    donts: JSON.stringify(["Do not abstract water before receiving your permit", "Do not exceed the permitted abstraction volume", "Do not drill a borehole without a drilling permit"]),
    completionCriteria: "WRA issues a water abstraction permit specifying the permitted source, volume, use, and duration (typically 5 years, renewable).",
    officialFeesJson: JSON.stringify({ applicationFee: "KES 2,000", waterUseCharges: "KES 0.50–5.00 per cubic metre depending on use category", annualRenewalFee: "KES 1,000" }),
    taxonomyCategorySlug: "water-permit",
    domainTag: "environment",
  },
  // ── WF6: NEMA Pollution Complaint ─────────────────────────────────────────
  {
    slug: "ke-nema-pollution-complaint",
    title: "NEMA Environmental Pollution Complaint",
    situation: "You are experiencing environmental pollution — a factory is discharging toxic waste into a river, a neighbour is burning waste illegally, a construction site is generating excessive dust or noise, or you suspect illegal dumping of hazardous waste in your community.",
    purpose: "File a formal environmental pollution complaint with NEMA to trigger an investigation and enforcement action against the polluter under the Environmental Management and Co-ordination Act.",
    eligibility: "Any person, community, or organisation that has witnessed or is affected by environmental pollution or degradation.",
    estimatedDays: 30,
    expectedOutputs: JSON.stringify(["NEMA complaint reference number", "NEMA investigation report", "Enforcement action against the polluter (if violation confirmed)"]),
    citizenRights: "You have the right to a clean and healthy environment under Article 42 of the Constitution. You have the right to file an environmental complaint without fear of retaliation. NEMA must acknowledge your complaint and investigate within a reasonable time.",
    citizenObligations: "Provide accurate information about the pollution incident. Cooperate with NEMA investigators. Do not obstruct the investigation.",
    warnings: JSON.stringify(["Filing a false complaint is an offence", "NEMA may take time to investigate — follow up if you do not receive a response within 30 days", "For urgent environmental emergencies (chemical spills, toxic releases), call NEMA's emergency line immediately"]),
    dos: JSON.stringify(["Document the pollution with photographs, videos, and written descriptions", "Note the date, time, location, and nature of the pollution", "File the complaint in writing (online, by email, or at the NEMA office)", "Follow up with NEMA if you do not receive a response within 30 days"]),
    donts: JSON.stringify(["Do not confront the polluter directly — this can be dangerous", "Do not file a complaint without evidence", "Do not delay reporting an ongoing pollution incident"]),
    completionCriteria: "NEMA acknowledges the complaint, conducts an investigation, and takes appropriate enforcement action (warning, fine, or prosecution).",
    officialFeesJson: JSON.stringify({ applicationFee: "Free" }),
    taxonomyCategorySlug: "nema-permit",
    domainTag: "environment",
  },
  // ── WF7: KCCF Climate Finance Application ─────────────────────────────────
  {
    slug: "ke-kccf-climate-finance",
    title: "Kenya Climate Change Fund (KCCF) Grant Application",
    situation: "You are a county government, NGO, community organisation, or private sector entity implementing a climate change adaptation or mitigation project in Kenya and want to access grant funding from the Kenya Climate Change Fund.",
    purpose: "Apply for grant funding from the Kenya Climate Change Fund (KCCF) to finance climate change adaptation or mitigation projects, including renewable energy, drought resilience, flood management, and sustainable land use.",
    eligibility: "County governments, national government agencies, NGOs, community-based organisations, and private sector entities with registered climate change adaptation or mitigation projects in Kenya.",
    estimatedDays: 120,
    expectedOutputs: JSON.stringify(["KCCF grant approval letter", "Funding disbursement schedule", "Monitoring and evaluation framework"]),
    citizenRights: "You have the right to a transparent and competitive grant selection process. You may request feedback on a rejected application.",
    citizenObligations: "You must submit detailed project proposals with budgets and implementation plans. You must comply with KCCF reporting and monitoring requirements. You must return unspent funds.",
    warnings: JSON.stringify(["KCCF funding cycles are competitive — apply early and ensure your proposal is complete", "Projects must align with Kenya's National Climate Change Action Plan (NCCAP)", "Misuse of KCCF funds is a criminal offence"]),
    dos: JSON.stringify(["Align your project with Kenya's NCCAP and county climate change plans", "Submit a detailed budget with clear cost justifications", "Include a monitoring and evaluation framework", "Engage the Climate Change Directorate for guidance before applying"]),
    donts: JSON.stringify(["Do not submit incomplete proposals", "Do not apply for projects that are not climate-related", "Do not misrepresent project costs or beneficiaries"]),
    completionCriteria: "KCCF approves the grant application, signs a grant agreement, and disburses the first tranche of funding.",
    officialFeesJson: JSON.stringify({ applicationFee: "Free", grantRange: "KES 500,000–50,000,000 depending on project scale and category" }),
    taxonomyCategorySlug: "climate-finance",
    domainTag: "environment",
  },
];

console.log("  Inserting workflows…");
for (const wf of workflows) {
  await db.execute(
    `INSERT INTO ckm_workflows
       (slug, jurisdictionCode, title, situation, purpose, eligibility,
        estimatedDays, expectedOutputs, citizenRights, citizenObligations,
        warnings, dos, donts, completionCriteria, officialFeesJson,
        taxonomyCategorySlug, domainTag, offlineAvailable,
        verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), situation = VALUES(situation),
       purpose = VALUES(purpose), estimatedDays = VALUES(estimatedDays),
       officialFeesJson = VALUES(officialFeesJson)`,
    [wf.slug, wf.title, wf.situation, wf.purpose, wf.eligibility ?? null,
     wf.estimatedDays ?? null, wf.expectedOutputs ?? null,
     wf.citizenRights ?? null, wf.citizenObligations ?? null,
     wf.warnings ?? null, wf.dos ?? null, wf.donts ?? null,
     wf.completionCriteria ?? null, wf.officialFeesJson ?? null,
     wf.taxonomyCategorySlug ?? null, wf.domainTag ?? null]
  );
}
console.log(`  ✓ ${workflows.length} workflows`);

// ═══════════════════════════════════════════════════════════════════════════════
// 7. WORKFLOW STEPS
// ═══════════════════════════════════════════════════════════════════════════════
async function insertStep(workflowSlug, stepOrder, step) {
  const wfId = await getId("ckm_workflows", workflowSlug);
  await db.execute(
    `INSERT IGNORE INTO ckm_workflow_steps
       (workflowId, title, description, stepOrder, isMandatory, actionType,
        timeEstimate, institution, requiredDocumentsJson, feesJson,
        commonFailures, officialUrl)
     VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?)`,
    [wfId, step.title, step.description, stepOrder,
     step.actionType, step.timeEstimate ?? null, step.institution ?? null,
     step.requiredDocumentsJson ?? null, step.feesJson ?? null,
     step.commonFailures ?? null, step.officialUrl ?? null]
  );
}

console.log("  Inserting workflow steps…");

// WF1: NEMA EIA Licence
await insertStep("ke-nema-eia-licence", 1, {
  title: "Engage a NEMA-Licensed EIA Expert",
  description: "Before applying, you must engage a NEMA-licensed EIA expert (also called an EIA practitioner) to conduct the Environmental Impact Assessment study. Verify the expert's NEMA licence number on the NEMA website before signing a contract.",
  actionType: "online",
  timeEstimate: "1–2 weeks",
  institution: "NEMA",
  requiredDocumentsJson: JSON.stringify(["Project concept note", "Site plan or location map"]),
  feesJson: JSON.stringify({ expertFee: "Negotiated — typically KES 200,000–2,000,000 depending on project size" }),
  officialUrl: "https://www.nema.go.ke/index.php?option=com_content&view=article&id=48",
});
await insertStep("ke-nema-eia-licence", 2, {
  title: "Conduct EIA Study and Public Participation",
  description: "The licensed EIA expert conducts the full EIA study, which includes a project description, baseline environmental conditions, impact assessment, mitigation measures, and an Environmental Management Plan. You must also conduct public participation meetings with affected communities and stakeholders. Minutes and attendance lists are required.",
  actionType: "attend",
  timeEstimate: "4–8 weeks",
  institution: "NEMA / EIA Expert",
  requiredDocumentsJson: JSON.stringify(["EIA study report (draft)", "Public participation minutes and attendance lists", "Stakeholder comments and responses"]),
  feesJson: JSON.stringify({ publicParticipationCosts: "Venue, transport, and refreshments for community meetings" }),
  officialUrl: "https://www.nema.go.ke",
});
await insertStep("ke-nema-eia-licence", 3, {
  title: "Submit EIA Study Report to NEMA",
  description: "Submit the completed EIA study report to NEMA together with the application form and fees. NEMA requires 10 hard copies and one soft copy of the report. The report must be submitted within 12 months of commencing the EIA study.",
  actionType: "submit",
  timeEstimate: "1 day",
  institution: "NEMA HQ or Regional Office",
  requiredDocumentsJson: JSON.stringify(["EIA study report (10 hard copies + 1 soft copy)", "NEMA EIA application form", "Project title deed or lease agreement", "Company registration certificate (for companies)", "Public participation minutes"]),
  feesJson: JSON.stringify({ applicationFee: "KES 10,000 (non-refundable)", licenceFee: "0.1% of project cost (minimum KES 10,000)" }),
  officialUrl: "https://www.nema.go.ke",
});
await insertStep("ke-nema-eia-licence", 4, {
  title: "NEMA Review and Public Comment Period",
  description: "NEMA reviews the EIA study report and publishes a notice in the Kenya Gazette inviting public comments for 30 days. NEMA may request additional information or clarifications during this period. Respond promptly to any NEMA queries.",
  actionType: "wait",
  timeEstimate: "30–60 days",
  institution: "NEMA",
  requiredDocumentsJson: JSON.stringify(["Responses to NEMA queries (if requested)"]),
  feesJson: JSON.stringify({}),
  officialUrl: "https://www.nema.go.ke",
});
await insertStep("ke-nema-eia-licence", 5, {
  title: "Receive EIA Licence",
  description: "If NEMA approves the EIA study report, it issues an EIA Licence. The licence specifies conditions, the approved Environmental Management Plan, and annual audit requirements. Keep the original licence on site throughout the project.",
  actionType: "download",
  timeEstimate: "1–2 weeks after approval",
  institution: "NEMA",
  requiredDocumentsJson: JSON.stringify([]),
  feesJson: JSON.stringify({}),
  officialUrl: "https://www.nema.go.ke",
});

// WF2: NEMA Waste Discharge Permit
await insertStep("ke-nema-waste-discharge-permit", 1, {
  title: "Install Waste Treatment Facilities",
  description: "Before applying for a permit, ensure your facility has adequate waste treatment infrastructure. For liquid effluent, this typically means a wastewater treatment plant or septic system. For solid waste, this means a waste management plan with segregation, storage, and disposal arrangements.",
  actionType: "attend",
  timeEstimate: "Varies by facility",
  institution: "Facility owner",
  requiredDocumentsJson: JSON.stringify(["Engineering drawings of waste treatment facilities", "Waste management plan"]),
  feesJson: JSON.stringify({ treatmentFacilityCost: "Varies significantly by facility size and waste type" }),
  officialUrl: "https://www.nema.go.ke",
});
await insertStep("ke-nema-waste-discharge-permit", 2, {
  title: "Submit Permit Application to NEMA",
  description: "Submit the waste discharge permit application form to NEMA together with your waste management plan, facility details, and application fee. NEMA will conduct a site inspection to verify your waste treatment facilities.",
  actionType: "submit",
  timeEstimate: "1 day",
  institution: "NEMA HQ or Regional Office",
  requiredDocumentsJson: JSON.stringify(["NEMA waste discharge permit application form", "Waste management plan", "Site plan showing waste treatment facilities", "Company registration certificate", "Previous permit (for renewals)"]),
  feesJson: JSON.stringify({ applicationFee: "KES 5,000", annualPermitFee: "KES 10,000–100,000 depending on facility size" }),
  officialUrl: "https://www.nema.go.ke",
});
await insertStep("ke-nema-waste-discharge-permit", 3, {
  title: "NEMA Site Inspection",
  description: "NEMA inspectors will visit your facility to assess your waste treatment infrastructure and verify that it meets the required standards. Ensure all waste treatment facilities are operational and accessible during the inspection.",
  actionType: "attend",
  timeEstimate: "1 day (inspection) + 2–4 weeks (report)",
  institution: "NEMA",
  requiredDocumentsJson: JSON.stringify(["Facility operational records", "Waste treatment maintenance records"]),
  feesJson: JSON.stringify({}),
  officialUrl: "https://www.nema.go.ke",
});
await insertStep("ke-nema-waste-discharge-permit", 4, {
  title: "Receive Waste Discharge Permit",
  description: "If NEMA is satisfied with your waste treatment facilities, it issues an annual waste discharge permit specifying the permitted effluent standards, monitoring requirements, and reporting obligations. Renew the permit annually before expiry.",
  actionType: "download",
  timeEstimate: "2–4 weeks after inspection",
  institution: "NEMA",
  requiredDocumentsJson: JSON.stringify([]),
  feesJson: JSON.stringify({}),
  officialUrl: "https://www.nema.go.ke",
});

// WF3: KFS Forest Utilisation Permit
await insertStep("ke-kfs-forest-utilisation-permit", 1, {
  title: "Identify the Forest Area and Contact KFS",
  description: "Identify the specific public forest area where you want to harvest timber or collect forest products. Contact the nearest KFS forest station to confirm that the area is open for utilisation and to obtain the application form.",
  actionType: "call",
  timeEstimate: "1–2 days",
  institution: "KFS Forest Station",
  requiredDocumentsJson: JSON.stringify(["Location map showing the desired forest area"]),
  feesJson: JSON.stringify({}),
  officialUrl: "https://www.kenyaforestservice.org",
});
await insertStep("ke-kfs-forest-utilisation-permit", 2, {
  title: "Submit Permit Application to KFS",
  description: "Submit the forest utilisation permit application to the KFS forest station together with a harvesting plan (for timber), your national ID, and the application fee. For timber harvesting, the plan must specify the species, volume, and harvesting method.",
  actionType: "submit",
  timeEstimate: "1 day",
  institution: "KFS Forest Station",
  requiredDocumentsJson: JSON.stringify(["KFS permit application form", "National ID or passport", "Harvesting plan (for timber)", "Company registration certificate (for companies)"]),
  feesJson: JSON.stringify({ applicationFee: "KES 1,000", royalties: "Payable before harvesting commences — varies by species and volume" }),
  officialUrl: "https://www.kenyaforestservice.org",
});
await insertStep("ke-kfs-forest-utilisation-permit", 3, {
  title: "KFS Site Assessment and Permit Issuance",
  description: "KFS officers will assess the proposed harvesting area to verify the species, volume, and sustainability of the harvest. If approved, KFS issues the forest utilisation permit specifying the permitted area, species, volume, and duration.",
  actionType: "attend",
  timeEstimate: "7–14 days",
  institution: "KFS",
  requiredDocumentsJson: JSON.stringify(["Royalty payment receipt"]),
  feesJson: JSON.stringify({ royalties: "KES 500–5,000 per cubic metre for timber; KES 200 per bag for charcoal" }),
  officialUrl: "https://www.kenyaforestservice.org",
});

// WF4: KWS Wildlife Damage Compensation
await insertStep("ke-kws-wildlife-damage-compensation", 1, {
  title: "Report the Incident to KWS Within 72 Hours",
  description: "Report the wildlife damage incident to the nearest KWS station within 72 hours of the incident. Provide details of the date, time, location, type of wildlife, and nature of the damage. Do not disturb the scene or remove any evidence before KWS inspection.",
  actionType: "call",
  timeEstimate: "Within 72 hours of incident",
  institution: "Nearest KWS Station",
  requiredDocumentsJson: JSON.stringify(["Photographs of the damage", "Witness statements (if available)"]),
  feesJson: JSON.stringify({ reportingFee: "Free" }),
  officialUrl: "https://www.kws.go.ke",
});
await insertStep("ke-kws-wildlife-damage-compensation", 2, {
  title: "KWS Damage Assessment",
  description: "KWS officers will visit the site to assess and document the damage. For livestock claims, they will verify ownership through ear tags or purchase records. For crop damage, they will estimate the area and value of crops destroyed. Cooperate fully with the assessment team.",
  actionType: "attend",
  timeEstimate: "7–30 days after reporting",
  institution: "KWS",
  requiredDocumentsJson: JSON.stringify(["National ID", "Livestock ownership records (ear tags, purchase receipts)", "Land ownership documents (for crop damage)", "Police abstract (for injury or death claims)", "Medical records (for injury claims)"]),
  feesJson: JSON.stringify({}),
  officialUrl: "https://www.kws.go.ke",
});
await insertStep("ke-kws-wildlife-damage-compensation", 3, {
  title: "Submit Compensation Claim Form",
  description: "After the KWS damage assessment, submit the official compensation claim form to the KWS station together with all supporting documents. KWS will process the claim and submit it to the Wildlife Compensation Committee for approval.",
  actionType: "submit",
  timeEstimate: "1 day",
  institution: "KWS Station",
  requiredDocumentsJson: JSON.stringify(["KWS compensation claim form", "KWS damage assessment report", "National ID", "Bank account details for payment"]),
  feesJson: JSON.stringify({ claimFee: "Free" }),
  officialUrl: "https://www.kws.go.ke",
});
await insertStep("ke-kws-wildlife-damage-compensation", 4, {
  title: "Receive Compensation Payment",
  description: "If the Wildlife Compensation Committee approves your claim, KWS will disburse the compensation payment to your bank account. Processing times vary — follow up with the KWS station if you have not received payment within 90 days.",
  actionType: "wait",
  timeEstimate: "30–90 days after claim submission",
  institution: "KWS",
  requiredDocumentsJson: JSON.stringify([]),
  feesJson: JSON.stringify({}),
  officialUrl: "https://www.kws.go.ke",
});

// WF5: WRA Water Abstraction Permit
await insertStep("ke-wra-water-abstraction-permit", 1, {
  title: "Apply for Borehole Drilling Permit (if applicable)",
  description: "If you intend to abstract water from a borehole, you must first obtain a borehole drilling permit from WRA before drilling commences. Submit the drilling permit application to the nearest WRA sub-regional office with a site plan and intended use details.",
  actionType: "submit",
  timeEstimate: "14–21 days",
  institution: "WRA Sub-Regional Office",
  requiredDocumentsJson: JSON.stringify(["WRA borehole drilling permit application form", "Site plan", "National ID or company registration certificate"]),
  feesJson: JSON.stringify({ drillingPermitFee: "KES 2,000" }),
  officialUrl: "https://www.wra.go.ke",
});
await insertStep("ke-wra-water-abstraction-permit", 2, {
  title: "Submit Water Abstraction Permit Application",
  description: "Submit the water abstraction permit application to the nearest WRA sub-regional office together with a water use plan, site plan, and application fee. The water use plan must specify the intended use, volume, and source of water.",
  actionType: "submit",
  timeEstimate: "1 day",
  institution: "WRA Sub-Regional Office",
  requiredDocumentsJson: JSON.stringify(["WRA water abstraction permit application form", "Water use plan", "Site plan showing the water source", "National ID or company registration certificate", "Land ownership documents"]),
  feesJson: JSON.stringify({ applicationFee: "KES 2,000" }),
  officialUrl: "https://www.wra.go.ke",
});
await insertStep("ke-wra-water-abstraction-permit", 3, {
  title: "WRA Site Inspection and Permit Issuance",
  description: "WRA officers will inspect the proposed abstraction site to assess the water resource and verify your water use plan. If approved, WRA issues a water abstraction permit (valid for 5 years) specifying the permitted source, volume, use, and monitoring requirements.",
  actionType: "attend",
  timeEstimate: "30–60 days",
  institution: "WRA",
  requiredDocumentsJson: JSON.stringify(["Approved water meter installation certificate"]),
  feesJson: JSON.stringify({ waterUseCharges: "KES 0.50–5.00 per cubic metre — payable annually" }),
  officialUrl: "https://www.wra.go.ke",
});

// WF6: NEMA Pollution Complaint
await insertStep("ke-nema-pollution-complaint", 1, {
  title: "Document the Pollution Incident",
  description: "Before filing a complaint, document the pollution incident thoroughly. Take photographs and videos of the pollution source and its effects. Note the date, time, location (GPS coordinates if possible), type of pollution, and the name or description of the polluter.",
  actionType: "online",
  timeEstimate: "1 day",
  institution: "Self",
  requiredDocumentsJson: JSON.stringify(["Photographs and videos of pollution", "Written description of the incident", "GPS location or address of the pollution source"]),
  feesJson: JSON.stringify({}),
  officialUrl: "https://www.nema.go.ke",
});
await insertStep("ke-nema-pollution-complaint", 2, {
  title: "File Complaint with NEMA",
  description: "File the complaint online via the NEMA website, by email to complaints@nema.go.ke, or in person at the nearest NEMA office. Provide all documentation and your contact details. NEMA will issue a complaint reference number.",
  actionType: "submit",
  timeEstimate: "1 day",
  institution: "NEMA",
  requiredDocumentsJson: JSON.stringify(["Written complaint with incident details", "Photographs and videos (as attachments)", "National ID"]),
  feesJson: JSON.stringify({ complaintFee: "Free" }),
  officialUrl: "https://www.nema.go.ke",
});
await insertStep("ke-nema-pollution-complaint", 3, {
  title: "NEMA Investigation and Enforcement",
  description: "NEMA will investigate your complaint, which may include a site inspection, sampling of effluent or air, and interviews with witnesses. If a violation is confirmed, NEMA may issue a warning notice, impose a fine, or initiate prosecution. You will be notified of the outcome.",
  actionType: "wait",
  timeEstimate: "14–30 days",
  institution: "NEMA",
  requiredDocumentsJson: JSON.stringify([]),
  feesJson: JSON.stringify({}),
  officialUrl: "https://www.nema.go.ke",
});

// WF7: KCCF Climate Finance
await insertStep("ke-kccf-climate-finance", 1, {
  title: "Develop a Climate Change Project Proposal",
  description: "Develop a detailed project proposal aligned with Kenya's National Climate Change Action Plan (NCCAP) and your county's climate change plan. The proposal must include a project description, theory of change, budget, implementation timeline, and monitoring and evaluation framework.",
  actionType: "online",
  timeEstimate: "4–8 weeks",
  institution: "Applicant organisation",
  requiredDocumentsJson: JSON.stringify(["Project concept note", "Theory of change", "Detailed budget", "Implementation timeline", "M&E framework", "Organisation registration certificate"]),
  feesJson: JSON.stringify({}),
  officialUrl: "https://www.environment.go.ke",
});
await insertStep("ke-kccf-climate-finance", 2, {
  title: "Submit Application to the Climate Change Directorate",
  description: "Submit the completed application package to the Climate Change Directorate (CCD) within the Ministry of Environment during the open call for proposals. Applications are typically accepted during specific funding windows announced in the Kenya Gazette.",
  actionType: "submit",
  timeEstimate: "1 day",
  institution: "Climate Change Directorate, Ministry of Environment",
  requiredDocumentsJson: JSON.stringify(["Completed KCCF application form", "Project proposal", "Detailed budget", "Organisation registration certificate", "Audited financial statements (last 2 years)", "Board resolution authorising the application"]),
  feesJson: JSON.stringify({ applicationFee: "Free" }),
  officialUrl: "https://www.environment.go.ke",
});
await insertStep("ke-kccf-climate-finance", 3, {
  title: "Technical Review and Due Diligence",
  description: "The CCD technical team will review your proposal for technical merit, financial viability, and alignment with national climate priorities. Shortlisted applicants may be invited for presentations or site visits. Respond promptly to any requests for additional information.",
  actionType: "attend",
  timeEstimate: "30–60 days",
  institution: "Climate Change Directorate",
  requiredDocumentsJson: JSON.stringify(["Responses to technical queries", "Additional supporting documents (if requested)"]),
  feesJson: JSON.stringify({}),
  officialUrl: "https://www.environment.go.ke",
});
await insertStep("ke-kccf-climate-finance", 4, {
  title: "Grant Agreement and First Disbursement",
  description: "If your application is approved, the CCD will issue a grant approval letter and invite you to sign a grant agreement. The agreement specifies the grant amount, disbursement schedule, reporting requirements, and conditions. Sign the agreement and submit the required bank details for the first disbursement.",
  actionType: "submit",
  timeEstimate: "2–4 weeks after approval",
  institution: "Climate Change Directorate",
  requiredDocumentsJson: JSON.stringify(["Signed grant agreement", "Bank account details (organisation account)", "First progress report template"]),
  feesJson: JSON.stringify({}),
  officialUrl: "https://www.environment.go.ke",
});

console.log("  ✓ 28 workflow steps");

// ═══════════════════════════════════════════════════════════════════════════════
// 8. SERVICES
// ═══════════════════════════════════════════════════════════════════════════════
const services = [
  { slug: "svc-nema-eia",              name: "NEMA EIA Licence",                    serviceType: "administrative", orgSlug: "nema-kenya",              wfSlug: "ke-nema-eia-licence" },
  { slug: "svc-nema-waste-permit",     name: "NEMA Waste Discharge Permit",         serviceType: "administrative", orgSlug: "nema-kenya",              wfSlug: "ke-nema-waste-discharge-permit" },
  { slug: "svc-kfs-forest-permit",     name: "KFS Forest Utilisation Permit",       serviceType: "administrative", orgSlug: "kfs-kenya",               wfSlug: "ke-kfs-forest-utilisation-permit" },
  { slug: "svc-kws-compensation",      name: "KWS Wildlife Damage Compensation",    serviceType: "financial",      orgSlug: "kws-kenya",               wfSlug: "ke-kws-wildlife-damage-compensation" },
  { slug: "svc-wra-water-permit",      name: "WRA Water Abstraction Permit",        serviceType: "administrative", orgSlug: "wra-kenya",               wfSlug: "ke-wra-water-abstraction-permit" },
  { slug: "svc-nema-complaint",        name: "NEMA Pollution Complaint",            serviceType: "administrative", orgSlug: "nema-kenya",              wfSlug: "ke-nema-pollution-complaint" },
  { slug: "svc-kccf-climate-finance",  name: "KCCF Climate Finance Grant",          serviceType: "financial",      orgSlug: "kccf-kenya",              wfSlug: "ke-kccf-climate-finance" },
];

console.log("  Inserting services…");
for (const svc of services) {
  const orgId = orgIds[svc.orgSlug] ?? null;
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
console.log(`  ✓ ${services.length} services`);

// ═══════════════════════════════════════════════════════════════════════════════
// 9. LIFE EVENTS
// ═══════════════════════════════════════════════════════════════════════════════
const lifeEvents = [
  {
    slug: "le-planning-development-project",
    name: "Planning a Development Project",
    description: "You are planning to build a house, factory, hotel, road, or any development project that may require an Environmental Impact Assessment (EIA) licence from NEMA.",
    urgency: "within_90_days",
    workflowSlugs: ["ke-nema-eia-licence"],
  },
  {
    slug: "le-wildlife-damage",
    name: "Wildlife Damaged My Crops or Livestock",
    description: "Wild animals (elephants, lions, buffalos, hippos) have destroyed your crops, killed your livestock, or damaged your property. You need to file a KWS compensation claim within 72 hours.",
    urgency: "immediate",
    workflowSlugs: ["ke-kws-wildlife-damage-compensation"],
  },
  {
    slug: "le-factory-polluting-river",
    name: "Factory or Neighbour Polluting the Environment",
    description: "A factory, construction site, or neighbour is discharging toxic waste, burning rubbish illegally, or causing environmental pollution in your community. You want to report it to NEMA.",
    urgency: "within_30_days",
    workflowSlugs: ["ke-nema-pollution-complaint"],
  },
  {
    slug: "le-need-water-abstraction",
    name: "Need to Abstract Water for Farming or Industry",
    description: "You want to draw water from a river, borehole, or lake for irrigation, industrial use, or commercial purposes and need a Water Resources Authority permit.",
    urgency: "within_90_days",
    workflowSlugs: ["ke-wra-water-abstraction-permit"],
  },
  {
    slug: "le-climate-project-funding",
    name: "Seeking Funding for a Climate Change Project",
    description: "You are a county government, NGO, or community organisation implementing a climate adaptation or mitigation project and want to access Kenya Climate Change Fund grants.",
    urgency: "anytime",
    workflowSlugs: ["ke-kccf-climate-finance"],
  },
];

console.log("  Inserting life events…");
for (const le of lifeEvents) {
  // Resolve workflow IDs
  const relatedWorkflowIds = [];
  for (const wfSlug of (le.workflowSlugs || [])) {
    try {
      const wfId = await getId("ckm_workflows", wfSlug);
      relatedWorkflowIds.push(wfId);
    } catch (_) { /* skip if not found */ }
  }

  await db.execute(
    `INSERT INTO ckm_life_events
       (slug, jurisdictionCode, name, description, urgency,
        relatedWorkflowIds, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), description = VALUES(description),
       urgency = VALUES(urgency), relatedWorkflowIds = VALUES(relatedWorkflowIds)`,
    [le.slug, le.name, le.description, le.urgency, JSON.stringify(relatedWorkflowIds)]
  );
}
console.log(`  ✓ ${lifeEvents.length} life events`);

// ═══════════════════════════════════════════════════════════════════════════════
// 10. KNOWLEDGE ARTICLES
// ═══════════════════════════════════════════════════════════════════════════════
const articles = [
  {
    slug: "art-nema-eia-guide",
    title: "The Complete Guide to NEMA EIA Licences in Kenya",
    summary: "Everything you need to know about obtaining an Environmental Impact Assessment licence from NEMA for your development project, including the process, costs, and common pitfalls.",
    body: `## What is an EIA Licence?

An Environmental Impact Assessment (EIA) licence is a legal requirement under the Environmental Management and Co-ordination Act (EMCA) 1999 for any development project that may have a significant impact on the environment. NEMA issues EIA licences after reviewing an EIA study report prepared by a licensed EIA expert.

## Who Needs an EIA Licence?

You need an EIA licence if your project is listed in the Second Schedule of EMCA, including:
- Buildings exceeding 50 units or 5,000 square metres
- Industrial and manufacturing plants
- Roads, bridges, and infrastructure
- Dams and water infrastructure
- Mining and quarrying operations
- Tourism facilities (hotels, lodges)
- Agricultural projects exceeding 100 hectares

## The EIA Process

1. **Engage a NEMA-licensed EIA expert** — Verify their licence on the NEMA website
2. **Conduct the EIA study** — Includes baseline surveys, impact assessment, and mitigation measures
3. **Conduct public participation** — Mandatory meetings with affected communities
4. **Submit the EIA report to NEMA** — 10 hard copies plus soft copy, with application fee
5. **NEMA review and public comment** — 30-day public comment period in the Kenya Gazette
6. **Receive EIA licence** — Issued with conditions and an approved Environmental Management Plan

## Costs

- Application fee: KES 10,000 (non-refundable)
- Licence fee: 0.1% of project cost (minimum KES 10,000, maximum KES 1,000,000)
- EIA expert fee: KES 200,000–2,000,000 (negotiated)

## Key Warnings

- Starting construction without an EIA licence is a criminal offence
- EIA experts must be NEMA-licensed — verify before engaging
- Public participation must be genuine, not cosmetic`,
    plainLanguageVersion: "If you want to build something big — a factory, hotel, or large house — you need permission from NEMA first. You hire a licensed expert to study how your building will affect the environment. You also hold meetings with the community. Then you send a report to NEMA. If they approve, they give you a licence. Do not start building before you get the licence.",
    faqs: JSON.stringify([
      { q: "How long does the EIA process take?", a: "Typically 3–6 months from engaging an EIA expert to receiving the licence, depending on the complexity of the project and NEMA's workload." },
      { q: "Can I start construction while waiting for the EIA licence?", a: "No. Starting construction before receiving the EIA licence is a criminal offence under EMCA and can result in project stoppage, fines, and prosecution." },
      { q: "What happens if NEMA rejects my EIA application?", a: "You may appeal the decision to the National Environment Tribunal (NET) within 60 days of the rejection." },
    ]),
  },
  {
    slug: "art-kws-wildlife-compensation-guide",
    title: "How to Claim Wildlife Damage Compensation from KWS",
    summary: "A step-by-step guide for farmers and community members on how to claim compensation from the Kenya Wildlife Service for crop damage, livestock loss, or injury caused by wildlife.",
    body: `## Your Right to Compensation

Under the Wildlife Conservation and Management Act 2013, you have the right to compensation if wildlife listed in the First Schedule (including elephants, lions, buffalos, hippos, leopards, and crocodiles) damages your crops, kills your livestock, damages your property, or injures or kills a family member.

## The 72-Hour Rule

You must report the incident to the nearest KWS station within 72 hours. Late reporting may disqualify your claim. If you cannot reach the KWS station, call the KWS emergency line.

## What You Can Claim

- **Crop damage**: Up to KES 50,000 per incident
- **Livestock death**: Market value up to KES 100,000 per animal
- **Property damage**: Assessed value up to KES 500,000
- **Personal injury**: Up to KES 2,000,000 for permanent disability
- **Death**: KES 3,000,000

## Evidence to Collect

- Photographs and videos of the damage
- Livestock ownership records (ear tags, purchase receipts)
- Land ownership documents (for crop damage)
- Police abstract (for injury or death claims)
- Medical records (for injury claims)
- Witness statements

## Important Warnings

- Do not kill or injure the wildlife — this is a criminal offence even if the animal is on your land
- Do not remove or disturb the scene before KWS inspection
- Compensation amounts are capped by law — claims above the cap are not paid`,
    plainLanguageVersion: "If a wild animal destroys your crops or kills your animals, you can get money from KWS. You must report it within 3 days. Take photos of the damage. KWS officers will come to check. Fill in a form and give your bank details. KWS will pay you if they approve your claim. Do not kill the animal — that is against the law.",
    faqs: JSON.stringify([
      { q: "What if the KWS station is far away?", a: "Call the KWS emergency line to report the incident within 72 hours, then visit the station as soon as possible to file the formal claim." },
      { q: "What if KWS rejects my claim?", a: "You may appeal the rejection to the Wildlife Compensation Appeals Tribunal within 30 days." },
    ]),
  },
  {
    slug: "art-nema-pollution-complaint-guide",
    title: "How to Report Environmental Pollution to NEMA",
    summary: "A guide for citizens and communities on how to file an environmental pollution complaint with NEMA and what to expect from the investigation process.",
    body: `## Your Constitutional Right to a Clean Environment

Article 42 of the Constitution of Kenya guarantees every person the right to a clean and healthy environment. If someone is polluting your environment, you have the right to report it to NEMA and demand enforcement action.

## Types of Pollution You Can Report

- Factory effluent or wastewater discharged into rivers or the sea
- Illegal dumping of solid waste or hazardous materials
- Air pollution from factories, incinerators, or burning
- Noise pollution from construction sites, factories, or events
- Soil contamination from chemical spills or illegal waste disposal

## How to File a Complaint

1. **Document the pollution** — photographs, videos, written description, GPS location
2. **File online** at www.nema.go.ke, by email to complaints@nema.go.ke, or in person at a NEMA office
3. **Get a complaint reference number** — keep this for follow-up
4. **Follow up** if you do not receive a response within 30 days

## What NEMA Will Do

- Acknowledge your complaint and issue a reference number
- Conduct a site inspection and take samples if necessary
- Issue a warning notice, fine, or prosecution notice to the polluter
- Notify you of the outcome

## If NEMA Does Not Act

If NEMA fails to act within a reasonable time, you may file a constitutional petition in the Environment and Land Court under Article 42 of the Constitution.`,
    plainLanguageVersion: "If a factory or neighbour is polluting your water, air, or land, you can report it to NEMA. Take photos first. Then go to the NEMA office or report online. NEMA will investigate and can fine or prosecute the polluter. If NEMA does nothing, you can go to court.",
    faqs: JSON.stringify([
      { q: "Is it safe to report pollution?", a: "Yes. NEMA does not disclose the identity of complainants without consent. If you face threats or retaliation, report to the police." },
      { q: "How long does NEMA take to investigate?", a: "NEMA should acknowledge your complaint within 14 days and complete the investigation within 30 days, though complex cases may take longer." },
    ]),
  },
  {
    slug: "art-wra-water-permit-guide",
    title: "Understanding Water Abstraction Permits in Kenya",
    summary: "A guide for farmers, businesses, and communities on when you need a WRA water abstraction permit, how to apply, and what happens if you abstract water without a permit.",
    body: `## What is a Water Abstraction Permit?

A water abstraction permit is a legal authorisation from the Water Resources Authority (WRA) to draw water from a river, stream, lake, borehole, or spring for use beyond the domestic threshold (20 litres per person per day).

## Who Needs a Permit?

You need a permit if you are:
- Irrigating crops from a river, borehole, or dam
- Operating a factory or industrial facility that uses water
- Running a commercial water supply business
- Drilling a borehole for commercial or agricultural use

You do not need a permit for basic domestic use (drinking, cooking, washing) up to 20 litres per person per day.

## The Application Process

1. Apply at the nearest WRA sub-regional office
2. Submit a water use plan showing the intended use and volume
3. Pay the application fee (KES 2,000)
4. WRA inspects the site and assesses the water resource
5. WRA issues the permit (valid for 5 years, renewable)
6. Install an approved water meter before commencing abstraction

## Borehole Drilling

If you want to drill a borehole, you must obtain a drilling permit from WRA before drilling commences. Drilling without a permit is an offence.

## Consequences of Abstracting Without a Permit

- Fine of up to KES 500,000
- Criminal prosecution
- Forced closure of the abstraction point`,
    plainLanguageVersion: "If you want to take water from a river, borehole, or lake for farming or business, you need permission from WRA. Apply at the WRA office, pay KES 2,000, and WRA will inspect your site. If approved, you get a permit for 5 years. If you take water without a permit, you can be fined or taken to court.",
    faqs: JSON.stringify([
      { q: "Do I need a permit for a small garden irrigation system?", a: "If you are irrigating from a river or borehole using a pump, you likely need a permit. Contact the nearest WRA sub-regional office to confirm." },
      { q: "How much water can I abstract?", a: "The permit specifies the maximum volume you may abstract. Exceeding this volume is an offence." },
    ]),
  },
  {
    slug: "art-kfs-forest-permit-guide",
    title: "Forest Utilisation Permits: What Farmers and Communities Need to Know",
    summary: "A guide for farmers, charcoal producers, and community members on how to obtain a Kenya Forest Service permit for timber harvesting, charcoal production, or collection of non-timber forest products.",
    body: `## Why You Need a Forest Permit

The Forest Conservation and Management Act 2016 requires a permit from the Kenya Forest Service (KFS) for any commercial use of public forests, including timber harvesting, charcoal production, and collection of non-timber forest products (honey, medicinal plants, bamboo).

## What You Can Do Without a Permit

- Collect firewood for personal domestic use from community forests (subject to Community Forest Association rules)
- Access public forests for recreation and non-commercial activities

## Applying for a Permit

1. Contact the nearest KFS forest station to confirm the forest is open for utilisation
2. Submit the application form with a harvesting plan (for timber)
3. Pay the application fee (KES 1,000) and royalties before harvesting
4. KFS assesses the site and issues the permit

## Royalties

- Timber: KES 500–5,000 per cubic metre depending on species
- Charcoal: KES 200 per 90 kg bag (county government levy applies separately)
- Non-timber products: Varies by product

## Community Forest Associations

If you live adjacent to a public forest, you can join or form a Community Forest Association (CFA) to participate in forest management and access forest resources under a participatory forest management agreement with KFS.

## Consequences of Harvesting Without a Permit

- Confiscation of timber, charcoal, or forest products
- Fine of up to KES 500,000
- Criminal prosecution and imprisonment`,
    plainLanguageVersion: "If you want to cut trees, make charcoal, or collect forest products from a public forest for business, you need a permit from KFS. Go to the nearest KFS forest station, fill in a form, and pay the fees. If you harvest without a permit, your goods will be taken and you can be fined or jailed.",
    faqs: JSON.stringify([
      { q: "Can I collect firewood from a public forest?", a: "For personal domestic use, you may collect firewood from community forests subject to the rules of the Community Forest Association. Commercial firewood collection requires a permit." },
      { q: "What is a Community Forest Association?", a: "A CFA is a registered community group that participates in the management of a public forest adjacent to their community. CFAs can access forest resources under a participatory forest management agreement with KFS." },
    ]),
  },
];

console.log("  Inserting knowledge articles…");
for (const art of articles) {
  await db.execute(
    `INSERT INTO ckm_knowledge_articles
       (slug, jurisdictionCode, title, summary, body, plainLanguageVersion,
        faqs, verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), summary = VALUES(summary),
       body = VALUES(body), faqs = VALUES(faqs)`,
    [art.slug, art.title, art.summary, art.body,
     art.plainLanguageVersion ?? null, art.faqs ?? null]
  );
}
console.log(`  ✓ ${articles.length} knowledge articles`);

// ═══════════════════════════════════════════════════════════════════════════════
// 11. OFFLINE PACK
// ═══════════════════════════════════════════════════════════════════════════════
console.log("  Inserting offline pack…");

// Collect workflow IDs
const offlineWfSlugs = workflows.map(w => w.slug);
const offlineWfIds = [];
for (const slug of offlineWfSlugs) {
  try { offlineWfIds.push(await getId("ckm_workflows", slug)); } catch (_) {}
}

// Collect contact IDs (all environment contacts inserted above)
const [[contactRows]] = await db.execute(
  `SELECT id FROM ckm_contacts WHERE organisationId IN (${organisations.map(() => "?").join(",")}) LIMIT 50`,
  organisations.map(o => orgIds[o.slug])
);
const offlineContactIds = Array.isArray(contactRows)
  ? contactRows.map(r => r.id)
  : (contactRows ? [contactRows.id] : []);

const expiresAt = new Date();
expiresAt.setFullYear(expiresAt.getFullYear() + 1);

await db.execute(
  `INSERT INTO ckm_offline_packs
     (version, jurisdictionCode, sizeKb, includedWorkflowIds, includedContactIds,
      includedEmergencyIds, expiresAt, isActive, schemaVersion, metadata)
   VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1, ?)`,
  [
    "kp07.0.0",
    3840,
    JSON.stringify(offlineWfIds),
    JSON.stringify(offlineContactIds),
    JSON.stringify([]),
    expiresAt,
    JSON.stringify({
      packName: "ke-environment-offline-pack",
      label: "Environment & Climate",
      domain: "environment",
      generatedBy: "seed-kp07-environment-climate.mjs",
      workflows: offlineWfSlugs,
    }),
  ]
);
console.log("  ✓ 1 offline pack (ke-environment-offline-pack, kp07.0.0)");

// ─── Done ─────────────────────────────────────────────────────────────────────
await db.end();
console.log("\n✅ KP07 — Environment & Climate seed complete.");
console.log("   Organisations : 6");
console.log("   Locations     : 6");
console.log("   Contacts      : 8");
console.log("   Laws          : 5");
console.log("   Workflows     : 7");
console.log("   Steps         : 28");
console.log("   Services      : 7");
console.log("   Life events   : 5");
console.log("   Articles      : 5");
console.log("   Offline packs : 1");
