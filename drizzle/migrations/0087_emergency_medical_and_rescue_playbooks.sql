-- Emergency Architecture, phase 1c: scenario-specific playbooks for the
-- remaining real, keyword-reachable rescue and medical scenarios that
-- still only got generic dimension-level guidance after 0085/0086 --
-- cardiac_arrest, stroke, poisoning, overdose, unconscious_collapse
-- (medical) and road_traffic_accident, earthquake, explosion, landslide
-- (rescue). Confirmed reachable today via server/routers/udre.ts's
-- EMERGENCY_KEYWORDS fast-path ("heart attack" -> cardiac_arrest, "stroke"
-- -> stroke, "unconscious" -> unconscious_collapse, "overdose" -> overdose,
-- "road accident" -> road_traffic_accident, "earthquake"/"explosion"/
-- "landslide" -> themselves), not dead taxonomy rows. "medical_emergency"
-- itself is deliberately left generic -- it IS the generic case, per the
-- brief's "never ask a question merely because a field exists" standard
-- applied to whole scenarios, not just questions.
--
-- Same additive, idempotent shape as 0085/0086. cardiac_arrest reuses
-- 0055's existing "cpr" protocol rather than duplicating it -- the
-- content is already correct and already sourced.
--
-- Poisoning/overdose guidance deliberately stays non-substance-specific
-- (contact a professional, do not induce vomiting or self-treat, bring
-- the container/packaging), matching a boundary this codebase already
-- drew for itself: client/src/pages/Emergency.tsx's own CATEGORY_GUIDANCE
-- comment states it "intentionally does not invent step-by-step guidance
-- for categories like burns, poisoning, or electrical hazards, where
-- wrong specifics could cause real harm." The real KNH Poison Information
-- Centre number (020 272 6300) already exists in that file's vetted
-- STATIC_CONTACTS and is reused here, not invented.
--
-- CAUTION FOR FUTURE EDITS: no literal "--" inside any string value in
-- this file (see 0085's header; 0086 shipped exactly this bug once
-- already and caught it only because the new activation tests exist).

-- === Critical questions =====================================================

