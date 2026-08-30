import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Removes confirmed zero-population, mixed-dimension, or duplicate taxonomy
// NODES (never organizations -- every deletion here was verified to have
// zero business_profiles/ckm_organisations/organization_classifications
// references before this script runs, re-verified live below) found by the
// frontend-orchestration taxonomy audit:
//
// 1. The bare "government" node (distinct from the real root
//    "government-public-administration") + its 119 zero-populated
//    descendants -- one-word policy-domain leaves mixing dimensions that
//    belong to other sectors (SACCOs/Insurance/Banking under "government"?)
//    with sub-agency themes never actually populated.
// 2. 3 top-level "Government — X" siblings (Water Regulation/Environmental
//    Regulation/Water Infrastructure) -- exactly the mixed-dimension
//    category-naming pattern the directive calls out by name.
// 3. Duplicate Banking/Insurance nodes scattered under wrong parents
//    (Business & Professional Services, Government-owned-businesses,
//    Professional Bodies) or as redundant empty siblings under Finance --
//    keeping only the one real curated node per concept (finance-banking,
//    finance-insurance, each with 5 real children).
// 4. The "research" branch under Education (14 nodes, all zero-populated,
//    same one-word-leaf fragmentation pattern as #1) -- Education's
//    legitimate "Research & Academic Institutions" structure
//    (research-academic-institutions + its 3 real children) is untouched.

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const toDelete: number[] = [];

  // 1. "government" branch
  const govBranch = await db.execute(sql`
    WITH RECURSIVE d AS (
      SELECT id, slug FROM organization_sector_taxonomy WHERE slug = 'government'
      UNION ALL
      SELECT t.id, t.slug FROM organization_sector_taxonomy t JOIN d ON t."parentSlug" = d.slug
    ) SELECT id FROM d;
  `);
  toDelete.push(...((govBranch.rows ?? govBranch) as any[]).map(r => r.id));

  // 2. Government -- X siblings
  toDelete.push(25, 50, 51);

  // 3. Duplicate Banking/Insurance nodes (keeping finance-banking=836, finance-insurance=846)
  toDelete.push(517, 439, 673, 758, 522, 446, 21, 470);

  // 4. research branch under Education
  const researchBranch = await db.execute(sql`
    WITH RECURSIVE d AS (
      SELECT id, slug FROM organization_sector_taxonomy WHERE slug = 'research'
      UNION ALL
      SELECT t.id, t.slug FROM organization_sector_taxonomy t JOIN d ON t."parentSlug" = d.slug
    ) SELECT id FROM d;
  `);
  toDelete.push(...((researchBranch.rows ?? researchBranch) as any[]).map(r => r.id));

  const uniqueIds = [...new Set(toDelete)];
  console.log(`${uniqueIds.length} candidate nodes for deletion.`);

  // Re-verify zero population live, immediately before deleting -- refuse
  // to delete anything with real organizations attached.
  const idsLiteral = uniqueIds.join(",");
  const populated = await db.execute(sql.raw(`
    SELECT t.id, t.slug, t.label,
      (SELECT count(*)::int FROM business_profiles WHERE "sectorTaxonomyId" = t.id) +
      (SELECT count(*)::int FROM ckm_organisations WHERE "sectorTaxonomyId" = t.id) +
      (SELECT count(*)::int FROM institutions WHERE "sectorTaxonomyId" = t.id) +
      (SELECT count(*)::int FROM organization_classifications WHERE "taxonomyNodeId" = t.id) +
      (SELECT count(*)::int FROM organization_services WHERE "taxonomyNodeId" = t.id) AS total
    FROM organization_sector_taxonomy t WHERE t.id IN (${idsLiteral}) AND
    ((SELECT count(*)::int FROM business_profiles WHERE "sectorTaxonomyId" = t.id) +
     (SELECT count(*)::int FROM ckm_organisations WHERE "sectorTaxonomyId" = t.id) +
     (SELECT count(*)::int FROM institutions WHERE "sectorTaxonomyId" = t.id) +
     (SELECT count(*)::int FROM organization_classifications WHERE "taxonomyNodeId" = t.id) +
     (SELECT count(*)::int FROM organization_services WHERE "taxonomyNodeId" = t.id)) > 0;
  `));
  const populatedRows = (populated.rows ?? populated) as any[];
  if (populatedRows.length > 0) {
    console.error("REFUSING TO DELETE -- these candidates have real organizations attached:", JSON.stringify(populatedRows));
    process.exit(1);
  }
  console.log("Re-verified: zero organizations attached to any candidate. Proceeding.");

  const result = await db.execute(sql.raw(`DELETE FROM organization_sector_taxonomy WHERE id IN (${idsLiteral});`));
  console.log("Deleted:", (result as any).rowCount ?? "done");

  const remaining = await db.execute(sql`SELECT count(*)::int AS n FROM organization_sector_taxonomy;`);
  console.log("Remaining taxonomy nodes:", (remaining.rows ?? remaining)[0]);

  // Confirm the legitimate structures survived untouched.
  const survivors = await db.execute(sql`
    SELECT slug, label FROM organization_sector_taxonomy
    WHERE slug IN ('finance-banking','finance-insurance','research-academic-institutions','research-training','government-public-administration')
    ORDER BY slug;
  `);
  console.log("Confirmed legitimate structures untouched:", JSON.stringify(survivors.rows ?? survivors));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
