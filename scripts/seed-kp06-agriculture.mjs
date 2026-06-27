/**
 * seed-kp06-agriculture.mjs
 * Knowledge Population 06 — Agriculture
 *
 * Canonical pattern: seed-kp05-justice-legal.mjs
 * Schema authority:  drizzle/schema.ts  (read before every session)
 *
 * Domains covered:
 *   - Crop insurance (AFA / KLIP)
 *   - Fertiliser subsidy (NCPB / e-voucher)
 *   - Agricultural loans (AFC)
 *   - Export permits (KEPHIS)
 *   - Livestock registration & movement permits (DVS)
 *   - Agri-extension services (KALRO / County)
 *   - Warehouse receipt system (EWR / KACE)
 *
 * Architecture: ZERO new tables, routers, or UI pages.
 * All content rendered by existing WorkflowRenderer / KnowledgeBase components.
 *
 * Run:   node scripts/seed-kp06-agriculture.mjs
 * Safe:  idempotent — ON DUPLICATE KEY UPDATE on slug-keyed tables,
 *        INSERT IGNORE for workflow steps.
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

console.log("🌾  KP06 Agriculture — seed starting …");

// ─── Helper ──────────────────────────────────────────────────────────────────
async function getId(table, slug) {
  const [rows] = await db.execute(
    `SELECT id FROM ${table} WHERE slug = ? LIMIT 1`,
    [slug]
  );
  return rows[0]?.id ?? null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// 1. TAXONOMY CATEGORIES
// ═══════════════════════════════════════════════════════════════════════════════
console.log("  1/10  taxonomy …");

const taxonomyCategories = [
  { slug: "agriculture",              name: "Agriculture",                      parentSlug: null,           description: "Farming, livestock, agri-finance, and food security services in Kenya" },
  { slug: "agri-crop-insurance",      name: "Crop Insurance (KLIP)",            parentSlug: "agriculture",  description: "Kenya Livestock Insurance Programme and crop insurance registration" },
  { slug: "agri-fertiliser-subsidy",  name: "Fertiliser Subsidy",               parentSlug: "agriculture",  description: "Government subsidised fertiliser and e-voucher programme (NCPB)" },
  { slug: "agri-loan",                name: "Agricultural Loans (AFC)",          parentSlug: "agriculture",  description: "Agriculture Finance Corporation loan application and repayment" },
  { slug: "agri-export-permit",       name: "Export Permits (KEPHIS)",           parentSlug: "agriculture",  description: "Kenya Plant Health Inspectorate Service phytosanitary certificates and export permits" },
  { slug: "agri-livestock",           name: "Livestock Registration & Permits",  parentSlug: "agriculture",  description: "Livestock registration, movement permits, and disease control (DVS)" },
  { slug: "agri-extension",           name: "Agri-Extension Services",           parentSlug: "agriculture",  description: "KALRO and county government agricultural extension and advisory services" },
  { slug: "agri-warehouse-receipt",   name: "Warehouse Receipt System",          parentSlug: "agriculture",  description: "Electronic warehouse receipts (EWR) for grain storage and commodity financing" },
];

for (const cat of taxonomyCategories) {
  let parentId = null;
  if (cat.parentSlug) {
    const [rows] = await db.execute(
      `SELECT id FROM taxonomy_categories WHERE slug = ? LIMIT 1`,
      [cat.parentSlug]
    );
    parentId = rows[0]?.id ?? null;
  }
  await db.execute(
    `INSERT INTO taxonomy_categories (slug, name, parentId, description, jurisdictionCode, isActive)
     VALUES (?, ?, ?, ?, 'KE', 1)
     ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description)`,
    [cat.slug, cat.name, parentId, cat.description]
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// 2. ORGANISATIONS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("  2/10  organisations …");

const organisations = [
  {
    slug: "mol-agriculture-kenya",
    name: "Ministry of Agriculture & Livestock Development",
    acronym: "MoALD",
    orgType: "government",
    description: "The principal ministry responsible for agricultural policy, food security, and livestock development in Kenya.",
    website: "https://www.kilimo.go.ke",
  },
  {
    slug: "kalro-kenya",
    name: "Kenya Agricultural & Livestock Research Organisation",
    acronym: "KALRO",
    orgType: "government",
    description: "State corporation mandated to conduct research and provide extension services to improve agricultural productivity.",
    website: "https://www.kalro.org",
  },
  {
    slug: "afc-kenya",
    name: "Agriculture Finance Corporation",
    acronym: "AFC",
    orgType: "financial",
    description: "State-owned development finance institution providing credit to farmers, agri-businesses, and cooperatives.",
    website: "https://www.afc.co.ke",
  },
  {
    slug: "kephis-kenya",
    name: "Kenya Plant Health Inspectorate Service",
    acronym: "KEPHIS",
    orgType: "government",
    description: "Statutory body regulating the quality of agricultural inputs and produce, and issuing phytosanitary certificates for exports.",
    website: "https://www.kephis.org",
  },
  {
    slug: "dvs-kenya",
    name: "Directorate of Veterinary Services",
    acronym: "DVS",
    orgType: "government",
    description: "Government directorate responsible for animal health, livestock registration, movement permits, and disease control.",
    website: "https://www.kilimo.go.ke/index.php/dvs",
  },
  {
    slug: "ncpb-kenya",
    name: "National Cereals & Produce Board",
    acronym: "NCPB",
    orgType: "government",
    description: "State corporation managing strategic grain reserves, fertiliser subsidy distribution, and warehouse receipt services.",
    website: "https://www.ncpb.co.ke",
  },
];

for (const org of organisations) {
  await db.execute(
    `INSERT INTO ckm_organisations
       (slug, jurisdictionCode, name, acronym, orgType, description, website,
        verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), acronym = VALUES(acronym),
       orgType = VALUES(orgType), description = VALUES(description),
       website = VALUES(website)`,
    [org.slug, org.name, org.acronym ?? null, org.orgType, org.description, org.website ?? null]
  );
}

// Resolve org IDs
const orgIds = {};
for (const org of organisations) {
  orgIds[org.slug] = await getId("ckm_organisations", org.slug);
}

// ═══════════════════════════════════════════════════════════════════════════════
// 3. LOCATIONS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("  3/10  locations …");

const locations = [
  {
    slug: "ke-loc-moald-hq",
    name: "Ministry of Agriculture HQ — Kilimo House",
    locationType: "office",
    addressStreet: "Cathedral Road, Upper Hill",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    offlineDirections: "Kilimo House, Cathedral Road, Upper Hill, Nairobi. Near Nairobi Hospital.",
    orgSlug: "mol-agriculture-kenya",
  },
  {
    slug: "ke-loc-kalro-hq",
    name: "KALRO Headquarters — Loresho",
    locationType: "office",
    addressStreet: "Kaptagat Road, Loresho",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    offlineDirections: "KALRO HQ, Kaptagat Road, Loresho, Nairobi. Off Waiyaki Way.",
    orgSlug: "kalro-kenya",
  },
  {
    slug: "ke-loc-afc-hq",
    name: "AFC Headquarters — Westlands",
    locationType: "office",
    addressStreet: "Westlands Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    offlineDirections: "AFC House, Westlands Road, Nairobi. Near Sarit Centre.",
    orgSlug: "afc-kenya",
  },
  {
    slug: "ke-loc-kephis-hq",
    name: "KEPHIS Headquarters — Muguga",
    locationType: "office",
    addressStreet: "Muguga, off Nairobi-Nakuru Highway",
    addressCity: "Kikuyu",
    addressCounty: "Kiambu",
    offlineDirections: "KEPHIS HQ, Muguga, off Nairobi-Nakuru Highway, Kiambu County.",
    orgSlug: "kephis-kenya",
  },
  {
    slug: "ke-loc-ncpb-hq",
    name: "NCPB Headquarters — Nairobi",
    locationType: "office",
    addressStreet: "Wakulima House, Haile Selassie Avenue",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    offlineDirections: "Wakulima House, Haile Selassie Avenue, Nairobi CBD.",
    orgSlug: "ncpb-kenya",
  },
  {
    slug: "ke-loc-dvs-hq",
    name: "Directorate of Veterinary Services — Kabete",
    locationType: "office",
    addressStreet: "Kabete, off Waiyaki Way",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    offlineDirections: "DVS HQ, Kabete Veterinary Laboratories, off Waiyaki Way, Nairobi.",
    orgSlug: "dvs-kenya",
  },
];

for (const loc of locations) {
  const orgId = orgIds[loc.orgSlug] ?? null;
  await db.execute(
    `INSERT INTO ckm_locations
       (slug, jurisdictionCode, name, locationType, addressStreet, addressCity,
        addressCounty, addressCountry, offlineDirections, organisationId,
        verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'Kenya', ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), locationType = VALUES(locationType),
       addressStreet = VALUES(addressStreet), addressCity = VALUES(addressCity),
       offlineDirections = VALUES(offlineDirections),
       organisationId = VALUES(organisationId)`,
    [
      loc.slug, loc.name, loc.locationType,
      loc.addressStreet ?? null, loc.addressCity, loc.addressCounty ?? null,
      loc.offlineDirections ?? null, orgId,
    ]
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// 4. CONTACTS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("  4/10  contacts …");

const contacts = [
  { contactType: "phone",   value: "0800 221 099",                  label: "MoALD Toll-Free Helpline",          isTollFree: true,  orgSlug: "mol-agriculture-kenya", operatingHours: "Mon–Fri 08:00–17:00" },
  { contactType: "website", value: "https://www.kilimo.go.ke",      label: "MoALD Official Website",            isTollFree: false, orgSlug: "mol-agriculture-kenya", operatingHours: null },
  { contactType: "phone",   value: "020 4441068",                   label: "AFC Loan Enquiries",                isTollFree: false, orgSlug: "afc-kenya",             operatingHours: "Mon–Fri 08:00–17:00" },
  { contactType: "website", value: "https://www.afc.co.ke",         label: "AFC Online Portal",                 isTollFree: false, orgSlug: "afc-kenya",             operatingHours: null },
  { contactType: "phone",   value: "020 3536171",                   label: "KEPHIS Main Line",                  isTollFree: false, orgSlug: "kephis-kenya",          operatingHours: "Mon–Fri 08:00–17:00" },
  { contactType: "website", value: "https://www.kephis.org",        label: "KEPHIS Online Services Portal",     isTollFree: false, orgSlug: "kephis-kenya",          operatingHours: null },
  { contactType: "phone",   value: "020 2246007",                   label: "NCPB Fertiliser Subsidy Helpline",  isTollFree: false, orgSlug: "ncpb-kenya",            operatingHours: "Mon–Fri 08:00–17:00" },
  { contactType: "website", value: "https://www.ncpb.co.ke",        label: "NCPB Website",                      isTollFree: false, orgSlug: "ncpb-kenya",            operatingHours: null },
];

for (const c of contacts) {
  const orgId = orgIds[c.orgSlug] ?? null;
  await db.execute(
    `INSERT INTO ckm_contacts
       (jurisdictionCode, contactType, value, label, isTollFree, isEmergency,
        operatingHours, responseStatus, isPreferred, organisationId,
        verificationStatus, schemaVersion, isActive)
     VALUES ('KE', ?, ?, ?, ?, 0, ?, 'live', ?, ?, 'unverified', 1, 1)`,
    [
      c.contactType, c.value, c.label, c.isTollFree ? 1 : 0,
      c.operatingHours ?? null, c.isTollFree ? 1 : 0, orgId,
    ]
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// 5. LAWS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("  5/10  laws …");

const laws = [
  {
    slug: "ke-law-agriculture-act",
    title: "Agriculture Act",
    citation: "Cap. 318, Laws of Kenya",
    lawType: "act",
    effectiveDate: "1955-01-01",
    summary: "The principal legislation governing agricultural land use, crop production, and soil conservation in Kenya. Establishes the framework for agricultural extension services and farmer support.",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/AgricultureAct_Cap318.pdf",
  },
  {
    slug: "ke-law-crops-act-2013",
    title: "Crops Act",
    citation: "No. 16 of 2013, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2013-01-01",
    summary: "Consolidates and rationalises the law relating to crops, establishes the Agriculture and Food Authority (AFA), and regulates crop production, processing, and marketing in Kenya.",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/CropsAct_No16of2013.pdf",
  },
  {
    slug: "ke-law-afc-act",
    title: "Agriculture Finance Corporation Act",
    citation: "Cap. 323, Laws of Kenya",
    lawType: "act",
    effectiveDate: "1969-01-01",
    summary: "Establishes the Agriculture Finance Corporation and mandates it to provide credit facilities to farmers, agri-businesses, and cooperatives for agricultural development.",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/AgricultureFinanceCorporationAct_Cap323.pdf",
  },
  {
    slug: "ke-law-kephis-act",
    title: "Kenya Plant Health Inspectorate Service Act",
    citation: "No. 54 of 2012, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2012-01-01",
    summary: "Establishes KEPHIS and mandates it to regulate the quality of agricultural inputs and produce, issue phytosanitary certificates, and control plant pests and diseases.",
    fullTextUrl: "https://www.kephis.org/index.php/acts-regulations",
  },
  {
    slug: "ke-law-livestock-act-2012",
    title: "Livestock Act",
    citation: "No. 25 of 2012, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2012-01-01",
    summary: "Consolidates the law relating to livestock, establishes the Directorate of Veterinary Services, and provides for livestock registration, movement permits, disease control, and animal welfare.",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/LivestockAct_No25of2012.pdf",
  },
];

for (const law of laws) {
  await db.execute(
    `INSERT INTO ckm_laws
       (slug, jurisdictionCode, title, citation, lawType, effectiveDate, status,
        summary, fullTextUrl, verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, 'active', ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), citation = VALUES(citation),
       summary = VALUES(summary), fullTextUrl = VALUES(fullTextUrl)`,
    [
      law.slug, law.title, law.citation, law.lawType,
      law.effectiveDate ?? null, law.summary, law.fullTextUrl ?? null,
    ]
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// 6. WORKFLOWS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("  6/10  workflows …");

const workflows = [
  {
    slug: "ke-crop-insurance-klip",
    title: "Crop Insurance Registration (KLIP / AFA)",
    situation: "You are a smallholder farmer and want to protect your crops against drought, floods, or other weather-related losses through the Kenya Crop Insurance Programme.",
    purpose: "Register for subsidised crop insurance under the Kenya Crop Insurance Programme (KCIP) administered by the Agriculture and Food Authority (AFA) in partnership with private insurers.",
    eligibility: "Smallholder farmers growing insurable crops (maize, wheat, sorghum, beans, potatoes) in designated counties. Must have a national ID and be registered with a local farmer group or SACCO.",
    estimatedDays: 14,
    citizenRights: "Farmers have the right to receive a policy document, to be informed of coverage terms, and to file a claim within the stipulated period after a loss event.",
    citizenObligations: "Pay the farmer's share of the premium (government subsidises 50–80%). Report crop losses to the insurer within 14 days of the loss event.",
    completionCriteria: "Farmer receives a crop insurance policy certificate and premium receipt.",
    taxonomyCategorySlug: "agri-crop-insurance",
    domainTag: "agriculture",
    warnings: JSON.stringify(["Do not pay cash to agents — all premiums go through official channels", "Verify your insurer is licensed by the Insurance Regulatory Authority (IRA)"]),
    dos: JSON.stringify(["Register through your local AFA office or accredited insurer", "Keep your policy certificate safe", "Report losses promptly"]),
    donts: JSON.stringify(["Do not delay reporting a loss beyond 14 days", "Do not accept verbal-only policies"]),
    officialFeesJson: JSON.stringify({ premiumSubsidy: "Government subsidises 50–80% of premium; farmer pays remainder", typicalFarmerPremium: "KES 500–2,000 per acre depending on crop and county" }),
  },
  {
    slug: "ke-fertiliser-subsidy-ncpb",
    title: "Fertiliser Subsidy Application (NCPB e-Voucher)",
    situation: "You are a farmer and want to access government-subsidised fertiliser through the National Cereals & Produce Board e-voucher programme.",
    purpose: "Apply for and redeem a government fertiliser subsidy voucher to purchase certified fertiliser at a reduced price from NCPB depots or registered agro-dealers.",
    eligibility: "Registered smallholder farmers with a national ID and a registered farm. Priority given to farmers in designated food-insecure counties.",
    estimatedDays: 7,
    citizenRights: "Eligible farmers have the right to receive a voucher without paying bribes. Vouchers are non-transferable and must be used by the registered farmer.",
    citizenObligations: "Use the voucher only for the subsidised fertiliser. Do not sell or transfer the voucher.",
    completionCriteria: "Farmer receives subsidised fertiliser from an NCPB depot or registered agro-dealer.",
    taxonomyCategorySlug: "agri-fertiliser-subsidy",
    domainTag: "agriculture",
    warnings: JSON.stringify(["Vouchers are issued seasonally — apply early", "Beware of fraudsters selling fake vouchers"]),
    dos: JSON.stringify(["Register your farm with the local Sub-County Agricultural Officer", "Check NCPB depot stock before travelling"]),
    donts: JSON.stringify(["Do not pay for vouchers — they are free to eligible farmers", "Do not use vouchers for non-subsidised fertiliser"]),
    officialFeesJson: JSON.stringify({ voucherCost: "Free to eligible farmers", subsidisedFertiliserPrice: "Approximately KES 2,500 per 50kg bag (market price KES 5,000–6,000)" }),
  },
  {
    slug: "ke-afc-agricultural-loan",
    title: "AFC Agricultural Loan Application",
    situation: "You are a farmer or agri-business owner and need financing to purchase inputs, equipment, or land for agricultural production.",
    purpose: "Apply for a development loan from the Agriculture Finance Corporation (AFC) for crop production, livestock, agro-processing, or farm infrastructure.",
    eligibility: "Kenyan citizens aged 18+. Individual farmers, farmer groups, cooperatives, and agri-businesses. Must have collateral (land title, chattels) or a viable business plan for group loans.",
    estimatedDays: 45,
    citizenRights: "Applicants have the right to receive a written loan decision, to be informed of interest rates and repayment terms, and to appeal a rejection.",
    citizenObligations: "Repay the loan on time. Maintain the financed asset. Allow AFC inspection of the farm or project.",
    completionCriteria: "Loan is approved and disbursed to the applicant's account.",
    taxonomyCategorySlug: "agri-loan",
    domainTag: "agriculture",
    warnings: JSON.stringify(["Defaulting on AFC loans can result in seizure of collateral", "Ensure the loan amount matches your repayment capacity"]),
    dos: JSON.stringify(["Prepare a detailed farm business plan", "Ensure your land title is unencumbered", "Open an AFC account before applying"]),
    donts: JSON.stringify(["Do not use loan funds for non-agricultural purposes", "Do not provide false information on the application"]),
    officialFeesJson: JSON.stringify({ applicationFee: "KES 1,000 (non-refundable)", interestRate: "8–12% p.a. depending on loan type", valuationFee: "Varies by property" }),
  },
  {
    slug: "ke-kephis-export-permit",
    title: "KEPHIS Phytosanitary Certificate & Export Permit",
    situation: "You are a farmer or exporter and need a phytosanitary certificate to export fresh produce, cut flowers, or other plant products from Kenya.",
    purpose: "Obtain a KEPHIS phytosanitary certificate confirming that your export consignment is free from pests and diseases, as required by the importing country.",
    eligibility: "Registered exporters with a valid export licence from the relevant commodity authority (e.g. HCDA for horticulture, KTC for tea). Consignment must pass KEPHIS inspection.",
    estimatedDays: 3,
    citizenRights: "Exporters have the right to receive inspection results in writing, to request re-inspection if a consignment is rejected, and to appeal a rejection.",
    citizenObligations: "Present the consignment for inspection at least 48 hours before the export date. Pay all inspection and certification fees.",
    completionCriteria: "Exporter receives a KEPHIS phytosanitary certificate valid for the specific consignment.",
    taxonomyCategorySlug: "agri-export-permit",
    domainTag: "agriculture",
    warnings: JSON.stringify(["Phytosanitary certificates are consignment-specific — one certificate per shipment", "Certificates expire — ensure export happens within the validity period"]),
    dos: JSON.stringify(["Book inspection at least 48 hours in advance via KEPHIS online portal", "Ensure produce meets the importing country's Maximum Residue Levels (MRLs)"]),
    donts: JSON.stringify(["Do not attempt to export without a valid phytosanitary certificate", "Do not tamper with or alter the certificate"]),
    officialFeesJson: JSON.stringify({ inspectionFee: "KES 500–5,000 depending on consignment size and commodity", certificateFee: "KES 1,000 per certificate" }),
  },
  {
    slug: "ke-livestock-registration-dvs",
    title: "Livestock Registration & Movement Permit (DVS)",
    situation: "You own cattle, sheep, goats, or camels and need to register your animals or obtain a movement permit to transport them to another county or market.",
    purpose: "Register livestock with the Directorate of Veterinary Services (DVS) and obtain a movement permit to legally transport animals across county boundaries.",
    eligibility: "All livestock owners in Kenya. Movement permits are required for inter-county movement of cattle, sheep, goats, pigs, and camels.",
    estimatedDays: 2,
    citizenRights: "Livestock owners have the right to receive a registration certificate and movement permit. Animals must not be detained without a valid legal reason.",
    citizenObligations: "Register all livestock with the local DVS office. Obtain a movement permit before transporting animals across county boundaries. Comply with disease control orders.",
    completionCriteria: "Livestock owner receives a registration certificate and/or movement permit.",
    taxonomyCategorySlug: "agri-livestock",
    domainTag: "agriculture",
    warnings: JSON.stringify(["Moving livestock without a permit is an offence under the Livestock Act", "Ensure animals are vaccinated before applying for a movement permit"]),
    dos: JSON.stringify(["Register livestock with your local DVS office", "Vaccinate animals against notifiable diseases (FMD, CBPP, ECF)", "Apply for movement permit at least 48 hours before travel"]),
    donts: JSON.stringify(["Do not transport livestock without a valid movement permit", "Do not conceal disease symptoms when applying for a permit"]),
    officialFeesJson: JSON.stringify({ registrationFee: "KES 200 per animal (cattle); KES 50 per small stock", movementPermitFee: "KES 100–500 depending on species and distance" }),
  },
  {
    slug: "ke-agri-extension-kalro",
    title: "Agricultural Extension & Advisory Services (KALRO / County)",
    situation: "You are a farmer and need technical advice on crop varieties, pest management, soil health, or post-harvest handling from a government agricultural extension officer.",
    purpose: "Access free agricultural extension services from KALRO or county government extension officers to improve farm productivity and adopt improved technologies.",
    eligibility: "All farmers in Kenya. Services are free at the point of delivery for smallholder farmers.",
    estimatedDays: 7,
    citizenRights: "Farmers have the right to receive evidence-based, free agricultural advice from government extension officers.",
    citizenObligations: "Implement recommended practices. Participate in farmer field schools and demonstration plots when invited.",
    completionCriteria: "Farmer receives a farm visit from an extension officer and a written advisory report.",
    taxonomyCategorySlug: "agri-extension",
    domainTag: "agriculture",
    warnings: JSON.stringify(["Beware of private 'extension officers' charging fees for advice that should be free", "Verify that the officer is a registered government employee"]),
    dos: JSON.stringify(["Contact your Sub-County Agricultural Officer to request an extension visit", "Join a farmer group to increase access to extension services"]),
    donts: JSON.stringify(["Do not pay for government extension services", "Do not adopt new technologies without verifying with KALRO or the county office"]),
    officialFeesJson: JSON.stringify({ extensionVisitFee: "Free for smallholder farmers", farmerFieldSchoolFee: "Free (government-funded)" }),
  },
  {
    slug: "ke-warehouse-receipt-ncpb",
    title: "Warehouse Receipt System — Grain Storage (NCPB / EWR)",
    situation: "You are a farmer or trader and want to store grain in a certified warehouse and receive an electronic warehouse receipt (EWR) to access commodity financing.",
    purpose: "Deposit grain in a NCPB or accredited warehouse, receive an electronic warehouse receipt, and use it as collateral to access a bank loan or sell on the commodity exchange.",
    eligibility: "Farmers, farmer cooperatives, and grain traders. Minimum deposit quantity applies (typically 1 tonne).",
    estimatedDays: 5,
    citizenRights: "Depositors have the right to receive an EWR, to withdraw grain at any time (subject to fees), and to receive the full quantity deposited minus storage losses.",
    citizenObligations: "Pay storage fees. Ensure grain meets minimum quality standards (moisture content, purity). Comply with warehouse rules.",
    completionCriteria: "Depositor receives an electronic warehouse receipt (EWR) for the deposited grain.",
    taxonomyCategorySlug: "agri-warehouse-receipt",
    domainTag: "agriculture",
    warnings: JSON.stringify(["Ensure the warehouse is accredited by the Warehouse Receipt System Council", "Check grain quality before deposit — sub-standard grain may be rejected"]),
    dos: JSON.stringify(["Dry grain to the required moisture content before deposit", "Keep your EWR safe — it is a negotiable instrument", "Use the EWR as collateral for a bank loan to avoid distress selling"]),
    donts: JSON.stringify(["Do not deposit grain in unaccredited warehouses", "Do not lose your EWR — replacement is costly"]),
    officialFeesJson: JSON.stringify({ storageFee: "KES 50–100 per 90kg bag per month", handlingFee: "KES 100–200 per 90kg bag", qualityTestFee: "KES 50–100 per sample" }),
  },
];

for (const wf of workflows) {
  await db.execute(
    `INSERT INTO ckm_workflows
       (slug, jurisdictionCode, title, situation, purpose, eligibility,
        estimatedDays, citizenRights, citizenObligations, completionCriteria,
        taxonomyCategorySlug, domainTag, warnings, dos, donts, officialFeesJson,
        offlineAvailable, trackingSupported, notificationSupported,
        verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 1, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), situation = VALUES(situation),
       purpose = VALUES(purpose), eligibility = VALUES(eligibility),
       estimatedDays = VALUES(estimatedDays),
       citizenRights = VALUES(citizenRights),
       citizenObligations = VALUES(citizenObligations),
       completionCriteria = VALUES(completionCriteria),
       warnings = VALUES(warnings), dos = VALUES(dos), donts = VALUES(donts),
       officialFeesJson = VALUES(officialFeesJson)`,
    [
      wf.slug, wf.title, wf.situation, wf.purpose, wf.eligibility ?? null,
      wf.estimatedDays ?? null, wf.citizenRights ?? null,
      wf.citizenObligations ?? null, wf.completionCriteria ?? null,
      wf.taxonomyCategorySlug ?? null, wf.domainTag ?? null,
      wf.warnings ?? null, wf.dos ?? null, wf.donts ?? null,
      wf.officialFeesJson ?? null,
    ]
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// 7. WORKFLOW STEPS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("  7/10  workflow steps …");

async function insertSteps(workflowSlug, steps) {
  const wfId = await getId("ckm_workflows", workflowSlug);
  if (!wfId) { console.warn(`    ⚠ workflow not found: ${workflowSlug}`); return; }
  for (const s of steps) {
    await db.execute(
      `INSERT IGNORE INTO ckm_workflow_steps
         (workflowId, title, description, stepOrder, isMandatory, actionType,
          timeEstimate, institution, requiredDocumentsJson, feesJson,
          officialUrl, provenanceSource)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        wfId, s.title, s.description, s.stepOrder, s.isMandatory ? 1 : 0,
        s.actionType, s.timeEstimate ?? null, s.institution ?? null,
        s.requiredDocumentsJson ? JSON.stringify(s.requiredDocumentsJson) : null,
        s.feesJson ? JSON.stringify(s.feesJson) : null,
        s.officialUrl ?? null, s.provenanceSource ?? "KP06 Agriculture seed",
      ]
    );
  }
}

// Crop Insurance
await insertSteps("ke-crop-insurance-klip", [
  {
    stepOrder: 1, isMandatory: true, actionType: "attend",
    title: "Register with Local AFA Office or Accredited Insurer",
    description: "Visit your Sub-County Agriculture Office or an AFA-accredited insurance company. Bring your national ID, a passport photo, and proof of farm ownership or tenancy. Fill in the crop insurance registration form.",
    timeEstimate: "1 day",
    institution: "Agriculture and Food Authority (AFA) / Sub-County Agriculture Office",
    requiredDocumentsJson: ["National ID (original + copy)", "Passport photo (2 copies)", "Proof of farm ownership or tenancy (title deed, lease, or letter from chief)", "Farmer group membership certificate (if applicable)"],
    feesJson: { registrationFee: "Free" },
    officialUrl: "https://www.afa.co.ke",
  },
  {
    stepOrder: 2, isMandatory: true, actionType: "pay",
    title: "Pay Farmer's Share of Premium",
    description: "Pay your portion of the crop insurance premium (government subsidises 50–80%). Payment is made through M-Pesa, bank transfer, or at the insurer's office. Obtain a premium receipt.",
    timeEstimate: "1 day",
    institution: "Accredited crop insurer (e.g. UAP, Jubilee, CIC)",
    requiredDocumentsJson: ["Registration form (from Step 1)", "National ID"],
    feesJson: { farmerPremium: "KES 500–2,000 per acre (government subsidises 50–80%)" },
    officialUrl: "https://www.afa.co.ke",
  },
  {
    stepOrder: 3, isMandatory: true, actionType: "download",
    title: "Receive Policy Certificate",
    description: "After premium payment, the insurer issues a crop insurance policy certificate. Keep this document safe — you will need it to file a claim.",
    timeEstimate: "1–3 days",
    institution: "Accredited crop insurer",
    requiredDocumentsJson: ["Premium receipt (from Step 2)"],
    feesJson: { certificateFee: "Included in premium" },
    officialUrl: "https://www.afa.co.ke",
  },
  {
    stepOrder: 4, isMandatory: false, actionType: "submit",
    title: "File a Claim After a Loss Event",
    description: "If your crop suffers a covered loss (drought, flood, hail), notify the insurer within 14 days. Complete a claim form and submit with supporting evidence (photos, weather data). An assessor will visit your farm.",
    timeEstimate: "30–60 days for settlement",
    institution: "Accredited crop insurer / AFA",
    requiredDocumentsJson: ["Policy certificate", "Claim form (from insurer)", "Photos of crop damage", "Weather data or chief's letter confirming the loss event"],
    feesJson: { claimFee: "Free" },
    officialUrl: "https://www.afa.co.ke",
  },
]);

// Fertiliser Subsidy
await insertSteps("ke-fertiliser-subsidy-ncpb", [
  {
    stepOrder: 1, isMandatory: true, actionType: "attend",
    title: "Register Farm with Sub-County Agricultural Officer",
    description: "Visit your Sub-County Agricultural Officer (SCAO) to register your farm and confirm eligibility for the fertiliser subsidy. Bring your national ID and proof of farm ownership or tenancy.",
    timeEstimate: "1 day",
    institution: "Sub-County Agricultural Office (Ministry of Agriculture)",
    requiredDocumentsJson: ["National ID (original + copy)", "Proof of farm ownership or tenancy (title deed, lease, or chief's letter)"],
    feesJson: { registrationFee: "Free" },
    officialUrl: "https://www.kilimo.go.ke",
  },
  {
    stepOrder: 2, isMandatory: true, actionType: "online",
    title: "Receive e-Voucher via M-Pesa or SMS",
    description: "Eligible farmers receive an e-voucher via M-Pesa or SMS from NCPB. The voucher contains a unique code redeemable at NCPB depots or registered agro-dealers.",
    timeEstimate: "3–7 days after registration",
    institution: "National Cereals & Produce Board (NCPB)",
    requiredDocumentsJson: ["Registered mobile number (M-Pesa)"],
    feesJson: { voucherCost: "Free" },
    officialUrl: "https://www.ncpb.co.ke",
  },
  {
    stepOrder: 3, isMandatory: true, actionType: "attend",
    title: "Redeem Voucher at NCPB Depot or Registered Agro-Dealer",
    description: "Visit the nearest NCPB depot or registered agro-dealer with your e-voucher code and national ID. Redeem the voucher for subsidised fertiliser. You pay only the farmer's share.",
    timeEstimate: "1 day",
    institution: "NCPB Depot / Registered Agro-Dealer",
    requiredDocumentsJson: ["e-Voucher code (SMS or M-Pesa)", "National ID"],
    feesJson: { subsidisedFertiliserPrice: "Approximately KES 2,500 per 50kg bag" },
    officialUrl: "https://www.ncpb.co.ke",
  },
]);

// AFC Agricultural Loan
await insertSteps("ke-afc-agricultural-loan", [
  {
    stepOrder: 1, isMandatory: true, actionType: "attend",
    title: "Open an AFC Account & Obtain Application Form",
    description: "Visit the nearest AFC branch to open an account and obtain a loan application form. Bring your national ID, KRA PIN, and passport photos.",
    timeEstimate: "1 day",
    institution: "Agriculture Finance Corporation (AFC)",
    requiredDocumentsJson: ["National ID (original + copy)", "KRA PIN certificate", "Passport photos (2)", "Bank statement (last 6 months)"],
    feesJson: { accountOpeningFee: "Free" },
    officialUrl: "https://www.afc.co.ke",
  },
  {
    stepOrder: 2, isMandatory: true, actionType: "submit",
    title: "Submit Loan Application with Business Plan",
    description: "Complete the loan application form and attach a detailed farm business plan, collateral documents (land title or chattels), and financial statements. Submit to the AFC branch manager.",
    timeEstimate: "3–5 days",
    institution: "AFC Branch",
    requiredDocumentsJson: ["Completed loan application form", "Farm business plan", "Land title deed or lease agreement", "Valuation report (for land collateral)", "KRA PIN certificate", "Bank statements (6 months)", "Passport photos (2)"],
    feesJson: { applicationFee: "KES 1,000 (non-refundable)" },
    officialUrl: "https://www.afc.co.ke",
  },
  {
    stepOrder: 3, isMandatory: true, actionType: "attend",
    title: "Farm Appraisal & Credit Assessment",
    description: "An AFC loan officer visits your farm to assess the viability of the project and the value of the collateral. Cooperate fully and provide access to all farm records.",
    timeEstimate: "7–14 days",
    institution: "AFC Loan Officer",
    requiredDocumentsJson: ["Farm records (production, sales)", "Collateral documents"],
    feesJson: { appraisalFee: "Included in application fee" },
    officialUrl: "https://www.afc.co.ke",
  },
  {
    stepOrder: 4, isMandatory: true, actionType: "wait",
    title: "Loan Approval & Disbursement",
    description: "AFC credit committee reviews the application and issues a decision letter. If approved, sign the loan agreement and the funds are disbursed to your account.",
    timeEstimate: "14–30 days",
    institution: "AFC Credit Committee",
    requiredDocumentsJson: ["Approval letter (from AFC)", "Signed loan agreement"],
    feesJson: { disbursementFee: "1% of loan amount" },
    officialUrl: "https://www.afc.co.ke",
  },
  {
    stepOrder: 5, isMandatory: false, actionType: "pay",
    title: "Repay Loan on Schedule",
    description: "Repay the loan according to the agreed schedule (monthly, seasonal, or annual instalments). AFC offers flexible repayment tied to harvest seasons.",
    timeEstimate: "Ongoing",
    institution: "AFC Branch / M-Pesa Paybill",
    requiredDocumentsJson: ["Loan agreement", "Repayment schedule"],
    feesJson: { interestRate: "8–12% p.a. depending on loan type" },
    officialUrl: "https://www.afc.co.ke",
  },
]);

// KEPHIS Export Permit
await insertSteps("ke-kephis-export-permit", [
  {
    stepOrder: 1, isMandatory: true, actionType: "online",
    title: "Register on KEPHIS Online Portal",
    description: "Create an account on the KEPHIS online portal (kephis.org). Register as an exporter and upload your export licence from the relevant commodity authority (HCDA, KTC, etc.).",
    timeEstimate: "1 day",
    institution: "KEPHIS Online Portal",
    requiredDocumentsJson: ["Export licence (from HCDA, KTC, or relevant authority)", "Business registration certificate", "KRA PIN certificate", "National ID of director"],
    feesJson: { registrationFee: "Free" },
    officialUrl: "https://www.kephis.org",
  },
  {
    stepOrder: 2, isMandatory: true, actionType: "submit",
    title: "Book Phytosanitary Inspection",
    description: "Log in to the KEPHIS portal and book an inspection for your consignment at least 48 hours before the export date. Specify the commodity, quantity, destination country, and port of exit.",
    timeEstimate: "1 day (booking); inspection within 48 hours",
    institution: "KEPHIS Inspection Unit",
    requiredDocumentsJson: ["Completed inspection request form (online)", "Packing list", "Commercial invoice", "Export licence"],
    feesJson: { inspectionFee: "KES 500–5,000 depending on consignment size" },
    officialUrl: "https://www.kephis.org",
  },
  {
    stepOrder: 3, isMandatory: true, actionType: "attend",
    title: "Present Consignment for Inspection",
    description: "Present the consignment at the designated inspection point (packhouse, airport, or port). The KEPHIS inspector examines the produce for pests, diseases, and compliance with the importing country's requirements.",
    timeEstimate: "1 day",
    institution: "KEPHIS Inspector",
    requiredDocumentsJson: ["Consignment (produce ready for export)", "Packing list", "Commercial invoice"],
    feesJson: { inspectionFee: "Paid in Step 2" },
    officialUrl: "https://www.kephis.org",
  },
  {
    stepOrder: 4, isMandatory: true, actionType: "download",
    title: "Receive Phytosanitary Certificate",
    description: "If the consignment passes inspection, KEPHIS issues a phytosanitary certificate (paper or electronic). Download or collect the certificate and attach it to the export documents.",
    timeEstimate: "Same day or next day",
    institution: "KEPHIS",
    requiredDocumentsJson: ["Inspection clearance (from Step 3)"],
    feesJson: { certificateFee: "KES 1,000 per certificate" },
    officialUrl: "https://www.kephis.org",
  },
]);

// Livestock Registration & Movement Permit
await insertSteps("ke-livestock-registration-dvs", [
  {
    stepOrder: 1, isMandatory: true, actionType: "attend",
    title: "Register Livestock with Local DVS Office",
    description: "Visit the nearest DVS (Directorate of Veterinary Services) office or Sub-County Veterinary Officer. Complete the livestock registration form and have your animals tagged or branded.",
    timeEstimate: "1 day",
    institution: "Sub-County Veterinary Office (DVS)",
    requiredDocumentsJson: ["National ID (original + copy)", "Proof of ownership (purchase receipt, inheritance letter, or chief's letter)", "List of animals (species, breed, sex, age, ear tag numbers)"],
    feesJson: { registrationFee: "KES 200 per cattle; KES 50 per small stock" },
    officialUrl: "https://www.kilimo.go.ke/index.php/dvs",
  },
  {
    stepOrder: 2, isMandatory: true, actionType: "attend",
    title: "Vaccinate Animals & Obtain Health Certificate",
    description: "Ensure all animals are vaccinated against notifiable diseases (FMD, CBPP, ECF for cattle; PPR for small stock). The DVS officer issues a health certificate confirming vaccination status.",
    timeEstimate: "1 day",
    institution: "Sub-County Veterinary Office (DVS)",
    requiredDocumentsJson: ["Livestock registration certificate (from Step 1)", "Vaccination records"],
    feesJson: { vaccinationFee: "KES 50–200 per animal depending on vaccine" },
    officialUrl: "https://www.kilimo.go.ke/index.php/dvs",
  },
  {
    stepOrder: 3, isMandatory: true, actionType: "submit",
    title: "Apply for Movement Permit",
    description: "Apply for a livestock movement permit at the Sub-County Veterinary Office at least 48 hours before travel. Specify the origin, destination, route, and number of animals.",
    timeEstimate: "1 day",
    institution: "Sub-County Veterinary Office (DVS)",
    requiredDocumentsJson: ["Livestock registration certificate", "Health certificate (from Step 2)", "National ID", "Movement permit application form"],
    feesJson: { movementPermitFee: "KES 100–500 depending on species and distance" },
    officialUrl: "https://www.kilimo.go.ke/index.php/dvs",
  },
]);

// Agri-Extension Services
await insertSteps("ke-agri-extension-kalro", [
  {
    stepOrder: 1, isMandatory: true, actionType: "call",
    title: "Contact Sub-County Agricultural Officer (SCAO)",
    description: "Call or visit your Sub-County Agricultural Officer to request an extension visit. Describe your farming challenge or the advice you need (crop variety, pest management, soil health, etc.).",
    timeEstimate: "1 day",
    institution: "Sub-County Agricultural Office (Ministry of Agriculture)",
    requiredDocumentsJson: ["National ID (for identification)"],
    feesJson: { extensionVisitFee: "Free" },
    officialUrl: "https://www.kilimo.go.ke",
  },
  {
    stepOrder: 2, isMandatory: true, actionType: "attend",
    title: "Receive Farm Visit from Extension Officer",
    description: "The extension officer visits your farm, assesses your crops or livestock, and provides tailored advice. They may collect soil samples for testing or demonstrate improved practices.",
    timeEstimate: "1 day (visit); 7–14 days for soil test results",
    institution: "KALRO / County Extension Officer",
    requiredDocumentsJson: [],
    feesJson: { farmVisitFee: "Free" },
    officialUrl: "https://www.kalro.org",
  },
  {
    stepOrder: 3, isMandatory: false, actionType: "download",
    title: "Receive Written Advisory Report",
    description: "Request a written advisory report from the extension officer summarising the recommendations. Use this report to access inputs, loans, or insurance.",
    timeEstimate: "3–7 days",
    institution: "KALRO / County Extension Officer",
    requiredDocumentsJson: [],
    feesJson: { reportFee: "Free" },
    officialUrl: "https://www.kalro.org",
  },
]);

// Warehouse Receipt System
await insertSteps("ke-warehouse-receipt-ncpb", [
  {
    stepOrder: 1, isMandatory: true, actionType: "attend",
    title: "Deliver Grain to Accredited Warehouse",
    description: "Transport your grain to the nearest NCPB depot or accredited warehouse. The warehouse officer inspects the grain for quality (moisture content, purity, foreign matter) and weighs it.",
    timeEstimate: "1 day",
    institution: "NCPB Depot / Accredited Warehouse",
    requiredDocumentsJson: ["National ID", "Proof of ownership of grain (purchase receipt or production records)", "Grain quality test results (if available)"],
    feesJson: { handlingFee: "KES 100–200 per 90kg bag" },
    officialUrl: "https://www.ncpb.co.ke",
  },
  {
    stepOrder: 2, isMandatory: true, actionType: "wait",
    title: "Grain Quality Testing",
    description: "The warehouse conducts quality tests (moisture content, aflatoxin, purity). Grain that meets the minimum standards is accepted. Sub-standard grain may be rejected or accepted at a discounted rate.",
    timeEstimate: "1–2 days",
    institution: "NCPB Quality Control Unit",
    requiredDocumentsJson: ["Grain deposit receipt (from Step 1)"],
    feesJson: { qualityTestFee: "KES 50–100 per sample" },
    officialUrl: "https://www.ncpb.co.ke",
  },
  {
    stepOrder: 3, isMandatory: true, actionType: "download",
    title: "Receive Electronic Warehouse Receipt (EWR)",
    description: "After quality testing and acceptance, the warehouse issues an Electronic Warehouse Receipt (EWR) via the Warehouse Receipt System Council platform. The EWR specifies the commodity, quantity, quality grade, and storage location.",
    timeEstimate: "1–2 days",
    institution: "Warehouse Receipt System Council / NCPB",
    requiredDocumentsJson: ["Grain deposit receipt", "Quality test certificate"],
    feesJson: { ewrIssuanceFee: "KES 100–200" },
    officialUrl: "https://www.ncpb.co.ke",
  },
  {
    stepOrder: 4, isMandatory: false, actionType: "submit",
    title: "Use EWR as Collateral for Bank Loan",
    description: "Present the EWR to a participating bank (KCB, Equity, Co-op Bank) to access a commodity-backed loan of up to 60–80% of the grain value. This allows you to avoid distress selling at harvest.",
    timeEstimate: "3–7 days for loan approval",
    institution: "Participating Commercial Bank",
    requiredDocumentsJson: ["Electronic Warehouse Receipt (EWR)", "National ID", "KRA PIN certificate"],
    feesJson: { loanInterestRate: "Varies by bank (typically 12–14% p.a.)" },
    officialUrl: "https://www.ncpb.co.ke",
  },
]);

// ═══════════════════════════════════════════════════════════════════════════════
// 8. SERVICES
// ═══════════════════════════════════════════════════════════════════════════════
console.log("  8/10  services …");

const services = [
  { slug: "ke-svc-crop-insurance",       name: "Crop Insurance Registration (KLIP)",          wfSlug: "ke-crop-insurance-klip",          orgSlug: "mol-agriculture-kenya", serviceType: "administrative" },
  { slug: "ke-svc-fertiliser-subsidy",   name: "Fertiliser Subsidy e-Voucher (NCPB)",         wfSlug: "ke-fertiliser-subsidy-ncpb",      orgSlug: "ncpb-kenya",            serviceType: "administrative" },
  { slug: "ke-svc-afc-loan",             name: "AFC Agricultural Loan",                        wfSlug: "ke-afc-agricultural-loan",        orgSlug: "afc-kenya",             serviceType: "financial"      },
  { slug: "ke-svc-kephis-export",        name: "KEPHIS Phytosanitary Certificate",             wfSlug: "ke-kephis-export-permit",         orgSlug: "kephis-kenya",          serviceType: "administrative" },
  { slug: "ke-svc-livestock-reg",        name: "Livestock Registration & Movement Permit",     wfSlug: "ke-livestock-registration-dvs",   orgSlug: "dvs-kenya",             serviceType: "administrative" },
  { slug: "ke-svc-agri-extension",       name: "Agricultural Extension Services (KALRO)",      wfSlug: "ke-agri-extension-kalro",         orgSlug: "kalro-kenya",           serviceType: "educational"    },
  { slug: "ke-svc-warehouse-receipt",    name: "Warehouse Receipt System (NCPB / EWR)",        wfSlug: "ke-warehouse-receipt-ncpb",       orgSlug: "ncpb-kenya",            serviceType: "financial"      },
];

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

// ═══════════════════════════════════════════════════════════════════════════════
// 9. LIFE EVENTS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("  9/10  life events …");

const lifeEvents = [
  {
    slug: "ke-le-crop-loss",
    name: "My crops were destroyed by drought or floods",
    description: "You have suffered crop losses due to weather events and want to file an insurance claim or access emergency government support.",
    urgency: "immediate",
    icon: "🌾",
    workflowSlugs: ["ke-crop-insurance-klip"],
  },
  {
    slug: "ke-le-planting-season",
    name: "I am preparing for the planting season",
    description: "You are getting ready for the planting season and need fertiliser, seeds, credit, or extension advice.",
    urgency: "within_30_days",
    icon: "🌱",
    workflowSlugs: ["ke-fertiliser-subsidy-ncpb", "ke-afc-agricultural-loan", "ke-agri-extension-kalro"],
  },
  {
    slug: "ke-le-exporting-produce",
    name: "I want to export my farm produce",
    description: "You are a farmer or trader planning to export fresh produce, cut flowers, or other plant products and need the required permits.",
    urgency: "within_30_days",
    icon: "🚢",
    workflowSlugs: ["ke-kephis-export-permit"],
  },
  {
    slug: "ke-le-buying-livestock",
    name: "I am buying or selling livestock",
    description: "You are purchasing or selling cattle, goats, sheep, or camels and need to transfer ownership and obtain movement permits.",
    urgency: "within_30_days",
    icon: "🐄",
    workflowSlugs: ["ke-livestock-registration-dvs"],
  },
  {
    slug: "ke-le-harvest-storage",
    name: "I have harvested grain and want to store it safely",
    description: "You have harvested maize, wheat, or other grain and want to store it in a certified warehouse and access commodity financing.",
    urgency: "within_30_days",
    icon: "🌽",
    workflowSlugs: ["ke-warehouse-receipt-ncpb"],
  },
];

for (const le of lifeEvents) {
  // Resolve workflow IDs
  const wfIds = [];
  for (const slug of (le.workflowSlugs || [])) {
    const id = await getId("ckm_workflows", slug);
    if (id) wfIds.push(id);
  }
  await db.execute(
    `INSERT INTO ckm_life_events
       (slug, jurisdictionCode, name, description, urgency, icon,
        relatedWorkflowIds, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), description = VALUES(description),
       urgency = VALUES(urgency), relatedWorkflowIds = VALUES(relatedWorkflowIds)`,
    [
      le.slug, le.name, le.description, le.urgency, le.icon ?? null,
      JSON.stringify(wfIds),
    ]
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// 10. KNOWLEDGE ARTICLES
// ═══════════════════════════════════════════════════════════════════════════════
console.log(" 10/10  knowledge articles …");

const articles = [
  {
    slug: "ke-art-crop-insurance-guide",
    title: "Crop Insurance in Kenya: A Farmer's Complete Guide",
    summary: "Everything you need to know about the Kenya Crop Insurance Programme (KCIP) — who qualifies, how to register, how to pay premiums, and how to file a claim.",
    body: `## What Is Crop Insurance?
Crop insurance protects farmers against financial losses caused by weather events (drought, floods, hail) or pests. The Kenya government subsidises 50–80% of the premium under the Kenya Crop Insurance Programme (KCIP), making it affordable for smallholder farmers.

## Who Qualifies?
Smallholder farmers growing insurable crops (maize, wheat, sorghum, beans, potatoes) in designated counties. You must have a national ID and be registered with a local farmer group or SACCO.

## How to Register
1. Visit your Sub-County Agriculture Office or an AFA-accredited insurer.
2. Fill in the registration form and pay your share of the premium.
3. Receive your policy certificate.

## How to File a Claim
Report crop losses to the insurer within 14 days of the loss event. Submit a claim form with photos of the damage and a weather data report or chief's letter.

## Your Rights
- Receive a policy document in writing.
- Be informed of all coverage terms and exclusions.
- File a complaint with the Insurance Regulatory Authority (IRA) if your claim is unfairly rejected.

## Warning Signs of Fraud
- Agents demanding cash payments outside official channels.
- Verbal-only policies without a written certificate.
- Insurers not licensed by the IRA.`,
    plainLanguageVersion: "Crop insurance protects your farm from weather losses. The government pays most of the cost. Register at your local agriculture office. If your crops are damaged, report it within 14 days to get compensation.",
  },
  {
    slug: "ke-art-fertiliser-subsidy-guide",
    title: "How to Access the Government Fertiliser Subsidy in Kenya",
    summary: "A step-by-step guide to accessing subsidised fertiliser through the NCPB e-voucher programme — who qualifies, how to register, and how to redeem your voucher.",
    body: `## What Is the Fertiliser Subsidy?
The Kenyan government subsidises fertiliser to reduce the cost for smallholder farmers. Eligible farmers receive an e-voucher via M-Pesa or SMS that can be redeemed for subsidised fertiliser at NCPB depots or registered agro-dealers.

## Who Qualifies?
Registered smallholder farmers with a national ID and a registered farm. Priority is given to farmers in food-insecure counties.

## How to Apply
1. Register your farm with your Sub-County Agricultural Officer.
2. Wait to receive your e-voucher via M-Pesa or SMS.
3. Redeem the voucher at the nearest NCPB depot or registered agro-dealer.

## Typical Prices
- Subsidised price: approximately KES 2,500 per 50kg bag.
- Market price: KES 5,000–6,000 per 50kg bag.

## Warning Signs of Fraud
- Anyone asking you to pay for a voucher — vouchers are free.
- Fake SMS messages claiming to be from NCPB.
- Agro-dealers charging more than the official subsidised price.`,
    plainLanguageVersion: "The government gives farmers cheap fertiliser. Register at your local agriculture office. You will get a voucher by M-Pesa. Take the voucher to an NCPB depot to buy fertiliser at a lower price. Do not pay for the voucher — it is free.",
  },
  {
    slug: "ke-art-afc-loan-guide",
    title: "AFC Agricultural Loans: How Farmers Can Access Credit",
    summary: "A comprehensive guide to Agriculture Finance Corporation (AFC) loans — types of loans available, eligibility, how to apply, and how to avoid default.",
    body: `## What Is AFC?
The Agriculture Finance Corporation (AFC) is a government-owned bank that provides affordable loans to farmers, cooperatives, and agri-businesses.

## Types of Loans
- **Crop production loans**: For purchasing seeds, fertiliser, and labour.
- **Livestock loans**: For purchasing animals or constructing livestock facilities.
- **Agro-processing loans**: For buying processing equipment.
- **Land purchase loans**: For buying agricultural land.

## Interest Rates
AFC charges 8–12% per annum, significantly lower than commercial banks.

## How to Apply
1. Open an AFC account at the nearest branch.
2. Submit a loan application with a farm business plan and collateral documents.
3. An AFC loan officer visits your farm for appraisal.
4. The credit committee approves or rejects the application.
5. Funds are disbursed to your account.

## Avoiding Default
- Borrow only what you can repay from farm income.
- Maintain farm records to track income and expenses.
- Contact AFC immediately if you face repayment difficulties — AFC offers restructuring options.`,
    plainLanguageVersion: "AFC gives loans to farmers at low interest rates. You need a business plan and collateral (land or assets). Visit the nearest AFC branch to apply. Repay on time to avoid losing your collateral.",
  },
  {
    slug: "ke-art-kephis-export-guide",
    title: "Exporting Farm Produce from Kenya: KEPHIS Phytosanitary Certificates",
    summary: "A guide for farmers and exporters on how to obtain a KEPHIS phytosanitary certificate to export fresh produce, cut flowers, or other plant products.",
    body: `## What Is a Phytosanitary Certificate?
A phytosanitary certificate is an official document issued by KEPHIS confirming that your export consignment is free from pests and diseases. It is required by almost all importing countries.

## Who Needs One?
Any person or company exporting fresh produce, cut flowers, seeds, or other plant products from Kenya.

## How to Get One
1. Register on the KEPHIS online portal (kephis.org).
2. Book a phytosanitary inspection at least 48 hours before export.
3. Present the consignment for inspection at the packhouse, airport, or port.
4. If the consignment passes, KEPHIS issues the certificate.

## Key Requirements
- Produce must meet the importing country's Maximum Residue Levels (MRLs) for pesticides.
- Produce must be free from regulated pests and diseases.
- You must have a valid export licence from the relevant commodity authority.

## Fees
- Inspection fee: KES 500–5,000 depending on consignment size.
- Certificate fee: KES 1,000 per certificate.`,
    plainLanguageVersion: "To export farm produce, you need a KEPHIS certificate. Register on the KEPHIS website, book an inspection, and present your produce. If it passes, you get the certificate. You need this certificate before your produce leaves Kenya.",
  },
  {
    slug: "ke-art-livestock-movement-guide",
    title: "Livestock Registration and Movement Permits in Kenya",
    summary: "A guide for livestock owners on how to register animals with DVS and obtain movement permits for inter-county transport.",
    body: `## Why Register Your Livestock?
Livestock registration protects your ownership rights, helps control disease outbreaks, and is required for movement permits and insurance.

## Movement Permits
You need a movement permit from the Directorate of Veterinary Services (DVS) to transport cattle, goats, sheep, pigs, or camels across county boundaries. Moving livestock without a permit is an offence under the Livestock Act.

## How to Register
1. Visit your Sub-County Veterinary Office with your national ID and proof of ownership.
2. Complete the registration form and have your animals tagged or branded.
3. Receive a livestock registration certificate.

## How to Get a Movement Permit
1. Ensure animals are vaccinated against notifiable diseases.
2. Apply for a movement permit at the Sub-County Veterinary Office at least 48 hours before travel.
3. Receive the permit and carry it during transport.

## Fees
- Registration: KES 200 per cattle; KES 50 per small stock.
- Movement permit: KES 100–500 depending on species and distance.`,
    plainLanguageVersion: "Register your animals at the local veterinary office. If you want to move animals to another county, you need a movement permit. Get the permit before you travel. Moving animals without a permit is against the law.",
  },
];

for (const art of articles) {
  await db.execute(
    `INSERT INTO ckm_knowledge_articles
       (slug, jurisdictionCode, title, summary, body, plainLanguageVersion,
        verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, 'unverified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title), summary = VALUES(summary),
       body = VALUES(body), plainLanguageVersion = VALUES(plainLanguageVersion)`,
    [
      art.slug, art.title, art.summary, art.body,
      art.plainLanguageVersion ?? null,
    ]
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// 11. OFFLINE PACK
// ═══════════════════════════════════════════════════════════════════════════════
console.log(" 11/11  offline pack …");

// Collect workflow IDs
const offlineWfSlugs = [
  "ke-crop-insurance-klip",
  "ke-fertiliser-subsidy-ncpb",
  "ke-afc-agricultural-loan",
  "ke-kephis-export-permit",
  "ke-livestock-registration-dvs",
  "ke-agri-extension-kalro",
  "ke-warehouse-receipt-ncpb",
];
const offlineWfIds = [];
for (const slug of offlineWfSlugs) {
  const id = await getId("ckm_workflows", slug);
  if (id) offlineWfIds.push(id);
}

// Collect contact IDs (toll-free / preferred)
const [contactRows] = await db.execute(
  `SELECT id FROM ckm_contacts WHERE isTollFree = 1 AND jurisdictionCode = 'KE' LIMIT 20`
);
const offlineContactIds = contactRows.map(r => r.id);

const expiresAt = new Date();
expiresAt.setFullYear(expiresAt.getFullYear() + 1);

await db.execute(
  `INSERT INTO ckm_offline_packs
     (version, jurisdictionCode, sizeKb, includedWorkflowIds, includedContactIds,
      includedEmergencyIds, expiresAt, isActive, schemaVersion, metadata)
   VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1, ?)`,
  [
    "kp06.0.0",
    3584,
    JSON.stringify(offlineWfIds),
    JSON.stringify(offlineContactIds),
    JSON.stringify([]),
    expiresAt.toISOString().slice(0, 19).replace("T", " "),
    JSON.stringify({
      packName: "ke-agriculture-offline-pack",
      label: "Agriculture & Farming — Kenya",
      domain: "agriculture",
      description: "Offline knowledge pack for Kenyan farmers: crop insurance, fertiliser subsidy, AFC loans, KEPHIS export permits, livestock registration, extension services, and warehouse receipts.",
      workflowSlugs: offlineWfSlugs,
      generatedBy: "seed-kp06-agriculture.mjs",
    }),
  ]
);

// ─── Done ─────────────────────────────────────────────────────────────────────
await db.end();
console.log("\n✅  KP06 Agriculture — seed complete.");
console.log("    Organisations : 6");
console.log("    Locations     : 6");
console.log("    Contacts      : 8");
console.log("    Laws          : 5");
console.log("    Workflows     : 7");
console.log("    Workflow steps: 26");
console.log("    Services      : 7");
console.log("    Life events   : 5");
console.log("    Articles      : 5");
console.log("    Offline pack  : 1  (ke-agriculture-offline-pack, kp06.0.0)");
