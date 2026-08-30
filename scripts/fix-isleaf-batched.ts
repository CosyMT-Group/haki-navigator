import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");
  // Single batched statement instead of one round-trip per row -- the prior
  // per-row loop exhausted the pooled connection's 15s checkout timeout.
  await db.execute(sql`
    UPDATE organization_sector_taxonomy t
    SET "isLeaf" = NOT EXISTS (
      SELECT 1 FROM organization_sector_taxonomy c WHERE c."parentSlug" = t.slug
    );
  `);
  const check = await db.execute(sql`SELECT "isLeaf", count(*)::int as count FROM organization_sector_taxonomy GROUP BY "isLeaf";`);
  console.log("isLeaf distribution:", JSON.stringify(check.rows ?? check));
  process.exit(0);
}
main().catch((err) => { console.error("FAILED:", err); process.exit(1); });
