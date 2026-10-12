/**
 * One-time (idempotent, safely re-runnable) backfill: seeds
 * organization_sector_taxonomy from the real, live distinct values of
 * business_profiles.category/subcategory, then populates the new nullable
 * sectorCategoryId/sectorSubcategoryId FK columns by exact-matching those
 * free-text values against the taxonomy it just created.
 *
 * Every taxonomy row corresponds to a value an organization was actually
 * classified with -- nothing invented, nothing fuzzy-merged. isCurated is
 * set only for the top-level categories whose label exactly matches a real
 * ECOSYSTEMS.categoryName (client/src/lib/ecosystemIntelligence.ts).
 *
 * Not wired into server/seeds -- run manually: npx tsx server/scripts/backfillOrganizationSectorTaxonomy.ts
 */
import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { sql } from "drizzle-orm";
import { businessProfiles, organizationSectorTaxonomy } from "../../drizzle/schema";

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// Two genuinely distinct real strings can slugify to the same base (e.g.
// "Insurance — Reinsurance" and "Insurance & Reinsurance" both reduce to
// "insurance-reinsurance") -- a real fragmentation case, not noise.
// Disambiguate rather than silently dropping one via ON CONFLICT DO
// NOTHING: reuse the base slug for a label seen before, otherwise append
// -2, -3... for a genuinely different label that happens to collide.
function resolveSlug(base: string, label: string, slugToLabel: Map<string, string>): string {
  if (!slugToLabel.has(base) || slugToLabel.get(base) === label) return base;
  let n = 2;
  let candidate = `${base}-${n}`;
  while (slugToLabel.has(candidate) && slugToLabel.get(candidate) !== label) {
    n++;
    candidate = `${base}-${n}`;
  }
  return candidate;
}

// The platform's real, editorially-defined sector taxonomy
// (client/src/lib/ecosystemIntelligence.ts ECOSYSTEMS[*].categoryName).
// Exact-match only -- e.g. live "Manufacturing & Industry" and
// "Legal & Governance" deliberately do NOT match "Manufacturing"/"Legal"
// here; they stay isCurated=false rather than being silently merged.
const CURATED_CATEGORY_LABELS = new Set([
  "Government-owned businesses", "Healthcare", "Finance", "Education",
  "Construction", "Agriculture", "Manufacturing", "Technology", "Legal",
  "Mining", "Environment", "NGOs",
]);

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL || process.env.CANONICAL_DATABASE_URL });
  const db = drizzle(pool);

  const rows = await db
    .select({ category: businessProfiles.category, subcategory: businessProfiles.subcategory })
    .from(businessProfiles);
  console.log(`Loaded ${rows.length} business_profiles rows`);

  const categorySet = new Map<string, string>(); // slug -> label
  const categoryLabelToSlug = new Map<string, string>(); // label -> slug (parent lookup for subcategories)
  const subcategorySet = new Map<string, { parentSlug: string; label: string }>(); // slug -> {parentSlug, label}

  for (const r of rows) {
    if (r.category && r.category.trim()) {
      let catSlug = categoryLabelToSlug.get(r.category);
      if (!catSlug) {
        catSlug = resolveSlug(slugify(r.category), r.category, categorySet);
        categorySet.set(catSlug, r.category);
        categoryLabelToSlug.set(r.category, catSlug);
      }
      if (r.subcategory && r.subcategory.trim()) {
        const subBase = `${catSlug}__${slugify(r.subcategory)}`;
        const existingForParent = new Map(
          [...subcategorySet].filter(([, v]) => v.parentSlug === catSlug).map(([k, v]) => [k, v.label])
        );
        const subSlug = resolveSlug(subBase, r.subcategory, existingForParent);
        if (!subcategorySet.has(subSlug)) subcategorySet.set(subSlug, { parentSlug: catSlug, label: r.subcategory });
      }
    }
  }
  console.log(`Distinct categories: ${categorySet.size}, distinct (category,subcategory) pairs: ${subcategorySet.size}`);

  let curatedCount = 0;
  for (const [slug, label] of categorySet) {
    const isCurated = CURATED_CATEGORY_LABELS.has(label);
    if (isCurated) curatedCount++;
    await db.insert(organizationSectorTaxonomy)
      .values({ slug, parentSlug: null, label, isCurated })
      .onConflictDoNothing({ target: organizationSectorTaxonomy.slug });
  }
  for (const [slug, { parentSlug, label }] of subcategorySet) {
    await db.insert(organizationSectorTaxonomy)
      .values({ slug, parentSlug, label, isCurated: false })
      .onConflictDoNothing({ target: organizationSectorTaxonomy.slug });
  }
  console.log(`Taxonomy seeded: ${categorySet.size} categories (${curatedCount} curated), ${subcategorySet.size} subcategories`);

  // Single-shot, atomic backfill via exact-label join -- far faster and
  // safer than a per-row update loop.
  await db.execute(sql`
    UPDATE business_profiles bp
    SET "sectorCategoryId" = t.id
    FROM organization_sector_taxonomy t
    WHERE t."parentSlug" IS NULL AND t.label = bp.category
  `);
  await db.execute(sql`
    UPDATE business_profiles bp
    SET "sectorSubcategoryId" = t.id
    FROM organization_sector_taxonomy t
    JOIN organization_sector_taxonomy parent ON parent.slug = t."parentSlug"
    WHERE t.label = bp.subcategory AND parent.label = bp.category
  `);

  const catResult: any = await db.execute(sql`
    SELECT count(*) FILTER (WHERE category IS NOT NULL AND category <> '') AS total,
           count(*) FILTER (WHERE category IS NOT NULL AND category <> '' AND "sectorCategoryId" IS NOT NULL) AS matched
    FROM business_profiles
  `);
  const subResult: any = await db.execute(sql`
    SELECT count(*) FILTER (WHERE subcategory IS NOT NULL AND subcategory <> '') AS total,
           count(*) FILTER (WHERE subcategory IS NOT NULL AND subcategory <> '' AND "sectorSubcategoryId" IS NOT NULL) AS matched
    FROM business_profiles
  `);
  const catStats = catResult.rows[0];
  const subStats = subResult.rows[0];

  console.log("\nReconciliation report:");
  console.log(`  Category backfill:    ${catStats.matched} / ${catStats.total} matched`);
  console.log(`  Subcategory backfill: ${subStats.matched} / ${subStats.total} matched`);

  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
