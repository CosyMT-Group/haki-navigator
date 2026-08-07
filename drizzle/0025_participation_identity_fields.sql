ALTER TABLE participation_responses ADD COLUMN IF NOT EXISTS "verificationId" INT;
ALTER TABLE participation_responses ADD COLUMN IF NOT EXISTS "identityHash" VARCHAR(128);
ALTER TABLE participation_responses ADD COLUMN IF NOT EXISTS "isIdentityVerified" BOOLEAN NOT NULL DEFAULT FALSE;
