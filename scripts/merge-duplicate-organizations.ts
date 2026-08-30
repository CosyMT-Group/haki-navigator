import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Canonical Organization Architecture -- Stage 3: duplicate identity
// resolution. Merges the 61 exact-normalized-primary-name duplicate groups
// found by detect-duplicate-organizations.ts. Exact match on a highly
// distinctive institutional proper noun ("Kenya Revenue Authority", "Central
// Bank of Kenya") is treated as high-confidence -- these are two canonical
// `organizations` rows for the same real entity, almost certainly created by
// a seed script re-run with no duplicate check (matches the audit's own
// "4 of 6 write paths have no duplicate protection" finding; the id-range
// clustering of many pairs, e.g. 578-621 vs 659-702, is consistent with two
// separate seed batches for the same water-sector company list).
//
// Survivor = lowest organizations.id in each group (the earliest-created,
// most-likely-already-referenced row). Never hard-deletes anything: every
// retired organization is soft-marked status='merged' and recorded in
// organization_merge_map with its canonical survivor. FK repointing is
// per-table and respects migration 0029's existing "at most one row per
// organizationId" partial unique index on business_profiles/
// ckm_organisations/institutions -- if survivor AND retired both already
// have a row in the SAME profile table (5 known cases), that specific
// table's retired row is left attached to the retired (now-merged)
// organization rather than repointed, so no data is silently discarded and
// no unique-constraint violation occurs; every other relation (names,
// sources, memberships, the other two profile tables, etc.) still repoints
// to the survivor.

const REPOINT_TABLES: Array<{ table: string; col: string; uniquePerOrg: boolean }> = [
  { table: "business_profiles", col: "organizationId", uniquePerOrg: true },
  { table: "ckm_organisations", col: "organizationId", uniquePerOrg: true },
  { table: "institutions", col: "organizationId", uniquePerOrg: true },
  { table: "organization_memberships", col: "organizationId", uniquePerOrg: false },
  { table: "organization_jurisdictional_presences", col: "organizationId", uniquePerOrg: false },
  { table: "organization_subscriptions", col: "organizationId", uniquePerOrg: false },
  { table: "organization_classifications", col: "organizationId", uniquePerOrg: false },
  { table: "organization_locations", col: "organizationId", uniquePerOrg: false },
  { table: "organization_jurisdiction_coverage", col: "organizationId", uniquePerOrg: false },
  { table: "organization_services", col: "organizationId", uniquePerOrg: false },
  { table: "organization_contacts", col: "organizationId", uniquePerOrg: false },
  { table: "organization_verifications", col: "organizationId", uniquePerOrg: false },
  { table: "organization_sources", col: "organizationId", uniquePerOrg: false },
  { table: "organization_identifiers", col: "organizationId", uniquePerOrg: false },
];

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const groupsResult = await db.execute(sql`
    SELECT n."normalizedName" AS name, array_agg(DISTINCT n."organizationId" ORDER BY n."organizationId") AS org_ids
    FROM organization_names n
    WHERE n."isPrimary" = true
    GROUP BY n."normalizedName"
    HAVING count(DISTINCT n."organizationId") > 1
    ORDER BY n."normalizedName";
  `);
  const groups = (groupsResult.rows ?? groupsResult) as Array<{ name: string; org_ids: number[] }>;
  console.log(`Merging ${groups.length} duplicate groups...`);

  let merged = 0, skippedTables = 0;

  for (const g of groups) {
    const survivor = Math.min(...g.org_ids);
    const retiredIds = g.org_ids.filter((id) => id !== survivor);

    for (const retiredId of retiredIds) {
      for (const t of REPOINT_TABLES) {
        if (t.uniquePerOrg) {
          const survivorHas = await db.execute(sql.raw(`SELECT 1 FROM ${t.table} WHERE "${t.col}" = ${survivor} LIMIT 1;`));
          const retiredHas = await db.execute(sql.raw(`SELECT 1 FROM ${t.table} WHERE "${t.col}" = ${retiredId} LIMIT 1;`));
          const sHas = ((survivorHas.rows ?? survivorHas) as any[]).length > 0;
          const rHas = ((retiredHas.rows ?? retiredHas) as any[]).length > 0;
          if (sHas && rHas) {
            skippedTables++;
            continue; // leave retired's row attached to the retired (merged) org -- no data loss, no constraint violation
          }
        }
        // organization_names/organization_classifications have a partial
        // unique index on isPrimary=true per org -- clear it on the retired
        // side before repointing so it can't collide with the survivor's
        // own primary row.
        if (t.table === "organization_classifications") {
          await db.execute(sql.raw(`UPDATE organization_classifications SET "isPrimary" = false WHERE "organizationId" = ${retiredId};`));
        }
        await db.execute(sql.raw(`UPDATE ${t.table} SET "${t.col}" = ${survivor} WHERE "${t.col}" = ${retiredId};`));
      }

      // organization_names: clear isPrimary before repointing (survivor
      // already has its own primary row with the identical name text).
      await db.execute(sql`UPDATE organization_names SET "isPrimary" = false WHERE "organizationId" = ${retiredId} AND "isPrimary" = true;`);
      await db.execute(sql`UPDATE organization_names SET "organizationId" = ${survivor} WHERE "organizationId" = ${retiredId};`);

      // Self-referential FK on organizations itself.
      await db.execute(sql`UPDATE organizations SET "globalParentOrganizationId" = ${survivor} WHERE "globalParentOrganizationId" = ${retiredId};`);

      // organization_relationships (currently empty, defensive): skip any
      // repoint that would create a self-loop or violate the unique edge index.
      await db.execute(sql`
        UPDATE organization_relationships SET "fromOrganizationId" = ${survivor}
        WHERE "fromOrganizationId" = ${retiredId} AND "toOrganizationId" <> ${survivor}
          AND NOT EXISTS (SELECT 1 FROM organization_relationships r2 WHERE r2."fromOrganizationId" = ${survivor} AND r2."toOrganizationId" = "toOrganizationId" AND r2."relationshipType" = "relationshipType");
      `);
      await db.execute(sql`
        UPDATE organization_relationships SET "toOrganizationId" = ${survivor}
        WHERE "toOrganizationId" = ${retiredId} AND "fromOrganizationId" <> ${survivor}
          AND NOT EXISTS (SELECT 1 FROM organization_relationships r2 WHERE r2."toOrganizationId" = ${survivor} AND r2."fromOrganizationId" = "fromOrganizationId" AND r2."relationshipType" = "relationshipType");
      `);

      await db.execute(sql`
        INSERT INTO organization_merge_map ("retiredOrganizationId", "canonicalOrganizationId", "reason")
        VALUES (${retiredId}, ${survivor}, ${`Exact normalized primary-name match: "${g.name}"`})
        ON CONFLICT ("retiredOrganizationId") DO NOTHING;
      `);
      await db.execute(sql`UPDATE organizations SET status = 'merged', "updatedAt" = now() WHERE id = ${retiredId};`);
    }
    merged++;
  }

  console.log(`Done — ${merged} groups merged, ${skippedTables} same-table conflicts left in place (data preserved on the retired org, not repointed).`);

  const check = await db.execute(sql`
    SELECT
      (SELECT count(*)::int FROM organizations WHERE status = 'merged') AS merged_orgs,
      (SELECT count(*)::int FROM organization_merge_map) AS merge_map_rows;
  `);
  console.log("Post-merge check:", JSON.stringify(check.rows ?? check));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
