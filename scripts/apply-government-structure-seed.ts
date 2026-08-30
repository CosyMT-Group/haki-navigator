import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { seedGovernmentStructure } from "../server/seeds/governmentStructure";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");
  await seedGovernmentStructure(db);
  const count = await db.execute(sql`SELECT count(*)::int as count FROM ckm_organisations;`);
  console.log("Total ckm_organisations rows now:", JSON.stringify(count.rows ?? count));
  process.exit(0);
}
main().catch((err) => { console.error("FAILED:", err); process.exit(1); });
