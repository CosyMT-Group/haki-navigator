-- Universal Organization Intelligence audit, Section 7.1: bridge the third
-- unlinked organization-like system (service_partners) to
-- business_profiles and ckm_organisations, same pattern as the Gate 1 fix.
-- Additive only -- no existing partner data touched.
--
-- Deliberately NOT including a one-time hardcoded-name backfill in this
-- migration. The Gate 1 migration did that (linking only NTSA) and a
-- follow-up audit found it had silently missed a second real duplicate
-- (Kenya Revenue Authority) because a one-time script only ever catches
-- what it was specifically told to look for. Reconciliation here is done
-- entirely through the real, re-runnable, callable procedures in
-- server/routers/partners.ts instead, which is safe to run as many times
-- as needed and catches overlaps introduced by any future seeding too.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.
ALTER TABLE service_partners ADD COLUMN IF NOT EXISTS "businessProfileId" INTEGER;
ALTER TABLE service_partners ADD COLUMN IF NOT EXISTS "ckmOrganisationId" INTEGER;

CREATE UNIQUE INDEX IF NOT EXISTS service_partners_business_profile_unique
  ON service_partners ("businessProfileId") WHERE "businessProfileId" IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS service_partners_ckm_organisation_unique
  ON service_partners ("ckmOrganisationId") WHERE "ckmOrganisationId" IS NOT NULL;
