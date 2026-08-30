-- Fixes a real, latent schema inconsistency introduced by migration 0071:
-- business_profiles.organizationId and institutions.organizationId were
-- made NOT NULL, but their foreign keys were left declared ON DELETE SET
-- NULL -- a contradiction that makes it impossible to ever delete an
-- organizations row (Postgres refuses: it cannot satisfy "set this to
-- NULL" and "this can never be NULL" at the same time). organizations rows
-- are never hard-deleted in production (soft-delete via status='merged'),
-- but a controlled hard-delete path legitimately exists for cleanup
-- (test fixtures, a future admin purge-bad-data tool) and must not error.
-- CASCADE is the only coherent action once the child column is NOT NULL:
-- a profile cannot exist without its canonical organization, so if the
-- organization is ever genuinely deleted, its profile extension goes with it.

ALTER TABLE business_profiles DROP CONSTRAINT IF EXISTS "business_profiles_organizationId_fkey";
ALTER TABLE business_profiles ADD CONSTRAINT "business_profiles_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE institutions DROP CONSTRAINT IF EXISTS "institutions_organizationId_fkey";
ALTER TABLE institutions ADD CONSTRAINT "institutions_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES organizations(id) ON DELETE CASCADE;
