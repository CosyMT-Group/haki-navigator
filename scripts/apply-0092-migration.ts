import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { readFileSync } from "fs";
import { resolve } from "path";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1000) throw new Error("Refusing to proceed -- wrong database.");

  const exists = await db.execute(sql`
    SELECT EXISTS (
      SELECT FROM information_schema.tables WHERE table_name = 'business_events'
    ) AS "exists";
  `);
  const alreadyExists = ((exists.rows ?? exists)[0] as any).exists === true;
  console.log("BEFORE -- business_events table exists:", alreadyExists);

  if (alreadyExists) {
    console.log("Already applied -- business_events table already exists. Skipping.");
    process.exit(0);
  }

  const file = resolve(process.cwd(), "drizzle/migrations/0092_business_events.sql");
  const raw = readFileSync(file, "utf8");
  await db.execute(sql.raw(raw));
  console.log("Applied 0092.");

  const afterCount = await db.execute(sql`SELECT count(*)::int AS n FROM "business_events";`);
  console.log("AFTER -- business_events row count (expect 0, honest empty start):", ((afterCount.rows ?? afterCount)[0] as any).n);

  const cols = await db.execute(sql`
    SELECT column_name, data_type, is_nullable FROM information_schema.columns
    WHERE table_name = 'business_events' ORDER BY ordinal_position;
  `);
  console.log("AFTER -- business_events columns:", JSON.stringify(cols.rows ?? cols));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
