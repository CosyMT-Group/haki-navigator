import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  const n = (sanity.rows ?? sanity)[0] as any;
  if (!n || n.n < 1000) throw new Error(`Refusing to proceed -- organizations count is ${n?.n}, expected ~3439. Likely on the wrong database.`);
  console.log("Sanity check passed, organizations count:", n.n);

  await db.execute(sql`ALTER TABLE organization_names ADD COLUMN IF NOT EXISTS "searchVector" tsvector GENERATED ALWAYS AS (to_tsvector('english', immutable_unaccent("nameText"))) STORED;`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS organization_names_search_vector_idx ON organization_names USING gin ("searchVector");`);
  console.log("Applied 0072.");

  const check = await db.execute(sql`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'organization_names' AND column_name = 'searchVector';`);
  console.log(JSON.stringify(check.rows ?? check));
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
