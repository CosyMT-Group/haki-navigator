-- Canonical Organization Taxonomy (Sector -> Industry -> Sub-industry ->
-- Specialization). Extends organization_sector_taxonomy (already an
-- adjacency-list table via parentSlug) with level/description/isActive/
-- sortOrder/isLeaf/metadata, and adds one new sectorTaxonomyId FK -- pointing
-- at the deepest classified node -- to all three domain-extension tables.
-- Additive only; no existing column is touched.

ALTER TABLE organization_sector_taxonomy ADD COLUMN IF NOT EXISTS "level" integer NOT NULL DEFAULT 0;
ALTER TABLE organization_sector_taxonomy ADD COLUMN IF NOT EXISTS "description" text;
ALTER TABLE organization_sector_taxonomy ADD COLUMN IF NOT EXISTS "isActive" boolean NOT NULL DEFAULT true;
ALTER TABLE organization_sector_taxonomy ADD COLUMN IF NOT EXISTS "sortOrder" integer NOT NULL DEFAULT 0;
ALTER TABLE organization_sector_taxonomy ADD COLUMN IF NOT EXISTS "isLeaf" boolean NOT NULL DEFAULT true;
ALTER TABLE organization_sector_taxonomy ADD COLUMN IF NOT EXISTS "metadata" json;

ALTER TABLE business_profiles ADD COLUMN IF NOT EXISTS "sectorTaxonomyId" integer REFERENCES organization_sector_taxonomy(id) ON DELETE SET NULL;
ALTER TABLE ckm_organisations ADD COLUMN IF NOT EXISTS "sectorTaxonomyId" integer REFERENCES organization_sector_taxonomy(id) ON DELETE SET NULL;
ALTER TABLE institutions ADD COLUMN IF NOT EXISTS "sectorTaxonomyId" integer REFERENCES organization_sector_taxonomy(id) ON DELETE SET NULL;
