import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");
  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1000) throw new Error("Refusing to proceed -- wrong database.");

  await db.execute(sql`ALTER TABLE "business_service_offerings" ADD COLUMN IF NOT EXISTS "imageUrl" varchar(512);`);
  const check = await db.execute(sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'business_service_offerings' AND column_name = 'imageUrl';`);
  console.log("Column present:", (check.rows ?? check).length > 0);
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
