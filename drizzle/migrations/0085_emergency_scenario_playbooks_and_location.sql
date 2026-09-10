-- Emergency Architecture: scenario-specific playbooks + structured
-- operational location.
--
-- Two independent, additive changes, bundled in one migration because both
-- close gaps identified against the same audit (frontend must feel
-- distinctly different per emergency type; location must be operational,
-- not a single free-text field):
--
-- PART 1 (scenario playbooks): 0055 built a real branching pathway engine
-- but seeded content at the DIMENSION level only (rescue, medical,
-- criminal_security, missing_person) -- meaning every "rescue" scenario
-- (fire, flood, gas leak, building collapse, drowning, road accident) all
-- shared one generic immediate_safety+rescue pathway with zero
-- scenario-specific questions. pathway_bindings.scenarioId already exists
-- for exactly this narrowing (see 0055's own header, deviation 1) -- it
-- was simply never populated beyond the three original Design Gate proof
-- scenarios. This migration populates it for seven more scenarios,
-- reusing the identical idempotent seed pattern (0035/0039/0052/0055) and
-- touching zero existing rows. A dimension-level binding with
-- scenarioId IS NULL still applies to every scenario under that
-- dimension (activatePathwaysForDimension's own filter,
-- server/pathwayEngine/activation.ts) -- these new scenario-scoped
-- bindings are additive layers on top of, never a replacement for, the
-- existing generic ones.
--
-- PART 2 (structured location): "incidents" has only locationDescription
-- (free text) + latitude/longitude, honestly nullable since 0036 (no fake
-- coordinates). Real Kenyan emergency descriptions rarely start with GPS
-- -- "near the bridge after the Shell station" -- so this adds nullable
-- structured fields for county/sub-county/ward/estate/landmark/road/
-- building/floorRoom/accessNotes plus confidence/source metadata, none of
-- which require GPS to be useful. Additive only; existing rows are
-- unaffected (all new columns nullable, incidents has 0 production rows
-- as of this migration).
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character, and strips
-- a literal double-hyphen to end-of-line even inside a quoted string
-- literal. Do not put a semicolon or a literal double-hyphen inside any
-- string value in this file.

-- === PART 1: Scenario-specific playbook content ===========================

-- New scenarios: "drowning" was a real, clickable citizen category
-- (client/src/pages/Emergency.tsx, ALL_EMERGENCY_CATEGORIES) with no
-- backing scenario row at all -- selecting it could never call
-- reportIncident. "mass_casualty_incident" gives the mass_casualty
-- dimension type (added 0039, seeded with 0 scenarios by design, since a
-- dimension can exist before a citizen-facing scenario names it) its first
-- real scenario, for the multi-casualty escalation case a responder adds
-- to an already-reported incident (assertCanManageIncident's addDimension
-- path), consistent with the Section 27 acceptance test's Mass Casualty
-- scenario.
INSERT INTO "emergency_scenarios" ("key", "label", "description", "dimensionTypeId")
SELECT v.key, v.label, v.description, dt."id"
FROM (VALUES
  ('drowning', 'Drowning', 'A person has gone under water and needs rescue, or has just been pulled from water.', 'rescue'),
  ('mass_casualty_incident', 'Mass casualty incident', 'An incident with multiple casualties requiring coordinated multi-agency response.', 'mass_casualty')
) AS v(key, label, description, dimension_key)
JOIN "emergency_dimension_types" dt ON dt."key" = v.dimension_key
WHERE NOT EXISTS (SELECT 1 FROM "emergency_scenarios" s WHERE s."key" = v.key);

-- Scenario-specific critical questions. Deliberately small (2-4 per
-- scenario, matching 0055's own "prove the mechanics, not a full clinical
-- curriculum" discipline for is_anyone_unconscious).
INSERT INTO "questions" ("key", "label", "answerType", "isRequired", "sensitivity", "choices")
SELECT v.key, v.label, v.answer_type, v.is_required, 'standard', v.choices::json
FROM (VALUES
  ('fire_anyone_trapped', 'Is anyone trapped inside?', 'boolean', true, NULL),
  ('fire_spreading', 'Is the fire spreading?', 'boolean', true, NULL),
  ('fire_gas_or_fuel_involved', 'Is there a gas cylinder or fuel involved?', 'boolean', false, NULL),
  ('fire_safe_evacuation', 'Can people safely evacuate?', 'boolean', true, NULL),
  ('flood_water_rising', 'Is the water rising?', 'boolean', true, NULL),
  ('flood_anyone_trapped', 'Is anyone trapped?', 'boolean', true, NULL),
  ('flood_vulnerable_people', 'Are children or other vulnerable people affected?', 'boolean', false, NULL),
  ('flood_evacuation_possible', 'Is evacuation possible right now?', 'boolean', true, NULL),
  ('gas_leak_active', 'Is the leak still active?', 'boolean', true, NULL),
  ('gas_smell_present', 'Can you smell gas right now?', 'boolean', true, NULL),
  ('gas_symptoms_present', 'Is anyone experiencing symptoms (dizziness, headache, nausea)?', 'boolean', true, NULL),
  ('gas_building_occupied', 'Is the building currently occupied?', 'boolean', true, NULL),
  ('collapse_people_trapped', 'Are people trapped in the collapsed structure?', 'boolean', true, NULL),
  ('collapse_structure_unstable', 'Is the structure still unstable or at risk of further collapse?', 'boolean', true, NULL),
  ('crime_offender_present', 'Is the offender still present or nearby?', 'boolean', true, NULL),
  ('crime_weapons_visible', 'Are weapons visible?', 'boolean', true, NULL),
  ('crime_safe_to_speak', 'Is it safe for you to speak right now?', 'boolean', true, NULL),
  ('drowning_pulled_from_water', 'Has the person been pulled out of the water?', 'boolean', true, NULL),
  ('drowning_breathing_status', 'Is the person breathing?', 'choice', true, '["Breathing normally","Breathing abnormally","Not breathing"]')
) AS v(key, label, answer_type, is_required, choices)
WHERE NOT EXISTS (SELECT 1 FROM "questions" q WHERE q."key" = v.key);

-- Scenario-specific safety protocols, same shape and sourcing discipline
-- as 0055's severe_bleeding/cpr (WHO Basic Emergency Care structured
-- approach reference, not a fabricated clinical source).
INSERT INTO "protocols" ("key", "label", "description", "category", "stepsJson", "sourceName")
SELECT v.key, v.label, v.description, v.category, v.steps::json, 'WHO Basic Emergency Care (structured approach reference)'
FROM (VALUES
  ('fire_evacuation', 'Fire Evacuation', 'Immediate actions when a fire is spreading or evacuation is needed.', 'safety',
    '[{"order":1,"instruction":"Get low and crawl under smoke: cleaner air is near the floor.","warning":false},{"order":2,"instruction":"Feel doors before opening: if hot, use another way out.","warning":false},{"order":3,"instruction":"Close doors behind you as you leave to slow the fire spread.","warning":false},{"order":4,"instruction":"Never use lifts during a fire.","warning":true},{"order":5,"instruction":"Once out, go to the agreed assembly point and stay there.","warning":false},{"order":6,"instruction":"Never re-enter a burning building for any reason.","warning":true}]'),
  ('gas_leak_safety', 'Gas Leak Safety', 'Immediate actions when a gas leak is suspected or active.', 'safety',
    '[{"order":1,"instruction":"Do not switch any electrical switches, use a phone, or light a flame inside the building.","warning":true},{"order":2,"instruction":"If safe to do so, open doors and windows on your way out to ventilate.","warning":false},{"order":3,"instruction":"Leave the building and move well away from it.","warning":false},{"order":4,"instruction":"Only shut off a gas supply valve if you know how and it is safe to reach.","warning":false},{"order":5,"instruction":"Wait outside for the fire service or utility provider; do not go back in.","warning":true}]'),
  ('flood_safety', 'Flood Safety', 'Immediate actions when floodwater is rising or people are stranded.', 'safety',
    '[{"order":1,"instruction":"Move to higher ground as early as possible.","warning":false},{"order":2,"instruction":"Never walk or drive through moving water: even shallow fast water can sweep a person or vehicle away.","warning":true},{"order":3,"instruction":"Avoid contact with electrical equipment if standing in or near water.","warning":true},{"order":4,"instruction":"Do not attempt to physically rescue someone from fast water unless trained: throw something that floats instead.","warning":true}]'),
  ('drowning_rescue_response', 'Drowning Rescue Response', 'Actions for a witnessed drowning or a person just pulled from water.', 'first_aid',
    '[{"order":1,"instruction":"If the person is still in the water and you are not a trained swimmer/rescuer, throw a flotation object rather than entering the water yourself.","warning":true},{"order":2,"instruction":"Once out of the water, check whether the person is breathing normally.","warning":false},{"order":3,"instruction":"If not breathing normally, begin CPR immediately and continue until help arrives.","warning":true},{"order":4,"instruction":"Keep the person warm: remove wet clothing if possible and cover them, as cold-water drowning carries a hypothermia risk.","warning":false}]')
) AS v(key, label, description, category, steps)
WHERE NOT EXISTS (SELECT 1 FROM "protocols" p WHERE p."key" = v.key);

-- Scenario-specific evidence/information checklists.
INSERT INTO "checklists" ("key", "label", "description")
SELECT v.key, v.label, v.description
FROM (VALUES
  ('fire_scene_checklist', 'Fire Scene Checklist', 'Information to capture at a fire scene.'),
  ('gas_leak_checklist', 'Gas Leak Checklist', 'Information to capture for a gas leak.'),
  ('flood_scene_checklist', 'Flood Scene Checklist', 'Information to capture at a flood scene.'),
  ('building_collapse_checklist', 'Building Collapse Checklist', 'Information to capture at a building collapse.'),
  ('robbery_scene_checklist', 'Robbery Scene Checklist', 'Information to capture after a robbery.'),
  ('drowning_checklist', 'Drowning Checklist', 'Information to capture for a drowning incident.'),
  ('mass_casualty_checklist', 'Mass Casualty Checklist', 'Information to capture for a multi-casualty incident.')
) AS v(key, label, description)
WHERE NOT EXISTS (SELECT 1 FROM "checklists" c WHERE c."key" = v.key);

INSERT INTO "checklist_items" ("checklistId", "key", "label", "itemType", "isRequired", "sequenceOrder")
SELECT c."id", v.key, v.label, v.item_type, v.is_required, v.seq
FROM (VALUES
  ('fire_scene_checklist', 'people_accounted_for', 'Are all occupants accounted for', 'boolean', true, 1),
  ('fire_scene_checklist', 'fire_source_suspected', 'Suspected source of the fire', 'text', false, 2),
  ('fire_scene_checklist', 'building_type', 'Building type (residential, commercial, industrial)', 'text', false, 3),
  ('fire_scene_checklist', 'gas_or_fuel_onsite', 'Gas cylinder or fuel stored onsite', 'boolean', false, 4),
  ('gas_leak_checklist', 'suspected_source', 'Suspected source of the leak', 'text', false, 1),
  ('gas_leak_checklist', 'occupants_evacuated', 'Have occupants evacuated', 'boolean', true, 2),
  ('gas_leak_checklist', 'utility_notified', 'Has the utility provider been notified', 'boolean', false, 3),
  ('flood_scene_checklist', 'water_level_estimate', 'Estimated water level', 'text', true, 1),
  ('flood_scene_checklist', 'people_stranded_count', 'Number of people stranded', 'text', true, 2),
  ('flood_scene_checklist', 'access_route_status', 'Status of the access route (passable, blocked, unknown)', 'text', false, 3),
  ('building_collapse_checklist', 'structure_type', 'Type of structure that collapsed', 'text', false, 1),
  ('building_collapse_checklist', 'estimated_people_inside', 'Estimated number of people inside', 'text', true, 2),
  ('building_collapse_checklist', 'visible_hazards', 'Visible hazards (gas, electrical, further collapse risk)', 'text', false, 3),
  ('robbery_scene_checklist', 'offender_description', 'Description of the offender(s)', 'text', false, 1),
  ('robbery_scene_checklist', 'weapon_type', 'Weapon type, if any', 'text', false, 2),
  ('robbery_scene_checklist', 'items_taken', 'Items taken', 'text', false, 3),
  ('robbery_scene_checklist', 'direction_of_flight', 'Direction the offender(s) fled', 'text', false, 4),
  ('drowning_checklist', 'estimated_time_in_water', 'Estimated time in the water', 'text', false, 1),
  ('drowning_checklist', 'water_body_type', 'Type of water body (pool, river, lake, ocean, flood water)', 'text', false, 2),
  ('drowning_checklist', 'rescuer_safety_confirmed', 'Confirmed no rescuer entered the water without training', 'boolean', false, 3),
  ('mass_casualty_checklist', 'casualty_count', 'Estimated total casualty count', 'text', true, 1),
  ('mass_casualty_checklist', 'triage_categories_assigned', 'Have triage categories been assigned to casualties', 'boolean', false, 2),
  ('mass_casualty_checklist', 'agencies_on_scene', 'Agencies currently on scene', 'text', false, 3)
) AS v(checklist_key, key, label, item_type, is_required, seq)
JOIN "checklists" c ON c."key" = v.checklist_key
WHERE NOT EXISTS (SELECT 1 FROM "checklist_items" ci WHERE ci."checklistId" = c."id" AND ci."key" = v.key);

-- Scenario-specific pathways: one small branching pathway per scenario,
-- same 1-2 stage discipline as 0055.
INSERT INTO "pathways" ("key", "label", "description", "domainGroup")
SELECT v.key, v.label, v.description, v.domain_group
FROM (VALUES
  ('fire_response', 'Fire Response', 'Triage and contain a structure, vehicle, or wildland fire.', 'rescue'),
  ('flood_response', 'Flood Response', 'Assess rising water and coordinate evacuation or rescue.', 'rescue'),
  ('gas_leak_response', 'Gas Leak Response', 'Assess and isolate an active gas leak.', 'rescue'),
  ('building_collapse_response', 'Building Collapse Response', 'Assess structural risk and coordinate extraction.', 'rescue'),
  ('robbery_response', 'Robbery Response', 'Assess immediate threat and route a safe police report.', 'criminal_security'),
  ('drowning_response', 'Drowning Response', 'Assess breathing status and coordinate resuscitation and transport.', 'rescue'),
  ('mass_casualty_response', 'Mass Casualty Response', 'Triage multiple casualties and coordinate multi-agency response.', 'mass_casualty')
) AS v(key, label, description, domain_group)
WHERE NOT EXISTS (SELECT 1 FROM "pathways" p WHERE p."key" = v.key);

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "isBranchPoint", "questionId")
SELECT p."id", 'triage_fire', 'Assess entrapment and spread', 'Determine whether anyone is trapped and whether the fire is spreading.', 1, true, q."id"
FROM "pathways" p, "questions" q WHERE p."key" = 'fire_response' AND q."key" = 'fire_anyone_trapped'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'triage_fire');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "protocolId", "checklistId")
SELECT p."id", 'contain_and_evacuate', 'Contain and evacuate', 'Follow evacuation protocol and capture scene details.', 2, pr."id", c."id"
FROM "pathways" p, "protocols" pr, "checklists" c
WHERE p."key" = 'fire_response' AND pr."key" = 'fire_evacuation' AND c."key" = 'fire_scene_checklist'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'contain_and_evacuate');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "isBranchPoint", "questionId")
SELECT p."id", 'assess_flood', 'Assess rising water and entrapment', 'Determine whether water is rising and whether anyone is trapped.', 1, true, q."id"
FROM "pathways" p, "questions" q WHERE p."key" = 'flood_response' AND q."key" = 'flood_water_rising'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'assess_flood');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "protocolId", "checklistId")
SELECT p."id", 'evacuate_and_rescue', 'Evacuate and rescue', 'Follow flood safety protocol and capture scene details.', 2, pr."id", c."id"
FROM "pathways" p, "protocols" pr, "checklists" c
WHERE p."key" = 'flood_response' AND pr."key" = 'flood_safety' AND c."key" = 'flood_scene_checklist'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'evacuate_and_rescue');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "isBranchPoint", "questionId")
SELECT p."id", 'assess_gas_leak', 'Assess whether the leak is still active', 'Determine whether the leak is ongoing and whether anyone shows symptoms.', 1, true, q."id"
FROM "pathways" p, "questions" q WHERE p."key" = 'gas_leak_response' AND q."key" = 'gas_leak_active'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'assess_gas_leak');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "protocolId", "checklistId")
SELECT p."id", 'evacuate_and_isolate', 'Evacuate and isolate', 'Follow gas leak safety protocol and capture scene details.', 2, pr."id", c."id"
FROM "pathways" p, "protocols" pr, "checklists" c
WHERE p."key" = 'gas_leak_response' AND pr."key" = 'gas_leak_safety' AND c."key" = 'gas_leak_checklist'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'evacuate_and_isolate');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "isBranchPoint", "questionId")
SELECT p."id", 'assess_structural_risk', 'Assess structural risk', 'Determine whether people are trapped and whether the structure is still unstable.', 1, true, q."id"
FROM "pathways" p, "questions" q WHERE p."key" = 'building_collapse_response' AND q."key" = 'collapse_structure_unstable'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'assess_structural_risk');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "requiresResponderAction", "checklistId")
SELECT p."id", 'extraction_coordination', 'Coordinate extraction', 'Coordinate technical rescue extraction and capture scene details.', 2, true, c."id"
FROM "pathways" p, "checklists" c
WHERE p."key" = 'building_collapse_response' AND c."key" = 'building_collapse_checklist'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'extraction_coordination');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "isBranchPoint", "questionId")
SELECT p."id", 'assess_immediate_threat', 'Assess immediate threat', 'Determine whether the offender is still present and whether it is safe to speak.', 1, true, q."id"
FROM "pathways" p, "questions" q WHERE p."key" = 'robbery_response' AND q."key" = 'crime_offender_present'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'assess_immediate_threat');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "checklistId")
SELECT p."id", 'safe_reporting', 'Prepare a safe report', 'Once safe, capture scene details for the police report.', 2, c."id"
FROM "pathways" p, "checklists" c
WHERE p."key" = 'robbery_response' AND c."key" = 'robbery_scene_checklist'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'safe_reporting');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "isBranchPoint", "questionId")
SELECT p."id", 'assess_breathing', 'Assess breathing status', 'Determine whether the person has been pulled from the water and is breathing.', 1, true, q."id"
FROM "pathways" p, "questions" q WHERE p."key" = 'drowning_response' AND q."key" = 'drowning_breathing_status'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'assess_breathing');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "requiresResponderAction", "protocolId", "checklistId")
SELECT p."id", 'resuscitation_and_transport', 'Resuscitation and transport', 'Follow drowning rescue response protocol and arrange transport.', 2, true, pr."id", c."id"
FROM "pathways" p, "protocols" pr, "checklists" c
WHERE p."key" = 'drowning_response' AND pr."key" = 'drowning_rescue_response' AND c."key" = 'drowning_checklist'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'resuscitation_and_transport');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "requiresResponderAction", "checklistId")
SELECT p."id", 'triage_multiple_casualties', 'Triage multiple casualties', 'Assign triage categories to each casualty and capture the total count.', 1, true, c."id"
FROM "pathways" p, "checklists" c
WHERE p."key" = 'mass_casualty_response' AND c."key" = 'mass_casualty_checklist'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'triage_multiple_casualties');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "requiresResponderAction")
SELECT p."id", 'coordinate_multi_agency', 'Coordinate multi-agency response', 'Coordinate the agencies now on scene.', 2, true
FROM "pathways" p WHERE p."key" = 'mass_casualty_response'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'coordinate_multi_agency');

