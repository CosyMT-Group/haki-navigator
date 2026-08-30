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
  const n = (sanity.rows ?? sanity)[0] as any;
  if (!n || n.n < 1000) throw new Error(`Refusing to proceed -- organizations count is ${n?.n}, expected ~3439+. Likely on the wrong database.`);
  console.log("Sanity check passed, organizations count:", n.n);

  const file = resolve(process.cwd(), "drizzle/migrations/0073_classification_dimensions.sql");
  const raw = readFileSync(file, "utf8");
  await db.execute(sql.raw(raw));
  console.log("Applied 0073.");

  const tables = await db.execute(sql`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name IN (
      'organization_institution_types','organization_institution_type_links',
      'organization_government_levels','organization_government_level_links'
    ) ORDER BY table_name;
  `);
  console.log("New tables:", (tables.rows ?? tables).map((r: any) => r.table_name));

  const levels = await db.execute(sql`SELECT * FROM organization_government_levels ORDER BY "sortOrder";`);
  console.log("Government levels seeded:", JSON.stringify(levels.rows ?? levels));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
