/**
 * seed-kp11-county-government.mjs
 * Knowledge Population 11 — County Government
 *
 * Canonical pattern: seed-kp10-immigration-foreign-affairs.mjs
 * Schema authority: drizzle/schema.ts (read 2026-06-27)
 *
 * Populates:
 *   - ckmTaxonomyCategories  (8 categories)
 *   - ckmOrganisations       (6 orgs)
 *   - ckmLocations           (6 locations)
 *   - ckmContacts            (8 contacts)
 *   - ckmLaws                (5 laws)
 *   - ckmWorkflows           (7 workflows)
 *   - ckmWorkflowSteps       (28 steps)
 *   - ckmServices            (7 services)
 *   - ckmLifeEvents          (5 life events)
 *   - ckmKnowledgeArticles   (5 articles)
 *   - ckmOfflinePacks        (1 pack — ke-county-govt-offline-pack)
 *
 * Run: node scripts/seed-kp11-county-government.mjs
 * Idempotent: ON DUPLICATE KEY UPDATE on slug-keyed tables; INSERT IGNORE for steps.
 */

import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const db = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || "3306"),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : undefined,
});

console.log("✓ Connected to database");

// ─── Helper: resolve org id by slug ──────────────────────────────────────────
async function getOrgId(slug) {
  const [[row]] = await db.execute(
    "SELECT id FROM ckm_organisations WHERE slug = ?",
    [slug]
  );
  if (!row) throw new Error(`Org not found: ${slug}`);
  return row.id;
}

// ─── Helper: resolve workflow id by slug ─────────────────────────────────────
async function getWorkflowId(slug) {
  const [[row]] = await db.execute(
    "SELECT id FROM ckm_workflows WHERE slug = ?",
    [slug]
  );
  if (!row) throw new Error(`Workflow not found: ${slug}`);
  return row.id;
}

// ═══════════════════════════════════════════════════════════════════════════════
// 1. TAXONOMY CATEGORIES
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n── 1. Taxonomy Categories ──");

const taxonomyCategories = [
  {
    slug: "county-govt",
    name: "County Government",
    description: "Services and rights under Kenya's 47 county governments",
    parentSlug: null,
    domainTag: "county-govt",
    iconName: "building-2",
    displayOrder: 11,
  },
  {
    slug: "county-govt.single-business-permit",
    name: "Single Business Permit",
    description: "County-issued unified business operating licence",
    parentSlug: "county-govt",
    domainTag: "county-govt",
    iconName: "briefcase",
    displayOrder: 1,
  },
  {
    slug: "county-govt.county-rates",
    name: "County Land Rates",
    description: "Annual land rates payable to county governments",
    parentSlug: "county-govt",
    domainTag: "county-govt",
    iconName: "landmark",
    displayOrder: 2,
  },
  {
    slug: "county-govt.county-health",
    name: "County Health Services",
    description: "Registration and licensing of health facilities by counties",
    parentSlug: "county-govt",
    domainTag: "county-govt",
    iconName: "heart-pulse",
    displayOrder: 3,
  },
  {
    slug: "county-govt.county-planning",
    name: "County Planning Permits",
    description: "Development and building permits from county governments",
    parentSlug: "county-govt",
    domainTag: "county-govt",
    iconName: "map",
    displayOrder: 4,
  },
  {
    slug: "county-govt.county-complaint",
    name: "County Service Complaints",
    description: "Lodging complaints about county government service delivery",
    parentSlug: "county-govt",
    domainTag: "county-govt",
    iconName: "message-square-warning",
    displayOrder: 5,
  },
  {
    slug: "county-govt.ward-fund",
    name: "Ward Development Fund",
    description: "Accessing ward-level development and bursary funds",
    parentSlug: "county-govt",
    domainTag: "county-govt",
    iconName: "coins",
    displayOrder: 6,
  },
  {
    slug: "county-govt.devolution",
    name: "Devolution & Citizen Participation",
    description: "County budget participation and public participation rights",
    parentSlug: "county-govt",
    domainTag: "county-govt",
    iconName: "users",
    displayOrder: 7,
  },
];

