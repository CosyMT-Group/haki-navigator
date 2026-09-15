import "dotenv/config";
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// ckm_services was missing 8 columns that drizzle/schema.ts has declared
// since migrations 0002/0003 (both add the same columns -- likely a
// renumbering artifact) -- neither was ever applied against the live
// managed Postgres DB (this project's DB connection runs without
// automatic migrations, confirmed via the "[Database] Connected to
// managed PostgreSQL without automatic migrations or seeding" log line on
// every script run). Found while building the Government Services A-Z
// orchestration fix: any db.select().from(ckmServices) full-row query
// (including the pre-existing listServices endpoint) was silently
// throwing "column does not exist" and falling back to hardcoded
// VERIFIED_SERVICES placeholder data -- a real, previously undiscovered
// bug, not something this session introduced. IF NOT EXISTS on every
// column makes this safe to re-run.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");

  await db.execute(sql`ALTER TABLE ckm_services ADD COLUMN IF NOT EXISTS "digitalChannelUrl" text;`);
  await db.execute(sql`ALTER TABLE ckm_services ADD COLUMN IF NOT EXISTS "isFullyDigital" boolean DEFAULT false NOT NULL;`);
  await db.execute(sql`ALTER TABLE ckm_services ADD COLUMN IF NOT EXISTS "baseFeeAmount" numeric(10, 2) DEFAULT '0.00';`);
  await db.execute(sql`ALTER TABLE ckm_services ADD COLUMN IF NOT EXISTS "feeCurrency" varchar(3) DEFAULT 'KES';`);
  await db.execute(sql`ALTER TABLE ckm_services ADD COLUMN IF NOT EXISTS "estProcessingDays" integer DEFAULT 1;`);
  await db.execute(sql`ALTER TABLE ckm_services ADD COLUMN IF NOT EXISTS "requiredDocuments" json;`);
  await db.execute(sql`ALTER TABLE ckm_services ADD COLUMN IF NOT EXISTS "commonPitfalls" json;`);
  await db.execute(sql`ALTER TABLE ckm_services ADD COLUMN IF NOT EXISTS "alternativeServiceIds" json;`);

  console.log("Applied. Verifying...");
  const cols = await db.execute(sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'ckm_services' ORDER BY ordinal_position`);
  console.log(JSON.stringify((cols.rows ?? cols).map((r: any) => r.column_name)));

  const countCheck = await db.execute(sql`SELECT count(*)::int AS n FROM ckm_services`);
  console.log("ckm_services row count (unchanged, sanity check):", JSON.stringify(countCheck.rows ?? countCheck));
}
main().then(() => process.exit(0)).catch((e) => { console.error("FAILED:", e); process.exit(1); });
