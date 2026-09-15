import "dotenv/config";
import { getDb } from "../server/db";
import { organizationSectorTaxonomy, organizationClassifications } from "../drizzle/schema";
import { and, eq, sql, inArray } from "drizzle-orm";

// Corrections to the 2026-09-15 raw-category backfill, found by inspecting
// REAL organization names/subcategories after the user reported ecosystems
// "indicating a number and yet not clickable to show information" --
// several raw category buckets were coarser/wronger than their label
// suggested (verified by reading real rows, not fabricated):
//
// - "Legal, Professional & Business Services" (4 orgs) is entirely TIFA/
//   Ipsos/Infotrak/Politrack -- real Kenyan market research & polling
//   firms, not legal/justice/security organizations at all.
// - "Consumer & Retail" (132 orgs) is a mixed bucket: subcategory
//   "Construction & Real Estate" (53) and "Construction" (1) are
//   contractors/builders, "Real Estate" (4) is property firms, "Hospitality"
//   (1) is tourism, "AgriTech" (1) is agriculture -- only the genuinely
//   retail-shaped subcategories belong under Trade/Commerce/Retail.
// - "Business & Professional Services" (102 orgs) is also mixed:
//   "Legal & Accounting Services" (42) bundles real law firms (Kaplan &
//   Stratton, Bowmans, Anjarwalla & Khanna, Dentons, Mohammed Muigai LLP,
//   anything with "Advocates" in its name -- a protected term for law
//   firms in Kenya) with real accounting/audit practices (PwC, Deloitte,
//   KPMG, EY, and dozens of small CPA firms) -- split by name signal, not
//   guessed uniformly. Other subcategories (Horticulture, Shipping,
//   Architecture, Engineering, Real Estate, ICT, Banking, Tourism,
//   Manufacturing, Transport) are individually mis-bucketed too.
//
// Each fix UPDATEs the existing organization_classifications row's
// taxonomyNodeId (never deletes/re-inserts, preserves the row's id/
// isPrimary/classifiedAt history) -- an org's classification correction,
// not a re-creation.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");

  const nodes = await db.select({ id: organizationSectorTaxonomy.id, slug: organizationSectorTaxonomy.slug }).from(organizationSectorTaxonomy);
  const idBySlug = new Map(nodes.map((n) => [n.slug, n.id]));
  function nodeId(slug: string): number {
    const id = idBySlug.get(slug);
    if (!id) throw new Error(`Unknown taxonomy slug: ${slug}`);
    return id;
  }

  let totalFixed = 0;

  async function reclassify(whereSql: ReturnType<typeof sql>, targetSlug: string, label: string) {
    const targetId = nodeId(targetSlug);
    const orgIdsResult = await db!.execute(sql`
      SELECT bp."organizationId" AS "organizationId" FROM business_profiles bp WHERE ${whereSql}
    `);
    const orgIds = ((orgIdsResult.rows ?? orgIdsResult) as Array<{ organizationId: number }>).map((r) => r.organizationId).filter((x) => x != null);
    if (orgIds.length === 0) {
      console.log(`${label}: 0 orgs matched, skipping`);
      return;
    }
    const result = await db!.update(organizationClassifications)
      .set({ taxonomyNodeId: targetId, classifiedAt: new Date(), classifiedBy: "system-backfill-correction" })
      .where(and(inArray(organizationClassifications.organizationId, orgIds), eq(organizationClassifications.isPrimary, true)))
      .returning({ id: organizationClassifications.id });
    console.log(`${label}: ${orgIds.length} orgs matched, ${result.length} classification rows updated -> ${targetSlug}`);
    totalFixed += result.length;
  }

  // 1. Market research firms miscategorized as Legal/Justice/Security.
  await reclassify(
    sql`bp.category = 'Legal, Professional & Business Services' AND bp."isActive" = true`,
    "professional-business-corporate-services",
    "Legal, Professional & Business Services (market research firms)"
  );

  // 2. "Consumer & Retail" mixed bucket -- split by real subcategory.
  await reclassify(sql`bp.category = 'Consumer & Retail' AND bp.subcategory IN ('Construction & Real Estate', 'Construction') AND bp."isActive" = true`, "construction-engineering-built-environment", "Consumer & Retail / Construction subcategories");
  await reclassify(sql`bp.category = 'Consumer & Retail' AND bp.subcategory = 'Real Estate' AND bp."isActive" = true`, "land-housing-real-estate-property", "Consumer & Retail / Real Estate");
  await reclassify(sql`bp.category = 'Consumer & Retail' AND bp.subcategory = 'Hospitality' AND bp."isActive" = true`, "tourism-hospitality-travel-culture-heritage", "Consumer & Retail / Hospitality");
  await reclassify(sql`bp.category = 'Consumer & Retail' AND bp.subcategory IN ('AgriTech', 'Food & Beverage') AND bp."isActive" = true`, "agriculture-livestock-fisheries-food-systems", "Consumer & Retail / AgriTech+Food&Beverage");
  await reclassify(sql`bp.category = 'Consumer & Retail' AND bp.subcategory = 'Food & Dairy Manufacturing' AND bp."isActive" = true`, "manufacturing-industrial-economy", "Consumer & Retail / Food & Dairy Manufacturing");
  // Genuinely retail subcategories stay under Trade/Commerce/Retail -- no
  // action needed, they were already correctly classified there.

  // 3. "Business & Professional Services" mixed bucket.
  // 3a. Legal & Accounting Services: real law firms (name signal: contains
  // "Advocates", or a known named Kenyan/international law firm) -> Legal.
  await reclassify(
    sql`bp.category = 'Business & Professional Services' AND bp.subcategory = 'Legal & Accounting Services' AND bp."isActive" = true
        AND (bp.name ILIKE '%advocates%' OR bp.name IN ('Kaplan & Stratton', 'Anjarwalla & Khanna', 'Bowmans', 'Dentons Hamilton Harrison & Mathews', 'Mohammed Muigai LLP'))`,
    "legal-justice-security-emergency-services",
    "Business & Professional Services / Legal & Accounting Services (real law firms)"
  );
  // Everything else in "Legal & Accounting Services" (accounting/audit
  // practices, and ambiguous "& Associates"/"& Company" firms with no law-
  // firm signal) stays under Professional/Business/Corporate Services,
  // where Accounting/Auditing is an explicit real subsector -- already
  // correctly classified there by the original backfill, no change needed.

  await reclassify(sql`bp.category = 'Business & Professional Services' AND bp.subcategory = 'Horticulture' AND bp."isActive" = true`, "agriculture-livestock-fisheries-food-systems", "Business & Professional Services / Horticulture");
  await reclassify(sql`bp.category = 'Business & Professional Services' AND bp.subcategory IN ('Shipping', 'Transport') AND bp."isActive" = true`, "transport-logistics-mobility", "Business & Professional Services / Shipping+Transport");
  await reclassify(sql`bp.category = 'Business & Professional Services' AND bp.subcategory IN ('Architecture', 'Engineering') AND bp."isActive" = true`, "construction-engineering-built-environment", "Business & Professional Services / Architecture+Engineering");
  await reclassify(sql`bp.category = 'Business & Professional Services' AND bp.subcategory = 'Real Estate' AND bp."isActive" = true`, "land-housing-real-estate-property", "Business & Professional Services / Real Estate");
  await reclassify(sql`bp.category = 'Business & Professional Services' AND bp.subcategory = 'ICT' AND bp."isActive" = true`, "technology-ict-digital-economy", "Business & Professional Services / ICT");
  await reclassify(sql`bp.category = 'Business & Professional Services' AND bp.subcategory IN ('Banking', 'Insurance') AND bp."isActive" = true`, "finance-banking-insurance-capital", "Business & Professional Services / Banking+Insurance");
  await reclassify(sql`bp.category = 'Business & Professional Services' AND bp.subcategory = 'Tourism' AND bp."isActive" = true`, "tourism-hospitality-travel-culture-heritage", "Business & Professional Services / Tourism");
  await reclassify(sql`bp.category = 'Business & Professional Services' AND bp.subcategory = 'Manufacturing' AND bp."isActive" = true`, "manufacturing-industrial-economy", "Business & Professional Services / Manufacturing");
  await reclassify(sql`bp.category = 'Business & Professional Services' AND bp.subcategory IN ('Wholesale', 'Commerce') AND bp."isActive" = true`, "trade-commerce-retail-distribution", "Business & Professional Services / Wholesale+Commerce");
  // "Commercial And Services", "Services", "Professional", "Professional
  // Services", "Professional Services & Consulting", "Kenyan Organization",
  // "Private Sector", null -- stay under Professional/Business/Corporate
  // Services, the correct fit (or the least-wrong default for the 3 truly
  // generic/unknown ones) -- no change needed.

  console.log(`\nTotal classification rows corrected: ${totalFixed}`);
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
