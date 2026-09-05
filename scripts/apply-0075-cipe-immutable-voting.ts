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
  if (orgCount < 100) throw new Error(`Refusing to proceed -- wrong database (organizations count = ${orgCount}, expected 1000+).`);
  console.log("Sanity check passed: organizations count =", orgCount);

  const before = await db.execute(sql`SELECT count(*)::int AS n FROM civic_poll_responses;`);
  console.log("civic_poll_responses row count before migration:", ((before as any).rows ?? before)[0].n);

  const filePath = path.join(process.cwd(), "drizzle", "migrations", "0075_cipe_immutable_voting.sql");
  const rawSql = fs.readFileSync(filePath, "utf-8");

  await db.execute(sql.raw(rawSql));
  console.log("Migration 0075 applied.");

  const after = await db.execute(sql`SELECT count(*)::int AS n FROM civic_poll_responses;`);
  console.log("civic_poll_responses row count after migration:", ((after as any).rows ?? after)[0].n);

  const triggers = await db.execute(sql`
    SELECT event_object_table, trigger_name, action_timing, event_manipulation
    FROM information_schema.triggers
    WHERE trigger_schema = 'public' AND event_object_table LIKE 'civic_poll%'
    ORDER BY event_object_table, trigger_name;
  `);
  console.log("Triggers now present:", JSON.stringify((triggers as any).rows ?? triggers, null, 2));

  const hashCheck = await db.execute(sql`SELECT id, "integrityHash" FROM civic_poll_responses;`);
  console.log("integrityHash backfill result:", JSON.stringify((hashCheck as any).rows ?? hashCheck, null, 2));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
