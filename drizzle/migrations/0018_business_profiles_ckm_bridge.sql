-- Universal Organization Intelligence audit, Gate 1 fix: a real, enforced
-- identity bridge between business_profiles (the commercial/claimed
-- organization universe) and ckm_organisations (the government/regulatory
-- universe). Not a physical table merge -- see the header comment on
-- ckmOrganisationId in drizzle/schema.ts for why. Additive only.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.
ALTER TABLE business_profiles ADD COLUMN IF NOT EXISTS "ckmOrganisationId" INTEGER;

-- At most one business_profiles row may claim a given ckm_organisations
-- row -- this is the actual constraint that prevents Gate 1's "duplicate
-- canonical identity" failure mode from recurring once organizations are
-- linked. Partial index (NULLs, the common case, are never compared).
CREATE UNIQUE INDEX IF NOT EXISTS business_profiles_ckm_organisation_unique
  ON business_profiles ("ckmOrganisationId") WHERE "ckmOrganisationId" IS NOT NULL;

-- Real backfill, not a synthetic example: the audit found National
-- Transport and Safety Authority genuinely duplicated -- a real,
-- independently-authored row in each table (business_profiles slug
-- ntsa-kenya, ckm_organisations slug national-transport-safety-authority).
-- This links them as the same canonical organization. Guarded by exact
-- slug match and IS NULL so it only ever touches these two known rows and
-- is safe to re-run.
UPDATE business_profiles
SET "ckmOrganisationId" = (SELECT id FROM ckm_organisations WHERE slug = 'national-transport-safety-authority')
WHERE slug = 'ntsa-kenya'
  AND "ckmOrganisationId" IS NULL
  AND EXISTS (SELECT 1 FROM ckm_organisations WHERE slug = 'national-transport-safety-authority');
