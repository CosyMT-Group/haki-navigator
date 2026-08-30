import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Frontend orchestration directive: government level (National/County) as
// its own dimension. Kenya's Constitution establishes exactly two levels of
// devolved government -- county-government branch orgs get 'county',
// national-branch orgs (ministries/state departments/commissions/judiciary/
// state corporations/legislature) get 'national'. Diplomatic missions and
// international organizations are deliberately NOT classified on this
// dimension at all -- they are foreign entities operating in Kenya, not
// part of Kenya's own government, and forcing them onto this dimension
// would misrepresent them.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const levels = await db.execute(sql`SELECT id, code FROM organization_government_levels;`);
  const levelId = new Map(((levels.rows ?? levels) as Array<{ id: number; code: string }>).map(r => [r.code, r.id]));

  const BRANCHES: Array<{ slugPrefix: string; levelCode: "national" | "county" }> = [
    { slugPrefix: "county-government", levelCode: "county" },
    { slugPrefix: "government-national-ministries", levelCode: "national" },
    { slugPrefix: "government-constitutional-commissions", levelCode: "national" },
    { slugPrefix: "government-judiciary", levelCode: "national" },
    { slugPrefix: "government-state-corporations", levelCode: "national" },
    { slugPrefix: "government-legislature", levelCode: "national" },
  ];

  let total = 0;
  for (const b of BRANCHES) {
    const lid = levelId.get(b.levelCode);
    if (!lid) continue;
    const result = await db.execute(sql.raw(`
      WITH RECURSIVE d AS (
        SELECT id, slug FROM organization_sector_taxonomy WHERE slug = '${b.slugPrefix}'
        UNION ALL
        SELECT t.id, t.slug FROM organization_sector_taxonomy t JOIN d ON t."parentSlug" = d.slug
      ),
      orgs AS (
        SELECT DISTINCT "organizationId" AS oid FROM ckm_organisations WHERE "sectorTaxonomyId" IN (SELECT id FROM d) AND "organizationId" IS NOT NULL
        UNION
        SELECT DISTINCT "organizationId" AS oid FROM business_profiles WHERE "sectorTaxonomyId" IN (SELECT id FROM d) AND "organizationId" IS NOT NULL
      )
      INSERT INTO organization_government_level_links ("organizationId", "governmentLevelId")
      SELECT oid, ${lid} FROM orgs
      ON CONFLICT ("organizationId", "governmentLevelId") DO NOTHING;
    `));
    const n = (result as any).rowCount ?? 0;
    console.log(`${b.slugPrefix} -> ${b.levelCode}: ${n} links`);
    total += n;
  }

  const finalCount = await db.execute(sql`SELECT count(*)::int AS n FROM organization_government_level_links;`);
  console.log("Total government-level links:", (finalCount.rows ?? finalCount)[0]);

  const byLevel = await db.execute(sql`
    SELECT l.label, count(*)::int AS n FROM organization_government_level_links k
    JOIN organization_government_levels l ON l.id = k."governmentLevelId"
    GROUP BY l.label ORDER BY n DESC;
  `);
  console.log("By level:", JSON.stringify(byLevel.rows ?? byLevel));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