INSERT INTO "questions" ("key", "label", "answerType", "isRequired", "sensitivity", "choices")
SELECT v.key, v.label, v.answer_type, v.is_required, 'standard', v.choices::json
FROM (VALUES
  -- Cardiac arrest: breathing status decides whether CPR starts now; AED
  -- availability decides whether to send someone to fetch one.
  ('cardiac_is_breathing', 'Is the person breathing normally?', 'boolean', true, NULL),
  ('cardiac_aed_available', 'Is an AED (automated defibrillator) available nearby?', 'boolean', false, NULL),

  -- Stroke: FAST (Face, Arm, Speech, Time) is the standard rapid stroke
  -- recognition tool -- a positive sign means call an ambulance now, and
  -- the exact onset time genuinely changes treatment eligibility at
  -- hospital, so both are asked, never asked because a field exists.
  ('stroke_fast_signs_present', 'Does the person have sudden face drooping, arm weakness, or slurred speech, even if it has since improved?', 'boolean', true, NULL),
  ('stroke_onset_time', 'What time did symptoms start, or when were they last seen normal?', 'text', false, NULL),

  -- Poisoning: what was taken changes what professional guidance applies;
  -- consciousness/breathing is the immediate triage question.
  ('poisoning_substance_known', 'What was taken or what was the person exposed to, if known?', 'text', false, NULL),
  ('poisoning_conscious_breathing', 'Is the person conscious and breathing normally?', 'boolean', true, NULL),

  -- Overdose: same triage logic as poisoning, substance separately asked
  -- since the response context (medication/drugs) differs.
  ('overdose_conscious_breathing', 'Is the person conscious and breathing normally?', 'boolean', true, NULL),
  ('overdose_substance_known', 'What substance was taken, if known?', 'text', false, NULL),

  -- Unconscious collapse: breathing status is the single most
  -- decision-relevant question (CPR vs. recovery position); suspected
  -- cause helps responders prepare, not required to act.
  ('collapse_breathing_status', 'Is the person breathing?', 'choice', true, '["Breathing normally", "Breathing abnormally", "Not breathing"]'),
  ('collapse_suspected_cause', 'Do you know what may have caused the collapse (for example injury, seizure, or fainting)?', 'text', false, NULL),

  -- Road traffic accident: each of these changes a distinct dispatch
  -- decision (fire/rescue extraction, fire risk, traffic control,
  -- number of ambulances needed) -- not covered by the existing generic
  -- rescue dimension's own is_anyone_unconscious question alone.
  ('rta_anyone_trapped', 'Is anyone trapped in a vehicle?', 'boolean', true, NULL),
  ('rta_fuel_leak_or_fire', 'Is there a fuel leak or fire risk?', 'boolean', true, NULL),
  ('rta_road_blocked', 'Is the road blocked, creating danger to other traffic?', 'boolean', false, NULL),
  ('rta_injured_count', 'Roughly how many people appear injured?', 'text', false, NULL),

  -- Earthquake / explosion / landslide: each question changes whether
  -- the scene is still actively dangerous (do not approach) versus
  -- stable enough for a search-and-rescue response.
  ('eq_building_damage', 'Is there visible damage to buildings or structures nearby?', 'boolean', false, NULL),
  ('eq_anyone_trapped', 'Is anyone trapped?', 'boolean', true, NULL),
  ('explosion_further_risk', 'Is there a risk of further explosion, such as gas, fuel, or chemicals nearby?', 'boolean', true, NULL),
  ('explosion_anyone_trapped', 'Is anyone trapped?', 'boolean', true, NULL),
  ('landslide_still_moving', 'Is the ground or debris still moving?', 'boolean', true, NULL),
  ('landslide_anyone_trapped', 'Is anyone trapped?', 'boolean', true, NULL)
) AS v(key, label, answer_type, is_required, choices)
WHERE NOT EXISTS (SELECT 1 FROM "questions" q WHERE q."key" = v.key);

-- === Safety protocols ========================================================