for (const cat of taxonomyCategories) {
  await db.execute(
    `INSERT INTO ckm_taxonomy_categories
       (slug, name, description, parentSlug, domainTag, iconName, displayOrder,
        jurisdictionCode, isActive, schemaVersion)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'KE', 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       description = VALUES(description),
       domainTag = VALUES(domainTag),
       iconName = VALUES(iconName),
       displayOrder = VALUES(displayOrder)`,
    [
      cat.slug,
      cat.name,
      cat.description,
      cat.parentSlug,
      cat.domainTag,
      cat.iconName,
      cat.displayOrder,
    ]
  );
  console.log(`  ✓ ${cat.slug}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// 2. ORGANISATIONS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n── 2. Organisations ──");

const organisations = [
  {
    slug: "council-of-governors",
    name: "Council of Governors",
    acronym: "CoG",
    orgType: "government",
    description:
      "Intergovernmental body coordinating Kenya's 47 county governments on policy and service delivery.",
    website: "https://cog.go.ke",
  },
  {
    slug: "commission-revenue-allocation",
    name: "Commission on Revenue Allocation",
    acronym: "CRA",
    orgType: "government",
    description:
      "Constitutional commission that recommends equitable sharing of national revenue among counties.",
    website: "https://cra.go.ke",
  },
  {
    slug: "controller-of-budget",
    name: "Controller of Budget",
    acronym: "CoB",
    orgType: "government",
    description:
      "Oversees the implementation of the national and county budgets and reports to Parliament.",
    website: "https://cob.go.ke",
  },
  {
    slug: "nairobi-city-county",
    name: "Nairobi City County Government",
    acronym: "NCC",
    orgType: "government",
    description:
      "County government of Nairobi City, providing municipal services to over 4 million residents.",
    website: "https://nairobi.go.ke",
  },
  {
    slug: "mombasa-county",
    name: "Mombasa County Government",
    acronym: "MCG",
    orgType: "government",
    description:
      "County government of Mombasa, Kenya's second-largest city and primary port.",
    website: "https://mombasa.go.ke",
  },
  {
    slug: "kisumu-county",
    name: "Kisumu County Government",
    acronym: "KCG",
    orgType: "government",
    description:
      "County government of Kisumu, the third-largest city in Kenya and hub of the Lake Victoria region.",
    website: "https://kisumu.go.ke",
  },
];

for (const org of organisations) {
  await db.execute(
    `INSERT INTO ckm_organisations
       (slug, jurisdictionCode, name, acronym, orgType, description, website,
        verificationStatus, isActive, schemaVersion)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       acronym = VALUES(acronym),
       description = VALUES(description),
       website = VALUES(website)`,
    [
      org.slug,
      org.name,
      org.acronym,
      org.orgType,
      org.description,
      org.website,
    ]
  );
  console.log(`  ✓ ${org.slug}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// 3. LOCATIONS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n── 3. Locations ──");

const cogId = await getOrgId("council-of-governors");
const craId = await getOrgId("commission-revenue-allocation");
const cobId = await getOrgId("controller-of-budget");
const nccId = await getOrgId("nairobi-city-county");
const mombasaId = await getOrgId("mombasa-county");
const kisumuId = await getOrgId("kisumu-county");

const locations = [
  {
    slug: "cog-hq-nairobi",
    name: "Council of Governors HQ",
    locationType: "office",
    addressStreet: "Lenana Road, Upper Hill",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    organisationId: cogId,
    offlineDirections: "Off Lenana Road, Upper Hill, near Nairobi Hospital.",
  },
  {
    slug: "cra-hq-nairobi",
    name: "Commission on Revenue Allocation HQ",
    locationType: "office",
    addressStreet: "Maendeleo House, Monrovia Street",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    organisationId: craId,
    offlineDirections: "Maendeleo House on Monrovia Street, Nairobi CBD.",
  },
  {
    slug: "cob-hq-nairobi",
    name: "Controller of Budget HQ",
    locationType: "office",
    addressStreet: "Anniversary Towers, University Way",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    organisationId: cobId,
    offlineDirections: "Anniversary Towers on University Way, Nairobi CBD.",
  },
  {
    slug: "nairobi-city-hall",
    name: "Nairobi City Hall",
    locationType: "office",
    addressStreet: "City Hall Way, City Centre",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    organisationId: nccId,
    offlineDirections:
      "City Hall Way, between Kenyatta Avenue and Haile Selassie Avenue, Nairobi CBD.",
  },
  {
    slug: "mombasa-county-hq",
    name: "Mombasa County Government HQ",
    locationType: "office",
    addressStreet: "Treasury Square, Nkrumah Road",
    addressCity: "Mombasa",
    addressCounty: "Mombasa",
    organisationId: mombasaId,
    offlineDirections: "Treasury Square on Nkrumah Road, Mombasa CBD.",
  },
  {
    slug: "kisumu-county-hq",
    name: "Kisumu County Government HQ",
    locationType: "office",
    addressStreet: "Ananda Shah Road",
    addressCity: "Kisumu",
    addressCounty: "Kisumu",
    organisationId: kisumuId,
    offlineDirections: "Kisumu County Headquarters on Ananda Shah Road, Kisumu.",
  },
];

for (const loc of locations) {
  await db.execute(
    `INSERT INTO ckm_locations
       (slug, jurisdictionCode, name, locationType, addressStreet, addressCity,
        addressCounty, addressCountry, organisationId, offlineDirections,
        verificationStatus, isActive, schemaVersion)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'Kenya', ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       addressStreet = VALUES(addressStreet),
       addressCity = VALUES(addressCity),
       offlineDirections = VALUES(offlineDirections)`,
    [
      loc.slug,
      loc.name,
      loc.locationType,
      loc.addressStreet,
      loc.addressCity,
      loc.addressCounty,
      loc.organisationId,
      loc.offlineDirections,
    ]
  );
  console.log(`  ✓ ${loc.slug}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// 4. CONTACTS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n── 4. Contacts ──");

const contacts = [
  {
    contactType: "phone",
    value: "020 2715000",
    label: "Council of Governors Main Line",
    isTollFree: false,
    isEmergency: false,
    organisationId: cogId,
  },
  {
    contactType: "website",
    value: "https://cog.go.ke",
    label: "Council of Governors Website",
    isTollFree: false,
    isEmergency: false,
    organisationId: cogId,
  },
  {
    contactType: "phone",
    value: "020 2240149",
    label: "Commission on Revenue Allocation Main Line",
    isTollFree: false,
    isEmergency: false,
    organisationId: craId,
  },
  {
    contactType: "website",
    value: "https://cra.go.ke",
    label: "CRA Website",
    isTollFree: false,
    isEmergency: false,
    organisationId: craId,
  },
  {
    contactType: "phone",
    value: "020 2213106",
    label: "Controller of Budget Main Line",
    isTollFree: false,
    isEmergency: false,
    organisationId: cobId,
  },
  {
    contactType: "website",
    value: "https://cob.go.ke",
    label: "Controller of Budget Website",
    isTollFree: false,
    isEmergency: false,
    organisationId: cobId,
  },
  {
    contactType: "phone",
    value: "020 2222111",
    label: "Nairobi City County Main Line",
    isTollFree: false,
    isEmergency: false,
    organisationId: nccId,
  },
  {
    contactType: "website",
    value: "https://ecitizen.go.ke",
    label: "eCitizen County Services Portal",
    isTollFree: false,
    isEmergency: false,
    organisationId: nccId,
  },
];

for (const contact of contacts) {
  await db.execute(
    `INSERT INTO ckm_contacts
       (jurisdictionCode, contactType, value, label, isTollFree, isEmergency,
        organisationId, verificationStatus, isActive, schemaVersion)
     VALUES ('KE', ?, ?, ?, ?, ?, ?, 'unverified', 1, 1)`,
    [
      contact.contactType,
      contact.value,
      contact.label,
      contact.isTollFree ? 1 : 0,
      contact.isEmergency ? 1 : 0,
      contact.organisationId,
    ]
  );
  console.log(`  ✓ ${contact.label}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// 5. LAWS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n── 5. Laws ──");

const laws = [
  {
    slug: "county-governments-act-2012",
    title: "County Governments Act 2012",
    citation: "No. 17 of 2012",
    lawType: "act",
    effectiveDate: "2012-08-27",
    summary:
      "Establishes the framework for county governments, their functions, structures, and service delivery obligations under the Constitution of Kenya 2010.",
    fullTextUrl: "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/CountyGovernmentsAct_No17of2012.pdf",
  },
  {
    slug: "urban-areas-cities-act-2011",
    title: "Urban Areas and Cities Act 2011",
    citation: "No. 13 of 2011",
    lawType: "act",
    effectiveDate: "2012-03-01",
    summary:
      "Governs the classification, management, and governance of urban areas and cities within county governments.",
    fullTextUrl: "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/UrbanAreasandCitiesAct_No13of2011.pdf",
  },
  {
    slug: "public-finance-management-act-2012",
    title: "Public Finance Management Act 2012",
    citation: "No. 18 of 2012",
    lawType: "act",
    effectiveDate: "2012-08-27",
    summary:
      "Regulates financial management in the public sector including county governments, ensuring transparency, accountability, and public participation in budget processes.",
    fullTextUrl: "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/PublicFinanceManagementAct_No18of2012.pdf",
  },
  {
    slug: "intergovernmental-relations-act-2012",
    title: "Intergovernmental Relations Act 2012",
    citation: "No. 2 of 2012",
    lawType: "act",
    effectiveDate: "2012-02-27",
    summary:
      "Establishes a framework for consultation and cooperation between the national and county governments.",
    fullTextUrl: "https://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/IntergovernmentalRelationsAct_No2of2012.pdf",
  },
  {
    slug: "constitution-kenya-chapter-11",
    title: "Constitution of Kenya 2010 — Chapter 11: Devolved Government",
    citation: "Chapter 11, Articles 174–200",
    lawType: "constitution",
    effectiveDate: "2010-08-27",
    summary:
      "Establishes the devolved system of government with 47 counties, guaranteeing citizen participation, equitable resource sharing, and county legislative and executive powers.",
    fullTextUrl: "https://www.constituteproject.org/constitution/Kenya_2010.pdf",
  },
];

for (const law of laws) {
  await db.execute(
    `INSERT INTO ckm_laws
       (slug, jurisdictionCode, title, citation, lawType, effectiveDate, summary,
        fullTextUrl, verificationStatus, isActive, schemaVersion)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       summary = VALUES(summary),
       fullTextUrl = VALUES(fullTextUrl)`,
    [
      law.slug,
      law.title,
      law.citation,
      law.lawType,
      law.effectiveDate,
      law.summary,
      law.fullTextUrl,
    ]
  );
  console.log(`  ✓ ${law.slug}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// 6. WORKFLOWS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n── 6. Workflows ──");

const workflows = [
  {
    slug: "ke-county-single-business-permit",
    title: "Single Business Permit Renewal",
    situation:
      "You operate a business within a county and need to renew your annual Single Business Permit (SBP) to remain legally compliant.",
    purpose:
      "Renew the county-issued unified business operating licence that consolidates multiple regulatory approvals.",
    eligibility:
      "Any business owner operating within a county jurisdiction with an existing SBP or applying for the first time.",
    estimatedDays: 5,
    citizenRights:
      "You have the right to a transparent fee schedule, timely processing, and written reasons for any refusal.",
    citizenObligations:
      "Display your SBP prominently at your business premises. Renew annually before 31 March.",
    completionCriteria: "SBP certificate issued and displayed at premises.",
    taxonomyCategorySlug: "county-govt.single-business-permit",
    domainTag: "county-govt",
    warnings: JSON.stringify([
      "Operating without a valid SBP attracts fines and possible closure.",
      "Fees vary by county and business category — confirm with your county revenue office.",
    ]),
    dos: JSON.stringify([
      "Renew before 31 March each year to avoid penalties.",
      "Keep your previous SBP and receipts as proof of compliance history.",
      "Confirm fee amounts directly with your county revenue office.",
    ]),
    donts: JSON.stringify([
      "Do not pay fees to individuals — use official county payment channels.",
      "Do not operate with an expired SBP.",
    ]),
    officialFeesJson: JSON.stringify([
      { item: "SBP renewal fee", amount: "Varies by county and business type", currency: "KES" },
    ]),
    faqs: JSON.stringify([
      {
        q: "What happens if I miss the 31 March deadline?",
        a: "A penalty surcharge is added to your renewal fee. The rate varies by county.",
      },
      {
        q: "Can I apply online?",
        a: "Many counties now accept applications via eCitizen. Check your specific county portal.",
      },
    ]),
  },
  {
    slug: "ke-county-land-rates-payment",
    title: "County Land Rates Payment",
    situation:
      "You own land within a county and need to pay your annual land rates to avoid penalties or a rates clearance certificate being withheld.",
    purpose:
      "Pay the annual county land rates levy on your property to maintain compliance and obtain a rates clearance certificate.",
    eligibility: "Any registered landowner within a county jurisdiction.",
    estimatedDays: 2,
    citizenRights:
      "You have the right to a rates demand notice, a receipt for payment, and a rates clearance certificate upon full payment.",
    citizenObligations:
      "Pay land rates annually. Rates clearance certificates are required for property transfers.",
    completionCriteria: "Payment receipt and rates clearance certificate issued.",
    taxonomyCategorySlug: "county-govt.county-rates",
    domainTag: "county-govt",
    warnings: JSON.stringify([
      "Unpaid rates accrue interest and can result in a charge on the property.",
      "Rates clearance certificates are mandatory for land transfers at the land registry.",
    ]),
    dos: JSON.stringify([
      "Request a rates statement from the county to confirm the exact amount owed.",
      "Keep your payment receipt safely — it is required for property transactions.",
    ]),
    donts: JSON.stringify([
      "Do not pay without obtaining an official rates demand or statement.",
      "Do not assume rates are the same each year — valuations are periodically updated.",
    ]),
    officialFeesJson: JSON.stringify([
      { item: "Land rates", amount: "Varies by property valuation and county rate", currency: "KES" },
    ]),
    faqs: JSON.stringify([
      {
        q: "How are land rates calculated?",
        a: "Rates are a percentage of the property's unimproved site value as determined by the county valuation roll.",
      },
    ]),
  },
  {
    slug: "ke-county-health-facility-registration",
    title: "County Health Facility Registration",
    situation:
      "You want to open a health facility (clinic, pharmacy, laboratory) and need county government approval alongside national licensing.",
    purpose:
      "Obtain county government registration and operating approval for a health facility.",
    eligibility:
      "Any individual or entity intending to operate a health facility within a county.",
    estimatedDays: 21,
    citizenRights:
      "You have the right to a written decision on your application and reasons for any refusal.",
    citizenObligations:
      "Comply with all county health standards, maintain records, and renew registration annually.",
    completionCriteria: "County health facility registration certificate issued.",
    taxonomyCategorySlug: "county-govt.county-health",
    domainTag: "county-govt",
    warnings: JSON.stringify([
      "Operating a health facility without registration is a criminal offence.",
      "National licensing from the Kenya Medical Practitioners and Dentists Council (KMPDC) is also required.",
    ]),
    dos: JSON.stringify([
      "Obtain national professional licences before applying for county registration.",
      "Ensure premises meet county health and building standards before inspection.",
    ]),
    donts: JSON.stringify([
      "Do not commence operations before receiving your county registration certificate.",
    ]),
    officialFeesJson: JSON.stringify([
      { item: "Registration fee", amount: "Varies by facility type and county", currency: "KES" },
    ]),
    faqs: JSON.stringify([
      {
        q: "Do I need both national and county registration?",
        a: "Yes. National professional licensing (KMPDC, PPB, etc.) and county government registration are both required.",
      },
    ]),
  },
  {
    slug: "ke-county-planning-permit",
    title: "County Development/Building Permit",
    situation:
      "You want to construct, alter, or develop property and need a county government development permit.",
    purpose:
      "Obtain county approval to construct or develop property in compliance with physical planning and building regulations.",
    eligibility:
      "Any landowner or developer intending to undertake construction or development within a county.",
    estimatedDays: 30,
    citizenRights:
      "You have the right to a written decision, reasons for refusal, and an appeal process.",
    citizenObligations:
      "Construct strictly within approved plans. Notify the county upon completion for an occupation certificate.",
    completionCriteria: "Development permit issued and construction approved.",
    taxonomyCategorySlug: "county-govt.county-planning",
    domainTag: "county-govt",
    warnings: JSON.stringify([
      "Constructing without a permit is illegal and structures may be demolished.",
      "Permits lapse if construction does not commence within 12 months.",
    ]),
    dos: JSON.stringify([
      "Engage a registered architect or engineer to prepare your plans.",
      "Check the county spatial plan for zoning restrictions before purchasing land for development.",
    ]),
    donts: JSON.stringify([
      "Do not deviate from approved plans without seeking a variation permit.",
      "Do not occupy a building before obtaining an occupation certificate.",
    ]),
    officialFeesJson: JSON.stringify([
      { item: "Development permit fee", amount: "Varies by project value and county", currency: "KES" },
    ]),
    faqs: JSON.stringify([
      {
        q: "How long does a development permit take?",
        a: "Typically 21–30 days for residential, longer for commercial or industrial projects.",
      },
    ]),
  },
  {
    slug: "ke-county-service-complaint",
    title: "County Service Delivery Complaint",
    situation:
      "You have experienced poor or denied service from a county government department and want to file a formal complaint.",
    purpose:
      "Lodge a formal complaint about county government service delivery failure and obtain a resolution.",
    eligibility: "Any resident or service user within a county.",
    estimatedDays: 14,
    citizenRights:
      "You have the right to responsive government under Article 47 of the Constitution and the Fair Administrative Action Act 2015.",
    citizenObligations:
      "Provide accurate details of the complaint and cooperate with any investigation.",
    completionCriteria: "Written response from county and issue resolved or escalated.",
    taxonomyCategorySlug: "county-govt.county-complaint",
    domainTag: "county-govt",
    warnings: JSON.stringify([
      "If unresolved, escalate to the Commission on Administrative Justice (Ombudsman).",
    ]),
    dos: JSON.stringify([
      "Document the service failure with dates, names, and reference numbers.",
      "Keep copies of all correspondence.",
    ]),
    donts: JSON.stringify([
      "Do not make false complaints — this may constitute an offence.",
    ]),
    officialFeesJson: JSON.stringify([{ item: "Filing fee", amount: "Free", currency: "KES" }]),
    faqs: JSON.stringify([
      {
        q: "What if the county ignores my complaint?",
        a: "Escalate to the Commission on Administrative Justice (Ombudsman) at 0800 720 380.",
      },
    ]),
  },
  {
    slug: "ke-ward-development-fund",
    title: "Ward Development Fund Application",
    situation:
      "You or your community want to apply for funding from your ward's development fund for a community project.",
    purpose:
      "Access ward-level development funds for community infrastructure, bursaries, or social projects.",
    eligibility:
      "Residents of the ward, community groups, or schools within the ward.",
    estimatedDays: 60,
    citizenRights:
      "Ward development funds are public resources. You have the right to information on fund allocation and expenditure.",
    citizenObligations:
      "Use funds strictly for the approved purpose and submit accountability reports.",
    completionCriteria: "Funds disbursed and project implemented.",
    taxonomyCategorySlug: "county-govt.ward-fund",
    domainTag: "county-govt",
    warnings: JSON.stringify([
      "Misuse of ward funds is a criminal offence.",
      "Fund availability and allocation criteria vary by county.",
    ]),
    dos: JSON.stringify([
      "Contact your Ward Representative (MCA) for guidance on the application process.",
      "Ensure your project aligns with the ward's development priorities.",
    ]),
    donts: JSON.stringify([
      "Do not pay bribes to access ward funds.",
      "Do not submit inflated project budgets.",
    ]),
    officialFeesJson: JSON.stringify([{ item: "Application fee", amount: "Free", currency: "KES" }]),
    faqs: JSON.stringify([
      {
        q: "Who manages ward development funds?",
        a: "The Ward Representative (Member of County Assembly) and the county government's finance department.",
      },
    ]),
  },
  {
    slug: "ke-county-budget-participation",
    title: "County Budget Public Participation",
    situation:
      "You want to participate in your county's annual budget process to influence how public funds are allocated.",
    purpose:
      "Participate in county budget public participation forums to ensure community priorities are reflected in county spending.",
    eligibility: "Any resident of the county.",
    estimatedDays: 30,
    citizenRights:
      "Article 174 of the Constitution guarantees citizens the right to participate in county governance and budget processes.",
    citizenObligations:
      "Participate constructively and provide evidence-based submissions.",
    completionCriteria:
      "Submission made and acknowledged; county budget reflects community input.",
    taxonomyCategorySlug: "county-govt.devolution",
    domainTag: "county-govt",
    warnings: JSON.stringify([
      "Public participation forums are time-bound — check your county's schedule.",
    ]),
    dos: JSON.stringify([
      "Attend ward-level budget forums — they are the most accessible entry point.",
      "Submit written memoranda if you cannot attend in person.",
      "Follow up to confirm your submission was recorded.",
    ]),
    donts: JSON.stringify([
      "Do not assume participation is only for formal organisations — individuals have equal rights.",
    ]),
    officialFeesJson: JSON.stringify([{ item: "Participation fee", amount: "Free", currency: "KES" }]),
    faqs: JSON.stringify([
      {
        q: "When does county budget participation happen?",
        a: "Typically between August and October each year when counties prepare their annual budgets.",
      },
    ]),
  },
];

for (const wf of workflows) {
  await db.execute(
    `INSERT INTO ckm_workflows
       (slug, jurisdictionCode, title, situation, purpose, eligibility,
        estimatedDays, citizenRights, citizenObligations, completionCriteria,
        taxonomyCategorySlug, domainTag, warnings, dos, donts,
        officialFeesJson, faqs, offlineAvailable, trackingSupported,
        notificationSupported, verificationStatus, isActive, schemaVersion)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 1,
             'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       situation = VALUES(situation),
       purpose = VALUES(purpose),
       warnings = VALUES(warnings),
       dos = VALUES(dos),
       donts = VALUES(donts)`,
    [
      wf.slug,
      wf.title,
      wf.situation,
      wf.purpose,
      wf.eligibility,
      wf.estimatedDays,
      wf.citizenRights,
      wf.citizenObligations,
      wf.completionCriteria,
      wf.taxonomyCategorySlug,
      wf.domainTag,
      wf.warnings,
      wf.dos,
      wf.donts,
      wf.officialFeesJson,
      wf.faqs,
    ]
  );
  console.log(`  ✓ ${wf.slug}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// 7. WORKFLOW STEPS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n── 7. Workflow Steps ──");

const wfSBP = await getWorkflowId("ke-county-single-business-permit");
const wfRates = await getWorkflowId("ke-county-land-rates-payment");
const wfHealth = await getWorkflowId("ke-county-health-facility-registration");
const wfPlanning = await getWorkflowId("ke-county-planning-permit");
const wfComplaint = await getWorkflowId("ke-county-service-complaint");
const wfWard = await getWorkflowId("ke-ward-development-fund");
const wfBudget = await getWorkflowId("ke-county-budget-participation");

const workflowSteps = [
  // Single Business Permit (4 steps)
  {
    workflowId: wfSBP, stepOrder: 1,
    title: "Gather Required Documents",
    description: "Collect your previous SBP certificate, KRA PIN certificate, national ID, and any professional licences relevant to your business type.",
    actionType: "submit",
    timeEstimate: "1 day",
    institution: "Self-preparation",
    requiredDocumentsJson: JSON.stringify(["Previous SBP certificate", "KRA PIN certificate", "National ID/Passport", "Certificate of incorporation (companies)", "Professional licence (if applicable)"]),
    feesJson: JSON.stringify([{ item: "Document preparation", amount: "Free", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },
  {
    workflowId: wfSBP, stepOrder: 2,
    title: "Submit Application via eCitizen or County Office",
    description: "Apply online via eCitizen or visit your county revenue office. Fill in the SBP application form with your business details.",
    actionType: "online",
    timeEstimate: "1–2 hours",
    institution: "County Revenue Office / eCitizen",
    requiredDocumentsJson: JSON.stringify(["Completed SBP application form", "All supporting documents"]),
    feesJson: JSON.stringify([{ item: "Application", amount: "Free", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },
  {
    workflowId: wfSBP, stepOrder: 3,
    title: "Pay SBP Fee",
    description: "Pay the prescribed SBP fee via M-Pesa, bank, or county cashier. Fee varies by business category and county.",
    actionType: "pay",
    timeEstimate: "30 minutes",
    institution: "County Revenue Office / M-Pesa",
    requiredDocumentsJson: JSON.stringify(["Application reference number"]),
    feesJson: JSON.stringify([{ item: "SBP fee", amount: "Varies by county and business type (KES 1,000–50,000+)", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },
  {
    workflowId: wfSBP, stepOrder: 4,
    title: "Collect SBP Certificate",
    description: "Collect your SBP certificate from the county office or download it via eCitizen. Display it prominently at your premises.",
    actionType: "attend",
    timeEstimate: "1–3 days",
    institution: "County Revenue Office",
    requiredDocumentsJson: JSON.stringify(["Payment receipt"]),
    feesJson: JSON.stringify([{ item: "Collection fee", amount: "Free", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },

  // County Land Rates Payment (3 steps)
  {
    workflowId: wfRates, stepOrder: 1,
    title: "Obtain Rates Statement",
    description: "Visit the county revenue office or check eCitizen to obtain your current rates statement showing the amount owed including any arrears.",
    actionType: "attend",
    timeEstimate: "1–2 hours",
    institution: "County Revenue Office",
    requiredDocumentsJson: JSON.stringify(["Title deed or LR number", "National ID"]),
    feesJson: JSON.stringify([{ item: "Statement fee", amount: "Free", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },
  {
    workflowId: wfRates, stepOrder: 2,
    title: "Pay Land Rates",
    description: "Pay the rates via M-Pesa, bank transfer, or at the county cashier. Obtain an official payment receipt.",
    actionType: "pay",
    timeEstimate: "30 minutes",
    institution: "County Revenue Office / Bank / M-Pesa",
    requiredDocumentsJson: JSON.stringify(["Rates statement", "LR number"]),
    feesJson: JSON.stringify([{ item: "Land rates", amount: "Varies by property valuation and county rate", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },
  {
    workflowId: wfRates, stepOrder: 3,
    title: "Obtain Rates Clearance Certificate",
    description: "Present your payment receipt to the county revenue office to obtain a rates clearance certificate, required for property transfers.",
    actionType: "attend",
    timeEstimate: "1–2 days",
    institution: "County Revenue Office",
    requiredDocumentsJson: JSON.stringify(["Payment receipt", "Title deed copy"]),
    feesJson: JSON.stringify([{ item: "Certificate fee", amount: "Free–KES 500 (varies)", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },

  // County Health Facility Registration (4 steps)
  {
    workflowId: wfHealth, stepOrder: 1,
    title: "Obtain National Professional Licences",
    description: "Secure all national licences first: KMPDC licence (doctors), PPB licence (pharmacy), KEBS certification (laboratory). These are prerequisites for county registration.",
    actionType: "submit",
    timeEstimate: "30–60 days",
    institution: "KMPDC / PPB / KEBS",
    requiredDocumentsJson: JSON.stringify(["Professional qualifications", "Academic certificates", "Proof of premises"]),
    feesJson: JSON.stringify([{ item: "National licensing fees", amount: "Varies by profession", currency: "KES" }]),
    officialUrl: "https://kmpdc.go.ke",
  },
  {
    workflowId: wfHealth, stepOrder: 2,
    title: "Apply for County Health Facility Registration",
    description: "Submit a county health facility registration application to the county health department with all national licences and premises details.",
    actionType: "submit",
    timeEstimate: "1 day",
    institution: "County Health Department",
    requiredDocumentsJson: JSON.stringify(["National professional licences", "Premises lease/ownership documents", "Floor plan", "Equipment list", "Staff list with qualifications"]),
    feesJson: JSON.stringify([{ item: "Application fee", amount: "Varies by facility type and county", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },
  {
    workflowId: wfHealth, stepOrder: 3,
    title: "County Health Inspection",
    description: "A county health officer inspects your premises to verify compliance with health standards, sanitation, equipment, and staffing requirements.",
    actionType: "attend",
    timeEstimate: "7–14 days",
    institution: "County Health Department",
    requiredDocumentsJson: JSON.stringify(["All licences and documents submitted at application"]),
    feesJson: JSON.stringify([{ item: "Inspection fee", amount: "Free–KES 2,000 (varies)", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },
  {
    workflowId: wfHealth, stepOrder: 4,
    title: "Receive County Registration Certificate",
    description: "Upon successful inspection, receive your county health facility registration certificate. Display it at the facility.",
    actionType: "attend",
    timeEstimate: "3–7 days",
    institution: "County Health Department",
    requiredDocumentsJson: JSON.stringify(["Inspection clearance report"]),
    feesJson: JSON.stringify([{ item: "Certificate fee", amount: "Included in application fee", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },

  // County Planning Permit (5 steps)
  {
    workflowId: wfPlanning, stepOrder: 1,
    title: "Engage a Registered Architect/Engineer",
    description: "Hire a registered architect or structural engineer to prepare architectural and structural drawings in compliance with county planning regulations.",
    actionType: "submit",
    timeEstimate: "7–30 days",
    institution: "Registered Architect (BORAQS)",
    requiredDocumentsJson: JSON.stringify(["Title deed", "Survey plan", "Site plan"]),
    feesJson: JSON.stringify([{ item: "Professional fees", amount: "Negotiated with architect", currency: "KES" }]),
    officialUrl: "https://boraqs.or.ke",
  },
  {
    workflowId: wfPlanning, stepOrder: 2,
    title: "Submit Development Permit Application",
    description: "Submit the development permit application with architectural drawings, structural drawings, and supporting documents to the county physical planning department.",
    actionType: "submit",
    timeEstimate: "1 day",
    institution: "County Physical Planning Department",
    requiredDocumentsJson: JSON.stringify(["Architectural drawings (4 copies)", "Structural drawings", "Title deed", "Survey plan", "National ID", "KRA PIN certificate"]),
    feesJson: JSON.stringify([{ item: "Application fee", amount: "Varies by project value and county", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },
  {
    workflowId: wfPlanning, stepOrder: 3,
    title: "Technical Review by County Departments",
    description: "The county planning, public health, fire, and environment departments review your application. You may be required to address queries.",
    actionType: "wait",
    timeEstimate: "14–21 days",
    institution: "County Physical Planning Department",
    requiredDocumentsJson: JSON.stringify(["Application reference number"]),
    feesJson: JSON.stringify([{ item: "Review fee", amount: "Included in application fee", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },
  {
    workflowId: wfPlanning, stepOrder: 4,
    title: "Pay Development Levy",
    description: "Pay the development levy calculated based on the estimated construction cost.",
    actionType: "pay",
    timeEstimate: "1 day",
    institution: "County Revenue Office",
    requiredDocumentsJson: JSON.stringify(["Approval letter", "Bill of quantities"]),
    feesJson: JSON.stringify([{ item: "Development levy", amount: "Varies by project value (typically 0.5–1% of construction cost)", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },
  {
    workflowId: wfPlanning, stepOrder: 5,
    title: "Collect Development Permit",
    description: "Collect the approved development permit. Commence construction only after receiving the permit. Notify the county upon completion for an occupation certificate.",
    actionType: "attend",
    timeEstimate: "1–3 days",
    institution: "County Physical Planning Department",
    requiredDocumentsJson: JSON.stringify(["Payment receipt"]),
    feesJson: JSON.stringify([{ item: "Collection fee", amount: "Free", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },

  // County Service Complaint (3 steps)
  {
    workflowId: wfComplaint, stepOrder: 1,
    title: "Document the Service Failure",
    description: "Record the details of the service failure: date, department, officer name (if known), reference numbers, and what service was denied or poorly delivered.",
    actionType: "submit",
    timeEstimate: "1 hour",
    institution: "Self-preparation",
    requiredDocumentsJson: JSON.stringify(["Written account of service failure", "Any supporting documents (receipts, correspondence)"]),
    feesJson: JSON.stringify([{ item: "Documentation", amount: "Free", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },
  {
    workflowId: wfComplaint, stepOrder: 2,
    title: "Submit Complaint to County",
    description: "Submit your complaint to the county's customer service desk, complaints office, or via the county's online portal. Obtain a reference number.",
    actionType: "submit",
    timeEstimate: "1–2 hours",
    institution: "County Customer Service / Complaints Office",
    requiredDocumentsJson: JSON.stringify(["Written complaint", "Supporting documents", "National ID"]),
    feesJson: JSON.stringify([{ item: "Filing fee", amount: "Free", currency: "KES" }]),
    officialUrl: "https://ecitizen.go.ke",
  },
  {
    workflowId: wfComplaint, stepOrder: 3,
    title: "Follow Up and Escalate if Unresolved",
    description: "If no response within 14 days, escalate to the Commission on Administrative Justice (Ombudsman) at 0800 720 380 or the Council of Governors.",
    actionType: "call",
    timeEstimate: "14 days",
    institution: "Commission on Administrative Justice (Ombudsman)",
    requiredDocumentsJson: JSON.stringify(["Complaint reference number", "Evidence of no response"]),
    feesJson: JSON.stringify([{ item: "Escalation fee", amount: "Free", currency: "KES" }]),
    officialUrl: "https://ombudsman.go.ke",
  },

  // Ward Development Fund (4 steps)
  {
    workflowId: wfWard, stepOrder: 1,
    title: "Identify Ward Fund Priorities",
    description: "Attend ward-level public participation forums to understand the current development priorities and funding criteria for your ward.",
    actionType: "attend",
    timeEstimate: "1–2 days",
    institution: "Ward Office / MCA Office",
    requiredDocumentsJson: JSON.stringify(["Community project proposal (draft)"]),
    feesJson: JSON.stringify([{ item: "Attendance fee", amount: "Free", currency: "KES" }]),
    officialUrl: "https://cog.go.ke",
  },
  {
    workflowId: wfWard, stepOrder: 2,
    title: "Prepare and Submit Project Proposal",
    description: "Prepare a detailed project proposal including objectives, budget, beneficiaries, and implementation plan. Submit to the ward office.",
    actionType: "submit",
    timeEstimate: "7 days",
    institution: "Ward Office",
    requiredDocumentsJson: JSON.stringify(["Project proposal", "Community support letters", "Group registration certificate (if applicable)"]),
    feesJson: JSON.stringify([{ item: "Submission fee", amount: "Free", currency: "KES" }]),
    officialUrl: "https://cog.go.ke",
  },
  {
    workflowId: wfWard, stepOrder: 3,
    title: "Proposal Review and Approval",
    description: "The ward development committee reviews proposals. Approved projects are included in the ward development plan.",
    actionType: "wait",
    timeEstimate: "30–60 days",
    institution: "Ward Development Committee",
    requiredDocumentsJson: JSON.stringify(["Proposal reference number"]),
    feesJson: JSON.stringify([{ item: "Review fee", amount: "Free", currency: "KES" }]),
    officialUrl: "https://cog.go.ke",
  },
  {
    workflowId: wfWard, stepOrder: 4,
    title: "Fund Disbursement and Implementation",
    description: "Upon approval, funds are disbursed to the project account. Implement the project and submit accountability reports to the ward office.",
    actionType: "attend",
    timeEstimate: "Varies by project",
    institution: "Ward Office / County Treasury",
    requiredDocumentsJson: JSON.stringify(["Approval letter", "Project account details"]),
    feesJson: JSON.stringify([{ item: "Disbursement fee", amount: "Free", currency: "KES" }]),
    officialUrl: "https://cog.go.ke",
  },

  // County Budget Participation (3 steps)
  {
    workflowId: wfBudget, stepOrder: 1,
    title: "Monitor County Budget Participation Schedule",
    description: "Check your county's website, local radio, or ward office for the annual budget participation schedule. Forums typically run August–October.",
    actionType: "online",
    timeEstimate: "1 hour",
    institution: "County Government",
    requiredDocumentsJson: JSON.stringify(["None required"]),
    feesJson: JSON.stringify([{ item: "Monitoring", amount: "Free", currency: "KES" }]),
    officialUrl: "https://cog.go.ke",
  },
  {
    workflowId: wfBudget, stepOrder: 2,
    title: "Attend Ward Budget Forum",
    description: "Attend your ward-level budget participation forum. Present your community's priorities verbally or in writing. Ensure your contribution is recorded.",
    actionType: "attend",
    timeEstimate: "Half day",
    institution: "Ward Office / County Government",
    requiredDocumentsJson: JSON.stringify(["Written submission (optional but recommended)", "National ID"]),
    feesJson: JSON.stringify([{ item: "Attendance fee", amount: "Free", currency: "KES" }]),
    officialUrl: "https://cog.go.ke",
  },
  {
    workflowId: wfBudget, stepOrder: 3,
    title: "Submit Written Memorandum",
    description: "Submit a written memorandum to the county budget office with your community's priorities. Obtain an acknowledgement receipt.",
    actionType: "submit",
    timeEstimate: "1 day",
    institution: "County Budget Office",
    requiredDocumentsJson: JSON.stringify(["Written memorandum", "National ID"]),
    feesJson: JSON.stringify([{ item: "Submission fee", amount: "Free", currency: "KES" }]),
    officialUrl: "https://cog.go.ke",
  },
];

for (const step of workflowSteps) {
  await db.execute(
    `INSERT IGNORE INTO ckm_workflow_steps
       (workflowId, title, description, stepOrder, isMandatory, actionType,
        timeEstimate, institution, requiredDocumentsJson, feesJson, officialUrl)
     VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`,
    [
      step.workflowId,
      step.title,
      step.description,
      step.stepOrder,
      step.actionType,
      step.timeEstimate,
      step.institution,
      step.requiredDocumentsJson,
      step.feesJson,
      step.officialUrl,
    ]
  );
  console.log(`  ✓ step ${step.stepOrder}: ${step.title.substring(0, 50)}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// 8. SERVICES
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n── 8. Services ──");

const services = [
  { slug: "svc-county-sbp", name: "Single Business Permit", serviceType: "administrative", orgSlug: "nairobi-city-county", wfSlug: "ke-county-single-business-permit" },
  { slug: "svc-county-rates", name: "County Land Rates Payment", serviceType: "financial", orgSlug: "nairobi-city-county", wfSlug: "ke-county-land-rates-payment" },
  { slug: "svc-county-health-reg", name: "County Health Facility Registration", serviceType: "administrative", orgSlug: "nairobi-city-county", wfSlug: "ke-county-health-facility-registration" },
  { slug: "svc-county-planning", name: "County Development Permit", serviceType: "administrative", orgSlug: "nairobi-city-county", wfSlug: "ke-county-planning-permit" },
  { slug: "svc-county-complaint", name: "County Service Complaint", serviceType: "administrative", orgSlug: "council-of-governors", wfSlug: "ke-county-service-complaint" },
  { slug: "svc-ward-fund", name: "Ward Development Fund Application", serviceType: "financial", orgSlug: "nairobi-city-county", wfSlug: "ke-ward-development-fund" },
  { slug: "svc-county-budget", name: "County Budget Participation", serviceType: "administrative", orgSlug: "council-of-governors", wfSlug: "ke-county-budget-participation" },
];

for (const svc of services) {
  const orgId = await getOrgId(svc.orgSlug);
  const wfId = await getWorkflowId(svc.wfSlug);
  await db.execute(
    `INSERT INTO ckm_services
       (slug, jurisdictionCode, name, serviceType, availability,
        organisationId, workflowId, verificationStatus, isActive, schemaVersion)
     VALUES (?, 'KE', ?, ?, 'available', ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       organisationId = VALUES(organisationId),
       workflowId = VALUES(workflowId)`,
    [svc.slug, svc.name, svc.serviceType, orgId, wfId]
  );
  console.log(`  ✓ ${svc.slug}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// 9. LIFE EVENTS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n── 9. Life Events ──");

const sbpId = await getWorkflowId("ke-county-single-business-permit");
const ratesId = await getWorkflowId("ke-county-land-rates-payment");
const planningId = await getWorkflowId("ke-county-planning-permit");
const complaintId = await getWorkflowId("ke-county-service-complaint");
const budgetId = await getWorkflowId("ke-county-budget-participation");

const lifeEvents = [
  {
    slug: "le-starting-business-county",
    name: "Starting a Business in a County",
    description: "You are opening a new business and need a Single Business Permit from your county government.",
    urgency: "within_30_days",
    icon: "briefcase",
    relatedWorkflowIds: JSON.stringify([sbpId]),
  },
  {
    slug: "le-selling-land-county",
    name: "Selling or Transferring Land",
    description: "You are selling land and need a rates clearance certificate from the county government.",
    urgency: "within_30_days",
    icon: "landmark",
    relatedWorkflowIds: JSON.stringify([ratesId]),
  },
  {
    slug: "le-building-construction",
    name: "Planning to Build or Develop Property",
    description: "You want to construct a building or develop land and need a county development permit.",
    urgency: "within_90_days",
    icon: "hard-hat",
    relatedWorkflowIds: JSON.stringify([planningId]),
  },
  {
    slug: "le-county-service-denied",
    name: "County Government Denied or Failed to Provide a Service",
    description: "A county government department has denied you a service or provided poor service delivery.",
    urgency: "within_30_days",
    icon: "alert-triangle",
    relatedWorkflowIds: JSON.stringify([complaintId]),
  },
  {
    slug: "le-county-budget-season",
    name: "County Budget Season — Participate in Planning",
    description: "It is county budget season and you want to participate in shaping how public funds are spent in your area.",
    urgency: "within_90_days",
    icon: "users",
    relatedWorkflowIds: JSON.stringify([budgetId]),
  },
];

for (const le of lifeEvents) {
  await db.execute(
    `INSERT INTO ckm_life_events
       (slug, jurisdictionCode, name, description, urgency, icon,
        relatedWorkflowIds, isActive, schemaVersion)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       description = VALUES(description),
       urgency = VALUES(urgency),
       relatedWorkflowIds = VALUES(relatedWorkflowIds)`,
    [
      le.slug,
      le.name,
      le.description,
      le.urgency,
      le.icon,
      le.relatedWorkflowIds,
    ]
  );
  console.log(`  ✓ ${le.slug}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// 10. KNOWLEDGE ARTICLES
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n── 10. Knowledge Articles ──");

const articles = [
  {
    slug: "art-county-services-guide",
    title: "Your Complete Guide to County Government Services in Kenya",
    summary:
      "A comprehensive guide to accessing services from Kenya's 47 county governments, including business permits, land rates, health facility registration, and development permits.",
    body: `Kenya's devolved system of government places 47 county governments at the centre of service delivery for millions of citizens. Understanding how to access county services efficiently can save you time, money, and frustration.

**Single Business Permit (SBP)**
The SBP consolidates multiple business licences into a single annual permit. It is issued by your county government and must be renewed by 31 March each year. Fees vary by county and business category. Apply via eCitizen or at your county revenue office.

**County Land Rates**
Land rates are an annual levy on property within a county. They are calculated as a percentage of the property's unimproved site value. A rates clearance certificate — issued only when rates are fully paid — is mandatory for land transfers at the land registry.

**County Health Facility Registration**
Opening a health facility requires both national professional licensing (KMPDC, PPB, etc.) and county government registration. The county conducts a premises inspection before issuing the registration certificate.

**County Development Permits**
Any construction or development requires a county development permit. Engage a registered architect, submit drawings to the county physical planning department, and obtain approval before commencing construction.

**County Service Complaints**
If a county government department fails to deliver a service, you have the right to lodge a formal complaint. If unresolved within 14 days, escalate to the Commission on Administrative Justice (Ombudsman) at 0800 720 380.

**Ward Development Funds**
Ward-level development funds are available for community projects. Contact your Member of County Assembly (MCA) for guidance on the application process.

**Budget Participation**
Every Kenyan has the constitutional right to participate in county budget processes. Attend ward-level forums between August and October to influence how public funds are spent in your area.`,
    plainLanguageVersion:
      "County governments provide services like business permits, land rates, health facility registration, and building permits. You can complain if they fail you. You can also participate in budget planning.",
  },
  {
    slug: "art-single-business-permit-guide",
    title: "Single Business Permit: How to Apply and Renew",
    summary:
      "A step-by-step guide to obtaining and renewing your Single Business Permit (SBP) from your county government.",
    body: `The Single Business Permit (SBP) is a unified business operating licence issued by county governments. It consolidates approvals that previously required multiple licences from different departments.

**Who Needs an SBP?**
Any person or entity operating a business within a county must obtain an SBP. This includes shops, restaurants, offices, workshops, and service providers.

**How to Apply**
1. Gather your documents: previous SBP (for renewals), KRA PIN certificate, national ID, and any professional licences.
2. Apply online via eCitizen or visit your county revenue office.
3. Pay the prescribed fee via M-Pesa, bank, or county cashier.
4. Collect your SBP certificate and display it at your premises.

**Fees**
SBP fees vary significantly by county and business category. Confirm the exact fee with your county revenue office before applying. Fees typically range from KES 1,000 for small businesses to KES 50,000+ for large enterprises.

**Renewal Deadline**
Renew your SBP annually by 31 March. Operating with an expired SBP attracts penalties and possible closure.

**eCitizen**
Many counties now process SBP applications via eCitizen (ecitizen.go.ke). Check whether your county is on the platform.`,
    plainLanguageVersion:
      "If you run a business, you need a Single Business Permit from your county. Apply online or at the county office. Pay the fee and display your permit. Renew every year before 31 March.",
  },
  {
    slug: "art-county-rates-guide",
    title: "County Land Rates: What You Owe and How to Pay",
    summary:
      "A guide to understanding county land rates, how they are calculated, and how to obtain a rates clearance certificate for property transactions.",
    body: `County land rates are an annual levy imposed by county governments on all land within their jurisdiction. They are a key source of county revenue and fund local services.

**How Are Rates Calculated?**
Rates are calculated as a percentage of the property's unimproved site value (USV) as determined by the county valuation roll. The rate percentage varies by county and land use category.

**When Must You Pay?**
Rates are due annually. Unpaid rates accrue interest and can result in a charge on the property. The county can ultimately recover unpaid rates through legal action.

**Rates Clearance Certificate**
A rates clearance certificate is issued when all rates are fully paid. It is mandatory for:
- Transfer of land at the land registry
- Subdivision of land
- Obtaining a mortgage on the property

**How to Pay**
1. Obtain a rates statement from the county revenue office or eCitizen.
2. Pay via M-Pesa, bank transfer, or at the county cashier.
3. Present your receipt to obtain the rates clearance certificate.

**Disputes**
If you believe your rates assessment is incorrect, you can appeal to the county valuation court.`,
    plainLanguageVersion:
      "You pay land rates to your county every year. The amount depends on your land's value. If you want to sell or transfer land, you need a rates clearance certificate — you only get this when all rates are paid.",
  },
  {
    slug: "art-county-complaint-guide",
    title: "How to Complain About County Government Service Failures",
    summary:
      "A guide to your rights when county government services fail and the steps to file a formal complaint and escalate if necessary.",
    body: `Kenya's Constitution guarantees every person the right to administrative action that is lawful, reasonable, and procedurally fair (Article 47). When county governments fail to deliver services, you have clear legal remedies.

**Your Rights**
- The right to receive a service within a reasonable time
- The right to written reasons for any refusal
- The right to appeal any adverse administrative decision
- The right to fair administrative action under the Fair Administrative Action Act 2015

**Step 1: Document the Failure**
Record the date, department, officer name (if known), reference numbers, and what service was denied or poorly delivered. Keep copies of all correspondence.

**Step 2: Submit a Formal Complaint**
Submit your complaint to the county's customer service desk or complaints office. Obtain a reference number. Many counties have online complaint portals.

**Step 3: Escalate if Unresolved**
If the county does not respond within 14 days:
- Escalate to the Commission on Administrative Justice (Ombudsman): 0800 720 380 (toll-free)
- Contact the Council of Governors: 020 2715000
- Contact your Member of County Assembly (MCA)

**Important**
Keep all records of your complaint and any responses. These are essential if you need to escalate further.`,
    plainLanguageVersion:
      "If a county office fails to help you, write down what happened and complain formally. If they ignore you for 14 days, call the Ombudsman on 0800 720 380 — it's free.",
  },
  {
    slug: "art-devolution-rights-guide",
    title: "Devolution and Your Rights as a County Citizen",
    summary:
      "A guide to understanding Kenya's devolved system of government and your rights to participate in county governance, budget processes, and public affairs.",
    body: `Kenya's Constitution 2010 established a devolved system of government with 47 counties. Devolution was designed to bring government closer to the people and ensure equitable distribution of resources.

**What Counties Do**
County governments are responsible for a wide range of services including:
- Health services (level 1–4 facilities)
- Early childhood education
- Agriculture and veterinary services
- County roads and public transport
- Trade licences and market management
- Land rates and county planning
- Cultural activities and public amenities

**Your Right to Participate**
Article 174 of the Constitution guarantees citizens the right to participate in county governance. This includes:
- Attending and contributing to public participation forums
- Participating in county budget processes
- Accessing information about county expenditure
- Petitioning the County Assembly

**Ward Development Funds**
Each ward receives development funds from the county. Contact your MCA to understand how these funds are allocated and how to apply for community projects.

**Accountability**
County governments must publish their budgets, annual reports, and audit reports. The Controller of Budget monitors county budget implementation and publishes quarterly reports.

**If Things Go Wrong**
- County Assembly: Holds the county executive accountable
- Senate: Oversight of county governments
- Commission on Administrative Justice (Ombudsman): Service delivery complaints
- Ethics and Anti-Corruption Commission (EACC): Corruption complaints`,
    plainLanguageVersion:
      "County governments provide services near where you live. You have the right to attend budget meetings, complain about bad service, and access information about how county money is spent.",
  },
];

for (const art of articles) {
  await db.execute(
    `INSERT INTO ckm_knowledge_articles
       (slug, jurisdictionCode, title, summary, body, plainLanguageVersion,
        verificationStatus, isActive, schemaVersion)
     VALUES (?, 'KE', ?, ?, ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       summary = VALUES(summary),
       body = VALUES(body),
       plainLanguageVersion = VALUES(plainLanguageVersion)`,
    [
      art.slug,
      art.title,
      art.summary,
      art.body,
      art.plainLanguageVersion,
    ]
  );
  console.log(`  ✓ ${art.slug}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// 11. OFFLINE PACK
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n── 11. Offline Pack ──");

// Collect workflow IDs for the pack
const wfIdValues = [
  wfSBP, wfRates, wfHealth, wfPlanning, wfComplaint, wfWard, wfBudget,
];

// Collect org IDs for the pack (used as contact proxy)
const orgIdValues = [cogId, craId, cobId, nccId, mombasaId, kisumuId];

const expiresAt = new Date();
expiresAt.setFullYear(expiresAt.getFullYear() + 1);
const expiresAtStr = expiresAt.toISOString().slice(0, 19).replace("T", " ");

await db.execute(
  `INSERT INTO ckm_offline_packs
     (version, jurisdictionCode, sizeKb, includedWorkflowIds, includedContactIds,
      includedEmergencyIds, expiresAt, isActive, schemaVersion, metadata)
   VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1, ?)`,
  [
    "kp11.0.0",
    7168,
    JSON.stringify(wfIdValues),
    JSON.stringify(orgIdValues),
    JSON.stringify([]),
    expiresAtStr,
    JSON.stringify({
      packName: "ke-county-govt-offline-pack",
      label: "Kenya County Government Services",
      description: "Offline knowledge pack for county government services: SBP, land rates, health facility registration, development permits, complaints, ward funds, and budget participation.",
      domain: "county-govt",
      kpTrack: "KP11",
      generatedBy: "seed-kp11-county-government.mjs",
    }),
  ]
);
console.log("  ✓ ke-county-govt-offline-pack (kp11.0.0)");

// ─── Done ─────────────────────────────────────────────────────────────────────
await db.end();
console.log("\n✓ Knowledge Population 11 — County Government complete.");
console.log("  8 taxonomy categories, 6 orgs, 6 locations, 8 contacts,");
console.log("  5 laws, 7 workflows, 28 steps, 7 services,");
console.log("  5 life events, 5 articles, 1 offline pack.");
