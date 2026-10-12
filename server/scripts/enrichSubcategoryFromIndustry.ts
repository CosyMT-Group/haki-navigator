/**
 * One-time (idempotent, safely re-runnable) enrichment, run AFTER
 * backfillOrganizationSectorTaxonomy.ts.
 *
 * Organization Intelligence audit finding: the original taxonomy backfill
 * only matched organizations whose business_profiles.subcategory was
 * already populated -- but across every sector, the large majority of
 * organizations had subcategory = NULL while a real, specific classification
 * signal already existed in business_profiles.industry (e.g. "SACCO",
 * "Digital Credit Provider", "Life Insurer"), never propagated. That's why
 * Finance's real structure page showed 954 organizations at the top level
 * but every one of its 5 curated subcategory rows read 0 -- 868 of those
 * 954 organizations were sitting in industry-classified limbo the taxonomy
 * join never looked at.
 *
 * This does two real, evidence-based (never invented) things:
 *
 * 1. Separates attribute from classification. ~39 organizations across 8+
 *    sectors had subcategory values like "NSE Listed — Insurance" or
 *    "BRS Company — Commercial Bank" -- a real regulatory/listing ATTRIBUTE
 *    baked into a fake sibling classification label, duplicating the
 *    organization's real type ("Insurance", "Commercial Bank") under a
 *    different taxonomy node than the same real type without the prefix.
 *    Strips the prefix into the new nseListed/brsRegistered boolean columns
 *    (migration 0060) and leaves the real type as the subcategory.
 *
 * 2. Promotes industry -> subcategory wherever subcategory is still null
 *    but industry has a real value on record, with light, generic text
 *    normalization (Title Case for ALL-CAPS source values, with a small
 *    fixed acronym allowlist preserved) -- not sector-specific mapping
 *    tables, so the same rule applies uniformly to every sector.
 *
 * Where subcategory AND industry are both null, nothing is written --
 * an explicit unresolved state, not a fabricated one.
 *
 * After both steps, re-derives organization_sector_taxonomy child nodes for
 * any newly-introduced (category, subcategory) pair (reusing the parent
 * insert-if-missing logic backfillOrganizationSectorTaxonomy.ts already
 * established) and re-runs its exact sectorCategoryId/sectorSubcategoryId
 * FK backfill so every UI count reads live off the corrected data.
 *
 * Run manually: npx tsx server/scripts/enrichSubcategoryFromIndustry.ts
 */
import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { sql } from "drizzle-orm";

