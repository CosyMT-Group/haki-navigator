import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Canonical Organization Architecture -- FK normalization, part 1.
// Backfills organization_names from every existing name-shaped column across
// organizations/business_profiles/ckm_organisations/institutions. Single
// batched INSERT...SELECT statements throughout (no per-row loops), per this
// project's own connection-pool-timeout lesson. Idempotent: every insert is
// guarded by a NOT EXISTS check against organization_names' current content,
// safe to re-run.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const before = await db.execute(sql`SELECT count(*)::int AS n FROM organization_names;`);
  console.log("organization_names rows before:", (before.rows ?? before)[0]);

  // 1. Primary name for every canonical organization -- canonicalName is
  // already what every existing consumer treats as the org's identity.
  const r1 = await db.execute(sql`
    INSERT INTO organization_names ("organizationId", "nameText", "nameType", "isPrimary")
    SELECT o.id, o."canonicalName", 'legal', true
    FROM organizations o
    WHERE o."canonicalName" IS NOT NULL AND o."canonicalName" <> ''
    ON CONFLICT ("organizationId") WHERE "isPrimary" = true DO NOTHING;
  `);
  console.log("Step 1 (canonicalName as primary):", (r1 as any).rowCount ?? "done");

  // 2. business_profiles.name / tradingName / acronym as additional aliases
  // for organizations already linked to a business profile.
  const r2 = await db.execute(sql`
    INSERT INTO organization_names ("organizationId", "nameText", "nameType", "isPrimary")
    SELECT b."organizationId", b.name, 'trading', false
    FROM business_profiles b
    WHERE b."organizationId" IS NOT NULL AND b.name IS NOT NULL AND b.name <> ''
      AND NOT EXISTS (SELECT 1 FROM organization_names n WHERE n."organizationId" = b."organizationId" AND n."nameText" = b.name);
  `);
  console.log("Step 2 (business_profiles.name):", (r2 as any).rowCount ?? "done");

  const r3 = await db.execute(sql`
    INSERT INTO organization_names ("organizationId", "nameText", "nameType", "isPrimary")
    SELECT b."organizationId", b."tradingName", 'trading', false
    FROM business_profiles b
    WHERE b."organizationId" IS NOT NULL AND b."tradingName" IS NOT NULL AND b."tradingName" <> ''
      AND NOT EXISTS (SELECT 1 FROM organization_names n WHERE n."organizationId" = b."organizationId" AND n."nameText" = b."tradingName");
  `);
  console.log("Step 3 (business_profiles.tradingName):", (r3 as any).rowCount ?? "done");

  const r4 = await db.execute(sql`
    INSERT INTO organization_names ("organizationId", "nameText", "nameType", "isPrimary")
    SELECT b."organizationId", b.acronym, 'acronym', false
    FROM business_profiles b
    WHERE b."organizationId" IS NOT NULL AND b.acronym IS NOT NULL AND b.acronym <> ''
      AND NOT EXISTS (SELECT 1 FROM organization_names n WHERE n."organizationId" = b."organizationId" AND n."nameText" = b.acronym);
  `);
  console.log("Step 4 (business_profiles.acronym):", (r4 as any).rowCount ?? "done");

  // alternativeNames is a JSON array column -- expand via a lateral join.
  const r5 = await db.execute(sql`
    INSERT INTO organization_names ("organizationId", "nameText", "nameType", "isPrimary")
    SELECT b."organizationId", alt.value, 'alias', false
    FROM business_profiles b,
         LATERAL json_array_elements_text(b."alternativeNames") AS alt(value)
    WHERE b."organizationId" IS NOT NULL AND b."alternativeNames" IS NOT NULL
      AND json_typeof(b."alternativeNames") = 'array'
      AND alt.value IS NOT NULL AND alt.value <> ''
      AND NOT EXISTS (SELECT 1 FROM organization_names n WHERE n."organizationId" = b."organizationId" AND n."nameText" = alt.value);
  `);
  console.log("Step 5 (business_profiles.alternativeNames[]):", (r5 as any).rowCount ?? "done");

  // 3. ckm_organisations.name / acronym for organizations already linked.
  const r6 = await db.execute(sql`
    INSERT INTO organization_names ("organizationId", "nameText", "nameType", "isPrimary")
    SELECT c."organizationId", c.name, 'trading', false
    FROM ckm_organisations c
    WHERE c."organizationId" IS NOT NULL AND c.name IS NOT NULL AND c.name <> ''
      AND NOT EXISTS (SELECT 1 FROM organization_names n WHERE n."organizationId" = c."organizationId" AND n."nameText" = c.name);
  `);
  console.log("Step 6 (ckm_organisations.name):", (r6 as any).rowCount ?? "done");

  const r7 = await db.execute(sql`
    INSERT INTO organization_names ("organizationId", "nameText", "nameType", "isPrimary")
    SELECT c."organizationId", c.acronym, 'acronym', false
    FROM ckm_organisations c
    WHERE c."organizationId" IS NOT NULL AND c.acronym IS NOT NULL AND c.acronym <> ''
      AND NOT EXISTS (SELECT 1 FROM organization_names n WHERE n."organizationId" = c."organizationId" AND n."nameText" = c.acronym);
  `);
  console.log("Step 7 (ckm_organisations.acronym):", (r7 as any).rowCount ?? "done");

  // 4. institutions.name for organizations already linked.
  const r8 = await db.execute(sql`
    INSERT INTO organization_names ("organizationId", "nameText", "nameType", "isPrimary")
    SELECT i."organizationId", i.name, 'trading', false
    FROM institutions i
    WHERE i."organizationId" IS NOT NULL AND i.name IS NOT NULL AND i.name <> ''
      AND NOT EXISTS (SELECT 1 FROM organization_names n WHERE n."organizationId" = i."organizationId" AND n."nameText" = i.name);
  `);
  console.log("Step 8 (institutions.name):", (r8 as any).rowCount ?? "done");

  const after = await db.execute(sql`SELECT count(*)::int AS n FROM organization_names;`);
  console.log("organization_names rows after:", (after.rows ?? after)[0]);

  const coverage = await db.execute(sql`
    SELECT
      (SELECT count(*)::int FROM organizations) AS total_orgs,
      (SELECT count(DISTINCT "organizationId")::int FROM organization_names) AS orgs_with_a_name,
      (SELECT count(*)::int FROM organizations o WHERE NOT EXISTS (SELECT 1 FROM organization_names n WHERE n."organizationId" = o.id)) AS orgs_missing_any_name;
  `);
  console.log("Coverage:", JSON.stringify((coverage.rows ?? coverage)[0]));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
