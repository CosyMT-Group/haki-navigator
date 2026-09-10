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

  const file = resolve(process.cwd(), "drizzle/migrations/0090_emergency_report_idempotency_and_offline.sql");
  const raw = readFileSync(file, "utf8");
  await db.execute(sql.raw(raw));
  console.log("Applied 0090.");

  const check = await db.execute(sql`
    SELECT column_name FROM information_schema.columns WHERE table_name = 'incidents' AND column_name = 'idempotencyKey';
  `);
  console.log("incidents.idempotencyKey present:", JSON.stringify(check.rows ?? check));

  const idx = await db.execute(sql`SELECT indexname FROM pg_indexes WHERE indexname = 'incidents_idempotency_unique';`);
  console.log("unique index present:", JSON.stringify(idx.rows ?? idx));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
