import "dotenv/config";
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// One real, specific duplicate found while auditing miscategorized orgs:
// "Kenya Water Institute" exists as two canonical organizations rows (375,
// the ckm/institution-shaped original with a real organization_names row,
// and 588, a later business_profiles-only row with NO organization_names
// row at all -- so the general merge-duplicate-organizations.ts script,
// which groups by organization_names, can't see this pair). Same safe
// pattern: survivor = lower id (375), retired (588) soft-marked
// status='merged', recorded in organization_merge_map, never hard-deleted.
const SURVIVOR = 375;
const RETIRED = 588;

const REPOINT_TABLES: Array<{ table: string; col: string; uniquePerOrg: boolean }> = [
  { table: "business_profiles", col: "organizationId", uniquePerOrg: true },
  { table: "ckm_organisations", col: "organizationId", uniquePerOrg: true },
  { table: "institutions", col: "organizationId", uniquePerOrg: true },
  { table: "organization_memberships", col: "organizationId", uniquePerOrg: false },
  { table: "organization_classifications", col: "organizationId", uniquePerOrg: false },
  { table: "organization_locations", col: "organizationId", uniquePerOrg: false },
  { table: "organization_services", col: "organizationId", uniquePerOrg: false },
  { table: "organization_contacts", col: "organizationId", uniquePerOrg: false },
  { table: "organization_verifications", col: "organizationId", uniquePerOrg: false },
  { table: "organization_sources", col: "organizationId", uniquePerOrg: false },
];

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");

  for (const t of REPOINT_TABLES) {
    if (t.uniquePerOrg) {
      const survivorHas = await db.execute(sql.raw(`SELECT 1 FROM ${t.table} WHERE "${t.col}" = ${SURVIVOR} LIMIT 1;`));
      const retiredHas = await db.execute(sql.raw(`SELECT 1 FROM ${t.table} WHERE "${t.col}" = ${RETIRED} LIMIT 1;`));
      const sHas = ((survivorHas.rows ?? survivorHas) as any[]).length > 0;
      const rHas = ((retiredHas.rows ?? retiredHas) as any[]).length > 0;
      if (sHas && rHas) {
        console.log(`${t.table}: both survivor and retired have a row -- leaving retired's row attached to the retired org, not repointing.`);
        continue;
      }
    }
    if (t.table === "organization_classifications") {
      await db.execute(sql`UPDATE organization_classifications SET "isPrimary" = false WHERE "organizationId" = ${RETIRED};`);
    }
    const result = await db.execute(sql.raw(`UPDATE ${t.table} SET "${t.col}" = ${SURVIVOR} WHERE "${t.col}" = ${RETIRED};`));
    console.log(`${t.table}: repointed`);
  }

  await db.execute(sql`
    INSERT INTO organization_merge_map ("retiredOrganizationId", "canonicalOrganizationId", "reason")
    VALUES (${RETIRED}, ${SURVIVOR}, 'Same real-world entity found during ecosystem-classification audit: "Kenya Water Institute" existed as both a ckm/institution row (375) and a separate business_profiles-only row (588, no organization_names row of its own)')
    ON CONFLICT ("retiredOrganizationId") DO NOTHING;
  `);
  await db.execute(sql`UPDATE organizations SET status = 'merged', "updatedAt" = now() WHERE id = ${RETIRED};`);

  console.log("Done.");
}
main().then(() => process.exit(0)).catch((e) => { console.error("FAILED:", e); process.exit(1); });
