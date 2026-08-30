-- Canonical Organization Architecture -- separating classification
-- dimensions per the frontend-orchestration directive: sector, institution
-- type, and government level must be independent, non-collapsed dimensions
-- (not mixed into category names like "Government -- Water Regulation").
-- organization_sector_taxonomy stays exactly as-is as the SECTOR dimension
-- (already real, already has consumers) -- these two new dimensions are
-- flat controlled vocabularies (no tree needed) with their own lookup +
-- link tables, following the same pattern as organization_classifications.

CREATE TABLE IF NOT EXISTS organization_institution_types (
  id serial PRIMARY KEY,
  code varchar(64) NOT NULL UNIQUE,
  label varchar(128) NOT NULL,
  description text,
  "sortOrder" integer NOT NULL DEFAULT 0,
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS organization_institution_type_links (
  id bigserial PRIMARY KEY,
  "organizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "institutionTypeId" integer NOT NULL REFERENCES organization_institution_types(id) ON DELETE CASCADE,
  "isPrimary" boolean NOT NULL DEFAULT true,
  "classifiedBy" varchar(32) NOT NULL DEFAULT 'system',
  "createdAt" timestamp DEFAULT now() NOT NULL,
  UNIQUE ("organizationId", "institutionTypeId")
);
CREATE INDEX IF NOT EXISTS organization_institution_type_links_org_idx ON organization_institution_type_links ("organizationId");
CREATE INDEX IF NOT EXISTS organization_institution_type_links_type_idx ON organization_institution_type_links ("institutionTypeId");

-- Kenya's constitution (2010) establishes exactly two levels of government --
-- national and county. Deliberately NOT including "Sub-County"/"Regional /
-- EAC" (the old hardcoded frontend filter's options) -- those describe
-- administrative geography or institution type, not a level of government,
-- and folding them in here would recreate the exact mixed-dimension problem
-- being fixed.
CREATE TABLE IF NOT EXISTS organization_government_levels (
  id serial PRIMARY KEY,
  code varchar(32) NOT NULL UNIQUE,
  label varchar(64) NOT NULL,
  "sortOrder" integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS organization_government_level_links (
  id bigserial PRIMARY KEY,
  "organizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "governmentLevelId" integer NOT NULL REFERENCES organization_government_levels(id) ON DELETE CASCADE,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  UNIQUE ("organizationId", "governmentLevelId")
);
CREATE INDEX IF NOT EXISTS organization_government_level_links_org_idx ON organization_government_level_links ("organizationId");

INSERT INTO organization_government_levels (code, label, "sortOrder") VALUES
  ('national', 'National Government', 1),
  ('county', 'County Government', 2)
ON CONFLICT (code) DO NOTHING;
