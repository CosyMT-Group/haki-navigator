import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Frontend orchestration directive: a generic, reusable reclassification
// tool (not a one-off) -- for organizations sitting at a sector's Level-0
// root, checks whether their existing real business_profiles.subcategory
// text EXACTLY matches (case-insensitive) the label of one of that sector's
// real taxonomy descendant nodes. Where it does, reclassifies onto that
// node -- no fabrication, just connecting two real pieces of data that
// already existed but were never linked. Where it doesn't, the org stays
// at the root and is reported, never guessed at.
//
// Usage: npx tsx scripts/reclassify-by-subcategory-label-match.ts <rootSlug>
async function main() {
  const rootSlug = process.argv[2];
  if (!rootSlug) throw new Error("Usage: reclassify-by-subcategory-label-match.ts <rootSlug>");

  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const rootRow = await db.execute(sql`SELECT id FROM organization_sector_taxonomy WHERE slug = ${rootSlug} LIMIT 1;`);
  const rootId = ((rootRow.rows ?? rootRow)[0] as { id: number } | undefined)?.id;
  if (!rootId) throw new Error(`Root node ${rootSlug} not found`);

  // Every descendant node's label (case-insensitive), mapped to its id.
  // Ambiguous (duplicate) labels across different branches are skipped --
  // never guess which one is meant.
  const descendants = await db.execute(sql`
    WITH RECURSIVE d AS (
      SELECT id, slug, label FROM organization_sector_taxonomy WHERE slug = ${rootSlug}
      UNION ALL
      SELECT t.id, t.slug, t.label FROM organization_sector_taxonomy t JOIN d ON t."parentSlug" = d.slug
    ) SELECT id, slug, label FROM d WHERE slug != ${rootSlug};
  `);
  const labelCounts = new Map<string, number>();
  const labelToId = new Map<string, number>();
  for (const row of (descendants.rows ?? descendants) as Array<{ id: number; label: string }>) {
    const key = row.label.trim().toLowerCase();
    labelCounts.set(key, (labelCounts.get(key) ?? 0) + 1);
    labelToId.set(key, row.id);
  }
  const ambiguousLabels = [...labelCounts.entries()].filter(([, n]) => n > 1).map(([k]) => k);
  if (ambiguousLabels.length > 0) {
    console.log("Skipping ambiguous (duplicate-label) targets:", ambiguousLabels.join(", "));
  }

  const rootOrgs = await db.execute(sql`
    SELECT DISTINCT subcategory FROM business_profiles WHERE "sectorTaxonomyId" = ${rootId} AND subcategory IS NOT NULL;
  `);
  const subcategories = (rootOrgs.rows ?? rootOrgs) as Array<{ subcategory: string }>;

  let totalReclassified = 0;
  const unmatched: string[] = [];
  for (const { subcategory } of subcategories) {
    const key = subcategory.trim().toLowerCase();
    const targetId = ambiguousLabels.includes(key) ? undefined : labelToId.get(key);
    if (!targetId) { unmatched.push(subcategory); continue; }

    const orgs = await db.execute(sql`
      SELECT "organizationId" FROM business_profiles WHERE "sectorTaxonomyId" = ${rootId} AND subcategory = ${subcategory} AND "organizationId" IS NOT NULL;
    `);
    const rows = (orgs.rows ?? orgs) as Array<{ organizationId: number }>;
    for (const r of rows) {
      await db.execute(sql`UPDATE organization_classifications SET "isPrimary" = false WHERE "organizationId" = ${r.organizationId} AND "isPrimary" = true AND "taxonomyNodeId" != ${targetId};`);
      await db.execute(sql`
        INSERT INTO organization_classifications ("organizationId", "taxonomyNodeId", "isPrimary", "classifiedBy")
        VALUES (${r.organizationId}, ${targetId}, true, 'system')
        ON CONFLICT ("organizationId", "taxonomyNodeId") DO UPDATE SET "isPrimary" = true;
      `);
    }
    console.log(`"${subcategory}" -> node ${targetId}: ${rows.length} orgs`);
    totalReclassified += rows.length;
  }

  console.log(`\nTotal reclassified: ${totalReclassified}`);
  console.log(`Unmatched subcategory values (real, honest remainder -- no taxonomy node has this exact label): ${unmatched.join(", ") || "(none)"}`);

  const stillAtRoot = await db.execute(sql`
    SELECT count(*)::int AS n FROM organization_classifications WHERE "taxonomyNodeId" = ${rootId} AND "isPrimary" = true;
  `);
  console.log("Still primary-classified at root after reclassification:", (stillAtRoot.rows ?? stillAtRoot)[0]);

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
