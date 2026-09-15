import "dotenv/config";
import { getDb } from "../server/db";
import { organizationSectorTaxonomy } from "../drizzle/schema";
import { organizationClassifications } from "../drizzle/schema";
import { inArray, eq, sql, countDistinct } from "drizzle-orm";

const ORIGINAL_27_ROOTS = [
  "government-public-administration", "finance", "healthcare", "education", "agriculture",
  "construction-real-estate", "technology-ict", "telecommunications", "manufacturing",
  "mining-natural-resources", "environment-climate", "other-commercial-consumer-services",
  "water-sanitation", "energy-utilities", "transport-logistics", "tourism-hospitality",
  "retail-wholesale", "food-beverage", "legal-professional-services", "ngos-civil-society",
  "media-entertainment", "security-safety", "international-diplomatic", "regulatory-standards-bodies",
  "professional-trade-associations", "research-academic-institutions", "faith-based-organizations",
];

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection");

  const rows = await db.select({ slug: organizationSectorTaxonomy.slug, label: organizationSectorTaxonomy.label, parentSlug: organizationSectorTaxonomy.parentSlug })
    .from(organizationSectorTaxonomy)
    .where(inArray(organizationSectorTaxonomy.slug, ORIGINAL_27_ROOTS));

  console.log(`Found ${rows.length}/${ORIGINAL_27_ROOTS.length} of the original real roots. Their new parentSlug:\n`);
  for (const r of rows) console.log(` - ${r.slug} (${r.label}) -> parent: ${r.parentSlug ?? "STILL NULL (not reparented)"}`);

  const missing = ORIGINAL_27_ROOTS.filter(s => !rows.find(r => r.slug === s));
  if (missing.length) console.log("\nMISSING (not found at all -- were they deleted?!):", missing);

  // real org counts still intact per original root (not ecosystem)
  const counts = await db.select({
    slug: organizationSectorTaxonomy.slug,
    n: countDistinct(organizationClassifications.organizationId),
  })
    .from(organizationSectorTaxonomy)
    .leftJoin(organizationClassifications, eq(organizationClassifications.taxonomyNodeId, organizationSectorTaxonomy.id))
    .where(inArray(organizationSectorTaxonomy.slug, ORIGINAL_27_ROOTS))
    .groupBy(organizationSectorTaxonomy.slug);
  console.log("\nDirect (non-recursive) classification counts per original root, unchanged check:");
  for (const row of counts) console.log(` - ${row.slug}: ${row.n}`);
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
