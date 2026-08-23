-- Nullable FK bridge from business_profiles' free-text category/subcategory
-- to the new organization_sector_taxonomy table. Additive -- the existing
-- category/subcategory text columns are untouched and remain the display/
-- back-compat source; these are populated by a one-time backfill script.
ALTER TABLE business_profiles ADD COLUMN IF NOT EXISTS "sectorCategoryId" integer REFERENCES organization_sector_taxonomy(id) ON DELETE SET NULL;
ALTER TABLE business_profiles ADD COLUMN IF NOT EXISTS "sectorSubcategoryId" integer REFERENCES organization_sector_taxonomy(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS "business_profiles_sector_category_idx" ON "business_profiles" ("sectorCategoryId");
CREATE INDEX IF NOT EXISTS "business_profiles_sector_subcategory_idx" ON "business_profiles" ("sectorSubcategoryId");
