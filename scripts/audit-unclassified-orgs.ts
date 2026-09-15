import "dotenv/config";
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");

  const totalActive = await db.execute(sql`
    SELECT count(*)::int AS n FROM business_profiles WHERE "isActive" = true
  `);
  console.log("Total active business_profiles:", (totalActive.rows ?? totalActive)[0]);

  const unclassified = await db.execute(sql`
    SELECT bp."organizationId", bp.category, bp.industry, count(*)::int AS n
    FROM business_profiles bp
    WHERE bp."isActive" = true
      AND bp."organizationId" IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM organization_classifications oc
        WHERE oc."organizationId" = bp."organizationId" AND oc."isPrimary" = true
      )
    GROUP BY bp.category, bp.industry, bp."organizationId"
  `);
  const rows = (unclassified.rows ?? unclassified) as any[];
  console.log(`\nTotal active orgs with NO primary organization_classifications row: ${rows.length}`);

  const byCategory: Record<string, number> = {};
  for (const r of rows) {
    const cat = r.category || "(no category)";
    byCategory[cat] = (byCategory[cat] || 0) + 1;
  }
  console.log("\nBreakdown by raw category text:");
  for (const [cat, n] of Object.entries(byCategory).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${cat}: ${n}`);
  }
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
