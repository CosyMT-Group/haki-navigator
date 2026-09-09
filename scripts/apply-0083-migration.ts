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

  const existing = await db.execute(sql`SELECT to_regclass('public.civic_theme_analyses') AS t;`);
  const already = ((existing.rows ?? existing)[0] as any).t !== null;
  if (already) {
    console.log("civic_theme_analyses already exists -- nothing to do.");
    process.exit(0);
  }

  const file = resolve(process.cwd(), "drizzle/migrations/0083_civic_theme_analyses.sql");
  const raw = readFileSync(file, "utf8");
  await db.execute(sql.raw(raw));
  console.log("Applied 0083.");

  const check = await db.execute(sql`SELECT to_regclass('public.civic_theme_analyses') AS t;`);
  console.log("Table now exists:", JSON.stringify(check.rows ?? check));
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
