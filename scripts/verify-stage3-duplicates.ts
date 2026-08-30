import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const remaining = await db.execute(sql`
    SELECT n."normalizedName", array_agg(DISTINCT n."organizationId" ORDER BY n."organizationId") AS org_ids
    FROM organization_names n
    JOIN organizations o ON o.id = n."organizationId"
    WHERE n."isPrimary" = true AND o.status != 'merged'
    GROUP BY n."normalizedName"
    HAVING count(DISTINCT n."organizationId") > 1;
  `);
  console.log("Remaining duplicate groups among ACTIVE orgs (should be 0):", JSON.stringify(remaining.rows ?? remaining));

  const danglingBp = await db.execute(sql`SELECT count(*)::int AS n FROM business_profiles b WHERE b."organizationId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM organizations o WHERE o.id = b."organizationId");`);
  const danglingCkm = await db.execute(sql`SELECT count(*)::int AS n FROM ckm_organisations c WHERE c."organizationId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM organizations o WHERE o.id = c."organizationId");`);
  const danglingInst = await db.execute(sql`SELECT count(*)::int AS n FROM institutions i WHERE i."organizationId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM organizations o WHERE o.id = i."organizationId");`);
  console.log("Dangling FKs (should all be 0):", { bp: (danglingBp.rows ?? danglingBp)[0], ckm: (danglingCkm.rows ?? danglingCkm)[0], inst: (danglingInst.rows ?? danglingInst)[0] });

  const mergedButStillReferenced = await db.execute(sql`
    SELECT count(*)::int AS n FROM organizations o
    WHERE o.status = 'merged' AND (
      EXISTS (SELECT 1 FROM business_profiles b WHERE b."organizationId" = o.id AND NOT EXISTS (SELECT 1 FROM organization_merge_map m WHERE m."retiredOrganizationId" = o.id))
    );
  `);
  console.log("Merged orgs missing a merge_map row (should be 0):", (mergedButStillReferenced.rows ?? mergedButStillReferenced)[0]);

  const sample = await db.execute(sql`
    SELECT m."retiredOrganizationId", m."canonicalOrganizationId", m.reason,
      (SELECT count(*)::int FROM business_profiles WHERE "organizationId" = m."retiredOrganizationId") AS retired_bp,
      (SELECT count(*)::int FROM business_profiles WHERE "organizationId" = m."canonicalOrganizationId") AS survivor_bp
    FROM organization_merge_map m
    WHERE m.reason LIKE '%kenya maritime%' OR m.reason LIKE '%water institute%'
    ORDER BY m.id;
  `);
  console.log("Sample same-table-conflict merges (data preserved on retired):", JSON.stringify(sample.rows ?? sample, null, 2));

  const total = await db.execute(sql`SELECT status, count(*)::int AS n FROM organizations GROUP BY status;`);
  console.log("organizations by status:", JSON.stringify(total.rows ?? total));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
