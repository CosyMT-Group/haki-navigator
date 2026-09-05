import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";
import fs from "fs";
import path from "path";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  const orgCount = ((sanity as any).rows ?? sanity)[0].n;
  if (orgCount < 100) throw new Error(`Refusing to proceed -- wrong database (organizations count = ${orgCount}).`);
  console.log("Sanity check passed: organizations count =", orgCount);

  const filePath = path.join(process.cwd(), "drizzle", "migrations", "0078_civic_engagement_index.sql");
  const rawSql = fs.readFileSync(filePath, "utf-8");
  await db.execute(sql.raw(rawSql));
  console.log("Migration 0078 applied.");

  const cols = await db.execute(sql`
    SELECT column_name FROM information_schema.columns WHERE table_name = 'civic_engagement_index' ORDER BY ordinal_position;
  `);
  console.log("civic_engagement_index columns:", JSON.stringify((cols as any).rows ?? cols, null, 2));
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
