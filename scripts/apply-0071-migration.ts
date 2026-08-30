import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  // Re-verify we're actually on the real managed Postgres, not a silent
  // PGlite fallback (this session's own recurring gotcha) -- confirm a
  // known live row count before altering anything.
  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  const n = (sanity.rows ?? sanity)[0] as any;
  if (!n || n.n < 1000) throw new Error(`Refusing to proceed -- organizations count is ${n?.n}, expected ~3439. Likely on the wrong database.`);
  console.log("Sanity check passed, organizations count:", n.n);

  // Executed as two separate statements (not one multi-statement raw query)
  // for portability -- PGlite's prepared-statement parser rejects multiple
  // commands in one call even though real Postgres' simple query protocol
  // accepts it, and this project has been bitten before by scripts that
  // silently ran against a PGlite fallback instead of erroring loudly.
  await db.execute(sql`ALTER TABLE business_profiles ALTER COLUMN "organizationId" SET NOT NULL;`);
  await db.execute(sql`ALTER TABLE institutions ALTER COLUMN "organizationId" SET NOT NULL;`);
  console.log("Applied 0071.");

  const cols = await db.execute(sql`
    SELECT table_name, is_nullable FROM information_schema.columns
    WHERE table_name IN ('business_profiles', 'institutions', 'ckm_organisations') AND column_name = 'organizationId';
  `);
  console.log(JSON.stringify(cols.rows ?? cols));
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
