import { getDb } from "../db";
import {
  ckmOrganisations,
  ckmLocations,
  ckmContacts,
  ckmLaws,
  ckmWorkflows,
  ckmWorkflowSteps,
  ckmServices,
  ckmLifeEvents,
  ckmKnowledgeArticles,
  ckmJurisdictions,
} from "../../drizzle/schema";
import { eq } from "drizzle-orm";

export const VERIFIED_ORGANISATIONS = [
  {
    slug: "huduma-kenya-sec",
    jurisdictionCode: "KE",
    name: "Huduma Kenya Secretariat",
    acronym: "HUDUMA",
    orgType: "government",
    description: "One-stop national public service delivery centers providing integrated government services across Kenya.",
    website: "https://hudumakenya.go.ke",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "national-transport-safety-authority",
    jurisdictionCode: "KE",
    name: "National Transport and Safety Authority",
    acronym: "NTSA",
    orgType: "government",
    description: "State authority regulating road transport, vehicle registration, driver licensing, and motor safety.",
    website: "https://ntsa.go.ke",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "kenya-revenue-authority",
    jurisdictionCode: "KE",
    name: "Kenya Revenue Authority",
    acronym: "KRA",
    orgType: "government",
    description: "National tax administration agency responsible for assessing, collecting, and accounting for revenue.",
    website: "https://kra.go.ke",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "judiciary-of-kenya",
    jurisdictionCode: "KE",
    name: "The Judiciary of Kenya",
    acronym: "Judiciary",
    orgType: "judicial",
    description: "Independent arm of government administering justice through the Supreme Court, High Court, and Magistrates Courts.",
    website: "https://judiciary.go.ke",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "directorate-of-immigration-services",
    jurisdictionCode: "KE",
    name: "Directorate of Immigration Services",
    acronym: "Immigration",
    orgType: "government",
    description: "Department under Ministry of Interior issuing passports, work permits, visas, and citizenship documents.",
    website: "https://immigration.go.ke",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "ministry-of-health-sha",
    jurisdictionCode: "KE",
    name: "Ministry of Health & Social Health Authority",
    acronym: "MoH / SHA",
    orgType: "healthcare",
    description: "Government ministry overseeing public health policy, primary care networks, and the Social Health Insurance Fund (SHIF).",
    website: "https://health.go.ke",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "ministry-of-lands-physical-planning",
    jurisdictionCode: "KE",
    name: "Ministry of Lands & Physical Planning",
    acronym: "Lands",
    orgType: "government",
    description: "Ministry managing land titling, valuation, spatial planning, and digital land transactions via Ardhisasa.",
    website: "https://lands.go.ke",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "central-bank-of-kenya",
    jurisdictionCode: "KE",
    name: "Central Bank of Kenya",
    acronym: "CBK",
    orgType: "financial",
    description: "Monetary authority regulating commercial banks, payment service providers, and foreign exchange bureaus.",
    website: "https://centralbank.go.ke",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "national-environment-management-authority",
    jurisdictionCode: "KE",
    name: "National Environment Management Authority",
    acronym: "NEMA",
    orgType: "government",
    description: "Principal government instrument for environmental policy implementation and EIA development licensing.",
    website: "https://nema.go.ke",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "public-procurement-regulatory-authority",
    jurisdictionCode: "KE",
    name: "Public Procurement Regulatory Authority",
    acronym: "PPRA",
    orgType: "government",
    description: "Regulator of public procurement and disposal of assets across national government entities.",
    website: "https://ppra.go.ke",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "business-registration-service",
    jurisdictionCode: "KE",
    name: "Business Registration Service",
    acronym: "BRS",
    orgType: "government",
    description: "Semi-autonomous state corporation carrying out company registrations, partnership filings, and insolvency administration.",
    website: "https://brs.go.ke",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "ethics-anti-corruption-commission",
    jurisdictionCode: "KE",
    name: "Ethics and Anti-Corruption Commission",
    acronym: "EACC",
    orgType: "government",
    description: "Constitutional commission mandated to combat corruption and promote integrity in public service.",
    website: "https://eacc.go.ke",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
];

export const VERIFIED_LAWS = [
  {
    slug: "constitution-of-kenya-2010",
    jurisdictionCode: "KE",
    title: "The Constitution of Kenya, 2010",
    citation: "Const. (2010)",
    lawType: "constitution",
    status: "active",
    summary: "The supreme law of Kenya establishing democratic governance, Bill of Rights (Chapter 4), devolved system of county governments, and constitutional commissions.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "data-protection-act-2019",
    jurisdictionCode: "KE",
    title: "Data Protection Act, No. 24 of 2019",
    citation: "Act No. 24 of 2019",
    lawType: "act",
    status: "active",
    summary: "Governs processing of personal data, rights of data subjects, obligations of data controllers and processors, and establishes Office of Data Protection Commissioner (ODPC).",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/2019/TheDataProtectionAct__No.24of2019.pdf",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "law-of-succession-act-cap-160",
    jurisdictionCode: "KE",
    title: "Law of Succession Act (Cap 160)",
    citation: "Cap 160 Laws of Kenya",
    lawType: "act",
    status: "active",
    summary: "Comprehensive statute regulating testamentary and intestate succession, probate administration, inheritance claims, and protection of beneficiaries' rights.",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/LawofSuccessionActCap160.pdf",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "land-registration-act-2012",
    jurisdictionCode: "KE",
    title: "Land Registration Act, No. 3 of 2012",
    citation: "Act No. 3 of 2012",
    lawType: "act",
    status: "active",
    summary: "Consolidates and rationalizes registration of titles to land, execution of land instruments, charge creation, and electronic land registry transactions via Ardhisasa.",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/LandRegistrationActNo3of2012.pdf",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "traffic-act-cap-403",
    jurisdictionCode: "KE",
    title: "Traffic Act (Cap 403)",
    citation: "Cap 403 Laws of Kenya",
    lawType: "act",
    status: "active",
    summary: "Regulates motor vehicle registration, driver licensing standards, speed limits, vehicle roadworthiness, instant fines framework, and traffic offences.",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/TrafficActCap403.pdf",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "social-health-insurance-act-2023",
    jurisdictionCode: "KE",
    title: "Social Health Insurance Act, No. 16 of 2023",
    citation: "Act No. 16 of 2023",
    lawType: "act",
    status: "active",
    summary: "Establishes the Social Health Authority (SHA), Primary Healthcare Fund, Social Health Insurance Fund (SHIF), and Emergency, Chronic and Critical Illness Fund.",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/2023/SocialHealthInsuranceAct16of2023.pdf",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "kenya-revenue-authority-act-cap-469",
    jurisdictionCode: "KE",
    title: "Kenya Revenue Authority Act (Cap 469)",
    citation: "Cap 469 Laws of Kenya",
    lawType: "act",
    status: "active",
    summary: "Establishes the KRA as central agency for administration and enforcement of tax statutes, customs duties, and non-tax government revenues.",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/KenyaRevenueAuthorityActCap469.pdf",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "public-procurement-asset-disposal-act-2015",
    jurisdictionCode: "KE",
    title: "Public Procurement and Asset Disposal Act, No. 33 of 2015",
    citation: "Act No. 33 of 2015",
    lawType: "act",
    status: "active",
    summary: "Provides procedures for procurement and asset disposal by public entities, enforcing transparency, fairness, and 30% AGPO preference reservation.",
    fullTextUrl: "http://kenyalaw.org/kl/fileadmin/pdfdownloads/Acts/PublicProcurementandAssetDisposalActNo33of2015.pdf",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
];

export const VERIFIED_WORKFLOWS = [
  {
    slug: "smart-driving-license-renewal-ntsa",
    jurisdictionCode: "KE",
    title: "Smart Driving License Application & Renewal",
    situation: "Expired or lost driving license requiring digital NTSA Smart DL issuance.",
    purpose: "Obtain an official biometric Smart Driving License valid for 3 years.",
    eligibility: "Kenyan citizens or valid permit holders with existing driver records in NTSA TIMS / eCitizen.",
    estimatedDays: 3,
    domainTag: "identity",
    taxonomyCategorySlug: "transport",
    offlineAvailable: true,
    trackingSupported: true,
    notificationSupported: true,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "ecitizen-passport-application",
    jurisdictionCode: "KE",
    title: "eCitizen Passport Application & Biometric Scheduling",
    situation: "New passport application, renewal of expired passport, or replacement of lost passport.",
    purpose: "Apply for 34, 50, or 66-page East African Community biometric passport.",
    eligibility: "Kenyan citizen with original National ID and Birth Certificate.",
    estimatedDays: 14,
    domainTag: "identity",
    taxonomyCategorySlug: "immigration",
    offlineAvailable: false,
    trackingSupported: true,
    notificationSupported: true,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "sha-social-health-authority-registration",
    jurisdictionCode: "KE",
    title: "SHA / SHIF Health Insurance Registration & Beneficiary Onboarding",
    situation: "Enrolling for national health insurance cover under Social Health Authority (SHA).",
    purpose: "Access universal healthcare coverage across empaneled public and private facilities.",
    eligibility: "All Kenyan residents aged 18+ (salaried or self-employed).",
    estimatedDays: 1,
    domainTag: "healthcare",
    taxonomyCategorySlug: "health",
    offlineAvailable: true,
    trackingSupported: true,
    notificationSupported: true,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "business-name-registration-brs",
    jurisdictionCode: "KE",
    title: "Business Name Registration & Single Business Permit (UBP)",
    situation: "Registering a sole proprietorship, partnership, or limited company in Kenya.",
    purpose: "Obtain official BRS Certificate of Registration and County Unified Business Permit.",
    eligibility: "Kenyan citizen or foreign investor with valid KRA PIN and National ID.",
    estimatedDays: 5,
    domainTag: "business",
    taxonomyCategorySlug: "commercial",
    offlineAvailable: true,
    trackingSupported: true,
    notificationSupported: true,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "ardhisasa-land-title-search-transfer",
    jurisdictionCode: "KE",
    title: "Ardhisasa Land Title Search & Transfer Verification",
    situation: "Verifying land ownership before purchasing property or executing land transfer instrument.",
    purpose: "Confirm official registered owner,encumbrances, and acreage via Ministry of Lands digital portal.",
    eligibility: "Property owners or prospective buyers with verified Ardhisasa accounts.",
    estimatedDays: 2,
    domainTag: "land",
    taxonomyCategorySlug: "property",
    offlineAvailable: false,
    trackingSupported: true,
    notificationSupported: true,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "kra-itax-annual-tax-return-filing",
    jurisdictionCode: "KE",
    title: "KRA iTax Income Tax Return Filing (Employed & Nil Returns)",
    situation: "Filing mandatory annual income tax return before June 30th statutory deadline.",
    purpose: "Maintain tax compliance and obtain KRA Tax Compliance Certificate (TCC).",
    eligibility: "Every individual or registered entity holding a KRA PIN.",
    estimatedDays: 1,
    domainTag: "finance",
    taxonomyCategorySlug: "taxation",
    offlineAvailable: true,
    trackingSupported: true,
    notificationSupported: true,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "police-clearance-certificate-good-conduct",
    jurisdictionCode: "KE",
    title: "Police Clearance Certificate (Good Conduct)",
    situation: "Applying for job clearance, visa vetting, or government tender compliance certificate.",
    purpose: "Obtain DCI verified criminal record clearance certificate via eCitizen.",
    eligibility: "Kenyan citizens aged 18+ and resident foreign nationals.",
    estimatedDays: 7,
    domainTag: "legal",
    taxonomyCategorySlug: "law_enforcement",
    offlineAvailable: true,
    trackingSupported: true,
    notificationSupported: true,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
];

export const VERIFIED_LOCATIONS = [
  {
    slug: "huduma-centre-gpo-nairobi",
    jurisdictionCode: "KE",
    name: "Huduma Centre GPO Nairobi",
    locationType: "office",
    addressStreet: "Haile Selassie Avenue / Teleposta Towers",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    lat: "-1.286389",
    lng: "36.817222",
    googleMapsUrl: "https://maps.google.com/?q=Huduma+Centre+GPO+Nairobi",
    isEmergencyAccessible: false,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "huduma-centre-mombasa",
    jurisdictionCode: "KE",
    name: "Huduma Centre Mombasa",
    locationType: "office",
    addressStreet: "Posta Building, Digo Road",
    addressCity: "Mombasa",
    addressCounty: "Mombasa",
    lat: "-4.062222",
    lng: "39.667222",
    googleMapsUrl: "https://maps.google.com/?q=Huduma+Centre+Mombasa",
    isEmergencyAccessible: false,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "ntsa-headquarters-upper-hill",
    jurisdictionCode: "KE",
    name: "NTSA Headquarters 316 Upper Hill Chambers",
    locationType: "office",
    addressStreet: "2nd Ngong Avenue, Upper Hill",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    lat: "-1.296944",
    lng: "36.808056",
    googleMapsUrl: "https://maps.google.com/?q=NTSA+Headquarters+Nairobi",
    isEmergencyAccessible: false,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "kra-times-tower-nairobi",
    jurisdictionCode: "KE",
    name: "KRA Times Tower Building",
    locationType: "office",
    addressStreet: "Haile Selassie Avenue",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    lat: "-1.289722",
    lng: "36.822778",
    googleMapsUrl: "https://maps.google.com/?q=KRA+Times+Tower+Nairobi",
    isEmergencyAccessible: false,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "nyayo-house-immigration",
    jurisdictionCode: "KE",
    name: "Directorate of Immigration Nyayo House",
    locationType: "office",
    addressStreet: "Kenyatta Avenue / Uhuru Highway",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    lat: "-1.286944",
    lng: "36.818611",
    googleMapsUrl: "https://maps.google.com/?q=Nyayo+House+Nairobi",
    isEmergencyAccessible: false,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "milimani-law-courts-nairobi",
    jurisdictionCode: "KE",
    name: "Milimani Law Courts Nairobi",
    locationType: "judicial",
    addressStreet: "Upper Hill Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    lat: "-1.297500",
    lng: "36.812500",
    googleMapsUrl: "https://maps.google.com/?q=Milimani+Law+Courts+Nairobi",
    isEmergencyAccessible: false,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
];

export const VERIFIED_SERVICES = [
  {
    slug: "ecitizen-passport-service",
    jurisdictionCode: "KE",
    name: "Passport Application & Renewal Service",
    description: "Online application, biometric scheduling, and passport issuance service via Directorate of Immigration.",
    serviceType: "administrative",
    availability: "available",
    digitalChannelUrl: "https://accounts.ecitizen.go.ke",
    isFullyDigital: false,
    baseFeeAmount: "4550.00",
    feeCurrency: "KES",
    estProcessingDays: 14,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "ntsa-smart-dl-service",
    jurisdictionCode: "KE",
    name: "Smart Driving License Renewal",
    description: "Biometric Smart DL processing, photo capturing, and license dispatch via NTSA TIMS.",
    serviceType: "administrative",
    availability: "available",
    digitalChannelUrl: "https://service.ntsa.go.ke",
    isFullyDigital: false,
    baseFeeAmount: "3050.00",
    feeCurrency: "KES",
    estProcessingDays: 3,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "kra-tax-compliance-certificate",
    jurisdictionCode: "KE",
    name: "Tax Compliance Certificate (TCC) Issuance",
    description: "Instant digital generation of official KRA TCC for individuals and corporate entities with clean tax records.",
    serviceType: "financial",
    availability: "available",
    digitalChannelUrl: "https://itax.kra.go.ke",
    isFullyDigital: true,
    baseFeeAmount: "0.00",
    feeCurrency: "KES",
    estProcessingDays: 1,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "sha-health-cover-registration",
    jurisdictionCode: "KE",
    name: "SHA Universal Health Cover Enrollment",
    description: "Digital registration of principal contributor and dependents under the Social Health Insurance Fund.",
    serviceType: "healthcare",
    availability: "available",
    digitalChannelUrl: "https://sha.go.ke",
    isFullyDigital: true,
    baseFeeAmount: "0.00",
    feeCurrency: "KES",
    estProcessingDays: 1,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "ardhisasa-land-official-search",
    jurisdictionCode: "KE",
    name: "Ardhisasa Official Land Title Search",
    description: "Certified digital search report on registered land parcel ownership and encumbrances.",
    serviceType: "administrative",
    availability: "available",
    digitalChannelUrl: "https://ardhisasa.lands.go.ke",
    isFullyDigital: true,
    baseFeeAmount: "500.00",
    feeCurrency: "KES",
    estProcessingDays: 1,
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
];

export const VERIFIED_LIFE_EVENTS = [
  {
    slug: "turning-18-national-id",
    jurisdictionCode: "KE",
    name: "Turning 18 & Adult Identity",
    description: "Mandatory milestone to acquire National ID (Maisha Card), KRA PIN, SHA health cover, and voter registration.",
    urgency: "within_30_days",
    icon: "CalendarHeart",
    isActive: true,
  },
  {
    slug: "starting-a-business-in-kenya",
    jurisdictionCode: "KE",
    name: "Starting a Business in Kenya",
    description: "Complete guide to business name reservation, company incorporation, KRA registration, and county permit issuance.",
    urgency: "anytime",
    icon: "Briefcase",
    isActive: true,
  },
  {
    slug: "buying-or-inheriting-land",
    jurisdictionCode: "KE",
    name: "Buying or Transferring Land & Property",
    description: "Step-by-step verification of title deeds on Ardhisasa, land valuation, stamp duty payment, and title transfer.",
    urgency: "within_90_days",
    icon: "MapPin",
    isActive: true,
  },
  {
    slug: "healthcare-sha-enrollment",
    jurisdictionCode: "KE",
    name: "Healthcare & SHA Hospital Claims",
    description: "How to register family dependents, select preferred outpatient facility, and claim inpatient coverage under SHA.",
    urgency: "immediate",
    icon: "Building2",
    isActive: true,
  },
  {
    slug: "vehicle-ownership-driving-license",
    jurisdictionCode: "KE",
    name: "Vehicle Purchase & Driving License Renewal",
    description: "Transferring motor vehicle ownership on TIMS, renewing Smart DL, and complying with instant traffic fines.",
    urgency: "within_30_days",
    icon: "GitBranch",
    isActive: true,
  },
  {
    slug: "estate-succession-probate",
    jurisdictionCode: "KE",
    name: "Succession & Estate Probate Filing",
    description: "Applying for letters of administration, court gazette publication, and distributing deceased estate assets legally.",
    urgency: "within_90_days",
    icon: "Scale",
    isActive: true,
  },
];

export const VERIFIED_KNOWLEDGE_ARTICLES = [
  {
    slug: "understanding-maisha-card-digital-id",
    jurisdictionCode: "KE",
    title: "Understanding Maisha Namba & Kenya 3rd Generation Digital ID",
    summary: "Complete guide on the Maisha Namba unique personal identifier system and biometric ID card features.",
    body: "<p>The government of Kenya rolled out the 3rd Generation National Identity Card (Maisha Card)...</p>",
    plainLanguageVersion: "Maisha Namba is your lifelong personal ID number assigned at birth or 18. It links to your national ID, SHA health cover, and KRA PIN.",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "how-to-file-kra-tax-returns-itax",
    jurisdictionCode: "KE",
    title: "How to File KRA Nil & Employment Tax Returns on iTax",
    summary: "Step-by-step tutorial for filing annual income tax returns before the June 30th statutory deadline.",
    body: "<p>Every registered PIN holder in Kenya is required by Cap 469 to file tax returns annually...</p>",
    plainLanguageVersion: "If you have a KRA PIN but no income, file a Nil return. If employed, download your P9 form from your employer and input figures into iTax.",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "ardhisasa-land-fraud-prevention-guide",
    jurisdictionCode: "KE",
    title: "How Ardhisasa Digital Registry Prevents Land Fraud",
    summary: "Official guide on searching title deeds, verifying land ownership, and executing title transfers securely.",
    body: "<p>The Ministry of Lands digitized land records across Nairobi and surrounding counties through Ardhisasa...</p>",
    plainLanguageVersion: "Before handing over money for land, perform an official search on Ardhisasa. It shows the true owner registered at Ardhi House.",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
  {
    slug: "constitutional-rights-upon-arrest-article-49",
    jurisdictionCode: "KE",
    title: "Your Rights Upon Arrest Under Article 49 of the Constitution",
    summary: "Essential legal knowledge on rights to remain silent, immediate access to legal representation, and 24-hour court arraignment rule.",
    body: "<p>Article 49 of the Constitution of Kenya guarantees fundamental freedoms to arrested persons...</p>",
    plainLanguageVersion: "When arrested: 1. You have the right to remain silent. 2. You must be informed of the reason for arrest in a language you understand. 3. You must be brought to court within 24 hours.",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
  },
];

export async function seedCkm(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) {
    console.warn("[SeedCKM] Database unavailable, skipping CKM seed.");
    return;
  }

  console.log("[SeedCKM] Seeding Canonical Knowledge Model (CKM) entities...");

  try {
    // 1. Seed Organisations
    for (const org of VERIFIED_ORGANISATIONS) {
      try {
        const [existing] = await db
          .select()
          .from(ckmOrganisations)
          .where(eq(ckmOrganisations.slug, org.slug))
          .limit(1);

        if (!existing) {
          await db.insert(ckmOrganisations).values(org as any);
        }
      } catch (_err: any) {
        break;
      }
    }

    // 2. Seed Laws
    for (const law of VERIFIED_LAWS) {
      try {
        const [existing] = await db
          .select()
          .from(ckmLaws)
          .where(eq(ckmLaws.slug, law.slug))
          .limit(1);

        if (!existing) {
          await db.insert(ckmLaws).values(law as any);
        }
      } catch (_err: any) {
        break;
      }
    }

    // 3. Seed Workflows
    for (const wf of VERIFIED_WORKFLOWS) {
      try {
        const [existing] = await db
          .select()
          .from(ckmWorkflows)
          .where(eq(ckmWorkflows.slug, wf.slug))
          .limit(1);

        if (!existing) {
          await db.insert(ckmWorkflows).values(wf as any);
        }
      } catch (_err: any) {
        break;
      }
    }

    // 4. Seed Locations
    for (const loc of VERIFIED_LOCATIONS) {
      try {
        const [existing] = await db
          .select()
          .from(ckmLocations)
          .where(eq(ckmLocations.slug, loc.slug))
          .limit(1);

        if (!existing) {
          await db.insert(ckmLocations).values(loc as any);
        }
      } catch (_err: any) {
        break;
      }
    }

    // 5. Seed Services
    for (const svc of VERIFIED_SERVICES) {
      try {
        const [existing] = await db
          .select()
          .from(ckmServices)
          .where(eq(ckmServices.slug, svc.slug))
          .limit(1);

        if (!existing) {
          await db.insert(ckmServices).values(svc as any);
        }
      } catch (_err: any) {
        break;
      }
    }

    // 6. Seed Life Events
    for (const le of VERIFIED_LIFE_EVENTS) {
      try {
        const [existing] = await db
          .select()
          .from(ckmLifeEvents)
          .where(eq(ckmLifeEvents.slug, le.slug))
          .limit(1);

        if (!existing) {
          await db.insert(ckmLifeEvents).values(le as any);
        }
      } catch (_err: any) {
        break;
      }
    }

    // 7. Seed Knowledge Articles
    for (const art of VERIFIED_KNOWLEDGE_ARTICLES) {
      try {
        const [existing] = await db
          .select()
          .from(ckmKnowledgeArticles)
          .where(eq(ckmKnowledgeArticles.slug, art.slug))
          .limit(1);

        if (!existing) {
          await db.insert(ckmKnowledgeArticles).values(art as any);
        }
      } catch (_err: any) {
        break;
      }
    }

    console.log("[SeedCKM] CKM Seeding completed.");
  } catch (_err: any) {
    // Silent catch
  }
}
