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

  const filePath = path.join(process.cwd(), "drizzle", "migrations", "0076_cipe_research_projects_and_ussd.sql");
  const rawSql = fs.readFileSync(filePath, "utf-8");
  await db.execute(sql.raw(rawSql));
  console.log("Migration 0076 applied.");

  const triggers = await db.execute(sql`
    SELECT event_object_table, trigger_name, action_timing, event_manipulation
    FROM information_schema.triggers
    WHERE trigger_schema = 'public' AND event_object_table LIKE 'civic_research%'
    ORDER BY event_object_table, trigger_name;
  `);
  console.log("Triggers now present:", JSON.stringify((triggers as any).rows ?? triggers, null, 2));

  const cols = await db.execute(sql`
    SELECT column_name FROM information_schema.columns
    WHERE table_name = 'civic_polls' AND column_name IN ('researchProjectId');
  `);
  console.log("civic_polls new columns:", JSON.stringify((cols as any).rows ?? cols, null, 2));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
