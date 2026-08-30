import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Frontend orchestration directive: ~195 government organizations were
// sitting classified only at the Level-0 sector root (via the legacy
// business_profiles.sectorTaxonomyId), invisible to anyone drilling into a
// specific real sub-branch even though those branches already exist and
// have real children. Reclassifies them using their own real, existing
// institutionType field -- no fabrication, just using data that was
// already there. Adds one genuinely missing branch (National Security &
// Defence Institutions -- Kenya's Constitution Chapter Fourteen establishes
// KDF/National Police Service/NIS as distinct national security organs,
// and 12 real such organizations exist with nowhere appropriate to sit).
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  await db.execute(sql`
    INSERT INTO organization_sector_taxonomy (slug, "parentSlug", label, level, description, "isLeaf", "sortOrder")
    VALUES ('government-national-security', 'government-public-administration', 'National Security & Defence Institutions', 1,
      'Organs established under Chapter Fourteen of the Constitution (2010): the Kenya Defence Forces, National Police Service, and National Intelligence Service.', true, 5)
    ON CONFLICT (slug) DO NOTHING;
  `);
  console.log("National Security & Defence Institutions branch created.");

  async function reclassify(whereSql: any, targetSlug: string) {
    const nodeRow = await db.execute(sql`SELECT id FROM organization_sector_taxonomy WHERE slug = ${targetSlug} LIMIT 1;`);
    const nodeId = ((nodeRow.rows ?? nodeRow)[0] as { id: number } | undefined)?.id;
    if (!nodeId) { console.log(`SKIP -- ${targetSlug} not found`); return 0; }

    const orgs = await db.execute(sql`
      SELECT "organizationId" FROM business_profiles WHERE "sectorTaxonomyId" = 795 AND "organizationId" IS NOT NULL AND (${whereSql});
    `);
    const rows = (orgs.rows ?? orgs) as Array<{ organizationId: number }>;
    for (const r of rows) {
      await db.execute(sql`UPDATE organization_classifications SET "isPrimary" = false WHERE "organizationId" = ${r.organizationId} AND "isPrimary" = true AND "taxonomyNodeId" != ${nodeId};`);
      await db.execute(sql`
        INSERT INTO organization_classifications ("organizationId", "taxonomyNodeId", "isPrimary", "classifiedBy")
        VALUES (${r.organizationId}, ${nodeId}, true, 'system')
        ON CONFLICT ("organizationId", "taxonomyNodeId") DO UPDATE SET "isPrimary" = true;
      `);
    }
    console.log(`${targetSlug}: ${rows.length} orgs reclassified`);
    return rows.length;
  }

  let total = 0;
  total += await reclassify(sql`"institutionType" = 'Ministry'`, "government-national-ministries");
  total += await reclassify(sql`"institutionType" = 'Regulatory Authority'`, "government-state-corporations-regulatory");
  total += await reclassify(sql`"institutionType" = 'State Corporation'`, "government-state-corporations");
  total += await reclassify(sql`"institutionType" = 'Constitutional Commission'`, "government-constitutional-commissions");
  total += await reclassify(sql`"institutionType" = 'Independent Office'`, "government-constitutional-commissions");
  total += await reclassify(sql`"institutionType" = 'Judiciary'`, "government-judiciary");
  total += await reclassify(sql`"institutionType" = 'Security Institution'`, "government-national-security");
  total += await reclassify(sql`name = 'State Law Office'`, "government-constitutional-commissions");

  console.log(`Total reclassified: ${total}`);

  // Extend government-level classification to the newly-created security branch.
  const secLevel = await db.execute(sql`SELECT id FROM organization_government_levels WHERE code = 'national';`);
  const secLevelId = ((secLevel.rows ?? secLevel)[0] as { id: number } | undefined)?.id;
  if (secLevelId) {
    const secOrgs = await db.execute(sql`
      SELECT DISTINCT oc."organizationId" FROM organization_classifications oc
      JOIN organization_sector_taxonomy t ON t.id = oc."taxonomyNodeId"
      WHERE t.slug = 'government-national-security';
    `);
    for (const r of (secOrgs.rows ?? secOrgs) as any[]) {
      await db.execute(sql`
        INSERT INTO organization_government_level_links ("organizationId", "governmentLevelId")
        VALUES (${r.organizationId}, ${secLevelId})
        ON CONFLICT ("organizationId", "governmentLevelId") DO NOTHING;
      `);
    }
  }

  // Checks organization_classifications (the canonical read path going
  // forward), not the legacy business_profiles.sectorTaxonomyId column,
  // which is intentionally left untouched per the "never overwrite legacy
  // fields" rule -- it still says 795 for all of these and always will.
  const remainingAtRoot = await db.execute(sql`
    SELECT count(*)::int AS n FROM organization_classifications WHERE "taxonomyNodeId" = 795 AND "isPrimary" = true;
  `);
  console.log("Still primary-classified at root (795) after reclassification (real, honest remainder -- no institutionType evidence to place them further):", (remainingAtRoot.rows ?? remainingAtRoot)[0]);

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
