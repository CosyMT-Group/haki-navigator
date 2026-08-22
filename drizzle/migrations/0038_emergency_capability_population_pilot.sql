-- Emergency Architecture: pilot organization-capability population.
-- Additive only, idempotent (WHERE NOT EXISTS), same pattern as 0034/0035.
--
-- Links a small, defensible, non-fabricated set of real, publicly-known
-- Kenyan institutions to capabilities inferable from their own registered
-- name/statutory mandate -- KNH, Moi TRH, Mathari, Spinal Injury Hospital,
-- Pumwani Maternity, Gertrude's Children's Hospital, Kenya Red Cross
-- Society, National Police Service. This is a starting point, not a claim
-- of completeness: every row is seeded "verificationStatus" = 'unverified'
-- with an honest sourceName documenting the inference method, since no
-- verified external capability-registry source exists yet (same
-- constraint 0034 itself documented).
--
-- Known, deliberately unaddressed limitation: "organizations" has
-- duplicate identity for "National Police Service" -- one 'business'-typed
-- row and one 'government'-typed row (a different, and separate, problem
-- from the business_profiles<->ckm_organisations overlaps the existing
-- businesses.adminFindUnlinkedCkmOverlaps tool already reconciles). This
-- migration deliberately matches ONLY the 'government'-typed row, the
-- single unambiguous one, and does not attempt organizations-level dedup.
--
-- Every match below is resolved by (canonicalName, orgType) pair,
-- confirmed unique in production before writing this file, and every
-- INSERT is a no-op if the organization or capability isn't found (the
-- join simply produces no row) rather than guessing.
--
-- Deliberately NOT attempted: linking the emergency_contacts rows
-- themselves (Childline, GBV helpline, NLAS, Nairobi Fire, Befrienders) --
-- none of those have a matching row in "organizations" yet, and inventing
-- one would be fabrication, not linking.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.

INSERT INTO "organization_capabilities" ("organizationId", "capabilityId", "verificationStatus", "sourceName")
SELECT o."id", c."id", 'unverified',
       'Inferred from organization''s registered name/public mandate -- pending official confirmation'
FROM (VALUES
  ('Kenyatta National Hospital', 'business', 'trauma_care'),
  ('Kenyatta National Hospital', 'business', 'surgical_care'),
  ('Kenyatta National Hospital', 'business', 'icu_care'),
  ('Moi Teaching and Referral Hospital', 'business', 'trauma_care'),
  ('Moi Teaching and Referral Hospital', 'business', 'surgical_care'),
  ('Moi Teaching and Referral Hospital', 'business', 'icu_care'),
  ('Mathari National Teaching and Referral Hospital', 'business', 'mental_health_care'),
  ('Spinal Injury Hospital', 'business', 'trauma_care'),
  ('Pumwani Maternity Hospital', 'business', 'maternity_care'),
  ('Gertrude''s Children''s Hospital', 'business', 'pediatric_care'),
  ('Kenya Red Cross Society', 'business', 'ambulance_transport'),
  ('Kenya Red Cross Society', 'business', 'technical_rescue'),
  ('Kenya Red Cross Society', 'business', 'water_rescue'),
  ('National Police Service', 'government', 'police_response')
) AS v("canonicalName", "orgType", capability_key)
JOIN "organizations" o ON o."canonicalName" = v."canonicalName" AND o."orgType" = v."orgType"
JOIN "capabilities" c ON c."key" = v.capability_key
WHERE NOT EXISTS (
  SELECT 1 FROM "organization_capabilities" oc
  WHERE oc."organizationId" = o."id" AND oc."capabilityId" = c."id" AND oc."isActive" = true
)
