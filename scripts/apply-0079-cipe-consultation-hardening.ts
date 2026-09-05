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

  const preCheck = await db.execute(sql`
    SELECT
      (SELECT count(*)::int FROM consultations WHERE mode = 'community_pulse') AS community_pulse_rows,
      (SELECT count(*)::int FROM participation_responses) AS response_rows,
      (SELECT count(*)::int FROM cipe_memoranda) AS memoranda_rows;
  `);
  const pre = ((preCheck as any).rows ?? preCheck)[0];
  console.log("Pre-migration counts:", pre);
  if (pre.response_rows > 0 || pre.memoranda_rows > 0) {
    throw new Error("Refusing to proceed -- expected 0 participation_responses/cipe_memoranda rows, found real data. Re-verify the migration's assumptions before running.");
  }

  const filePath = path.join(process.cwd(), "drizzle", "migrations", "0079_cipe_consultation_hardening.sql");
  const rawSql = fs.readFileSync(filePath, "utf-8");
  await db.execute(sql.raw(rawSql));
  console.log("Migration 0079 applied.");

  const postCheck = await db.execute(sql`SELECT count(*)::int AS n FROM consultations;`);
  console.log("consultations row count after migration (must be unchanged, 6):", ((postCheck as any).rows ?? postCheck)[0].n);

  const triggers = await db.execute(sql`
    SELECT event_object_table, trigger_name FROM information_schema.triggers
    WHERE trigger_schema = 'public' AND event_object_table IN
      ('consultations','participation_responses','response_answers','response_receipts','cipe_memoranda','aggregate_publications','consultation_corrections','consultation_audit_events')
    ORDER BY event_object_table, trigger_name;
  `);
  console.log("Triggers now present:", JSON.stringify((triggers as any).rows ?? triggers, null, 2));
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
