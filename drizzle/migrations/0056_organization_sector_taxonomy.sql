-- Canonical organization-sector taxonomy. Directory forensic investigation
-- follow-up: business_profiles.category/subcategory were uncontrolled free
-- text (58 distinct categories, 357 distinct category+subcategory pairs
-- live). taxonomy_categories was checked and found to be a different domain
-- (citizen situations/journeys), not organization sectors -- normalizing
-- against it would have corrupted an unrelated taxonomy. This table gives
-- every real category/subcategory value a stable id instead. Seeding and
-- backfill are done by a one-time script (not embedded here), so a real
-- verification run is required rather than a silently-swallowed migration
-- error.
CREATE TABLE IF NOT EXISTS "organization_sector_taxonomy" (
  "id" SERIAL PRIMARY KEY,
  "slug" varchar(160) NOT NULL UNIQUE,
  "parentSlug" varchar(160),
  "label" varchar(255) NOT NULL,
  "jurisdiction" varchar(8) NOT NULL DEFAULT 'KE',
  "isCurated" boolean NOT NULL DEFAULT FALSE,
  "createdAt" timestamp DEFAULT NOW() NOT NULL,
  "updatedAt" timestamp DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS "organization_sector_taxonomy_parent_idx" ON "organization_sector_taxonomy" ("parentSlug");
