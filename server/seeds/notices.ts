import { getDb } from "../db";
import { notices, noticeSources } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

export async function seedNotices(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) return;

  // 1. Seed sources if they don't exist
  const sources = [
    {
      name: "National Transport and Safety Authority",
      shortName: "NTSA",
      authorityType: "regulatory" as const,
      websiteUrl: "https://ntsa.go.ke",
      isVerified: true,
    },
    {
      name: "The Judiciary of Kenya",
      shortName: "Judiciary",
      authorityType: "judicial" as const,
      websiteUrl: "https://judiciary.go.ke",
      isVerified: true,
    },
    {
      name: "Ministry of Health",
      shortName: "MoH",
      authorityType: "government" as const,
      websiteUrl: "https://health.go.ke",
      isVerified: true,
    }
  ];

  // Additional public sources
  const additionalSources = [
    {
      name: "Kenya Revenue Authority",
      shortName: "KRA",
      authorityType: "regulatory" as const,
      websiteUrl: "https://kra.go.ke",
      isVerified: true,
    },
    {
      name: "Ministry of Lands & Physical Planning",
      shortName: "Lands",
      authorityType: "government" as const,
      websiteUrl: "https://lands.go.ke",
      isVerified: true,
    },
    {
      name: "Directorate of Immigration Services",
      shortName: "Immigration",
      authorityType: "government" as const,
      websiteUrl: "https://immigration.go.ke",
      isVerified: true,
    },
    {
      name: "Central Bank of Kenya",
      shortName: "CBK",
      authorityType: "regulatory" as const,
      websiteUrl: "https://centralbank.go.ke",
      isVerified: true,
    },
    {
      name: "Nairobi City County Government",
      shortName: "NCCG",
      authorityType: "county" as const,
      websiteUrl: "https://nairobi.go.ke",
      isVerified: true,
    },
    {
      name: "Communications Authority of Kenya",
      shortName: "CAK",
      authorityType: "regulatory" as const,
      websiteUrl: "https://ca.go.ke",
      isVerified: true,
    },
    {
      name: "National Environment Management Authority",
      shortName: "NEMA",
      authorityType: "regulatory" as const,
      websiteUrl: "https://nema.go.ke",
      isVerified: true,
    },
    {
      name: "Ministry of Energy & Petroleum",
      shortName: "Energy",
      authorityType: "government" as const,
      websiteUrl: "https://energy.go.ke",
      isVerified: true,
    },
    {
      name: "Public Procurement Regulatory Authority",
      shortName: "PPRA",
      authorityType: "regulatory" as const,
      websiteUrl: "https://ppra.go.ke",
      isVerified: true,
    },
    {
      name: "Mombasa County Government",
      shortName: "Mombasa",
      authorityType: "county" as const,
      websiteUrl: "https://mombasa.go.ke",
      isVerified: true,
    }
  ];

  for (const s of [...sources, ...additionalSources]) {
    const [existing] = await db.select().from(noticeSources).where(eq(noticeSources.name, s.name)).limit(1);
    if (!existing) {
      await db.insert(noticeSources).values(s);
    }
  }

  const ntsaSource = await db.select().from(noticeSources).where(eq(noticeSources.shortName, "NTSA")).limit(1);
  const judiciarySource = await db.select().from(noticeSources).where(eq(noticeSources.shortName, "Judiciary")).limit(1);
  const kraSource = await db.select().from(noticeSources).where(eq(noticeSources.shortName, "KRA")).limit(1);
  const landsSource = await db.select().from(noticeSources).where(eq(noticeSources.shortName, "Lands")).limit(1);
  const mohSource = await db.select().from(noticeSources).where(eq(noticeSources.shortName, "MoH")).limit(1);
  const immSource = await db.select().from(noticeSources).where(eq(noticeSources.shortName, "Immigration")).limit(1);
  const cbkSource = await db.select().from(noticeSources).where(eq(noticeSources.shortName, "CBK")).limit(1);
  const nccgSource = await db.select().from(noticeSources).where(eq(noticeSources.shortName, "NCCG")).limit(1);
  const cakSource = await db.select().from(noticeSources).where(eq(noticeSources.shortName, "CAK")).limit(1);
  const nemaSource = await db.select().from(noticeSources).where(eq(noticeSources.shortName, "NEMA")).limit(1);
  const energySource = await db.select().from(noticeSources).where(eq(noticeSources.shortName, "Energy")).limit(1);
  const ppraSource = await db.select().from(noticeSources).where(eq(noticeSources.shortName, "PPRA")).limit(1);
  const mombasaSource = await db.select().from(noticeSources).where(eq(noticeSources.shortName, "Mombasa")).limit(1);

  const defaultSourceId = ntsaSource[0]?.id || 1;

  const exampleNotices = [
    {
      sourceId: ntsaSource[0]?.id || defaultSourceId,
      title: "Digital Driving License Transition Guidelines",
      slug: "digital-driving-license-transition",
      category: "regulation" as const,
      headline: "NTSA releases updated timeline for smart DL migration across Kenya.",
      plainLanguageSummary: "All drivers in Kenya holding old physical licenses should transition to smart digital driving licenses via eCitizen.",
      isPublished: true,
      publishedAt: new Date("2026-01-15"),
      verificationStatus: "verified" as const,
      whatChanged: "License application and renewal is now fully digital via eCitizen.",
      whatToDoNext: "Log into your eCitizen account and request Smart DL renewal.",
    },
    {
      sourceId: judiciarySource[0]?.id || defaultSourceId,
      title: "Judiciary Small Claims Court Filing Fee Schedule 2026",
      slug: "judiciary-small-claims-court-fees-2026",
      category: "court_order" as const,
      headline: "Revised schedule of fees for commercial and civil filings up to KES 1,000,000.",
      plainLanguageSummary: "Filing fees for small claims cases have been standardized to improve access to quick justice.",
      isPublished: true,
      publishedAt: new Date("2026-01-10"),
      verificationStatus: "verified" as const,
      whatChanged: "Standardized lower filing fees for claims under KES 100,000.",
      whatToDoNext: "Review fee chart when filing a claim via e-filing.",
    },
    {
      sourceId: immSource[0]?.id || defaultSourceId,
      title: "Maisha Namba Digital ID System Citizen Rollout (Gazette Notice No. 104)",
      slug: "maisha-namba-digital-id-rollout",
      category: "identity" as const,
      headline: "Mandatory issuance of Unique Personal Identifier (UPI) for all citizen registrations.",
      plainLanguageSummary: "Citizens renewing National IDs or registering newborns will automatically receive a permanent Maisha Namba for civil service access.",
      isPublished: true,
      publishedAt: new Date("2026-03-01"),
      verificationStatus: "verified" as const,
      whatChanged: "Lifetime single identifier (UPI) replaces multiple separate ID numbers.",
      whatToDoNext: "Apply for Maisha Card at any Huduma Centre or online portal.",
    },
    {
      sourceId: kraSource[0]?.id || defaultSourceId,
      title: "KRA Tax Amnesty Programme Open (Gazette Notice No. 1290)",
      slug: "kra-tax-amnesty-programme-2026",
      category: "levy" as const,
      headline: "Full waiver of penalties and interest for taxpayers clearing principal tax arrears.",
      plainLanguageSummary: "Taxpayers with accrued penalties prior to Dec 2024 can apply for 100% penalty waiver by settling outstanding principal debts.",
      isPublished: true,
      publishedAt: new Date("2026-01-15"),
      verificationStatus: "verified" as const,
      whatChanged: "Automatic penalty relief upon principal tax settlement on iTax.",
      whatToDoNext: "Log into iTax portal under Amnesty Menu and submit settlement request.",
    },
    {
      sourceId: mohSource[0]?.id || defaultSourceId,
      title: "Social Health Authority (SHA) Mandatory Employer Registration Notice",
      slug: "sha-mandatory-employer-registration",
      category: "health" as const,
      headline: "Transition from NHIF to SHA: Mandatory registration of all employees under Social Health Insurance Fund.",
      plainLanguageSummary: "All formal and informal employers must transition worker payroll contributions to the new SHA portal.",
      isPublished: true,
      publishedAt: new Date("2025-10-01"),
      verificationStatus: "verified" as const,
      whatChanged: "SHIF contribution rate set at 2.75% replacing statutory NHIF flat rate brackets.",
      whatToDoNext: "Register firm profile on sha.go.ke and upload monthly employee schedule.",
    },
    {
      sourceId: landsSource[0]?.id || defaultSourceId,
      title: "Kenya Gazette Vol. CXXVIII: Issue of Replacement Land Title Deed (LR 209/18422)",
      slug: "land-title-deed-replacement-nairobi",
      category: "land" as const,
      headline: "Public notice of lost certificate of title and intention to issue provisional title after 60 days.",
      plainLanguageSummary: "Notice is given that the original land title for LR No. 209/18422 Nairobi is declared lost. Objections must be lodged within 60 days.",
      isPublished: true,
      publishedAt: new Date("2026-02-14"),
      verificationStatus: "verified" as const,
      whatChanged: "Provisional title issued if no valid objection lodged within statutory notice window.",
      whatToDoNext: "File written notice of objection with Registrar of Titles if interest exists.",
    },
    {
      sourceId: immSource[0]?.id || defaultSourceId,
      title: "Passport Applications & Biometric Scheduling Gazette Notice 2026",
      slug: "passport-applications-ecitizen-schedule",
      category: "immigration" as const,
      headline: "Directorate of Immigration opens decentralized regional biometric capture stations in Eldoret and Embu.",
      plainLanguageSummary: "Passport processing is streamlined with online eCitizen booking and new regional collection centers to eliminate backlogs.",
      isPublished: true,
      publishedAt: new Date("2025-08-01"),
      verificationStatus: "verified" as const,
      whatChanged: "Strict appointment booking enforced; walk-ins restricted to medical emergencies.",
      whatToDoNext: "Complete application on eCitizen, pay fees, and select nearest biometric location.",
    },
    {
      sourceId: cbkSource[0]?.id || defaultSourceId,
      title: "CBK Foreign Exchange Bureau Licensing Regulations (Gazette Notice No. 2045)",
      slug: "cbk-foreign-exchange-bureau-licensing-2026",
      category: "regulation" as const,
      headline: "New capital adequacy requirements and digital AML compliance standards for licensed FX bureaus in Kenya.",
      plainLanguageSummary: "The Central Bank of Kenya introduces strict digital anti-money laundering controls and capital rules for foreign exchange operators.",
      isPublished: true,
      publishedAt: new Date("2026-02-20"),
      verificationStatus: "verified" as const,
      whatChanged: "Minimum core capital raised to KES 50 Million; mandatory API reporting.",
      whatToDoNext: "Submit compliance audit to Banking Supervision Department by June 2026.",
    },
    {
      sourceId: nccgSource[0]?.id || defaultSourceId,
      title: "Nairobi City County Unified Business Permit (UBP) Rates & Digital Clearance 2026",
      slug: "nairobi-county-unified-business-permit-2026",
      category: "county" as const,
      headline: "Integration of single business permits, fire safety, and health certificates on NairobiPay portal.",
      plainLanguageSummary: "Nairobi business owners can now renew all commercial licenses under one unified permit fee structure.",
      isPublished: true,
      publishedAt: new Date("2026-01-05"),
      verificationStatus: "verified" as const,
      whatChanged: "Consolidated digital payment invoice generated via NairobiPay.",
      whatToDoNext: "Download QR-coded electronic permit upon online payment completion.",
    },
    {
      sourceId: cakSource[0]?.id || defaultSourceId,
      title: "CAK SIM Card Registration Verification (Gazette Notice No. 3110)",
      slug: "cak-sim-card-registration-verification",
      category: "gazette" as const,
      headline: "Mandatory biometric verification for corporate SIM cards and foreign subscriber lines in Kenya.",
      plainLanguageSummary: "Telecommunications operators must complete identity audit for multi-SIM corporate lines to enhance cyber security.",
      isPublished: true,
      publishedAt: new Date("2025-11-12"),
      verificationStatus: "verified" as const,
      whatChanged: "Unverified bulk corporate SIM cards face automatic deactivation.",
      whatToDoNext: "Verify mobile numbers on subscriber portal or authorized dealer center.",
    },
    {
      sourceId: nemaSource[0]?.id || defaultSourceId,
      title: "NEMA Environmental Impact Assessment (EIA) Regulations for High-Rise Developments",
      slug: "nema-environmental-impact-assessment-highrise",
      category: "regulation" as const,
      headline: "Enhanced public participation requirements and mandatory eco-audits for commercial buildings in urban hubs.",
      plainLanguageSummary: "Developers constructing high-rise residential or commercial buildings must lodge 30-day public notices before groundbreaking.",
      isPublished: true,
      publishedAt: new Date("2026-02-01"),
      verificationStatus: "verified" as const,
      whatChanged: "Compulsory 30-day gazette advertisement window for neighborhood comments.",
      whatToDoNext: "File EIA study report with NEMA county director before project commencement.",
    },
    {
      sourceId: energySource[0]?.id || defaultSourceId,
      title: "Ministry of Energy Solar Power Net Metering Policy Notice 2026",
      slug: "ministry-of-energy-solar-net-metering-2026",
      category: "policy" as const,
      headline: "Grid connection standards allowing private solar generators to credit excess power to KPLC bills.",
      plainLanguageSummary: "Commercial solar PV installations up to 1MW can connect to national grid and offset monthly electricity consumption charges.",
      isPublished: true,
      publishedAt: new Date("2026-03-10"),
      verificationStatus: "verified" as const,
      whatChanged: "Net metering tariffs set at 80% of retail power purchase tariff.",
      whatToDoNext: "Apply for grid connection approval through EPRA solar portal.",
    },
    {
      sourceId: ppraSource[0]?.id || defaultSourceId,
      title: "Public Procurement (PPRA) 30% AGPO Preference Allocation Notice",
      slug: "ppra-30-percent-agpo-preference-allocation",
      category: "tender" as const,
      headline: "Mandatory 30% procurement reservation enforcement for Youth, Women, and PWD enterprises.",
      plainLanguageSummary: "All state corporations and ministries must publish quarterly compliance reports showing 30% contract allocation to AGPO registered firms.",
      isPublished: true,
      publishedAt: new Date("2026-02-25"),
      verificationStatus: "verified" as const,
      whatChanged: "Strict audit penalty for procuring entities failing to meet 30% target.",
      whatToDoNext: "Register enterprise profile on AGPO portal to access reserved government tenders.",
    },
    {
      sourceId: mombasaSource[0]?.id || defaultSourceId,
      title: "Mombasa County Land Rates Draft Valuation Roll Notice (Gazette Notice No. 892)",
      slug: "mombasa-county-land-rates-draft-valuation-roll",
      category: "county" as const,
      headline: "Inspection of updated ratable property valuation roll open at Treasury Square, Mombasa.",
      plainLanguageSummary: "Property owners in Mombasa County are notified to inspect the new draft valuation roll and submit objections within 28 days.",
      isPublished: true,
      publishedAt: new Date("2026-01-20"),
      verificationStatus: "verified" as const,
      whatChanged: "Updated site value rating calculations for commercial plots in CBD and Nyali.",
      whatToDoNext: "Inspect valuation roll at Mombasa County Treasury or online portal.",
    },
    {
      sourceId: judiciarySource[0]?.id || defaultSourceId,
      title: "High Court Probate and Succession Petitions List (Gazette Notice No. 4501)",
      slug: "high-court-probate-succession-petitions-4501",
      category: "court_order" as const,
      headline: "Publication of grant of letters of administration for deceased estates under Law of Succession Act.",
      plainLanguageSummary: "Official gazette publication of pending succession petitions; interested beneficiaries must file caveats before court confirmation.",
      isPublished: true,
      publishedAt: new Date("2026-03-05"),
      verificationStatus: "verified" as const,
      whatChanged: "30-day statutory notice period before final confirmation of grant.",
      whatToDoNext: "Check deceased family name listing and submit objection at relevant High Court Registry.",
    }
  ];

  for (const n of exampleNotices) {
    const [existing] = await db.select().from(notices).where(eq(notices.slug, n.slug)).limit(1);
    if (!existing) {
      await db.insert(notices).values(n as any);
    }
  }
}
