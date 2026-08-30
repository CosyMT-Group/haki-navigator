import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  // One recursive CTE computes every row's real level from parentSlug in a
  // single round trip -- the per-row loop approach kept exhausting the
  // pooled connection's 15s checkout timeout on this table's ~740 rows.
  await db.execute(sql`
    WITH RECURSIVE tree AS (
      SELECT slug, 0 AS real_level
      FROM organization_sector_taxonomy
      WHERE "parentSlug" IS NULL
      UNION ALL
      SELECT t.slug, tree.real_level + 1
      FROM organization_sector_taxonomy t
      JOIN tree ON t."parentSlug" = tree.slug
    )
    UPDATE organization_sector_taxonomy o
    SET level = tree.real_level
    FROM tree
    WHERE o.slug = tree.slug AND o.level IS DISTINCT FROM tree.real_level;
  `);

  await db.execute(sql`
    UPDATE organization_sector_taxonomy t
    SET "isLeaf" = NOT EXISTS (SELECT 1 FROM organization_sector_taxonomy c WHERE c."parentSlug" = t.slug);
  `);

  const final = await db.execute(sql`SELECT level, count(*)::int as count FROM organization_sector_taxonomy GROUP BY level ORDER BY level;`);
  console.log("Final level distribution:", JSON.stringify(final.rows ?? final));
  const l0 = await db.execute(sql`SELECT label FROM organization_sector_taxonomy WHERE level = 0 ORDER BY "sortOrder", label;`);
  const l0list = (l0.rows ?? l0).map((r: any) => r.label);
  console.log("Final Level-0 count:", l0list.length);
  console.log("Final Level-0 sectors:", JSON.stringify(l0list, null, 1));

  const dangling = await db.execute(sql`
    SELECT t.slug FROM organization_sector_taxonomy t
    WHERE t."parentSlug" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM organization_sector_taxonomy p WHERE p.slug = t."parentSlug");
  `);
  console.log("Dangling parentSlug references:", JSON.stringify(dangling.rows ?? dangling));

  process.exit(0);
}
main().catch((err) => { console.error("FAILED:", err); process.exit(1); });