INSERT INTO "protocols" ("key", "label", "description", "category", "stepsJson", "sourceName")
SELECT v.key, v.label, v.description, v.category, v.steps::json, v.source
FROM (VALUES
  ('stroke_response', 'Stroke Response', 'Immediate actions for suspected stroke.', 'first_aid',
    '[{"order":1,"instruction":"Call 999 or 112 immediately.","warning":true},{"order":2,"instruction":"Note the exact time symptoms started, or when the person was last seen normal, and tell this to responders.","warning":false},{"order":3,"instruction":"Do not give the person food, drink, or medication.","warning":true},{"order":4,"instruction":"If the person is unconscious or vomiting, turn them onto their side.","warning":true},{"order":5,"instruction":"Keep the person calm and reassured while you wait for help.","warning":false}]',
    'FAST (Face, Arm, Speech, Time) stroke recognition, WHO Basic Emergency Care (structured approach reference)'),
  ('poisoning_response', 'Poisoning Response', 'Immediate actions for suspected poisoning or exposure.', 'first_aid',
    '[{"order":1,"instruction":"Call 999 or 112, or the KNH Poison Information Centre: 020 272 6300.","warning":true},{"order":2,"instruction":"Do not induce vomiting or give anything by mouth unless a professional instructs you to.","warning":true},{"order":3,"instruction":"If possible, bring the container, packaging, or substance with you.","warning":false},{"order":4,"instruction":"If the person is unconscious or not breathing normally, be ready to begin CPR.","warning":true}]',
    'WHO Basic Emergency Care (structured approach reference)'),
  ('overdose_response', 'Overdose Response', 'Immediate actions for suspected overdose.', 'first_aid',
    '[{"order":1,"instruction":"Call 999 or 112 immediately.","warning":true},{"order":2,"instruction":"If the person is not breathing normally, be ready to begin CPR.","warning":true},{"order":3,"instruction":"If unconscious but breathing normally, place them in the recovery position on their side.","warning":false},{"order":4,"instruction":"Do not induce vomiting.","warning":true},{"order":5,"instruction":"If possible, bring any packaging or pills found nearby, and stay with the person.","warning":false}]',
    'WHO Basic Emergency Care (structured approach reference)'),
  ('unconscious_person_response', 'Unconscious Person Response', 'Immediate actions for a person who is unconscious.', 'first_aid',
    '[{"order":1,"instruction":"Check responsiveness and breathing.","warning":false},{"order":2,"instruction":"If not breathing normally, begin CPR immediately.","warning":true},{"order":3,"instruction":"If breathing normally, place them in the recovery position on their side.","warning":false},{"order":4,"instruction":"Loosen any tight clothing and stay with them, monitoring their breathing until help arrives.","warning":false},{"order":5,"instruction":"Do not give food or water.","warning":true}]',
    'WHO Basic Emergency Care (structured approach reference)'),
  ('road_traffic_accident_response', 'Road Traffic Accident Response', 'Immediate actions at the scene of a road traffic accident.', 'safety',
    '[{"order":1,"instruction":"If safe to do so, turn on hazard lights and warn oncoming traffic.","warning":false},{"order":2,"instruction":"Do not move injured people unless they are in immediate danger, such as fire.","warning":true},{"order":3,"instruction":"Do not remove a motorcyclist''s helmet unless necessary for them to breathe.","warning":true},{"order":4,"instruction":"Keep bystanders clear of any leaking fuel.","warning":true},{"order":5,"instruction":"Call 999 or 112, or NTSA Road Rescue: 0800 723 723 (toll-free).","warning":false}]',
    'WHO Basic Emergency Care (structured approach reference)'),
  ('earthquake_response', 'Earthquake Response', 'Immediate actions during and after an earthquake.', 'safety',
    '[{"order":1,"instruction":"During shaking: Drop, Cover, and Hold On under sturdy furniture.","warning":false},{"order":2,"instruction":"Once shaking stops, move to open ground away from buildings and power lines.","warning":true},{"order":3,"instruction":"Be prepared for aftershocks.","warning":true},{"order":4,"instruction":"Never use lifts.","warning":true},{"order":5,"instruction":"If safe to do so, check for injuries and trapped people nearby.","warning":false}]',
    'Standard earthquake safety guidance (structured approach reference)'),
  ('explosion_response', 'Explosion Response', 'Immediate actions after an explosion.', 'safety',
    '[{"order":1,"instruction":"Move away from the affected area to a safe distance.","warning":true},{"order":2,"instruction":"Do not return for belongings.","warning":true},{"order":3,"instruction":"Watch for secondary hazards such as fire, structural collapse, or further explosions.","warning":true},{"order":4,"instruction":"Call 999 or 112 and the Fire Brigade.","warning":false}]',
    'Standard first-responder scene-safety guidance (structured approach reference)'),
  ('landslide_response', 'Landslide Response', 'Immediate actions during or after a landslide.', 'safety',
    '[{"order":1,"instruction":"Move away from the path of the slide to stable, higher ground.","warning":true},{"order":2,"instruction":"Avoid the base or top of the slope.","warning":true},{"order":3,"instruction":"Watch for secondary slides.","warning":true},{"order":4,"instruction":"Do not attempt to dig out a trapped person yourself if the ground is still unstable.","warning":true},{"order":5,"instruction":"Call Kenya Red Cross: 1199 (toll-free) or 999.","warning":false}]',
    'Standard landslide safety guidance (structured approach reference)')
) AS v(key, label, description, category, steps, source)
WHERE NOT EXISTS (SELECT 1 FROM "protocols" p WHERE p."key" = v.key);

-- === Evidence / case-handling checklists ====================================

