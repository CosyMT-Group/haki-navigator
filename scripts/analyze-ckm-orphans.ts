import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Read-only calibration query before writing the real resolution script --
// how many of the 245 orphaned ckm_organisations rows have a credible
// existing canonical organization to link to, vs. genuinely needing a new
// organizations row created for them.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const total = await db.execute(sql`SELECT count(*)::int AS n FROM ckm_organisations WHERE "organizationId" IS NULL;`);
  console.log("Total orphaned ckm_organisations:", (total.rows ?? total)[0]);

  const exact = await db.execute(sql`
    SELECT count(*)::int AS n
    FROM ckm_organisations c
    WHERE c."organizationId" IS NULL
      AND EXISTS (SELECT 1 FROM organization_names n WHERE n."normalizedName" = lower(immutable_unaccent(c.name)));
  `);
  console.log("Exact normalized-name match against organization_names:", (exact.rows ?? exact)[0]);

  const fuzzy = await db.execute(sql`
    SELECT c.id, c.name, c.acronym,
      (SELECT n."organizationId" FROM organization_names n
       WHERE similarity(n."normalizedName", lower(immutable_unaccent(c.name))) > 0.5
       ORDER BY similarity(n."normalizedName", lower(immutable_unaccent(c.name))) DESC LIMIT 1) AS best_match_org,
      (SELECT max(similarity(n."normalizedName", lower(immutable_unaccent(c.name)))) FROM organization_names n) AS best_score
    FROM ckm_organisations c
    WHERE c."organizationId" IS NULL
      AND NOT EXISTS (SELECT 1 FROM organization_names n WHERE n."normalizedName" = lower(immutable_unaccent(c.name)))
    ORDER BY best_score DESC NULLS LAST
    LIMIT 30;
  `);
  console.log("Top fuzzy candidates among non-exact orphans (sample):", JSON.stringify(fuzzy.rows ?? fuzzy, null, 2));

  const noMatchCount = await db.execute(sql`
    SELECT count(*)::int AS n
    FROM ckm_organisations c
    WHERE c."organizationId" IS NULL
      AND NOT EXISTS (
        SELECT 1 FROM organization_names n
        WHERE similarity(n."normalizedName", lower(immutable_unaccent(c.name))) > 0.5
      );
  `);
  console.log("Orphans with NO candidate above 0.5 similarity (likely genuinely new):", (noMatchCount.rows ?? noMatchCount)[0]);

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
