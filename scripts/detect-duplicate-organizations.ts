import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Canonical Organization Architecture -- Stage 3: duplicate identity
// detection. Two different `organizations.id` rows claiming the same real
// entity is the actual defect this stage resolves (NOT two profile rows
// under the SAME organization, which is now legitimate multiplicity).
// Re-run fresh after Stage 2 (which added 80 new canonical orgs and relinked
// 264 ckm_organisations rows) rather than trusting the pre-Stage-2 audit
// numbers, since the organization_names table -- the actual matching
// surface -- didn't exist when the original audit ran.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  // Exact normalized-name collisions across DIFFERENT organizations --
  // the strongest, least ambiguous duplicate signal.
  const exact = await db.execute(sql`
    SELECT n."normalizedName", array_agg(DISTINCT n."organizationId" ORDER BY n."organizationId") AS org_ids, count(DISTINCT n."organizationId")::int AS n_orgs
    FROM organization_names n
    WHERE n."isPrimary" = true
    GROUP BY n."normalizedName"
    HAVING count(DISTINCT n."organizationId") > 1
    ORDER BY n_orgs DESC;
  `);
  const exactRows = (exact.rows ?? exact) as any[];
  console.log(`Exact primary-name collisions across different organizations: ${exactRows.length}`);
  console.log(JSON.stringify(exactRows, null, 2));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
