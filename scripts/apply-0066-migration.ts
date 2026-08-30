import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");
  await db.execute(sql`ALTER TABLE consultations ADD COLUMN IF NOT EXISTS "category" varchar(128);`);
  await db.execute(sql`ALTER TABLE consultations ADD COLUMN IF NOT EXISTS "jurisdiction" varchar(128);`);
  await db.execute(sql`ALTER TABLE consultations ADD COLUMN IF NOT EXISTS "memorandaCount" integer NOT NULL DEFAULT 0;`);
  const cols = await db.execute(
    sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'consultations' AND column_name IN ('category','jurisdiction','memorandaCount');`
  );
  console.log("Verification:", JSON.stringify(cols.rows ?? cols));
  process.exit(0);
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
