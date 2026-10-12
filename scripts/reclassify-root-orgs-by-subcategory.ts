import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Corrected variant of reclassify-by-subcategory-label-match.ts: that script
// scopes candidate orgs via business_profiles.sectorTaxonomyId, a legacy
// column already confirmed stale and unused elsewhere on this platform (see
// businesses.getSectorTaxonomy's 2026-09-15 rewrite to source from
// organization_classifications instead) -- running it against
// manufacturing-industrial-economy found zero candidate rows, confirming the
// column no longer reflects real classification state. This variant scopes
// the same way every other live endpoint on this platform does: orgs whose
// REAL primary classification (organization_classifications.taxonomyNodeId)
// sits exactly at the ecosystem root, joined to business_profiles only to
// read their real subcategory text for matching -- same real-text-match-only,
// never-guess, honest-unmatched-report logic as the original script.
//
// Usage: npx tsx scripts/reclassify-root-orgs-by-subcategory.ts <rootSlug>
async function main() {
  const rootSlug = process.argv[2];
  if (!rootSlug) throw new Error("Usage: reclassify-root-orgs-by-subcategory.ts <rootSlug>");

  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const rootRow = await db.execute(sql`SELECT id FROM organization_sector_taxonomy WHERE slug = ${rootSlug} LIMIT 1;`);
  const rootId = ((rootRow.rows ?? rootRow)[0] as { id: number } | undefined)?.id;
  if (!rootId) throw new Error(`Root node ${rootSlug} not found`);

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

  // Real primary-classified-at-root orgs (the authoritative, live source
  // every count/listing endpoint uses), joined to business_profiles for
  // their real subcategory text.
  const rootOrgs = await db.execute(sql`
    SELECT oc."organizationId", bp.subcategory
    FROM organization_classifications oc
    JOIN business_profiles bp ON bp."organizationId" = oc."organizationId"
    WHERE oc."taxonomyNodeId" = ${rootId} AND oc."isPrimary" = true AND bp.subcategory IS NOT NULL;
  `);
  const rows = (rootOrgs.rows ?? rootOrgs) as Array<{ organizationId: number; subcategory: string }>;

  const unmatchedCounts = new Map<string, number>();
  let totalReclassified = 0;
  let noSubcategory = 0;

  for (const { organizationId, subcategory } of rows) {
    const key = subcategory.trim().toLowerCase();
    const targetId = ambiguousLabels.includes(key) ? undefined : labelToId.get(key);
    if (!targetId) {
      unmatchedCounts.set(subcategory, (unmatchedCounts.get(subcategory) ?? 0) + 1);
      continue;
    }
    // A unique constraint allows at most one isPrimary=true row per org, so
    // the old root-level primary tag must be demoted to secondary (never
    // deleted -- org still legitimately belongs to this ecosystem, just more
    // precisely classified now) BEFORE the new primary is inserted, not
    // after -- wrapped in one transaction so a failure can't leave an org
    // with zero primary classifications.
    await db.transaction(async (tx) => {
      await tx.execute(sql`
        UPDATE organization_classifications SET "isPrimary" = false
        WHERE "organizationId" = ${organizationId} AND "taxonomyNodeId" = ${rootId} AND "isPrimary" = true;
      `);
      await tx.execute(sql`
        INSERT INTO organization_classifications ("organizationId", "taxonomyNodeId", "isPrimary", "classifiedBy")
        VALUES (${organizationId}, ${targetId}, true, 'system')
        ON CONFLICT ("organizationId", "taxonomyNodeId") DO UPDATE SET "isPrimary" = true;
      `);
    });
    totalReclassified++;
  }

  const totalAtRootWithSubcategory = rows.length;
  const totalAtRootRaw = await db.execute(sql`
    SELECT count(*)::int AS n FROM organization_classifications WHERE "taxonomyNodeId" = ${rootId} AND "isPrimary" = true;
  `);

  console.log(`\nRoot: ${rootSlug} (id ${rootId})`);
  console.log(`Orgs at root with a real subcategory value: ${totalAtRootWithSubcategory}`);
  console.log(`Reclassified onto a matching real taxonomy node: ${totalReclassified}`);
  console.log(`Unmatched subcategory values (real, honest remainder -- no taxonomy node has this exact label):`);
  for (const [sub, n] of [...unmatchedCounts.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  "${sub}": ${n} org(s)`);
  }
  console.log(`\nStill primary-classified at root after reclassification: ${(totalAtRootRaw.rows ?? totalAtRootRaw)[0].n}`);

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
