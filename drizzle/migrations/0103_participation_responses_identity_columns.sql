-- participation_responses was missing verificationId/identityHash/
-- isIdentityVerified, which the application code has depended on since
-- the identity-verification feature shipped. These columns exist in
-- 0002_magenta_serpent_society.sql / 0003_supreme_nightmare.sql, but this
-- repo has a known duplicate-migration-numbering collision (two different
-- files both numbered 0002, two both numbered 0003) and the migration
-- runner applied the OTHER "0002"/"0003" pair (the Volume I human-intent
-- track) instead, silently skipping this one. Confirmed live: every
-- attempt to submit a verified participation response fails at the
-- duplicate-identity-check query ("column ... does not exist") because
-- these columns never reached production. Additive only.
ALTER TABLE "participation_responses" ADD COLUMN IF NOT EXISTS "verificationId" integer;
ALTER TABLE "participation_responses" ADD COLUMN IF NOT EXISTS "identityHash" varchar(128);
ALTER TABLE "participation_responses" ADD COLUMN IF NOT EXISTS "isIdentityVerified" boolean DEFAULT false NOT NULL;
