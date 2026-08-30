import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Frontend orchestration directive: Government's taxonomy was missing a
// Parliament/Legislature branch entirely, even though real Parliament
// organizations already exist in the database (National Assembly of Kenya,
// Senate of Kenya, Parliamentary Service Commission, Parliamentary Budget
// Office) -- they were just sitting unclassified below the Level-0 sector
// root. Kenya's Constitution (Chapter Eight) establishes Parliament as its
// own arm of government, co-equal with the Executive and Judiciary -- this
// adds that real, missing branch and classifies the real orgs onto it.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  await db.execute(sql`
    INSERT INTO organization_sector_taxonomy (slug, "parentSlug", label, level, description, "isLeaf", "sortOrder")
    VALUES ('government-legislature', 'government-public-administration', 'Parliament & Legislature', 1,
      'Kenya''s bicameral Parliament (National Assembly and Senate) and its constitutionally established service institutions.', false, 1)
    ON CONFLICT (slug) DO NOTHING;
  `);
  await db.execute(sql`
    INSERT INTO organization_sector_taxonomy (slug, "parentSlug", label, level, "isLeaf", "sortOrder") VALUES
      ('government-legislature-national-assembly', 'government-legislature', 'National Assembly', 2, true, 1),
      ('government-legislature-senate', 'government-legislature', 'Senate', 2, true, 2),
      ('government-legislature-service-institutions', 'government-legislature', 'Parliamentary Service Institutions', 2, true, 3)
    ON CONFLICT (slug) DO NOTHING;
  `);
  await db.execute(sql`UPDATE organization_sector_taxonomy SET "isLeaf" = false WHERE slug = 'government-legislature';`);
  console.log("Parliament/Legislature branch created.");

  const assignments: Array<{ namePattern: string; slug: string }> = [
    { namePattern: "National Assembly of Kenya", slug: "government-legislature-national-assembly" },
    { namePattern: "Senate of Kenya", slug: "government-legislature-senate" },
    { namePattern: "Parliamentary Service Commission", slug: "government-legislature-service-institutions" },
    { namePattern: "Parliamentary Budget Office", slug: "government-legislature-service-institutions" },
  ];

  for (const a of assignments) {
    const node = await db.execute(sql`SELECT id FROM organization_sector_taxonomy WHERE slug = ${a.slug} LIMIT 1;`);
    const nodeId = ((node.rows ?? node)[0] as { id: number } | undefined)?.id;
    if (!nodeId) { console.log(`SKIP -- node ${a.slug} not found`); continue; }

    for (const table of ["business_profiles", "ckm_organisations"] as const) {
      await db.execute(sql.raw(`
        UPDATE ${table} SET "sectorTaxonomyId" = ${nodeId}, "updatedAt" = now()
        WHERE name ILIKE '${a.namePattern.replace(/'/g, "''")}';
      `));
    }
    const orgIdRows = await db.execute(sql.raw(`
      SELECT "organizationId" FROM business_profiles WHERE name ILIKE '${a.namePattern.replace(/'/g, "''")}' AND "organizationId" IS NOT NULL
      UNION SELECT "organizationId" FROM ckm_organisations WHERE name ILIKE '${a.namePattern.replace(/'/g, "''")}' AND "organizationId" IS NOT NULL;
    `));
    for (const row of (orgIdRows.rows ?? orgIdRows) as any[]) {
      // Refining an existing (coarser, sector-root-level) primary
      // classification to this more specific node -- clear the old primary
      // flag first so the partial unique index (at most one isPrimary=true
      // per org) isn't violated, then insert/promote the specific one.
      await db.execute(sql`
        UPDATE organization_classifications SET "isPrimary" = false
        WHERE "organizationId" = ${row.organizationId} AND "isPrimary" = true AND "taxonomyNodeId" != ${nodeId};
      `);
      await db.execute(sql`
        INSERT INTO organization_classifications ("organizationId", "taxonomyNodeId", "isPrimary", "classifiedBy")
        VALUES (${row.organizationId}, ${nodeId}, true, 'system')
        ON CONFLICT ("organizationId", "taxonomyNodeId") DO UPDATE SET "isPrimary" = true;
      `);
    }
    console.log(`Classified "${a.namePattern}" -> ${a.slug}`);
  }

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
