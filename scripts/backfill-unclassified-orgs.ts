import "dotenv/config";
import { getDb } from "../server/db";
import { organizationSectorTaxonomy, organizationClassifications } from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

// Maps each real, existing raw business_profiles.category value (found via
// scripts/audit-unclassified-orgs.ts -- 1,129 active orgs with zero primary
// organization_classifications row, invisible to countBySector/browse/
// Explore-by-Ecosystem despite having real self-declared category data) to
// its correct real top-level ecosystem slug from the 28-ecosystem taxonomy.
// This backfills a PRIMARY classification only (top-level, not a deeper
// sub-sector -- consistent with this project's established "coarser but
// real, never fabricated" precedent for large backfills), using the org's
// own existing category/industry text, never guessed from nothing.
const CATEGORY_TO_ECOSYSTEM: Record<string, string> = {
  "Transport & Logistics": "transport-logistics-mobility",
  "Manufacturing & Industry": "manufacturing-industrial-economy",
  "Media": "media-communications-creative-economy",
  "Consumer & Retail": "trade-commerce-retail-distribution",
  "Business & Professional Services": "professional-business-corporate-services",
  "Tourism": "tourism-hospitality-travel-culture-heritage",
  "Utilities": "energy-petroleum-water-utilities",
  "International Organizations": "international-diplomatic-multilateral-ecosystem",
  "Diplomatic Missions": "international-diplomatic-multilateral-ecosystem",
  "Professional Bodies": "business-associations-chambers-professional-bodies",
  "Faith & Community": "religious-faith-ecosystem",
  "Research": "science-innovation-research-knowledge-economy",
  "Research & Training": "education-training-research-skills",
  "Water Treatment": "energy-petroleum-water-utilities",
  "Legal, Professional & Business Services": "legal-justice-security-emergency-services",
  "Water Treatment Equipment": "energy-petroleum-water-utilities",
  "Insurance": "finance-banking-insurance-capital",
  "Energy": "energy-petroleum-water-utilities",
  "Water & Energy Solutions": "energy-petroleum-water-utilities",
  "Atmospheric Water Generation": "energy-petroleum-water-utilities",
  "Water Filtration & Membranes": "energy-petroleum-water-utilities",
  "Water, Wastewater & Sanitation Engineering": "energy-petroleum-water-utilities",
  "Water Automation & Energy Management": "energy-petroleum-water-utilities",
  "Water & Sanitation NGO": "ngos-civil-society-humanitarian-development",
  "Water Quality Analysis": "energy-petroleum-water-utilities",
  "Water Treatment Chemicals & Systems": "energy-petroleum-water-utilities",
  "Water Infrastructure": "energy-petroleum-water-utilities",
  "Water & Environmental Services": "energy-petroleum-water-utilities",
  "Water Treatment Membranes": "energy-petroleum-water-utilities",
  "Engineering & Infrastructure": "construction-engineering-built-environment",
  "Water Testing & Treatment": "energy-petroleum-water-utilities",
  "Pump & Water Technology": "energy-petroleum-water-utilities",
  "Water Treatment Engineering": "energy-petroleum-water-utilities",
  "Government — Water Infrastructure": "energy-petroleum-water-utilities",
  "Filtration & Separation": "energy-petroleum-water-utilities",
  "Desalination & Water Treatment": "energy-petroleum-water-utilities",
  "Engineering & Construction": "construction-engineering-built-environment",
  "Water Technology": "energy-petroleum-water-utilities",
  "Engineering & Technology": "construction-engineering-built-environment",
  "Water Automation & SCADA": "energy-petroleum-water-utilities",
};

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");

  // Resolve each target ecosystem slug -> taxonomy node id once.
  const targetSlugs = [...new Set(Object.values(CATEGORY_TO_ECOSYSTEM))];
  const nodes = await db.select({ id: organizationSectorTaxonomy.id, slug: organizationSectorTaxonomy.slug })
    .from(organizationSectorTaxonomy);
  const idBySlug = new Map(nodes.map((n) => [n.slug, n.id]));
  for (const slug of targetSlugs) {
    if (!idBySlug.has(slug)) throw new Error(`Target ecosystem slug not found: ${slug}`);
  }

  const stats: Record<string, number> = {};
  let totalInserted = 0;

  for (const [category, ecosystemSlug] of Object.entries(CATEGORY_TO_ECOSYSTEM)) {
    const taxonomyNodeId = idBySlug.get(ecosystemSlug)!;

    // Only orgs matching this exact raw category AND still lacking a
    // primary classification row (re-runnable / idempotent: a second run
    // finds nothing left to do for already-backfilled orgs).
    const targets = await db.execute(sql`
      SELECT bp."organizationId" AS "organizationId"
      FROM business_profiles bp
      WHERE bp."isActive" = true
        AND bp.category = ${category}
        AND bp."organizationId" IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM organization_classifications oc
          WHERE oc."organizationId" = bp."organizationId" AND oc."isPrimary" = true
        )
    `);
    const orgIds = ((targets.rows ?? targets) as Array<{ organizationId: number }>).map((r) => r.organizationId);
    if (orgIds.length === 0) continue;

    for (const organizationId of orgIds) {
      await db.insert(organizationClassifications).values({
        organizationId,
        taxonomyNodeId,
        isPrimary: true,
        classifiedBy: "system-backfill-raw-category",
      });
    }
    stats[category] = orgIds.length;
    totalInserted += orgIds.length;
  }

  console.log("Backfilled primary classifications:", JSON.stringify(stats, null, 2));
  console.log("Total inserted:", totalInserted);
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
