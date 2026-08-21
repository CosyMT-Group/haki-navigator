-- Foundational Remediation reconciliation — service_partners canonical
-- bridge. Supersedes the never-applied lateral bridge in
-- 0032_service_partners_lateral_bridge_superseded.sql (formerly numbered
-- 0020, renamed only to resolve a filename collision with
-- 0020_p3_write_validation_records.sql; its content is unchanged). Same
-- pattern as 0029's business_profiles/ckm_organisations/institutions
-- bridges: nullable, additive, at most one partner per canonical
-- organization, preserving service_partners as its own domain table.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.
ALTER TABLE service_partners ADD COLUMN IF NOT EXISTS "organizationId" INTEGER
  REFERENCES organizations(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS service_partners_organization_unique
  ON service_partners ("organizationId") WHERE "organizationId" IS NOT NULL;
