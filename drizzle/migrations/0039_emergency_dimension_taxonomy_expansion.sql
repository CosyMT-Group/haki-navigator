-- Emergency Architecture: dimension taxonomy expansion.
-- Additive + corrective, same pattern as prior Emergency migrations. Adds
-- the dimension types the production-fit audit's checklist named as
-- missing (12 more, taking 6 -> 18 and covering all 14 named checklist
-- domains, not just a coincidental subset), and re-points a subset of the
-- 30 scenarios seeded in 0035 to the more precise dimension now available
-- where the original 6-dimension vocabulary had forced an approximation
-- (e.g. "missing_person" living under the broad "safeguarding" bucket).
--
-- Zero blast radius on real data: "incidents" has 0 rows in production as
-- of this migration, so no real incident's classification changes --
-- this is pure taxonomy refinement before the taxonomy has any real
-- consumers yet.
--
-- Deliberately NOT done here: inventing new scenario rows for the newly
-- added dimensions that have no scenario yet (trauma_injury,
-- disaster_environment, infrastructure, public_health, mass_casualty,
-- remote_wilderness, other). Those dimensions are seeded with 0 scenarios,
-- same honest pattern 0035 already established for shelter/transport/
-- legal -- a real dimension can exist before a scenario under it does --
-- fabricating one to fill the count would violate the same "no fake data"
-- rule this whole Emergency Architecture sequence has followed.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.

INSERT INTO "emergency_dimension_types" ("key", "label", "description")
SELECT v.key, v.label, v.description
FROM (VALUES
  ('trauma_injury', 'Trauma / injury', 'Severe physical injury requiring emergency trauma response, distinct from general medical illness.'),
  ('criminal_security', 'Criminal / security', 'Active crime, threat, or security emergency requiring law-enforcement authority.'),
  ('missing_person', 'Missing person', 'A person is missing and their safety is unknown.'),
  ('child_protection', 'Child protection', 'Statutory or specialized safeguarding response for a child.'),
  ('gbv', 'Gender-based violence', 'Gender-based violence requiring medical, legal, and psychosocial response.'),
  ('disaster_environment', 'Disaster / environment', 'Natural or environmental disaster distinct from a technical/fire rescue operation.'),
  ('infrastructure', 'Infrastructure', 'Failure of critical infrastructure (utilities, transport networks, structures) posing a public emergency.'),
  ('mental_health', 'Mental health / crisis', 'Acute psychiatric or mental-health emergency, distinct from general medical care.'),
  ('public_health', 'Public health', 'Disease outbreak or other public-health emergency affecting a population.'),
  ('mass_casualty', 'Mass casualty', 'An incident with multiple casualties requiring coordinated multi-agency response.'),
  ('remote_wilderness', 'Remote / wilderness', 'Emergency occurring outside normal service reach, requiring extended response time and uncertain connectivity.'),
  ('other', 'Other', 'An emergency that does not fit an existing dimension: a data-driven catch-all, not a schema change.')
) AS v(key, label, description)
WHERE NOT EXISTS (SELECT 1 FROM "emergency_dimension_types" d WHERE d."key" = v.key);

-- Re-point specific scenarios from the broad original bucket to the more
-- precise dimension now available. Only scenarios whose original
-- assignment was a genuine approximation are touched -- road_traffic_accident,
-- structure_fire, etc. keep their original "rescue" classification, which
-- was already correct, not an approximation.
UPDATE "emergency_scenarios" s
SET "dimensionTypeId" = d."id", "updatedAt" = now()
FROM (VALUES
  ('missing_person', 'missing_person'),
  ('child_abuse', 'child_protection'),
  ('child_labour', 'child_protection'),
  ('fgm', 'child_protection'),
  ('domestic_violence', 'gbv'),
  ('sexual_assault', 'gbv'),
  ('femicide', 'gbv'),
  ('unlawful_arrest_detention', 'criminal_security'),
  ('abduction_kidnapping', 'criminal_security'),
  ('torture', 'criminal_security'),
  ('enforced_disappearance', 'criminal_security'),
  ('extrajudicial_killing', 'criminal_security'),
  ('physical_assault_or_threat', 'criminal_security'),
  ('human_trafficking', 'criminal_security'),
  ('mental_health_crisis', 'mental_health'),
  ('suicide_self_harm', 'mental_health')
) AS v(scenario_key, dimension_key)
JOIN "emergency_dimension_types" d ON d."key" = v.dimension_key
WHERE s."key" = v.scenario_key