// A tiny, generic (not sector-specific) allowlist of real acronyms that an
// ALL-CAPS -> Title Case pass would otherwise mangle (e.g. "SACCO" -> "Sacco").
const ACRONYM_FIXUPS: [RegExp, string][] = [
  [/\ySacco\y/g, "SACCO"],
  [/\yNgo\y/g, "NGO"],
];

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL || process.env.CANONICAL_DATABASE_URL });
  const db = drizzle(pool);

  // Step 1: attribute/classification separation.
  const nseResult: any = await db.execute(sql`
    UPDATE business_profiles
    SET "nseListed" = true,
        subcategory = regexp_replace(subcategory, '^NSE Listed — ', '')
    WHERE subcategory LIKE 'NSE Listed — %'
    RETURNING id
  `);
  const brsResult: any = await db.execute(sql`
    UPDATE business_profiles
    SET "brsRegistered" = true,
        subcategory = regexp_replace(subcategory, '^BRS Company — ', '')
    WHERE subcategory LIKE 'BRS Company — %'
    RETURNING id
  `);
  console.log(`Step 1: ${nseResult.rows.length} NSE Listed rows, ${brsResult.rows.length} BRS Company rows -- attribute extracted, real type kept as subcategory.`);

  // Step 2: industry -> subcategory promotion where subcategory is still null.
  let promoteQuery = sql`
    UPDATE business_profiles
    SET subcategory = CASE WHEN industry = upper(industry) THEN initcap(lower(industry)) ELSE trim(industry) END
    WHERE subcategory IS NULL AND industry IS NOT NULL AND trim(industry) <> ''
    RETURNING id
  `;
  const promoted: any = await db.execute(promoteQuery);
  console.log(`Step 2: ${promoted.rows.length} rows promoted from industry to subcategory.`);

  // Fix acronyms mangled by the Title Case pass above (generic, not
  // sector-specific -- runs across whatever rows now contain them).
  for (const [pattern, replacement] of ACRONYM_FIXUPS) {
    await db.execute(sql`
      UPDATE business_profiles
      SET subcategory = regexp_replace(subcategory, ${pattern.source}, ${replacement}, 'g')
      WHERE subcategory ~ ${pattern.source}
    `);
  }

  // Step 3: create any missing taxonomy child nodes for (category,
  // subcategory) pairs that now exist but have no taxonomy row yet.
  // Slug-collision-safe: two different real labels that reduce to the same
  // base slug within one parent get -2/-3 suffixes rather than colliding.
  const inserted: any = await db.execute(sql`
    WITH need_taxonomy AS (
      SELECT DISTINCT parent.slug AS parent_slug, bp.subcategory AS label,
             regexp_replace(lower(bp.subcategory), '[^a-z0-9]+', '-', 'g') AS base_slug
      FROM business_profiles bp
      JOIN organization_sector_taxonomy parent ON parent."parentSlug" IS NULL AND parent.label = bp.category
      WHERE bp.subcategory IS NOT NULL AND trim(bp.subcategory) <> ''
        AND NOT EXISTS (
          SELECT 1 FROM organization_sector_taxonomy t
          WHERE t."parentSlug" = parent.slug AND t.label = bp.subcategory
        )
    ),
    numbered AS (
      SELECT *, row_number() OVER (PARTITION BY parent_slug, base_slug ORDER BY label) AS rn
      FROM need_taxonomy
    )
    INSERT INTO organization_sector_taxonomy (slug, "parentSlug", label, "isCurated")
    SELECT parent_slug || '__' || base_slug || (CASE WHEN rn = 1 THEN '' ELSE '-' || rn END), parent_slug, label, false
    FROM numbered
    ON CONFLICT (slug) DO NOTHING
    RETURNING slug
  `);
  console.log(`Step 3: ${inserted.rows.length} new taxonomy child nodes created from real subcategory data.`);

  // Step 4: re-run the FK backfill (identical to backfillOrganizationSectorTaxonomy.ts).
  await db.execute(sql`
    UPDATE business_profiles bp
    SET "sectorCategoryId" = t.id
    FROM organization_sector_taxonomy t
    WHERE t."parentSlug" IS NULL AND t.label = bp.category AND bp."sectorCategoryId" IS DISTINCT FROM t.id
  `);
  await db.execute(sql`
    UPDATE business_profiles bp
    SET "sectorSubcategoryId" = t.id
    FROM organization_sector_taxonomy t
    JOIN organization_sector_taxonomy parent ON parent.slug = t."parentSlug"
    WHERE t.label = bp.subcategory AND parent.label = bp.category
      AND bp."sectorSubcategoryId" IS DISTINCT FROM t.id
  `);

  const report: any = await db.execute(sql`
    SELECT
      count(*) FILTER (WHERE category IS NOT NULL AND category <> '') AS cat_total,
      count(*) FILTER (WHERE category IS NOT NULL AND category <> '' AND "sectorCategoryId" IS NOT NULL) AS cat_matched,
      count(*) FILTER (WHERE subcategory IS NOT NULL AND subcategory <> '') AS sub_total,
      count(*) FILTER (WHERE subcategory IS NOT NULL AND subcategory <> '' AND "sectorSubcategoryId" IS NOT NULL) AS sub_matched
    FROM business_profiles
  `);
  console.log("\nReconciliation report:", report.rows[0]);

  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
