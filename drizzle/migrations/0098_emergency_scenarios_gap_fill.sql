-- Emergency redesign pass (2026-10-06): 6 real, reachable taxonomy
-- categories (Road Breakdown, Utility Emergency, Water Emergency, Civil
-- Unrest & Riots, Urgent Legal Protection, Other Emergency) had NO row in
-- emergency_scenarios -- confirmed by direct query before writing this.
-- Citizens could therefore never file a trackable HAKI report for any of
-- them: Emergency.tsx's ReportToHakiPanel disables its own submit button
-- whenever `scenarios?.find(s => s.key === scenarioKey)` finds nothing
-- (server/routers/emergency.ts's reportIncident requires a real
-- scenarioId), and CATEGORY_TO_SCENARIO_KEY had no entry for any of these
-- six precisely because wiring one without a backing row would only have
-- produced an honestly-disabled button, not real capability.
--
-- This adds the minimal real row each needs (key/label/description,
-- matching the live taxonomy_categories description verbatim where one
-- exists) -- NOT fabricated clinical/dispatch guidance. No pathway/
-- protocol/checklist rows are added: these categories get the same
-- honest "no detailed guidance yet, call the hotline" treatment every
-- other under-specified scenario already gets from FirstAidChecklist's
-- empty-preview handling -- this migration only makes the category
-- *reportable*, consistent with user-confirmed scope (see conversation).
--
-- dimensionTypeId chosen from the real emergency_dimension_types table
-- (verified via query, not guessed): transport=5, infrastructure=13,
-- criminal_security=8, legal=6, other=18.

INSERT INTO emergency_scenarios (key, label, description, "dimensionTypeId", "isActive")
VALUES
  ('road_breakdown', 'Road Breakdown', 'Vehicle mechanical breakdown, towing, and highway assistance', 5, true),
  ('utility', 'Utility Emergency', 'Live wire, gas leak, power blackout, transformer fire, or grid fault', 13, true),
  ('water', 'Water Emergency', 'Major water burst, severe water contamination, or flood risk', 13, true),
  ('civil_unrest', 'Civil Unrest & Riots', 'Demonstrations, mob violence, riots, or public disorder', 8, true),
  ('legal_aid', 'Urgent Legal Protection', 'Arbitrary arrest, unlawful detention, police harassment, and free legal aid.', 6, true),
  ('other', 'Other Emergency', 'General emergency or unclassified crisis situation requiring assistance', 18, true)
ON CONFLICT (key) DO NOTHING;
