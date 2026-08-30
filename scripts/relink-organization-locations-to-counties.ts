import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Re-runs the county-name match now that all 47 real counties exist (Stage
// 4's original pass could only ever match Nairobi/Mombasa/Kisumu -- the only
// 3 that existed then). Normalizes punctuation/hyphenation differences
// ("Trans-Nzoia" vs "Trans Nzoia", "Murang'a" apostrophe variants) so real
// county names aren't missed on a technicality.
function normExpr(col: string) {
  return `lower(regexp_replace(${col}, '[^a-zA-Z0-9]+', '', 'g'))`;
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const before = await db.execute(sql`SELECT count(*)::int AS n FROM organization_locations WHERE "administrativeAreaId" IS NOT NULL;`);
  console.log("Locations with a county link before:", (before.rows ?? before)[0]);

  const r = await db.execute(sql.raw(`
    UPDATE organization_locations l
    SET "administrativeAreaId" = j.id
    FROM business_profiles b
    JOIN jurisdiction_administrative_levels j
      ON ${normExpr("j.name")} = ${normExpr("b.county")}
      OR ${normExpr("j.name")} = ${normExpr("b.county || ' County'")}
    WHERE l."organizationId" = b."organizationId" AND b.county IS NOT NULL
      AND (l."administrativeAreaId" IS NULL OR l."administrativeAreaId" != j.id);
  `));
  console.log("Rows updated/linked:", (r as any).rowCount ?? "done");

  const after = await db.execute(sql`SELECT count(*)::int AS n FROM organization_locations WHERE "administrativeAreaId" IS NOT NULL;`);
  console.log("Locations with a county link after:", (after.rows ?? after)[0]);

  const distribution = await db.execute(sql`
    SELECT j.name, count(*)::int AS n FROM organization_locations l
    JOIN jurisdiction_administrative_levels j ON j.id = l."administrativeAreaId"
    GROUP BY j.name ORDER BY n DESC LIMIT 15;
  `);
  console.log("New distribution:", JSON.stringify(distribution.rows ?? distribution, null, 1));

  const stillUnmatched = await db.execute(sql`
    SELECT DISTINCT b.county, count(*)::int AS n FROM business_profiles b
    JOIN organization_locations l ON l."organizationId" = b."organizationId"
    WHERE l."administrativeAreaId" IS NULL AND b.county IS NOT NULL
    GROUP BY b.county ORDER BY n DESC LIMIT 10;
  `);
  console.log("Still unmatched county text values (real data-quality gaps, not guessed):", JSON.stringify(stillUnmatched.rows ?? stillUnmatched, null, 1));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