-- Chain each pathway's first stage to its second now both rows exist.
UPDATE "pathway_stages" ps1
SET "nextStageIds" = (
  SELECT json_build_array(ps2."id") FROM "pathway_stages" ps2, "pathways" p2
  WHERE ps2."pathwayId" = p2."id" AND p2."key" = v.pathway_key AND ps2."key" = v.second_key
)
FROM "pathways" p1, (VALUES
  ('fire_response', 'triage_fire', 'contain_and_evacuate'),
  ('flood_response', 'assess_flood', 'evacuate_and_rescue'),
  ('gas_leak_response', 'assess_gas_leak', 'evacuate_and_isolate'),
  ('building_collapse_response', 'assess_structural_risk', 'extraction_coordination'),
  ('robbery_response', 'assess_immediate_threat', 'safe_reporting'),
  ('drowning_response', 'assess_breathing', 'resuscitation_and_transport'),
  ('mass_casualty_response', 'triage_multiple_casualties', 'coordinate_multi_agency')
) AS v(pathway_key, first_key, second_key)
WHERE ps1."pathwayId" = p1."id" AND p1."key" = v.pathway_key AND ps1."key" = v.first_key
AND (ps1."nextStageIds" IS NULL OR ps1."nextStageIds"::text = '[]');

-- Scenario-scoped bindings (scenarioId set): additive layer on top of the
-- existing generic dimension-level bindings from 0055 (rescue ->
-- immediate_safety+rescue, criminal_security -> police_reporting). A
-- citizen reporting "structure_fire" now gets BOTH the generic rescue
-- pathways AND the fire-specific one.
INSERT INTO "pathway_bindings" ("dimensionTypeId", "scenarioId", "pathwayId", "activationType")
SELECT dt."id", s."id", p."id", 'required'
FROM (VALUES
  ('structure_fire', 'rescue', 'fire_response'),
  ('flood', 'rescue', 'flood_response'),
  ('gas_leak', 'rescue', 'gas_leak_response'),
  ('building_collapse', 'rescue', 'building_collapse_response'),
  ('robbery', 'criminal_security', 'robbery_response'),
  ('theft', 'criminal_security', 'robbery_response'),
  ('drowning', 'rescue', 'drowning_response')
) AS v(scenario_key, dimension_key, pathway_key)
JOIN "emergency_scenarios" s ON s."key" = v.scenario_key
JOIN "emergency_dimension_types" dt ON dt."key" = v.dimension_key
JOIN "pathways" p ON p."key" = v.pathway_key
WHERE NOT EXISTS (SELECT 1 FROM "pathway_bindings" pb WHERE pb."dimensionTypeId" = dt."id" AND pb."scenarioId" = s."id" AND pb."pathwayId" = p."id");

