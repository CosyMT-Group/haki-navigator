import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  await db.execute(sql`ALTER TABLE organization_sector_taxonomy ADD COLUMN IF NOT EXISTS "level" integer NOT NULL DEFAULT 0;`);
  await db.execute(sql`ALTER TABLE organization_sector_taxonomy ADD COLUMN IF NOT EXISTS "description" text;`);
  await db.execute(sql`ALTER TABLE organization_sector_taxonomy ADD COLUMN IF NOT EXISTS "isActive" boolean NOT NULL DEFAULT true;`);
  await db.execute(sql`ALTER TABLE organization_sector_taxonomy ADD COLUMN IF NOT EXISTS "sortOrder" integer NOT NULL DEFAULT 0;`);
  await db.execute(sql`ALTER TABLE organization_sector_taxonomy ADD COLUMN IF NOT EXISTS "isLeaf" boolean NOT NULL DEFAULT true;`);
  await db.execute(sql`ALTER TABLE organization_sector_taxonomy ADD COLUMN IF NOT EXISTS "metadata" json;`);
  await db.execute(sql`ALTER TABLE business_profiles ADD COLUMN IF NOT EXISTS "sectorTaxonomyId" integer REFERENCES organization_sector_taxonomy(id) ON DELETE SET NULL;`);
  await db.execute(sql`ALTER TABLE ckm_organisations ADD COLUMN IF NOT EXISTS "sectorTaxonomyId" integer REFERENCES organization_sector_taxonomy(id) ON DELETE SET NULL;`);
  await db.execute(sql`ALTER TABLE institutions ADD COLUMN IF NOT EXISTS "sectorTaxonomyId" integer REFERENCES organization_sector_taxonomy(id) ON DELETE SET NULL;`);

  const cols = await db.execute(sql`
    SELECT table_name, column_name FROM information_schema.columns
    WHERE (table_name = 'organization_sector_taxonomy' AND column_name IN ('level','description','isActive','sortOrder','isLeaf','metadata'))
       OR (table_name IN ('business_profiles','ckm_organisations','institutions') AND column_name = 'sectorTaxonomyId')
    ORDER BY table_name, column_name;
  `);
  console.log("Verification:", JSON.stringify(cols.rows ?? cols));
  process.exit(0);
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
