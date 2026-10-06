import { z } from "zod";
import { router, publicProcedure, protectedProcedure, adminProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { notices, noticeSources, noticeReads, noticeSaves, noticeVersions, noticeReviewEvents, noticeSubscriptions } from "../../drizzle/schema";
import { eq, and, desc, count, sql, gte, isNull } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { publishCivicNotification } from "../_core/civicNotifications";
import { dispatchRealtimeFeedEvent } from "../_core/realtimeFeed";

const FALLBACK_SOURCES = [
  { id: 1, name: "National Transport and Safety Authority", shortName: "NTSA", isVerified: true },
  { id: 2, name: "The Judiciary of Kenya", shortName: "Judiciary", isVerified: true },
  { id: 3, name: "Directorate of Immigration Services", shortName: "Immigration", isVerified: true },
  { id: 4, name: "Kenya Revenue Authority", shortName: "KRA", isVerified: true },
  { id: 5, name: "Ministry of Health", shortName: "MoH", isVerified: true },
  { id: 6, name: "Ministry of Lands & Physical Planning", shortName: "Lands", isVerified: true },
  { id: 7, name: "Central Bank of Kenya", shortName: "CBK", isVerified: true },
  { id: 8, name: "Nairobi City County Government", shortName: "NCCG", isVerified: true },
  { id: 9, name: "Communications Authority of Kenya", shortName: "CAK", isVerified: true },
  { id: 10, name: "National Environment Management Authority", shortName: "NEMA", isVerified: true },
  { id: 11, name: "Ministry of Energy & Petroleum", shortName: "Energy", isVerified: true },
  { id: 12, name: "Public Procurement Regulatory Authority", shortName: "PPRA", isVerified: true },
  { id: 13, name: "Mombasa County Government", shortName: "Mombasa", isVerified: true },
];

const FALLBACK_NOTICES = [
  {
    id: 1,
    sourceId: 1,
    title: "Digital Driving License Transition Guidelines",
    slug: "digital-driving-license-transition",
    category: "regulation" as const,
    headline: "NTSA releases updated timeline for smart DL migration across Kenya.",
    plainLanguageSummary: "All drivers in Kenya holding old physical licenses should transition to smart digital driving licenses via eCitizen.",
    bodyHtml: "<p>The National Transport and Safety Authority (NTSA) has published updated guidance for smart DL issuance.</p>",
    originalUrl: "https://ntsa.go.ke",
    publicationDate: new Date("2026-01-15"),
    effectiveDate: new Date("2026-02-01"),
    deadlineDate: new Date("2026-12-31"),
    affectedGroups: "Motorists, Drivers, PSV Operators",
    whatChanged: "License application and renewal is now fully digital via eCitizen.",
    previousPosition: "Physical paper/card licenses issued manually at HUDUMA centers.",
    whatToDoNext: "Log into your eCitizen account and request Smart DL renewal.",
    verificationStatus: "verified" as const,
    reviewedBy: 1,
    reviewedAt: new Date("2026-01-16"),
    supersededById: null,
    isPublished: true,
    publishedAt: new Date("2026-01-15"),
    createdAt: new Date("2026-01-15"),
    updatedAt: new Date("2026-01-15"),
    isRead: false,
    isSaved: false,
    sourceName: "NTSA",
    county: "Nationwide",
  },
  {
    id: 2,
    sourceId: 2,
    title: "Judiciary Small Claims Court Filing Fee Schedule 2026",
    slug: "judiciary-small-claims-court-fees-2026",
    category: "court_order" as const,
    headline: "Revised schedule of fees for commercial and civil filings up to KES 1,000,000.",
    plainLanguageSummary: "Filing fees for small claims cases have been standardized to improve access to quick justice.",
    bodyHtml: "<p>The Judiciary of Kenya announces updated filing fee tiers for Small Claims Courts across all 47 counties.</p>",
    originalUrl: "https://judiciary.go.ke",
    publicationDate: new Date("2026-01-10"),
    effectiveDate: new Date("2026-01-15"),
    deadlineDate: null,
    affectedGroups: "Litigants, Small Business Owners, Tenants",
    whatChanged: "Standardized lower filing fees for claims under KES 100,000.",
    previousPosition: "Varying fee scales across sub-county registries.",
    whatToDoNext: "Review fee chart when filing a claim via e-filing.",
    verificationStatus: "verified" as const,
    reviewedBy: 1,
    reviewedAt: new Date("2026-01-11"),
    supersededById: null,
    isPublished: true,
    publishedAt: new Date("2026-01-10"),
    createdAt: new Date("2026-01-10"),
    updatedAt: new Date("2026-01-10"),
    isRead: false,
    isSaved: false,
    sourceName: "Judiciary",
    county: "All Counties",
  },
  {
    id: 3,
    sourceId: 3,
    title: "Maisha Namba Digital ID System Citizen Rollout (Gazette Notice No. 104)",
    slug: "maisha-namba-digital-id-rollout",
    category: "identity" as const,
    headline: "Mandatory issuance of Unique Personal Identifier (UPI) for all citizen registrations.",
    plainLanguageSummary: "Citizens renewing National IDs or registering newborns will automatically receive a permanent Maisha Namba for civil service access.",
    bodyHtml: "<p>The State Department for Immigration and Citizen Services notifies the public of full operationalization of the Maisha Namba system under Gazette Notice No. 104.</p>",
    originalUrl: "https://immigration.go.ke",
    publicationDate: new Date("2026-03-01"),
    effectiveDate: new Date("2026-03-01"),
    deadlineDate: null,
    affectedGroups: "Citizens, Parents, ID Applicants",
    whatChanged: "Lifetime single identifier (UPI) replaces multiple separate ID numbers.",
    previousPosition: "Separate ID numbers, birth certificate serial numbers, and tax numbers.",
    whatToDoNext: "Apply for Maisha Card at any Huduma Centre or online portal.",
    verificationStatus: "verified" as const,
    reviewedBy: 1,
    reviewedAt: new Date("2026-03-02"),
    supersededById: null,
    isPublished: true,
    publishedAt: new Date("2026-03-01"),
    createdAt: new Date("2026-03-01"),
    updatedAt: new Date("2026-03-01"),
    isRead: false,
    isSaved: false,
    sourceName: "Immigration",
    county: "Nationwide",
  },
  {
    id: 4,
    sourceId: 4,
    title: "KRA Tax Amnesty Programme Open (Gazette Notice No. 1290)",
    slug: "kra-tax-amnesty-programme-2026",
    category: "levy" as const,
    headline: "Full waiver of penalties and interest for taxpayers clearing principal tax arrears.",
    plainLanguageSummary: "Taxpayers with accrued penalties prior to Dec 2024 can apply for 100% penalty waiver by settling outstanding principal debts.",
    bodyHtml: "<p>Kenya Revenue Authority publishes execution guidelines for the 2026 Tax Amnesty extension authorized under Finance Act regulations.</p>",
    originalUrl: "https://kra.go.ke",
    publicationDate: new Date("2026-01-15"),
    effectiveDate: new Date("2026-01-15"),
    deadlineDate: new Date("2026-06-30"),
    affectedGroups: "Taxpayers, SME Owners, Corporations",
    whatChanged: "Automatic penalty relief upon principal tax settlement on iTax.",
    previousPosition: "Standard penalty assessment and manual relief application.",
    whatToDoNext: "Log into iTax portal under Amnesty Menu and submit settlement request.",
    verificationStatus: "verified" as const,
    reviewedBy: 1,
    reviewedAt: new Date("2026-01-16"),
    supersededById: null,
    isPublished: true,
    publishedAt: new Date("2026-01-15"),
    createdAt: new Date("2026-01-15"),
    updatedAt: new Date("2026-01-15"),
    isRead: false,
    isSaved: false,
    sourceName: "KRA",
    county: "Nationwide",
  },
  {
    id: 5,
    sourceId: 5,
    title: "Social Health Authority (SHA) Mandatory Employer Registration Notice",
    slug: "sha-mandatory-employer-registration",
    category: "health" as const,
    headline: "Transition from NHIF to SHA: Mandatory registration of all employees under Social Health Insurance Fund.",
    plainLanguageSummary: "All formal and informal employers must transition worker payroll contributions to the new SHA portal.",
    bodyHtml: "<p>The Ministry of Health issues official notification mandating all employers to complete registration on the SHA digital portal.</p>",
    originalUrl: "https://sha.go.ke",
    publicationDate: new Date("2025-10-01"),
    effectiveDate: new Date("2025-10-01"),
    deadlineDate: null,
    affectedGroups: "Employers, Employees, Self-employed",
    whatChanged: "SHIF contribution rate set at 2.75% replacing statutory NHIF flat rate brackets.",
    previousPosition: "Graduated NHIF monthly contribution schedule.",
    whatToDoNext: "Register firm profile on sha.go.ke and upload monthly employee schedule.",
    verificationStatus: "verified" as const,
    reviewedBy: 1,
    reviewedAt: new Date("2025-10-02"),
    supersededById: null,
    isPublished: true,
    publishedAt: new Date("2025-10-01"),
    createdAt: new Date("2025-10-01"),
    updatedAt: new Date("2025-10-01"),
    isRead: false,
    isSaved: false,
    sourceName: "MoH",
    county: "Nationwide",
  },
  {
    id: 6,
    sourceId: 6,
    title: "Kenya Gazette Vol. CXXVIII: Issue of Replacement Land Title Deed (LR 209/18422)",
    slug: "land-title-deed-replacement-nairobi",
    category: "land" as const,
    headline: "Public notice of lost certificate of title and intention to issue provisional title after 60 days.",
    plainLanguageSummary: "Notice is given that the original land title for LR No. 209/18422 Nairobi is declared lost. Objections must be lodged within 60 days.",
    bodyHtml: "<p>The Land Registrar, Nairobi Registry, publishes notice under Section 33 of Land Registration Act regarding loss of Title Deed LR No. 209/18422.</p>",
    originalUrl: "https://lands.go.ke",
    publicationDate: new Date("2026-02-14"),
    effectiveDate: new Date("2026-02-14"),
    deadlineDate: new Date("2026-04-14"),
    affectedGroups: "Property Owners, Conveyancers, Lenders",
    whatChanged: "Provisional title issued if no valid objection lodged within statutory notice window.",
    previousPosition: "Original title deed registered in 2012.",
    whatToDoNext: "File written notice of objection with Registrar of Titles if interest exists.",
    verificationStatus: "verified" as const,
    reviewedBy: 1,
    reviewedAt: new Date("2026-02-15"),
    supersededById: null,
    isPublished: true,
    publishedAt: new Date("2026-02-14"),
    createdAt: new Date("2026-02-14"),
    updatedAt: new Date("2026-02-14"),
    isRead: false,
    isSaved: false,
    sourceName: "Lands",
    county: "Nairobi",
  },
  {
    id: 7,
    sourceId: 3,
    title: "Passport Applications & Biometric Scheduling Gazette Notice 2026",
    slug: "passport-applications-ecitizen-schedule",
    category: "immigration" as const,
    headline: "Directorate of Immigration opens decentralized regional biometric capture stations in Eldoret and Embu.",
    plainLanguageSummary: "Passport processing is streamlined with online eCitizen booking and new regional collection centers to eliminate backlogs.",
    bodyHtml: "<p>The Directorate of Immigration Services announces opening of sub-county biometric appointment slots and ePassport tracking.</p>",
    originalUrl: "https://immigration.go.ke",
    publicationDate: new Date("2025-08-01"),
    effectiveDate: new Date("2025-08-01"),
    deadlineDate: null,
    affectedGroups: "Travelers, Passport Applicants, Students",
    whatChanged: "Strict appointment booking enforced; walk-ins restricted to medical emergencies.",
    previousPosition: "Manual queueing at Nyayo House, Nairobi.",
    whatToDoNext: "Complete application on eCitizen, pay fees, and select nearest biometric location.",
    verificationStatus: "verified" as const,
    reviewedBy: 1,
    reviewedAt: new Date("2025-08-02"),
    supersededById: null,
    isPublished: true,
    publishedAt: new Date("2025-08-01"),
    createdAt: new Date("2025-08-01"),
    updatedAt: new Date("2025-08-01"),
    isRead: false,
    isSaved: false,
    sourceName: "Immigration",
    county: "Nationwide",
  },
  {
    id: 8,
    sourceId: 7,
    title: "CBK Foreign Exchange Bureau Licensing Regulations (Gazette Notice No. 2045)",
    slug: "cbk-foreign-exchange-bureau-licensing-2026",
    category: "regulation" as const,
    headline: "New capital adequacy requirements and digital AML compliance standards for licensed FX bureaus in Kenya.",
    plainLanguageSummary: "The Central Bank of Kenya introduces strict digital anti-money laundering controls and capital rules for foreign exchange operators.",
    bodyHtml: "<p>Central Bank of Kenya publishes statutory guidelines for capital thresholds and real-time transaction reporting.</p>",
    originalUrl: "https://centralbank.go.ke",
    publicationDate: new Date("2026-02-20"),
    effectiveDate: new Date("2026-02-20"),
    deadlineDate: new Date("2026-06-30"),
    affectedGroups: "FX Bureaus, Commercial Banks, Money Remitters",
    whatChanged: "Minimum core capital raised to KES 50 Million; mandatory API reporting.",
    previousPosition: "Previous KES 20 Million capital requirement.",
    whatToDoNext: "Submit compliance audit to Banking Supervision Department by June 2026.",
    verificationStatus: "verified" as const,
    reviewedBy: 1,
    reviewedAt: new Date("2026-02-21"),
    supersededById: null,
    isPublished: true,
    publishedAt: new Date("2026-02-20"),
    createdAt: new Date("2026-02-20"),
    updatedAt: new Date("2026-02-20"),
    isRead: false,
    isSaved: false,
    sourceName: "CBK",
    county: "Nationwide",
  },
  {
    id: 9,
    sourceId: 8,
    title: "Nairobi City County Unified Business Permit (UBP) Rates & Digital Clearance 2026",
    slug: "nairobi-county-unified-business-permit-2026",
    category: "county" as const,
    headline: "Integration of single business permits, fire safety, and health certificates on NairobiPay portal.",
    plainLanguageSummary: "Nairobi business owners can now renew all commercial licenses under one unified permit fee structure.",
    bodyHtml: "<p>Nairobi City County Government notifies business operators of streamlined single business permit portal.</p>",
    originalUrl: "https://nairobi.go.ke",
    publicationDate: new Date("2026-01-05"),
    effectiveDate: new Date("2026-01-05"),
    deadlineDate: new Date("2026-03-31"),
    affectedGroups: "Traders, Retailers, Commercial Premises",
    whatChanged: "Consolidated digital payment invoice generated via NairobiPay.",
    previousPosition: "Separate physical applications for fire, health, and trade licenses.",
    whatToDoNext: "Download QR-coded electronic permit upon online payment completion.",
    verificationStatus: "verified" as const,
    reviewedBy: 1,
    reviewedAt: new Date("2026-01-06"),
    supersededById: null,
    isPublished: true,
    publishedAt: new Date("2026-01-05"),
    createdAt: new Date("2026-01-05"),
    updatedAt: new Date("2026-01-05"),
    isRead: false,
    isSaved: false,
    sourceName: "NCCG",
    county: "Nairobi",
  },
  {
    id: 10,
    sourceId: 9,
    title: "CAK SIM Card Registration Verification (Gazette Notice No. 3110)",
    slug: "cak-sim-card-registration-verification",
    category: "gazette" as const,
    headline: "Mandatory biometric verification for corporate SIM cards and foreign subscriber lines in Kenya.",
    plainLanguageSummary: "Telecommunications operators must complete identity audit for multi-SIM corporate lines to enhance cyber security.",
    bodyHtml: "<p>Communications Authority of Kenya issues Gazette Notice No. 3110 mandating re-verification of corporate lines.</p>",
    originalUrl: "https://ca.go.ke",
    publicationDate: new Date("2025-11-12"),
    effectiveDate: new Date("2025-11-12"),
    deadlineDate: new Date("2026-05-31"),
    affectedGroups: "Corporate Subscribers, Mobile Operators, Foreign Travelers",
    whatChanged: "Unverified bulk corporate SIM cards face automatic deactivation.",
    previousPosition: "Standard corporate registration without biometric linkage.",
    whatToDoNext: "Verify mobile numbers on subscriber portal or authorized dealer center.",
    verificationStatus: "verified" as const,
    reviewedBy: 1,
    reviewedAt: new Date("2025-11-13"),
    supersededById: null,
    isPublished: true,
    publishedAt: new Date("2025-11-12"),
    createdAt: new Date("2025-11-12"),
    updatedAt: new Date("2025-11-12"),
    isRead: false,
    isSaved: false,
    sourceName: "CAK",
    county: "Nationwide",
  },
  {
    id: 11,
    sourceId: 10,
    title: "NEMA Environmental Impact Assessment (EIA) Regulations for High-Rise Developments",
    slug: "nema-environmental-impact-assessment-highrise",
    category: "regulation" as const,
    headline: "Enhanced public participation requirements and mandatory eco-audits for commercial buildings in urban hubs.",
    plainLanguageSummary: "Developers constructing high-rise residential or commercial buildings must lodge 30-day public notices before groundbreaking.",
    bodyHtml: "<p>NEMA updates EIA guidelines to ensure environmental sustainability in rapidly expanding urban centers.</p>",
    originalUrl: "https://nema.go.ke",
    publicationDate: new Date("2026-02-01"),
    effectiveDate: new Date("2026-02-01"),
    deadlineDate: null,
    affectedGroups: "Property Developers, Contractors, Urban Planners",
    whatChanged: "Compulsory 30-day gazette advertisement window for neighborhood comments.",
    previousPosition: "14-day public notice requirement.",
    whatToDoNext: "File EIA study report with NEMA county director before project commencement.",
    verificationStatus: "verified" as const,
    reviewedBy: 1,
    reviewedAt: new Date("2026-02-02"),
    supersededById: null,
    isPublished: true,
    publishedAt: new Date("2026-02-01"),
    createdAt: new Date("2026-02-01"),
    updatedAt: new Date("2026-02-01"),
    isRead: false,
    isSaved: false,
    sourceName: "NEMA",
    county: "Nairobi & Urban Counties",
  },
  {
    id: 12,
    sourceId: 11,
    title: "Ministry of Energy Solar Power Net Metering Policy Notice 2026",
    slug: "ministry-of-energy-solar-net-metering-2026",
    category: "policy" as const,
    headline: "Grid connection standards allowing private solar generators to credit excess power to KPLC bills.",
    plainLanguageSummary: "Commercial solar PV installations up to 1MW can connect to national grid and offset monthly electricity consumption charges.",
    bodyHtml: "<p>State Department of Energy outlines statutory framework for distributed solar generation net metering in Kenya.</p>",
    originalUrl: "https://energy.go.ke",
    publicationDate: new Date("2026-03-10"),
    effectiveDate: new Date("2026-03-10"),
    deadlineDate: null,
    affectedGroups: "Commercial Solar Owners, Manufacturers, IPPs",
    whatChanged: "Net metering tariffs set at 80% of retail power purchase tariff.",
    previousPosition: "No grid feed-in mechanism for private rooftop solar.",
    whatToDoNext: "Apply for grid connection approval through EPRA solar portal.",
    verificationStatus: "verified" as const,
    reviewedBy: 1,
    reviewedAt: new Date("2026-03-11"),
    supersededById: null,
    isPublished: true,
    publishedAt: new Date("2026-03-10"),
    createdAt: new Date("2026-03-10"),
    updatedAt: new Date("2026-03-10"),
    isRead: false,
    isSaved: false,
    sourceName: "Energy",
    county: "Nationwide",
  },
  {
    id: 13,
    sourceId: 12,
    title: "Public Procurement (PPRA) 30% AGPO Preference Allocation Notice",
    slug: "ppra-30-percent-agpo-preference-allocation",
    category: "tender" as const,
    headline: "Mandatory 30% procurement reservation enforcement for Youth, Women, and PWD enterprises.",
    plainLanguageSummary: "All state corporations and ministries must publish quarterly compliance reports showing 30% contract allocation to AGPO registered firms.",
    bodyHtml: "<p>PPRA gazettes strict compliance monitoring guidelines for Access to Government Procurement Opportunities (AGPO).</p>",
    originalUrl: "https://ppra.go.ke",
    publicationDate: new Date("2026-02-25"),
    effectiveDate: new Date("2026-02-25"),
    deadlineDate: null,
    affectedGroups: "Youth Entrepreneurs, Women-Owned Businesses, PWD Suppliers",
    whatChanged: "Strict audit penalty for procuring entities failing to meet 30% target.",
    previousPosition: "Self-reported non-enforced targets.",
    whatToDoNext: "Register enterprise profile on AGPO portal to access reserved government tenders.",
    verificationStatus: "verified" as const,
    reviewedBy: 1,
    reviewedAt: new Date("2026-02-26"),
    supersededById: null,
    isPublished: true,
    publishedAt: new Date("2026-02-25"),
    createdAt: new Date("2026-02-25"),
    updatedAt: new Date("2026-02-25"),
    isRead: false,
    isSaved: false,
    sourceName: "PPRA",
    county: "Nationwide",
  },
  {
    id: 14,
    sourceId: 13,
    title: "Mombasa County Land Rates Draft Valuation Roll Notice (Gazette Notice No. 892)",
    slug: "mombasa-county-land-rates-draft-valuation-roll",
    category: "county" as const,
    headline: "Inspection of updated ratable property valuation roll open at Treasury Square, Mombasa.",
    plainLanguageSummary: "Property owners in Mombasa County are notified to inspect the new draft valuation roll and submit objections within 28 days.",
    bodyHtml: "<p>County Government of Mombasa publishes draft valuation roll under Section 9 of Valuation for Rating Act.</p>",
    originalUrl: "https://mombasa.go.ke",
    publicationDate: new Date("2026-01-20"),
    effectiveDate: new Date("2026-01-20"),
    deadlineDate: new Date("2026-02-17"),
    affectedGroups: "Property Owners, Rate Payers, Real Estate Investors",
    whatChanged: "Updated site value rating calculations for commercial plots in CBD and Nyali.",
    previousPosition: "1991 historical land valuation roll.",
    whatToDoNext: "Inspect valuation roll at Mombasa County Treasury or online portal.",
    verificationStatus: "verified" as const,
    reviewedBy: 1,
    reviewedAt: new Date("2026-01-21"),
    supersededById: null,
    isPublished: true,
    publishedAt: new Date("2026-01-20"),
    createdAt: new Date("2026-01-20"),
    updatedAt: new Date("2026-01-20"),
    isRead: false,
    isSaved: false,
    sourceName: "Mombasa",
    county: "Mombasa",
  },
  {
    id: 15,
    sourceId: 2,
    title: "High Court Probate and Succession Petitions List (Gazette Notice No. 4501)",
    slug: "high-court-probate-succession-petitions-4501",
    category: "court_order" as const,
    headline: "Publication of grant of letters of administration for deceased estates under Law of Succession Act.",
    plainLanguageSummary: "Official gazette publication of pending succession petitions; interested beneficiaries must file caveats before court confirmation.",
    bodyHtml: "<p>The High Court of Kenya publishes statutory list of probate and administration petitions filed across registries.</p>",
    originalUrl: "https://judiciary.go.ke",
    publicationDate: new Date("2026-03-05"),
    effectiveDate: new Date("2026-03-05"),
    deadlineDate: new Date("2026-04-05"),
    affectedGroups: "Heirs, Beneficiaries, Legal Representatives",
    whatChanged: "30-day statutory notice period before final confirmation of grant.",
    previousPosition: "Manual physical notice boards at court registries.",
    whatToDoNext: "Check deceased family name listing and submit objection at relevant High Court Registry.",
    verificationStatus: "verified" as const,
    reviewedBy: 1,
    reviewedAt: new Date("2026-03-06"),
    supersededById: null,
    isPublished: true,
    publishedAt: new Date("2026-03-05"),
    createdAt: new Date("2026-03-05"),
    updatedAt: new Date("2026-03-05"),
    isRead: false,
    isSaved: false,
    sourceName: "Judiciary",
    county: "All Counties",
  }
];

type NoticeBoardCategory = "notices" | "gazette" | "ministries" | "counties" | "agencies" | "state_corps";
type NoticeBoardStatus = "active" | "inactive" | "upcoming" | "archived";

function classifyNoticeBoardCategory(notice: any): NoticeBoardCategory {
  const source = `${notice.sourceName || ""} ${notice.authorityType || ""}`.toLowerCase();
  const category = String(notice.category || "").toLowerCase();
  if (source.includes("ministry") || source.includes("department")) return "ministries";
  if (source.includes("county") || String(notice.county || "").toLowerCase().includes("county")) return "counties";
  if (source.includes("state corporation") || source.includes("state corp") || source.includes("parastatal")) return "state_corps";
  if (source.includes("authority") || source.includes("agency") || source.includes("judiciary") || source.includes("kra")) return "agencies";
  if (category.includes("gazette") || category.includes("policy") || category.includes("court")) return "gazette";
  return "notices";
}

function getNoticeBoardStatus(notice: any): NoticeBoardStatus {
  if (notice.archivedAt) return "archived";
  const now = Date.now();
  const publishedAt = new Date(notice.publishedAt || notice.publicationDate || notice.createdAt || now).getTime();
  const deadlineAt = notice.deadlineDate ? new Date(notice.deadlineDate).getTime() : null;
  if (publishedAt > now) return "upcoming";
  if (notice.isPublished === false || notice.supersededById || (deadlineAt !== null && deadlineAt < now)) return "inactive";
  return "active";
}

function withNoticeBoardMeta(notice: any) {
  return { ...notice, boardCategory: classifyNoticeBoardCategory(notice), boardStatus: getNoticeBoardStatus(notice) };
}

// Archival grace period, not deletion: a government notice past its
// deadline stays fully visible/accessible (boardStatus "inactive") for
// DEFAULT_GRACE_DAYS before the sweep below moves it out of the default
// board query -- longer (BUSINESS_IMPACT_GRACE_DAYS) when it affects
// businesses specifically (levy/regulation/tender categories, or affected
// groups mentioning traders/employers/SMEs), since those are exactly the
// notices a business may still need to act on or reference weeks later.
// Still never hard-deleted either way -- archived rows remain fetchable
// with listNotices({ includeArchived: true }).
const DEFAULT_GRACE_DAYS = 14;
const BUSINESS_IMPACT_GRACE_DAYS = 30;
const NO_DEADLINE_ARCHIVE_DAYS = 180;
const BUSINESS_IMPACT_CATEGORIES = sql`('levy', 'regulation', 'tender', 'county')`;
const BUSINESS_IMPACT_KEYWORDS = ["%business%", "%trader%", "%sme%", "%employer%", "%enterprise%", "%commerc%"];

async function sweepNoticeArchiving(db: any) {
  try {
    const businessImpactFilter = sql`(${notices.category} IN ${BUSINESS_IMPACT_CATEGORIES} OR ${notices.affectedGroups} ILIKE ANY(ARRAY[${sql.join(BUSINESS_IMPACT_KEYWORDS.map((k) => sql`${k}`), sql`, `)}]))`;

    await db.execute(sql`
      UPDATE notices SET "archivedAt" = now()
      WHERE "archivedAt" IS NULL AND "isPublished" = true AND "deadlineDate" IS NOT NULL
        AND "deadlineDate" < now() - ${`${DEFAULT_GRACE_DAYS} days`}::interval
        AND NOT ${businessImpactFilter}
    `);
    await db.execute(sql`
      UPDATE notices SET "archivedAt" = now()
      WHERE "archivedAt" IS NULL AND "isPublished" = true AND "deadlineDate" IS NOT NULL
        AND "deadlineDate" < now() - ${`${BUSINESS_IMPACT_GRACE_DAYS} days`}::interval
        AND ${businessImpactFilter}
    `);
    await db.execute(sql`
      UPDATE notices SET "archivedAt" = now()
      WHERE "archivedAt" IS NULL AND "isPublished" = true AND "deadlineDate" IS NULL
        AND "publishedAt" < now() - ${`${NO_DEADLINE_ARCHIVE_DAYS} days`}::interval
    `);
  } catch (err) {
    console.warn("[sweepNoticeArchiving] failed:", (err as Error).message);
  }
}

export const noticesRouter = router({
  getHomeNotices: publicProcedure
    .input(z.object({ includeHistory: z.boolean().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const includeHistory = input?.includeHistory === true;
      try {
        const db = await getDb();
        const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
        const conditions = includeHistory
          ? [eq(notices.isPublished, true), isNull(notices.archivedAt)]
          : [eq(notices.isPublished, true), gte(notices.publishedAt, twelveHoursAgo), isNull(notices.archivedAt)];

        if (db) {
          await sweepNoticeArchiving(db);
          // Was a plain select from `notices` alone -- classifyNoticeBoardCategory
          // (in withNoticeBoardMeta below) reads notice.sourceName/authorityType
          // to route into ministries/counties/agencies/state_corps, but those
          // never existed on this un-joined row shape, so every real notice
          // silently fell into "gazette" (by category text) or the generic
          // "notices" bucket regardless of which real ministry/county/agency
          // actually issued it. Joined the same way listNotices already does,
          // using the source's full `name` (not `shortName`) since the
          // classifier's keyword matching ("ministry", "county", "authority"...)
          // only appears in the full legal name, not abbreviations like "MoH".
          const results = await db
            .select({
              id: notices.id,
              sourceId: notices.sourceId,
              title: notices.title,
              slug: notices.slug,
              category: notices.category,
              headline: notices.headline,
              plainLanguageSummary: notices.plainLanguageSummary,
              bodyHtml: notices.bodyHtml,
              originalUrl: notices.originalUrl,
              publicationDate: notices.publicationDate,
              effectiveDate: notices.effectiveDate,
              deadlineDate: notices.deadlineDate,
              affectedGroups: notices.affectedGroups,
              whatChanged: notices.whatChanged,
              previousPosition: notices.previousPosition,
              whatToDoNext: notices.whatToDoNext,
              verificationStatus: notices.verificationStatus,
              supersededById: notices.supersededById,
              isPublished: notices.isPublished,
              publishedAt: notices.publishedAt,
              archivedAt: notices.archivedAt,
              createdAt: notices.createdAt,
              updatedAt: notices.updatedAt,
              sourceName: noticeSources.name,
              authorityType: noticeSources.authorityType,
            })
            .from(notices)
            .leftJoin(noticeSources, eq(notices.sourceId, noticeSources.id))
            .where(and(...conditions))
            .orderBy(desc(notices.publishedAt))
            .limit(includeHistory ? 100 : 3);

          if (results.length > 0) {
            const readSet = new Set<number>();
            const savedSet = new Set<number>();
            if (ctx.user) {
              const readIds = await db.select({ noticeId: noticeReads.noticeId }).from(noticeReads).where(eq(noticeReads.userId, ctx.user.id));
              const savedIds = await db.select({ noticeId: noticeSaves.noticeId }).from(noticeSaves).where(eq(noticeSaves.userId, ctx.user.id));
              readIds.forEach((row: any) => readSet.add(row.noticeId));
              savedIds.forEach((row: any) => savedSet.add(row.noticeId));
            }
            return results.map((notice: any) => withNoticeBoardMeta({
              ...notice,
              isRead: ctx.user ? readSet.has(notice.id) : false,
              isSaved: ctx.user ? savedSet.has(notice.id) : false,
            }));
          }
        }
      } catch (err) {
        console.warn("[notices.getHomeNotices] DB error, using fallback:", (err as Error).message);
      }

      const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
      const dynamicFallbacks = FALLBACK_NOTICES.map((notice: any, idx: number) => {
        const fallbackDate = includeHistory
          ? (notice.publishedAt || notice.createdAt || new Date(Date.now() - (idx + 1) * 2 * 60 * 60 * 1000))
          : new Date(Date.now() - (idx + 1) * 2 * 60 * 60 * 1000);
        return { ...notice, publishedAt: fallbackDate, createdAt: notice.createdAt || fallbackDate, isRead: false, isSaved: false };
      });
      const visible = includeHistory
        ? dynamicFallbacks
        : dynamicFallbacks.filter((notice: any) => new Date(notice.publishedAt) >= twelveHoursAgo);
      return visible.map(withNoticeBoardMeta);
    }),

  getUnreadCount: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.user) return 0;

    try {
      const db = await getDb();
      if (db) {
        const [totalPublished] = await db
          .select({ value: count() })
          .from(notices)
          .where(eq(notices.isPublished, true));

        const publishedCount = totalPublished?.value || 0;

        const [totalRead] = await db
          .select({ value: count() })
          .from(noticeReads)
          .where(eq(noticeReads.userId, ctx.user.id));

        return Math.max(0, publishedCount - (totalRead?.value || 0));
      }
    } catch (err) {
      console.warn("[notices.getUnreadCount] DB error, returning fallback:", (err as Error).message);
    }
    return 0;
  }),

  listNotices: publicProcedure
    .input(z.object({
      sourceId: z.number().optional(),
      category: z.string().optional(),
      search: z.string().optional(),
      page: z.number().default(1),
      limit: z.number().default(20),
      // Never-delete archival: default view excludes archived (expired-plus-
      // grace-period) notices so the active queue stays readable, but they
      // remain fully fetchable here -- nothing is ever hard-deleted.
      includeArchived: z.boolean().default(false),
    }))
    .query(async ({ ctx, input }) => {
      try {
        const db = await getDb();
        if (db) {
          await sweepNoticeArchiving(db);
          const offset = (input.page - 1) * input.limit;
          const conditions = [eq(notices.isPublished, true)];
          if (!input.includeArchived) conditions.push(isNull(notices.archivedAt));

          if (input.sourceId) {
            conditions.push(eq(notices.sourceId, input.sourceId));
          }
          if (input.category && input.category !== "all") {
            const cat = input.category.toLowerCase();
            if (cat === "levy" || cat === "tax") {
              conditions.push(sql`(${notices.category} = 'levy' OR ${notices.category} = 'tax')`);
            } else if (cat === "regulation" || cat === "business") {
              conditions.push(sql`(${notices.category} = 'regulation' OR ${notices.category} = 'business')`);
            } else if (cat === "gazette" || cat === "policy") {
              conditions.push(sql`(${notices.category} = 'gazette' OR ${notices.category} = 'policy')`);
            } else if (cat === "court_order" || cat === "court") {
              conditions.push(sql`(${notices.category} = 'court_order' OR ${notices.category} = 'court')`);
            } else {
              conditions.push(eq(notices.category, input.category as any));
            }
          }
          if (input.search && input.search.trim()) {
            const searchTerm = `%${input.search.trim().toLowerCase()}%`;
            conditions.push(
              sql`(LOWER(${notices.title}) LIKE ${searchTerm} OR LOWER(${notices.headline}) LIKE ${searchTerm} OR LOWER(${notices.plainLanguageSummary}) LIKE ${searchTerm} OR LOWER(${notices.whatChanged}) LIKE ${searchTerm})`
            );
          }

          const [total] = await db
            .select({ value: count() })
            .from(notices)
            .where(and(...conditions));

          const results = await db
            .select({
              id: notices.id,
              sourceId: notices.sourceId,
              title: notices.title,
              slug: notices.slug,
              category: notices.category,
              headline: notices.headline,
              plainLanguageSummary: notices.plainLanguageSummary,
              bodyHtml: notices.bodyHtml,
              originalUrl: notices.originalUrl,
              publicationDate: notices.publicationDate,
              effectiveDate: notices.effectiveDate,
              deadlineDate: notices.deadlineDate,
              affectedGroups: notices.affectedGroups,
              whatChanged: notices.whatChanged,
              previousPosition: notices.previousPosition,
              whatToDoNext: notices.whatToDoNext,
              verificationStatus: notices.verificationStatus,
              supersededById: notices.supersededById,
              isPublished: notices.isPublished,
              publishedAt: notices.publishedAt,
              archivedAt: notices.archivedAt,
              createdAt: notices.createdAt,
              updatedAt: notices.updatedAt,
              sourceName: noticeSources.shortName,
            })
            .from(notices)
            .leftJoin(noticeSources, eq(notices.sourceId, noticeSources.id))
            .where(and(...conditions))
            .orderBy(desc(notices.publishedAt))
            .limit(input.limit)
            .offset(offset);

          let readSet = new Set<number>();
          let savedSet = new Set<number>();

          if (ctx.user) {
            const readIds = await db
              .select({ noticeId: noticeReads.noticeId })
              .from(noticeReads)
              .where(eq(noticeReads.userId, ctx.user.id));

            const savedIds = await db
              .select({ noticeId: noticeSaves.noticeId })
              .from(noticeSaves)
              .where(eq(noticeSaves.userId, ctx.user.id));

            readSet = new Set(readIds.map((r: any) => r.noticeId));
            savedSet = new Set(savedIds.map((s: any) => s.noticeId));
          }

          return {
            items: results.map((n: any) => withNoticeBoardMeta({
              ...n,
              isRead: readSet.has(n.id),
              isSaved: savedSet.has(n.id)
            })),
            total: total?.value || 0
          };
        }
      } catch (err) {
        console.warn("[notices.listNotices] DB error, using fallback:", (err as Error).message);
      }

      // Filter FALLBACK_NOTICES when DB is unavailable or returns error
      let items = FALLBACK_NOTICES;
      if (input.sourceId) {
        items = items.filter((n: any) => n.sourceId === input.sourceId);
      }
      if (input.category && input.category !== "all") {
        const cat = input.category.toLowerCase();
        items = items.filter((n: any) => {
          const nCat = (n.category || "").toLowerCase();
          if (cat === "levy" || cat === "tax") return nCat === "levy" || nCat === "tax";
          if (cat === "regulation" || cat === "business") return nCat === "regulation" || nCat === "business";
          if (cat === "gazette" || cat === "policy") return nCat === "gazette" || nCat === "policy";
          if (cat === "court_order" || cat === "court") return nCat === "court_order" || nCat === "court";
          return nCat === cat;
        });
      }
      if (input.search && input.search.trim()) {
        const q = input.search.trim().toLowerCase();
        items = items.filter((n: any) =>
          n.title.toLowerCase().includes(q) ||
          n.headline.toLowerCase().includes(q) ||
          (n.plainLanguageSummary && n.plainLanguageSummary.toLowerCase().includes(q)) ||
          (n.whatChanged && n.whatChanged.toLowerCase().includes(q))
        );
      }

      const offset = (input.page - 1) * input.limit;
      const paginatedItems = items.slice(offset, offset + input.limit);

      return { items: paginatedItems, total: items.length };
    }),

  getNotice: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      try {
        const db = await getDb();
        if (db) {
          const [notice] = await db
            .select()
            .from(notices)
            .where(eq(notices.slug, input.slug))
            .limit(1);

          if (notice) {
            if (ctx.user) {
              const [existing] = await db
                .select({ id: noticeReads.id })
                .from(noticeReads)
                .where(and(eq(noticeReads.noticeId, notice.id), eq(noticeReads.userId, ctx.user.id)))
                .limit(1);
              if (existing) {
                await db.update(noticeReads).set({ readAt: new Date() }).where(eq(noticeReads.id, existing.id));
              } else {
                await db.insert(noticeReads).values({ noticeId: notice.id, userId: ctx.user.id, readAt: new Date() });
              }
            }
            return notice;
          }
        }
      } catch (err) {
        console.warn("[notices.getNotice] DB error, using fallback:", (err as Error).message);
      }
      const item = FALLBACK_NOTICES.find((n) => n.slug === input.slug);
      if (item) return item;
      throw new TRPCError({ code: "NOT_FOUND", message: "Notice not found" });
    }),

  markRead: publicProcedure
    .input(z.object({ noticeId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) return { success: true };
      try {
        const db = await getDb();
        if (!db) return { success: false };

        const [existingRead] = await db
          .select({ id: noticeReads.id })
          .from(noticeReads)
          .where(and(eq(noticeReads.noticeId, input.noticeId), eq(noticeReads.userId, ctx.user.id)))
          .limit(1);
        if (existingRead) {
          await db.update(noticeReads).set({ readAt: new Date() }).where(eq(noticeReads.id, existingRead.id));
        } else {
          await db.insert(noticeReads).values({ noticeId: input.noticeId, userId: ctx.user.id, readAt: new Date() });
        }

        return { success: true };
      } catch (err) {
        console.warn("[notices.markRead] DB error:", (err as Error).message);
        return { success: false };
      }
    }),

  toggleSave: protectedProcedure
    .input(z.object({ noticeId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      try {
        const db = await getDb();
        if (!db) return { success: false };

        const [existing] = await db
          .select()
          .from(noticeSaves)
          .where(and(eq(noticeSaves.noticeId, input.noticeId), eq(noticeSaves.userId, ctx.user.id)))
          .limit(1);

        if (existing) {
          await db.delete(noticeSaves).where(eq(noticeSaves.id, existing.id));
          return { saved: false };
        } else {
          await db.insert(noticeSaves).values({
            noticeId: input.noticeId,
            userId: ctx.user.id,
            savedAt: new Date()
          });
          return { saved: true };
        }
      } catch (err) {
        console.warn("[notices.toggleSave] DB error:", (err as Error).message);
        return { success: false };
      }
    }),

  getSourceList: publicProcedure.query(async () => {
    try {
      const db = await getDb();
      if (db) {
        const res = await db.select().from(noticeSources).where(eq(noticeSources.isVerified, true));
        if (res && res.length > 0) return res;
      }
    } catch (err) {
      console.warn("[notices.getSourceList] DB error:", (err as Error).message);
    }
    return FALLBACK_SOURCES;
  }),

  adminCreateNotice: adminProcedure
    .input(z.object({
      sourceId: z.number(),
      title: z.string(),
      slug: z.string(),
      category: z.string(),
      headline: z.string(),
      plainLanguageSummary: z.string().optional(),
      bodyHtml: z.string().optional(),
      originalUrl: z.string().optional(),
      publicationDate: z.string().optional(),
      effectiveDate: z.string().optional(),
      deadlineDate: z.string().optional(),
      affectedGroups: z.string().optional(),
      whatChanged: z.string().optional(),
      previousPosition: z.string().optional(),
      whatToDoNext: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      await db.insert(notices).values({
        ...input,
        publicationDate: input.publicationDate ?? null,
        effectiveDate: input.effectiveDate ?? null,
        deadlineDate: input.deadlineDate ?? null,
        category: input.category as any,
        isPublished: false,
        verificationStatus: "unverified"
      });

      return { success: true };
    }),

  adminUpdateNotice: adminProcedure
    .input(z.object({
      id: z.number(),
      data: z.any()
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const [existing] = await db.select().from(notices).where(eq(notices.id, input.id)).limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });

      const [lastVersion] = await db.select({ max: sql<number>`MAX(versionNumber)` }).from(noticeVersions).where(eq(noticeVersions.noticeId, input.id));
      await db.insert(noticeVersions).values({
        noticeId: input.id,
        versionNumber: (lastVersion?.max || 0) + 1,
        snapshotJson: existing,
        createdBy: ctx.user.id,
        changeDescription: "Admin update"
      });

      await db.update(notices).set(input.data).where(eq(notices.id, input.id));
      return { success: true };
    }),

  adminPublishNotice: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      const [notice] = await db.select().from(notices).where(eq(notices.id, input.id)).limit(1);
      if (!notice) throw new TRPCError({ code: "NOT_FOUND" });

      await db.update(notices).set({
        isPublished: true,
        publishedAt: new Date(),
        verificationStatus: "editor_reviewed"
      }).where(eq(notices.id, input.id));

      await db.insert(noticeReviewEvents).values({
        noticeId: input.id,
        reviewerId: ctx.user.id,
        action: "approved",
        notes: "Published by admin"
      });

      await dispatchRealtimeFeedEvent("notices", {
        id: notice.id,
        title: notice.title ?? notice.headline,
        createdAt: new Date(),
      });

      const subscriptions = await db.select().from(noticeSubscriptions);
      const matchingSubscribers = subscriptions.filter((subscription) =>
        (subscription.sourceId === null || subscription.sourceId === notice.sourceId)
        && (subscription.category === null || subscription.category === notice.category)
      );

      await Promise.all(matchingSubscribers.map((subscription) => publishCivicNotification({
        userId: subscription.userId,
        notificationType: "notice_published",
        title: "A subscribed notice was published",
        body: notice.title ?? notice.headline ?? "A new public notice is available.",
        actionUrl: `/notices/${notice.slug}`,
        entityType: "notice",
        entityId: String(notice.id),
      })));

      return { success: true };
    }),

  adminRetractNotice: adminProcedure
    .input(z.object({ id: z.number(), reason: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });

      await db.update(notices).set({
        verificationStatus: "retracted",
        isPublished: false
      }).where(eq(notices.id, input.id));

      await db.insert(noticeReviewEvents).values({
        noticeId: input.id,
        reviewerId: ctx.user.id,
        action: "retracted",
        notes: input.reason
      });

      return { success: true };
    }),

  adminListNotices: adminProcedure.query(async () => {
    try {
      const db = await getDb();
      if (!db) return [];
      return db.select().from(notices).orderBy(desc(notices.createdAt));
    } catch (err) {
      console.warn("[notices.adminListNotices] DB error:", (err as Error).message);
      return [];
    }
  }),

  // Manual override of the time-based sweep -- an admin can pull a notice
  // out of the active queue early (e.g. a business-impact notice turns out
  // to be irrelevant sooner than its grace period), or bring one back if it
  // was archived in error. Never a delete either direction.
  adminArchiveNotice: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });
      await db.update(notices).set({ archivedAt: new Date() }).where(eq(notices.id, input.id));
      return { success: true };
    }),

  adminUnarchiveNotice: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB unavailable" });
      await db.update(notices).set({ archivedAt: null }).where(eq(notices.id, input.id));
      return { success: true };
    }),
});
