import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const unexplained = await db.execute(sql`
    SELECT count(*)::int AS n FROM ckm_organisations c
    WHERE c."organizationId" IS NULL
      AND NOT EXISTS (SELECT 1 FROM organization_dedup_review r WHERE r."subjectTable" = 'ckm_organisations' AND r."subjectId" = c.id AND r.status = 'pending');
  `);
  console.log("Unexplained orphans (should be 0):", (unexplained.rows ?? unexplained)[0]);

  const linked = await db.execute(sql`SELECT count(*)::int AS n FROM ckm_organisations WHERE "organizationId" IS NOT NULL;`);
  console.log("Total ckm_organisations now linked:", (linked.rows ?? linked)[0]);

  const totalOrgs = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  console.log("Total canonical organizations (was 3359 before Stage 2):", (totalOrgs.rows ?? totalOrgs)[0]);

  const sample = await db.execute(sql`
    SELECT "subjectId", "reason", "confidenceScore" FROM organization_dedup_review
    WHERE status = 'pending' ORDER BY "confidenceScore" DESC LIMIT 5;
  `);
  console.log("Sample review-queue entries:", JSON.stringify(sample.rows ?? sample, null, 2));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
