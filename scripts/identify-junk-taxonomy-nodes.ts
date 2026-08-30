import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  // The bare "government" node (distinct from the real root
  // "government-public-administration") and all its descendants.
  const govJunk = await db.execute(sql`
    WITH RECURSIVE d AS (
      SELECT id, slug, "parentSlug", label, level FROM organization_sector_taxonomy WHERE slug = 'government'
      UNION ALL
      SELECT t.id, t.slug, t."parentSlug", t.label, t.level FROM organization_sector_taxonomy t JOIN d ON t."parentSlug" = d.slug
    )
    SELECT d.*,
      (SELECT count(*)::int FROM business_profiles WHERE "sectorTaxonomyId" = d.id) +
      (SELECT count(*)::int FROM ckm_organisations WHERE "sectorTaxonomyId" = d.id) +
      (SELECT count(*)::int FROM organization_classifications WHERE "taxonomyNodeId" = d.id) AS total_orgs
    FROM d ORDER BY d.level, d.label;
  `);
  const govJunkRows = (govJunk.rows ?? govJunk) as any[];
  console.log(`"government" junk branch: ${govJunkRows.length} nodes, total orgs across all: ${govJunkRows.reduce((s, r) => s + r.total_orgs, 0)}`);
  console.log("Any with orgs > 0?", JSON.stringify(govJunkRows.filter(r => r.total_orgs > 0)));

  // Top-level "Government — X" mixed-dimension siblings
  const govDashJunk = await db.execute(sql`
    SELECT id, slug, label,
      (SELECT count(*)::int FROM business_profiles WHERE "sectorTaxonomyId" = organization_sector_taxonomy.id) +
      (SELECT count(*)::int FROM ckm_organisations WHERE "sectorTaxonomyId" = organization_sector_taxonomy.id) AS total_orgs
    FROM organization_sector_taxonomy WHERE label ILIKE 'Government —%' OR label ILIKE 'Government -%';
  `);
  console.log("Government -- X junk siblings:", JSON.stringify(govDashJunk.rows ?? govDashJunk));

  // Finance duplicate Insurance/Banking siblings
  const financeDupes = await db.execute(sql`
    SELECT id, slug, "parentSlug", label, level,
      (SELECT count(*)::int FROM business_profiles WHERE "sectorTaxonomyId" = organization_sector_taxonomy.id) +
      (SELECT count(*)::int FROM ckm_organisations WHERE "sectorTaxonomyId" = organization_sector_taxonomy.id) AS direct_orgs,
      (SELECT count(*)::int FROM organization_sector_taxonomy c WHERE c."parentSlug" = organization_sector_taxonomy.slug) AS child_count
    FROM organization_sector_taxonomy WHERE lower(label) IN ('insurance', 'banking') OR slug IN ('insurance','finance__insurance','finance-insurance','finance__banking','finance-banking')
    ORDER BY label, slug;
  `);
  console.log("Finance Insurance/Banking candidates:", JSON.stringify(financeDupes.rows ?? financeDupes, null, 1));

  // Education research__ junk branch
  const eduJunk = await db.execute(sql`
    SELECT id, slug, "parentSlug", label,
      (SELECT count(*)::int FROM business_profiles WHERE "sectorTaxonomyId" = organization_sector_taxonomy.id) +
      (SELECT count(*)::int FROM ckm_organisations WHERE "sectorTaxonomyId" = organization_sector_taxonomy.id) AS total_orgs
    FROM organization_sector_taxonomy WHERE slug LIKE 'research__%';
  `);
  console.log("research__ junk branch:", JSON.stringify(eduJunk.rows ?? eduJunk));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