INSERT INTO "checklists" ("key", "label", "description")
SELECT v.key, v.label, v.description
FROM (VALUES
  ('cardiac_arrest_checklist', 'Cardiac Arrest Checklist', 'Information to capture for cardiac arrest response.'),
  ('stroke_checklist', 'Stroke Checklist', 'Information to capture for stroke response.'),
  ('poisoning_checklist', 'Poisoning Checklist', 'Information to capture for poisoning response.'),
  ('overdose_checklist', 'Overdose Checklist', 'Information to capture for overdose response.'),
  ('unconscious_collapse_checklist', 'Unconscious Collapse Checklist', 'Information to capture for an unconscious person.'),
  ('road_traffic_accident_checklist', 'Road Traffic Accident Checklist', 'Information to capture at the scene of a road accident.'),
  ('earthquake_checklist', 'Earthquake Checklist', 'Information to capture after an earthquake.'),
  ('explosion_checklist', 'Explosion Checklist', 'Information to capture after an explosion.'),
  ('landslide_checklist', 'Landslide Checklist', 'Information to capture after a landslide.')
) AS v(key, label, description)
WHERE NOT EXISTS (SELECT 1 FROM "checklists" c WHERE c."key" = v.key);

INSERT INTO "checklist_items" ("checklistId", "key", "label", "itemType", "isRequired", "sequenceOrder")
SELECT c."id", v.key, v.label, v.item_type, v.is_required, v.seq
FROM (VALUES
  ('cardiac_arrest_checklist', 'aed_used', 'AED used', 'boolean', false, 1),
  ('cardiac_arrest_checklist', 'bystander_cpr_started', 'Bystander CPR started before responders arrived', 'boolean', false, 2),
  ('stroke_checklist', 'symptom_onset_time', 'Symptom onset time recorded', 'text', false, 1),
  ('poisoning_checklist', 'substance_identified', 'Substance identified', 'text', false, 1),
  ('poisoning_checklist', 'container_brought', 'Container or packaging brought to responders', 'boolean', false, 2),
  ('overdose_checklist', 'substance_identified', 'Substance identified', 'text', false, 1),
  ('unconscious_collapse_checklist', 'suspected_cause', 'Suspected cause recorded', 'text', false, 1),
  ('road_traffic_accident_checklist', 'vehicles_involved', 'Number and type of vehicles involved', 'text', false, 1),
  ('road_traffic_accident_checklist', 'casualty_count', 'Number of casualties', 'text', true, 2),
  ('road_traffic_accident_checklist', 'road_blocked', 'Road blocked to other traffic', 'boolean', false, 3),
  ('earthquake_checklist', 'structural_damage_observed', 'Structural damage observed', 'text', false, 1),
  ('explosion_checklist', 'suspected_source', 'Suspected source of the explosion', 'text', false, 1),
  ('landslide_checklist', 'area_still_unstable', 'Area still unstable', 'boolean', false, 1)
) AS v(checklist_key, key, label, item_type, is_required, seq)
JOIN "checklists" c ON c."key" = v.checklist_key
WHERE NOT EXISTS (SELECT 1 FROM "checklist_items" ci WHERE ci."checklistId" = c."id" AND ci."key" = v.key);

-- === Pathways: one branch-point (critical question) stage + one
-- protocol/checklist stage per scenario, identical shape to 0085/0086. ====

