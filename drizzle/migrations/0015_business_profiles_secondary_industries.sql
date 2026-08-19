-- Universal Organization Intelligence audit, Gate 12 fix: an organization
-- could not previously be represented as operating in more than one
-- industry without a second business_profiles row. This column is
-- additive only, adds no constraint, and touches no existing data.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.
ALTER TABLE business_profiles ADD COLUMN IF NOT EXISTS "secondaryIndustries" JSON;
