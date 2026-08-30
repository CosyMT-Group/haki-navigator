import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { seedOrganizationSectorTaxonomy } from "../server/seeds/organizationSectorTaxonomy";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");
  await seedOrganizationSectorTaxonomy(db);
  const counts = await db.execute(sql`
    SELECT level, count(*)::int as count FROM organization_sector_taxonomy GROUP BY level ORDER BY level;
  `);
  console.log("Row counts by level:", JSON.stringify(counts.rows ?? counts));
  const total = await db.execute(sql`SELECT count(*)::int as count FROM organization_sector_taxonomy;`);
  console.log("Total rows:", JSON.stringify(total.rows ?? total));
  process.exit(0);
}
main().catch((err) => { console.error("FAILED:", err); process.exit(1); });