INSERT INTO "pathways" ("key", "label", "description", "domainGroup")
SELECT v.key, v.label, v.description, v.domain_group
FROM (VALUES
  ('cardiac_arrest_response', 'Cardiac Arrest Response', 'Assess breathing status and coordinate CPR and AED use.', 'medical'),
  ('stroke_response_pathway', 'Stroke Response', 'Assess FAST signs and onset time, and route to urgent transport.', 'medical'),
  ('poisoning_response_pathway', 'Poisoning Response', 'Assess consciousness and route to professional guidance.', 'medical'),
  ('overdose_response_pathway', 'Overdose Response', 'Assess consciousness and route to emergency care.', 'medical'),
  ('unconscious_collapse_response', 'Unconscious Collapse Response', 'Assess breathing status and route to CPR or recovery position.', 'medical'),
  ('road_traffic_accident_response_pathway', 'Road Traffic Accident Response', 'Assess entrapment, fire risk, and road safety.', 'rescue'),
  ('earthquake_response_pathway', 'Earthquake Response', 'Assess structural damage and entrapment.', 'rescue'),
  ('explosion_response_pathway', 'Explosion Response', 'Assess further explosion risk and entrapment.', 'rescue'),
  ('landslide_response_pathway', 'Landslide Response', 'Assess ongoing ground movement and entrapment.', 'rescue')
) AS v(key, label, description, domain_group)
WHERE NOT EXISTS (SELECT 1 FROM "pathways" p WHERE p."key" = v.key);

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "isBranchPoint", "questionId")
SELECT p."id", v.stage_key, v.label, v.description, 1, true, q."id"
FROM "pathways" p, "questions" q,
  (VALUES
    ('cardiac_arrest_response', 'assess_cardiac_breathing', 'Assess breathing', 'Determine whether the person is breathing normally.', 'cardiac_is_breathing'),
    ('stroke_response_pathway', 'assess_stroke_signs', 'Assess FAST signs', 'Determine whether sudden face, arm, or speech symptoms are present.', 'stroke_fast_signs_present'),
    ('poisoning_response_pathway', 'assess_poisoning_status', 'Assess consciousness and breathing', 'Determine whether the person is conscious and breathing normally.', 'poisoning_conscious_breathing'),
    ('overdose_response_pathway', 'assess_overdose_status', 'Assess consciousness and breathing', 'Determine whether the person is conscious and breathing normally.', 'overdose_conscious_breathing'),
    ('unconscious_collapse_response', 'assess_collapse_breathing', 'Assess breathing', 'Determine the person''s breathing status.', 'collapse_breathing_status'),
    ('road_traffic_accident_response_pathway', 'assess_rta_entrapment', 'Assess entrapment and fire risk', 'Determine whether anyone is trapped in a vehicle.', 'rta_anyone_trapped'),
    ('earthquake_response_pathway', 'assess_eq_entrapment', 'Assess entrapment', 'Determine whether anyone is trapped.', 'eq_anyone_trapped'),
    ('explosion_response_pathway', 'assess_explosion_entrapment', 'Assess entrapment', 'Determine whether anyone is trapped.', 'explosion_anyone_trapped'),
    ('landslide_response_pathway', 'assess_landslide_entrapment', 'Assess entrapment', 'Determine whether anyone is trapped.', 'landslide_anyone_trapped')
  ) AS v(pathway_key, stage_key, label, description, question_key)
WHERE p."key" = v.pathway_key AND q."key" = v.question_key
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = v.stage_key);

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "protocolId", "checklistId")
SELECT p."id", v.stage_key, v.label, v.description, 2, pr."id", c."id"
FROM "pathways" p, "protocols" pr, "checklists" c,
  (VALUES
    ('cardiac_arrest_response', 'cardiac_cpr_and_aed', 'CPR and AED', 'Follow CPR protocol and capture case details.', 'cpr', 'cardiac_arrest_checklist'),
    ('stroke_response_pathway', 'stroke_urgent_transport', 'Urgent transport', 'Follow stroke response protocol and capture case details.', 'stroke_response', 'stroke_checklist'),
    ('poisoning_response_pathway', 'poisoning_care', 'Care and guidance', 'Follow poisoning response protocol and capture case details.', 'poisoning_response', 'poisoning_checklist'),
    ('overdose_response_pathway', 'overdose_care', 'Emergency care', 'Follow overdose response protocol and capture case details.', 'overdose_response', 'overdose_checklist'),
    ('unconscious_collapse_response', 'collapse_first_aid', 'First aid', 'Follow unconscious person response protocol and capture case details.', 'unconscious_person_response', 'unconscious_collapse_checklist'),
    ('road_traffic_accident_response_pathway', 'rta_scene_management', 'Scene management', 'Follow road traffic accident response protocol and capture case details.', 'road_traffic_accident_response', 'road_traffic_accident_checklist'),
    ('earthquake_response_pathway', 'eq_safety_and_rescue', 'Safety and rescue', 'Follow earthquake response protocol and capture case details.', 'earthquake_response', 'earthquake_checklist'),
    ('explosion_response_pathway', 'explosion_safety', 'Safety and rescue', 'Follow explosion response protocol and capture case details.', 'explosion_response', 'explosion_checklist'),
    ('landslide_response_pathway', 'landslide_safety_and_rescue', 'Safety and rescue', 'Follow landslide response protocol and capture case details.', 'landslide_response', 'landslide_checklist')
  ) AS v(pathway_key, stage_key, label, description, protocol_key, checklist_key)
