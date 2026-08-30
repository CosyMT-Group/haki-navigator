import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { readFileSync } from "fs";
import { resolve } from "path";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const file = resolve(process.cwd(), "drizzle/migrations/0070_canonical_organization_architecture.sql");
  const raw = readFileSync(file, "utf8");

  // A naive ";\n" splitter breaks on the dollar-quoted function body (it
  // contains its own embedded ";\n"). Instead, execute the whole file as one
  // raw, unparameterized query -- Postgres's simple query protocol (which
  // db.execute(sql.raw(...)) triggers for a query with no bind parameters)
  // natively supports multiple ;-separated statements in a single call, so
  // no manual splitting is needed at all.
  let err = 0;
  try {
    await db.execute(sql.raw(raw));
    console.log("Applied 0070 in a single multi-statement execution.");
  } catch (e: any) {
    const msg = e.message ?? String(e);
    if (msg.includes("already exists") || msg.includes("duplicate")) {
      console.log("Already applied (idempotent skip):", msg.slice(0, 200));
    } else {
      console.log("ERR:", msg.slice(0, 500));
      err++;
    }
  }

  const tables = await db.execute(sql`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name IN (
      'organization_names','organization_classifications','organization_locations',
      'organization_jurisdiction_coverage','organization_relationships','organization_services',
      'organization_contacts','organization_verifications','organization_sources',
      'organization_identifiers','organization_merge_map','organization_dedup_review'
    ) ORDER BY table_name;
  `);
  console.log("New tables confirmed live:", (tables.rows ?? tables).map((r: any) => r.table_name));

  const cols = await db.execute(sql`
    SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns
    WHERE table_name = 'organizations' AND column_name IN ('publicId','status');
  `);
  console.log("organizations new columns:", JSON.stringify(cols.rows ?? cols));

  const parentCol = await db.execute(sql`
    SELECT column_name FROM information_schema.columns
    WHERE table_name = 'jurisdiction_administrative_levels' AND column_name = 'parentId';
  `);
  console.log("jurisdiction_administrative_levels.parentId present:", (parentCol.rows ?? parentCol).length > 0);

  process.exit(err > 0 ? 1 : 0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
