-- Foundational Remediation, Phase 5 (Schema Readiness) — nullable
-- canonical bridge columns. Additive only. NOT populated by this
-- migration -- population is a later, separately-gated phase.
--
-- Supersedes 0018_business_profiles_ckm_bridge.sql's lateral
-- business_profiles -> ckm_organisations bridge, which only ever covered
-- two of the three domain tables and could disagree with a second,
-- separate link; this canonical FK covers all three and cannot. 0018
-- remains on disk, unmodified, unapplied, formally superseded -- not
-- deleted, not rewritten.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.
ALTER TABLE business_profiles ADD COLUMN IF NOT EXISTS "organizationId" INTEGER
  REFERENCES organizations(id) ON DELETE SET NULL;
ALTER TABLE ckm_organisations ADD COLUMN IF NOT EXISTS "organizationId" INTEGER
  REFERENCES organizations(id) ON DELETE SET NULL;
ALTER TABLE institutions ADD COLUMN IF NOT EXISTS "organizationId" INTEGER
  REFERENCES organizations(id) ON DELETE SET NULL;

-- At most one row per domain table may claim a given canonical
-- organization -- the same "prevent duplicate canonical identity"
-- invariant 0018 already established for its lateral bridge, retargeted
-- to the canonical FK.
CREATE UNIQUE INDEX IF NOT EXISTS business_profiles_organization_unique
  ON business_profiles ("organizationId") WHERE "organizationId" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS ckm_organisations_organization_unique
  ON ckm_organisations ("organizationId") WHERE "organizationId" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS institutions_organization_unique
  ON institutions ("organizationId") WHERE "organizationId" IS NOT NULL;