WHERE p."key" = v.pathway_key AND pr."key" = v.protocol_key AND c."key" = v.checklist_key
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = v.stage_key);

UPDATE "pathway_stages" ps1
SET "nextStageIds" = (
  SELECT json_build_array(ps2."id") FROM "pathway_stages" ps2, "pathways" p2
  WHERE ps2."pathwayId" = p2."id" AND p2."key" = v.pathway_key AND ps2."key" = v.second_key
)
FROM "pathways" p1, (VALUES
  ('cardiac_arrest_response', 'assess_cardiac_breathing', 'cardiac_cpr_and_aed'),
  ('stroke_response_pathway', 'assess_stroke_signs', 'stroke_urgent_transport'),
  ('poisoning_response_pathway', 'assess_poisoning_status', 'poisoning_care'),
  ('overdose_response_pathway', 'assess_overdose_status', 'overdose_care'),
  ('unconscious_collapse_response', 'assess_collapse_breathing', 'collapse_first_aid'),
  ('road_traffic_accident_response_pathway', 'assess_rta_entrapment', 'rta_scene_management'),
  ('earthquake_response_pathway', 'assess_eq_entrapment', 'eq_safety_and_rescue'),
  ('explosion_response_pathway', 'assess_explosion_entrapment', 'explosion_safety'),
  ('landslide_response_pathway', 'assess_landslide_entrapment', 'landslide_safety_and_rescue')
) AS v(pathway_key, first_key, second_key)
WHERE ps1."pathwayId" = p1."id" AND p1."key" = v.pathway_key AND ps1."key" = v.first_key
AND (ps1."nextStageIds" IS NULL OR ps1."nextStageIds"::text = '[]');

-- === Scenario-scoped bindings: additive layer on top of the existing
-- generic dimension-level medical_response+ambulance_transport (medical)
-- and rescue+immediate_safety (rescue) bindings from 0055. =================

INSERT INTO "pathway_bindings" ("dimensionTypeId", "scenarioId", "pathwayId", "activationType")
SELECT dt."id", s."id", p."id", 'required'
FROM (VALUES
  ('cardiac_arrest', 'medical', 'cardiac_arrest_response'),
  ('stroke', 'medical', 'stroke_response_pathway'),
  ('poisoning', 'medical', 'poisoning_response_pathway'),
  ('overdose', 'medical', 'overdose_response_pathway'),
  ('unconscious_collapse', 'medical', 'unconscious_collapse_response'),
  ('road_traffic_accident', 'rescue', 'road_traffic_accident_response_pathway'),
  ('earthquake', 'rescue', 'earthquake_response_pathway'),
  ('explosion', 'rescue', 'explosion_response_pathway'),
  ('landslide', 'rescue', 'landslide_response_pathway')
) AS v(scenario_key, dimension_key, pathway_key)
JOIN "emergency_scenarios" s ON s."key" = v.scenario_key
JOIN "emergency_dimension_types" dt ON dt."key" = v.dimension_key
JOIN "pathways" p ON p."key" = v.pathway_key
WHERE NOT EXISTS (SELECT 1 FROM "pathway_bindings" pb WHERE pb."dimensionTypeId" = dt."id" AND pb."scenarioId" = s."id" AND pb."pathwayId" = p."id");
