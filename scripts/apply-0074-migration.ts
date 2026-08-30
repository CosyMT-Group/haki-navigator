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

  const file = resolve(process.cwd(), "drizzle/migrations/0074_fix_organizationid_fk_delete_action.sql");
  const raw = readFileSync(file, "utf8");
  await db.execute(sql.raw(raw));
  console.log("Applied 0074.");

  const check = await db.execute(sql`
    SELECT conname, conrelid::regclass AS table_name, confdeltype
    FROM pg_constraint
    WHERE conrelid IN ('business_profiles'::regclass, 'institutions'::regclass) AND contype = 'f'
    AND confrelid = 'organizations'::regclass;
  `);
  console.log("FK actions now (should both be 'c' = cascade):", JSON.stringify(check.rows ?? check));
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
