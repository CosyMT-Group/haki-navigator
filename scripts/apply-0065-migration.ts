import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");
  await db.execute(sql`ALTER TABLE consultations ADD COLUMN IF NOT EXISTS "isDemo" boolean NOT NULL DEFAULT false;`);
  const cols = await db.execute(
    sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'consultations' AND column_name = 'isDemo';`
  );
  console.log("Verification:", JSON.stringify(cols.rows ?? cols));
  process.exit(0);
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
