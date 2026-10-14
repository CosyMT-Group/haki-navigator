-- GATE 0 — Emergency Implementation: read-only production schema verification.
-- Run this directly against the real production Supabase Postgres instance
-- (Supabase SQL editor, or `psql "$CANONICAL_DATABASE_URL" -f this-file`).
-- It performs ZERO writes — information_schema/pg_catalog reads only.
-- Do not run this against PGlite or any local fallback; the result is only
-- meaningful against the actual managed Supabase project.

-- 1. Existence check for every table the Emergency architecture could depend on.
SELECT t.expected_table,
       EXISTS (
         SELECT 1 FROM information_schema.tables
         WHERE table_schema = 'public' AND table_name = t.expected_table
       ) AS exists_in_production
FROM (VALUES
  ('organizations'),
  ('organization_jurisdictional_presences'),
  ('organization_memberships'),
  ('jurisdictions'),
  ('jurisdiction_administrative_levels'),
  ('ckm_organisations'),
  ('ckm_locations'),
  ('ckm_contacts'),
  ('ckm_services'),
  ('ckm_workflows'),
  ('ckm_workflow_steps'),
  ('ckm_cases'),
  ('ckm_verification_records'),
  ('ckm_notifications'),
  ('ckm_offline_packs'),
  ('ckm_jurisdictions'),
  ('ckm_administrative_areas'),
  ('taxonomy_categories'),
  ('emergency_contacts'),
  ('human_intents'),
  ('human_intent_mappings'),
  ('business_profiles'),
  ('business_locations'),
  ('business_documents'),
  ('business_media'),
  ('business_content_provenance'),
  ('business_inquiries'),
  ('business_offering_requirements'),
  ('service_partners')
) AS t(expected_table)
ORDER BY 1;

-- 2. Column-level check for the seven specifically unknown objects named in the mandate.
SELECT table_name, column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
    (table_name = 'business_profiles' AND column_name IN
      ('secondaryIndustries','currency','registrationNumber','contactPersonName','isActive','ckmOrganisationId','jurisdictionId','organizationId'))
    OR (table_name = 'business_offering_requirements')
    OR (table_name = 'service_partners' AND column_name IN
      ('organizationId','businessProfileId','ckmOrganisationId'))
  )
ORDER BY table_name, ordinal_position;

-- 3. Migration-lineage cross-check: does a business_offering_requirements table
--    exist at all (its presence/absence answers the whole row in one query,
--    since it has no legacy name to confuse it with).
SELECT to_regclass('public.business_offering_requirements') AS business_offering_requirements_oid;

-- 4. Relevant constraints/indexes on the tables this Emergency work would extend,
--    so Gate 0's "constraints/indexes" requirement is answered in the same pass.
SELECT conrelid::regclass AS table_name, conname, contype, pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conrelid::regclass::text IN (
  'business_profiles','service_partners','ckm_contacts','ckm_locations',
  'organizations','organization_jurisdictional_presences','organization_memberships'
)
ORDER BY 1, 2;

SELECT tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN (
    'business_profiles','service_partners','ckm_contacts','ckm_locations',
    'organizations','organization_jurisdictional_presences','organization_memberships'
  )
ORDER BY 1, 2;

-- 5. Row counts, as a cheap sanity signal (not a substitute for the above --
--    an empty-but-present table and a genuinely-missing table look identical
--    in application code but are very different facts for this gate).
SELECT 'organizations' t, count(*) FROM organizations
UNION ALL SELECT 'organization_memberships', count(*) FROM organization_memberships
UNION ALL SELECT 'jurisdictions', count(*) FROM jurisdictions
UNION ALL SELECT 'ckm_contacts', count(*) FROM ckm_contacts
UNION ALL SELECT 'emergency_contacts', count(*) FROM emergency_contacts
UNION ALL SELECT 'business_profiles', count(*) FROM business_profiles;
