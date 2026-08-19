-- Organization self-registration (adapted auth/onboarding task). Every
-- business_profiles row was previously seed-data only -- no user-facing
-- flow ever created a new one. These columns support real organizations
-- registering themselves and awaiting admin approval, reusing the
-- existing claimStatus/verificationStatus/adminVerifyBusiness approval
-- mechanism rather than building a second one. Additive only.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.
ALTER TABLE business_profiles ADD COLUMN IF NOT EXISTS "registrationNumber" VARCHAR(128);
ALTER TABLE business_profiles ADD COLUMN IF NOT EXISTS "contactPersonName" VARCHAR(255);
ALTER TABLE business_profiles ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT true;