-- Dimension-level binding (scenarioId NULL, mass_casualty_incident's own
-- scenario also covered by this same NULL-scenario binding, matching how
-- every dimension-level binding in 0055 already works): mass_casualty is
-- most often added to an already-reported incident by a responder
-- (addDimension), not selected as the citizen's original category, so
-- binding it to the dimension type (not a specific scenario) is correct.
INSERT INTO "pathway_bindings" ("dimensionTypeId", "pathwayId", "activationType")
SELECT dt."id", p."id", 'required'
FROM "emergency_dimension_types" dt, "pathways" p
WHERE dt."key" = 'mass_casualty' AND p."key" = 'mass_casualty_response'
AND NOT EXISTS (SELECT 1 FROM "pathway_bindings" pb WHERE pb."dimensionTypeId" = dt."id" AND pb."pathwayId" = p."id" AND pb."scenarioId" IS NULL);

-- === PART 2: Structured operational location on incidents =================
-- All nullable, additive. Mirrors the honest-by-design discipline 0036
-- established for latitude/longitude: no column is auto-filled or
-- backfilled with a guessed value, every one stays empty until a real
-- capture path (client or responder) writes to it.

ALTER TABLE "incidents" ADD COLUMN IF NOT EXISTS "county" varchar(100);
ALTER TABLE "incidents" ADD COLUMN IF NOT EXISTS "subCounty" varchar(100);
ALTER TABLE "incidents" ADD COLUMN IF NOT EXISTS "ward" varchar(100);
ALTER TABLE "incidents" ADD COLUMN IF NOT EXISTS "estate" varchar(150);
ALTER TABLE "incidents" ADD COLUMN IF NOT EXISTS "landmark" text;
ALTER TABLE "incidents" ADD COLUMN IF NOT EXISTS "road" text;
ALTER TABLE "incidents" ADD COLUMN IF NOT EXISTS "building" text;
ALTER TABLE "incidents" ADD COLUMN IF NOT EXISTS "floorRoom" text;
ALTER TABLE "incidents" ADD COLUMN IF NOT EXISTS "accessNotes" text;
-- 'exact' (device GPS) | 'approximate' (manual pin/area) | 'described'
-- (landmark/text only, no coordinate or pin)
ALTER TABLE "incidents" ADD COLUMN IF NOT EXISTS "locationConfidence" text;
-- 'gps' | 'manual' | 'responder_confirmed'
ALTER TABLE "incidents" ADD COLUMN IF NOT EXISTS "locationSource" text;
ALTER TABLE "incidents" ADD COLUMN IF NOT EXISTS "locationCapturedAt" timestamp;

CREATE INDEX IF NOT EXISTS "incidents_county_idx" ON "incidents" ("county") WHERE "county" IS NOT NULL;

COMMENT ON COLUMN "incidents"."locationConfidence" IS
  'exact = device GPS; approximate = manual pin or described area; described = landmark/text only, no coordinate. Never inferred, always set by the capture path itself.';
COMMENT ON COLUMN "incidents"."locationSource" IS
  'gps | manual | responder_confirmed. Honest provenance for locationConfidence, matching the institutional_reports isOfficial/environment discipline: never implied, always explicit.';
