ALTER TABLE IF EXISTS "business_profiles"
  ADD COLUMN IF NOT EXISTS "contactVerification" JSON;
