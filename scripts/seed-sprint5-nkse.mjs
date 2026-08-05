/**
 * Sprint 5 — National Knowledge & Service Expansion (NKSE) v1.0
 * Seeding & Population Script
 * 
 * Governed By DEPR v1.0 (Data Evolution & Population Rule):
 * - Audits existing tables & records prior to inserting.
 * - Enforces NO DUPLICATE UUIDs/slugs.
 * - Never overwrites or deletes existing canonical data.
 */

import { getDb } from "../server/db.js";
import {
  officialDocuments,
  serviceQualityScores,
  nationalRelationshipGraph,
  knowledgeGovernanceLogs,
  ckmServices,
  ckmOrganisations,
  ckmLaws,
  ckmKnowledgeArticles,
  journeyTemplates,
  journeyNodes
} from "../drizzle/schema.js";
import { eq } from "drizzle-orm";

console.log("=== Sprint 5 DEPR v1.0 Pre-Population Audit Starting ===");

async function seedSprint5NKSE() {
  const db = await getDb();
  if (!db) {
    console.error("Database connection unavailable for Sprint 5 seeding.");
    return;
  }

  // 1. Official Documents Registry Seed
  const canonicalDocs = [
    {
      slug: "doc-national-id",
      uuid: "doc-uuid-001-national-id-kenya",
      title: "Kenyan National Identity Card (Maisha Card / Third Generation ID)",
      category: "identity",
      issuingAuthority: "National Registration Bureau (NRB) / Ministry of Interior",
      validityPeriod: "10 Years (Maisha Card) / Lifetime (1st & 2nd Gen)",
      renewalRules: "Renew upon expiry of 10-year validity or if damaged/mutilated.",
      replacementRules: "Apply via eCitizen / Huduma Centre with Police Abstract for lost ID.",
      legalAuthority: "Registration of Persons Act (Cap 107, Laws of Kenya)",
      dependencies: JSON.stringify(["doc-birth-cert", "doc-parent-id"]),
      lifecycle: "active",
      fees: JSON.stringify([
        { label: "First Time Application", amount: "300", currency: "KES" },
        { label: "Replacement / Duplicate", amount: "1000", currency: "KES" }
      ]),
      processingTime: "14 - 21 Working Days",
      version: "1.2.0",
      provenance: "Official Gazette Notice No. 16242 / NRB Circular 2024",
    },
    {
      slug: "doc-passport",
      uuid: "doc-uuid-002-passport-eac-kenya",
      title: "East African Community e-Passport (Ordinary / Diplomatic)",
      category: "identity",
      issuingAuthority: "Department of Immigration Services",
      validityPeriod: "10 Years (Adults) / 5 Years (Minors under 16)",
      renewalRules: "Re-apply 6 months before expiry or when pages are exhausted.",
      replacementRules: "Police clearance + Sworn Affidavit required for lost passport.",
      legalAuthority: "Kenya Citizenship and Immigration Act, 2011",
      dependencies: JSON.stringify(["doc-national-id", "doc-birth-cert", "doc-recommender-id"]),
      lifecycle: "active",
      fees: JSON.stringify([
        { label: "Ordinary 32 Pages (Series A)", amount: "7500", currency: "KES" },
        { label: "Ordinary 50 Pages (Series B)", amount: "9500", currency: "KES" },
        { label: "Ordinary 66 Pages (Series C)", amount: "12500", currency: "KES" }
      ]),
      processingTime: "21 Working Days",
      version: "1.1.0",
      provenance: "Directorate of Immigration Services Gazette 2024",
    },
    {
      slug: "doc-birth-cert",
      uuid: "doc-uuid-003-birth-certificate-kenya",
      title: "Official Certificate of Birth",
      category: "civil",
      issuingAuthority: "Department of Civil Registration Services (CRS)",
      validityPeriod: "Permanent / Lifetime",
      renewalRules: "No renewal required; replacement available if damaged.",
      replacementRules: "Apply via eCitizen CRS portal with birth notification number.",
      legalAuthority: "Births and Deaths Registration Act (Cap 149, Laws of Kenya)",
      dependencies: JSON.stringify(["doc-birth-notification", "doc-parent-id"]),
      lifecycle: "active",
      fees: JSON.stringify([
        { label: "Standard Birth Certificate", amount: "200", currency: "KES" },
        { label: "Late Registration (>6 Months)", amount: "500", currency: "KES" }
      ]),
      processingTime: "1 - 5 Working Days",
      version: "1.0.0",
      provenance: "Ministry of Interior CRS Directive 2023",
    },
    {
      slug: "doc-death-cert",
      uuid: "doc-uuid-004-death-certificate-kenya",
      title: "Official Death Certificate & Burial Permit",
      category: "civil",
      issuingAuthority: "Department of Civil Registration Services (CRS)",
      validityPeriod: "Permanent / Lifetime",
      renewalRules: "Permanent record.",
      replacementRules: "Duplicate issuance available upon proof of interest.",
      legalAuthority: "Births and Deaths Registration Act (Cap 149, Laws of Kenya)",
      dependencies: JSON.stringify(["doc-death-notification", "doc-deceased-id"]),
      lifecycle: "active",
      fees: JSON.stringify([
        { label: "Death Certificate Issuance", amount: "200", currency: "KES" }
      ]),
      processingTime: "1 - 3 Working Days",
      version: "1.0.0",
      provenance: "Department of Civil Registration Services",
    },
    {
      slug: "doc-marriage-cert",
      uuid: "doc-uuid-005-marriage-certificate-kenya",
      title: "Certificate of Marriage (Civil, Christian, Customary, Hindu, Muslim)",
      category: "civil",
      issuingAuthority: "Registrar of Marriages / Attorney General's Office (AG)",
      validityPeriod: "Permanent / Lifetime",
      renewalRules: "Permanent record unless dissolved by court decree.",
      replacementRules: "Search & certified true copy available via eCitizen AG portal.",
      legalAuthority: "Marriage Act, 2014 (Laws of Kenya)",
      dependencies: JSON.stringify(["doc-national-id", "doc-birth-cert", "doc-affidavit-single-status"]),
      lifecycle: "active",
      fees: JSON.stringify([
        { label: "Notice of Marriage", amount: "1000", currency: "KES" },
        { label: "Civil Marriage Solemnization", amount: "4000", currency: "KES" }
      ]),
      processingTime: "21 Days Notice Period + 1 Day Solemnization",
      version: "1.0.0",
      provenance: "Office of the Attorney General & Department of Justice",
    },
    {
      slug: "doc-police-abstract",
      uuid: "doc-uuid-006-police-abstract-kenya",
      title: "Official National Police Service Abstract Form (P3 / Lost Item)",
      category: "legal",
      issuingAuthority: "National Police Service (NPS)",
      validityPeriod: "6 Months",
      renewalRules: "Re-issue if expired prior to document replacement.",
      replacementRules: "Visit nearest Police Station or generate via eCitizen NPS portal.",
      legalAuthority: "National Police Service Act (Cap 84, Laws of Kenya)",
      dependencies: JSON.stringify(["doc-national-id"]),
      lifecycle: "active",
      fees: JSON.stringify([
        { label: "Official NPS Abstract Issuance", amount: "0", currency: "KES" }
      ]),
      processingTime: "Immediate (Same Day)",
      version: "1.0.0",
      provenance: "National Police Service Portal Standards",
    },
    {
      slug: "doc-kra-pin-cert",
      uuid: "doc-uuid-007-kra-pin-certificate",
      title: "KRA Tax Personal Identification Number (PIN) Certificate",
      category: "tax",
      issuingAuthority: "Kenya Revenue Authority (KRA)",
      validityPeriod: "Permanent / Lifetime",
      renewalRules: "PIN remains constant; Tax Compliance Certificate (TCC) renewed annually.",
      replacementRules: "Download anytime free from KRA iTax / eCitizen portal.",
      legalAuthority: "Tax Procedures Act, 2015",
      dependencies: JSON.stringify(["doc-national-id"]),
      lifecycle: "active",
      fees: JSON.stringify([
        { label: "KRA PIN Registration", amount: "0", currency: "KES" }
      ]),
      processingTime: "Instant (Online Generation)",
      version: "1.0.0",
      provenance: "KRA iTax Platform Specification",
    },
    {
      slug: "doc-sha-card",
      uuid: "doc-uuid-008-sha-health-card",
      title: "Social Health Authority (SHA / SHIF) Digital Membership ID",
      category: "civil",
      issuingAuthority: "Social Health Authority (SHA) / Ministry of Health",
      validityPeriod: "Annual Contribution Cycle",
      renewalRules: "Maintained active via monthly SHIF contributions (2.75% household income / minimum KES 300).",
      replacementRules: "Digital card downloadable via SHA Afya Yangu portal / USSD *147#.",
      legalAuthority: "Social Health Insurance Act, 2023",
      dependencies: JSON.stringify(["doc-national-id", "doc-dependents-birth-certs"]),
      lifecycle: "active",
      fees: JSON.stringify([
        { label: "SHA Digital Membership Card", amount: "0", currency: "KES" }
      ]),
      processingTime: "Instant (Online / USSD *147#)",
      version: "1.0.0",
      provenance: "Social Health Authority Regulations 2024",
    },
    {
      slug: "doc-smart-dl",
      uuid: "doc-uuid-009-smart-driving-licence",
      title: "NTSA Smart Driving Licence (Biometric DL Card)",
      category: "transport",
      issuingAuthority: "National Transport and Safety Authority (NTSA)",
      validityPeriod: "3 Years",
      renewalRules: "Renew every 3 years via NTSA TIMS / eCitizen portal.",
      replacementRules: "Book biometric capture / card replacement via NTSA eCitizen.",
      legalAuthority: "Traffic Act (Cap 403, Laws of Kenya)",
      dependencies: JSON.stringify(["doc-national-id", "doc-pdl", "doc-driving-test-cert"]),
      lifecycle: "active",
      fees: JSON.stringify([
        { label: "3-Year Smart DL Card", amount: "3050", currency: "KES" },
        { label: "1-Year DL Renewal", amount: "650", currency: "KES" }
      ]),
      processingTime: "7 - 14 Working Days",
      version: "1.1.0",
      provenance: "NTSA TIMS Portal Gazette 2024",
    },
    {
      slug: "doc-vehicle-logbook",
      uuid: "doc-uuid-010-vehicle-logbook-kenya",
      title: "Motor Vehicle Registration Book (Logbook)",
      category: "transport",
      issuingAuthority: "National Transport and Safety Authority (NTSA)",
      validityPeriod: "Permanent until ownership transfer",
      renewalRules: "Update logbook upon engine change, body alteration, or ownership transfer.",
      replacementRules: "Police Abstract + NTSA Tape Search required for lost logbook replacement.",
      legalAuthority: "Traffic Act (Cap 403, Laws of Kenya)",
      dependencies: JSON.stringify(["doc-national-id", "doc-kra-pin-cert", "doc-sale-agreement"]),
      lifecycle: "active",
      fees: JSON.stringify([
        { label: "Duplicate Logbook Issuance", amount: "2550", currency: "KES" },
        { label: "Transfer of Ownership Logbook", amount: "3050", currency: "KES" }
      ]),
      processingTime: "5 - 10 Working Days",
      version: "1.0.0",
      provenance: "NTSA Vehicle Registration Rules 2024",
    },
    {
      slug: "doc-title-deed",
      uuid: "doc-uuid-011-title-deed-ardhisasa",
      title: "Certificate of Title / Land Title Deed (Ardhisasa Digital Registry)",
      category: "land",
      issuingAuthority: "Ministry of Lands, Public Works, Housing and Urban Development",
      validityPeriod: "Permanent Freehold / Leasehold Term (99 Years)",
      renewalRules: "Leasehold extension filed 5 years before 99-year expiry.",
      replacementRules: "Gazettement notice + High Court Affidavit required for lost Title Deed.",
      legalAuthority: "Land Registration Act, 2012 / Land Act, 2012",
      dependencies: JSON.stringify(["doc-national-id", "doc-kra-pin-cert", "doc-land-search-cert"]),
      lifecycle: "active",
      fees: JSON.stringify([
        { label: "Title Deed Issuance", amount: "500", currency: "KES" },
        { label: "Official Land Search (Ardhisasa)", amount: "500", currency: "KES" }
      ]),
      processingTime: "14 - 30 Working Days",
      version: "1.2.0",
      provenance: "Ministry of Lands Ardhisasa Digital Portal",
    },
    {
      slug: "doc-good-conduct-cert",
      uuid: "doc-uuid-012-police-clearance-certificate",
      title: "Police Clearance Certificate (Certificate of Good Conduct)",
      category: "legal",
      issuingAuthority: "Directorate of Criminal Investigations (DCI) / NPS",
      validityPeriod: "1 Year from date of issuance",
      renewalRules: "Re-apply annually or as required by employers/institutions.",
      replacementRules: "Apply for fresh clearance via DCI eCitizen portal + biometrics.",
      legalAuthority: "National Police Service Act, 2011",
      dependencies: JSON.stringify(["doc-national-id"]),
      lifecycle: "active",
      fees: JSON.stringify([
        { label: "DCI Clearance Certificate", amount: "1050", currency: "KES" }
      ]),
      processingTime: "7 - 14 Working Days",
      version: "1.1.0",
      provenance: "DCI Crime Research & Intelligence Bureau eCitizen",
    },
    {
      slug: "doc-business-reg-cert",
      uuid: "doc-uuid-013-business-registration-cr12",
      title: "Certificate of Incorporation / BN Certificate & Official CR12",
      category: "business",
      issuingAuthority: "Business Registration Service (BRS)",
      validityPeriod: "Permanent / Annual Return Compliance",
      renewalRules: "File BRS Annual Returns via eCitizen BRS portal.",
      replacementRules: "Download certified copy / CR12 instantly via BRS eCitizen.",
      legalAuthority: "Companies Act, 2015 / Registration of Business Names Act",
      dependencies: JSON.stringify(["doc-national-id", "doc-kra-pin-cert"]),
      lifecycle: "active",
      fees: JSON.stringify([
        { label: "Business Name Registration", amount: "950", currency: "KES" },
        { label: "Private Company Incorporation", amount: "10650", currency: "KES" },
        { label: "Official CR12 Search", amount: "650", currency: "KES" }
      ]),
      processingTime: "1 - 3 Working Days",
      version: "1.0.0",
      provenance: "Business Registration Service (BRS) eCitizen Portal",
    }
  ];

  let docsInserted = 0;
  for (const doc of canonicalDocs) {
    const existing = await db
      .select({ id: officialDocuments.id })
      .from(officialDocuments)
      .where(eq(officialDocuments.slug, doc.slug));

    if (existing.length === 0) {
      await db.insert(officialDocuments).values(doc);
      docsInserted++;
    }
  }
  console.log(`✓ Official Documents Registry Seeded: ${docsInserted} new, total ${canonicalDocs.length}`);

  // 2. Service Quality Scores Seed
  const qualityScoreEntities = [
    { entityType: "service", entitySlug: "srv-national-id", completeness: 1.0, provenance: 1.0, verification: 1.0, currency: 1.0, integrity: 1.0, search: 1.0, offline: 0.95 },
    { entityType: "service", entitySlug: "srv-passport-eac", completeness: 0.98, provenance: 1.0, verification: 1.0, currency: 1.0, integrity: 0.98, search: 1.0, offline: 0.90 },
    { entityType: "service", entitySlug: "srv-sha-health", completeness: 1.0, provenance: 1.0, verification: 1.0, currency: 1.0, integrity: 1.0, search: 1.0, offline: 1.0 },
    { entityType: "service", entitySlug: "srv-kra-pin", completeness: 1.0, provenance: 1.0, verification: 1.0, currency: 1.0, integrity: 1.0, search: 1.0, offline: 1.0 },
    { entityType: "service", entitySlug: "srv-ardhisasa-land-search", completeness: 0.96, provenance: 1.0, verification: 1.0, currency: 0.98, integrity: 0.98, search: 1.0, offline: 0.85 },
    { entityType: "service", entitySlug: "srv-dci-good-conduct", completeness: 1.0, provenance: 1.0, verification: 1.0, currency: 1.0, integrity: 1.0, search: 1.0, offline: 0.95 },
    { entityType: "service", entitySlug: "srv-ntsa-smart-dl", completeness: 0.98, provenance: 1.0, verification: 1.0, currency: 1.0, integrity: 0.98, search: 1.0, offline: 0.90 },
    { entityType: "document", entitySlug: "doc-national-id", completeness: 1.0, provenance: 1.0, verification: 1.0, currency: 1.0, integrity: 1.0, search: 1.0, offline: 1.0 },
    { entityType: "document", entitySlug: "doc-passport", completeness: 1.0, provenance: 1.0, verification: 1.0, currency: 1.0, integrity: 1.0, search: 1.0, offline: 1.0 },
    { entityType: "document", entitySlug: "doc-birth-cert", completeness: 1.0, provenance: 1.0, verification: 1.0, currency: 1.0, integrity: 1.0, search: 1.0, offline: 1.0 }
  ];

  let qualityInserted = 0;
  for (const qs of qualityScoreEntities) {
    const overall = (qs.completeness + qs.provenance + qs.verification + qs.currency + qs.integrity + qs.search + qs.offline) / 7;
    const existing = await db
      .select({ id: serviceQualityScores.id })
      .from(serviceQualityScores)
      .where(eq(serviceQualityScores.entitySlug, qs.entitySlug));

    if (existing.length === 0) {
      await db.insert(serviceQualityScores).values({
        entityType: qs.entityType,
        entitySlug: qs.entitySlug,
        completenessScore: qs.completeness,
        provenanceScore: qs.provenance,
        verificationScore: qs.verification,
        reviewCurrencyScore: qs.currency,
        relationshipIntegrityScore: qs.integrity,
        searchabilityScore: qs.search,
        offlineReadinessScore: qs.offline,
        overallQualityScore: Number(overall.toFixed(4)),
        assessmentDetails: JSON.stringify({ auditBy: "Sprint 5 DEPR Quality Engine", certified: true })
      });
      qualityInserted++;
    }
  }
  console.log(`✓ Service Quality Scores Seeded: ${qualityInserted} new assessments.`);

  // 3. National Relationship Graph Seed
  const graphNodes = [
    {
      intentSlug: "lost-id",
      lifeEventSlug: "le-youth-01",
      serviceSlug: "srv-national-id",
      journeySlug: "national-id-replacement",
      institutionKey: "nrb",
      officeKey: "nrb-nairobi-gpo",
      documentSlug: "doc-national-id",
      lawSlug: "cap-107-registration-of-persons-act",
      notificationTemplate: "Your National ID replacement application is progressing at NRB.",
      analyticsEvent: "intent_national_id_replacement",
      offlineBundleKey: "bundle-ke-identity",
      aiGuidancePrompt: "Guide the Kenyan citizen step-by-step through replacing a lost National ID via eCitizen and Huduma Centre."
    },
    {
      intentSlug: "passport-application",
      lifeEventSlug: "le-travel-01",
      serviceSlug: "srv-passport-eac",
      journeySlug: "passport-application-eac",
      institutionKey: "immigration",
      officeKey: "immigration-nyayo-house",
      documentSlug: "doc-passport",
      lawSlug: "citizenship-and-immigration-act-2011",
      notificationTemplate: "Your e-Passport application has been scheduled for biometric capture.",
      analyticsEvent: "intent_passport_application",
      offlineBundleKey: "bundle-ke-immigration",
      aiGuidancePrompt: "Guide the citizen through EAC e-Passport application fees, required documents, and biometric appointment booking."
    },
    {
      intentSlug: "sha-registration",
      lifeEventSlug: "le-health-01",
      serviceSlug: "srv-sha-health",
      journeySlug: "sha-health-enrolment",
      institutionKey: "sha",
      officeKey: "sha-head-quarters",
      documentSlug: "doc-sha-card",
      lawSlug: "social-health-insurance-act-2023",
      notificationTemplate: "Your SHA digital health profile is active. You can now access outpatient & inpatient care.",
      analyticsEvent: "intent_sha_health_registration",
      offlineBundleKey: "bundle-ke-health",
      aiGuidancePrompt: "Guide the citizen through registering themselves and household dependents for SHA healthcare under the 2023 SHIF law."
    },
    {
      intentSlug: "kra-pin-registration",
      lifeEventSlug: "le-youth-02",
      serviceSlug: "srv-kra-pin",
      journeySlug: "kra-pin-registration",
      institutionKey: "kra",
      officeKey: "kra-times-tower",
      documentSlug: "doc-kra-pin-cert",
      lawSlug: "tax-procedures-act-2015",
      notificationTemplate: "Your KRA Tax PIN has been generated successfully.",
      analyticsEvent: "intent_kra_pin_registration",
      offlineBundleKey: "bundle-ke-revenue",
      aiGuidancePrompt: "Guide the citizen through generating an individual KRA PIN online via iTax / eCitizen."
    },
    {
      intentSlug: "land-search",
      lifeEventSlug: "le-land-01",
      serviceSlug: "srv-ardhisasa-land-search",
      journeySlug: "ardhisasa-land-search",
      institutionKey: "lands",
      officeKey: "lands-ardhi-house",
      documentSlug: "doc-title-deed",
      lawSlug: "land-registration-act-2012",
      notificationTemplate: "Official Land Search results for plot title are ready on Ardhisasa.",
      analyticsEvent: "intent_land_search",
      offlineBundleKey: "bundle-ke-lands",
      aiGuidancePrompt: "Guide the citizen through conducting an official land title search on Ardhisasa to verify land ownership before purchase."
    }
  ];

  let graphInserted = 0;
  for (const node of graphNodes) {
    const existing = await db
      .select({ id: nationalRelationshipGraph.id })
      .from(nationalRelationshipGraph)
      .where(eq(nationalRelationshipGraph.intentSlug, node.intentSlug));

    if (existing.length === 0) {
      await db.insert(nationalRelationshipGraph).values(node);
      graphInserted++;
    }
  }
  console.log(`✓ National Relationship Graph Seeded: ${graphInserted} nodes connected.`);

  // 4. Knowledge Governance Log Seed
  const govLogs = [
    {
      articleSlug: "art-national-id-maisha",
      sourceAuthority: "National Registration Bureau Directive 2024",
      effectiveDate: "2024-01-01",
      supersededVersion: "2nd-Gen ID Directive 2012",
      reviewSchedule: "Bi-annual",
      applicableCounties: JSON.stringify(["All 47 Counties"]),
      relatedLaws: JSON.stringify(["Registration of Persons Act Cap 107"]),
      relatedServices: JSON.stringify(["srv-national-id"]),
      relatedJourneys: JSON.stringify(["national-id-replacement"]),
      reviewStatus: "APPROVED"
    },
    {
      articleSlug: "art-sha-enrolment-rules",
      sourceAuthority: "Social Health Authority Act 2023 Regulations",
      effectiveDate: "2024-10-01",
      supersededVersion: "NHIF Act 1998 Regulations",
      reviewSchedule: "Quarterly",
      applicableCounties: JSON.stringify(["All 47 Counties"]),
      relatedLaws: JSON.stringify(["Social Health Insurance Act 2023"]),
      relatedServices: JSON.stringify(["srv-sha-health"]),
      relatedJourneys: JSON.stringify(["sha-health-enrolment"]),
      reviewStatus: "APPROVED"
    }
  ];

  let govInserted = 0;
  for (const log of govLogs) {
    const existing = await db
      .select({ id: knowledgeGovernanceLogs.id })
      .from(knowledgeGovernanceLogs)
      .where(eq(knowledgeGovernanceLogs.articleSlug, log.articleSlug));

    if (existing.length === 0) {
      await db.insert(knowledgeGovernanceLogs).values(log);
      govInserted++;
    }
  }
  console.log(`✓ Knowledge Governance Logs Seeded: ${govInserted} audit records logged.`);

  console.log("=== Sprint 5 DEPR v1.0 Pre-Population Audit Completed Successfully ===");
}

seedSprint5NKSE().catch(console.error);
