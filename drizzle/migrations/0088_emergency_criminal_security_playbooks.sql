-- Emergency Architecture, phase 1d (final scenario-playbook batch):
-- the remaining criminal_security scenarios that only had the generic
-- police_reporting dimension-level binding from 0055 -- abduction_
-- kidnapping, enforced_disappearance, extrajudicial_killing,
-- human_trafficking, physical_assault_or_threat, torture, and
-- unlawful_arrest_detention. robbery/theft were already covered by
-- 0085's robbery_response. Completes scenario-specific coverage for all
-- 33 real, seeded scenarios except "medical_emergency", which is
-- deliberately left generic since it IS the generic case (0087).
--
-- These are lower acute-dispatch-urgency than 0085/0086/0087's scenarios
-- (most describe an already-occurred or in-progress human-rights
-- violation rather than a live physical hazard), so guidance leans
-- toward safe documentation and routing to free legal assistance --
-- this app's own core purpose -- rather than invented dispatch logic.
--
-- No new phone number is invented. DCI Hotline (0800 722 203) is already
-- vetted client-side. IPOA (Independent Policing Oversight Authority) is
-- referenced by name only, never with a phone number this codebase
-- hasn't independently verified -- the same discipline that kept
-- 0087 from inventing per-substance poisoning guidance.
--
-- CAUTION FOR FUTURE EDITS: no literal "--" inside any string value in
-- this file (see 0085's header; 0086 shipped this bug once already).

-- === Critical questions =====================================================

INSERT INTO "questions" ("key", "label", "answerType", "isRequired", "sensitivity", "choices")
SELECT v.key, v.label, v.answer_type, v.is_required, 'sensitive', v.choices::json
FROM (VALUES
  -- Abduction/kidnapping: still-captive status decides dispatch urgency;
  -- a ransom demand changes which specialized unit should be engaged.
  ('abduction_still_captive', 'Is the person still being held right now?', 'boolean', true, NULL),
  ('abduction_ransom_demanded', 'Has a ransom or demand been made?', 'boolean', false, NULL),

  -- Enforced disappearance: last-known contact narrows the search; suspected
  -- state/security involvement changes which oversight body is relevant.
  ('disappearance_last_contact', 'When and where was the person last seen or in contact?', 'text', false, NULL),
  ('disappearance_state_actor_suspected', 'Is there reason to believe security agencies or officials were involved?', 'boolean', false, NULL),

  -- Extrajudicial killing: whether others remain in danger decides dispatch
  -- urgency for them; direct witness status shapes how the report proceeds.
  ('eok_witnessed_directly', 'Did you witness this directly?', 'boolean', false, NULL),
  ('eok_others_at_risk', 'Are other people in immediate danger right now?', 'boolean', true, NULL),

  -- Human trafficking: known location changes whether an active-location
  -- report is possible; immediate danger decides emergency dispatch now
  -- versus a safer, delayed report.
  ('trafficking_victim_immediate_danger', 'Is the person in immediate danger right now?', 'boolean', true, NULL),
  ('trafficking_location_known', 'Do you know their current location?', 'boolean', false, NULL),

  -- Physical assault/threat: offender presence decides dispatch urgency;
  -- medical need decides whether ambulance should also be requested.
  ('assault_offender_present', 'Is the person who assaulted or threatened you still present or nearby?', 'boolean', true, NULL),
  ('assault_needs_medical_care', 'Do you need medical attention right now?', 'boolean', true, NULL),

  -- Torture: ongoing vs. already occurred decides emergency dispatch now
  -- versus a documentation-first report.
  ('torture_ongoing', 'Is this happening right now, or has it already occurred?', 'choice', true, '["Happening right now", "Already occurred"]'),
  ('torture_needs_medical_care', 'Does the person need medical attention right now?', 'boolean', true, NULL),

  -- Unlawful arrest/detention: known location decides whether family/legal
  -- counsel can be directed there now; lawyer access is itself a real,
  -- constitutionally-protected right whose absence changes urgency.
  ('arrest_location_known', 'Do you know where the person is being held?', 'boolean', false, NULL),
  ('arrest_access_to_lawyer', 'Has the person been allowed access to a lawyer or family member?', 'boolean', true, NULL)
) AS v(key, label, answer_type, is_required, choices)
WHERE NOT EXISTS (SELECT 1 FROM "questions" q WHERE q."key" = v.key);

-- === Safety protocols ========================================================

INSERT INTO "protocols" ("key", "label", "description", "category", "stepsJson", "sourceName")
SELECT v.key, v.label, v.description, v.category, v.steps::json, v.source
FROM (VALUES
  ('abduction_response', 'Abduction / Kidnapping Response', 'Immediate actions for a suspected abduction or kidnapping.', 'safety',
    '[{"order":1,"instruction":"If the person is still being held, call 999 or 112 immediately.","warning":true},{"order":2,"instruction":"Call the DCI Hotline: 0800 722 203 (toll-free) to report.","warning":false},{"order":3,"instruction":"Do not negotiate directly or publicize details that could endanger the person.","warning":true},{"order":4,"instruction":"Preserve any messages, calls, or notes from the captors.","warning":false}]',
    'Standard first-responder guidance for active abduction cases (structured approach reference)'),
  ('enforced_disappearance_response', 'Enforced Disappearance Response', 'Immediate actions when a person has disappeared under suspicious circumstances.', 'safety',
    '[{"order":1,"instruction":"Report to the nearest police station to obtain an Occurrence Book (OB) Number.","warning":false},{"order":2,"instruction":"Keep a record of all communications, sightings, and witnesses.","warning":false},{"order":3,"instruction":"If security agency or official involvement is suspected, this may also fall within the Independent Policing Oversight Authority''s mandate.","warning":false},{"order":4,"instruction":"Seek free legal assistance as soon as possible.","warning":false}]',
    'Standard human-rights case documentation guidance (structured approach reference)'),
  ('extrajudicial_killing_response', 'Extrajudicial Killing Response', 'Immediate actions when reporting a suspected extrajudicial killing.', 'safety',
    '[{"order":1,"instruction":"If others are in immediate danger, call 999 or 112.","warning":true},{"order":2,"instruction":"Do not disturb the scene if a crime may have occurred.","warning":true},{"order":3,"instruction":"Report to the nearest police station to obtain an Occurrence Book (OB) Number.","warning":false},{"order":4,"instruction":"Seek free legal assistance and document witness accounts as soon as possible.","warning":false}]',
    'Standard scene-preservation and human-rights case documentation guidance (structured approach reference)'),
  ('human_trafficking_response', 'Human Trafficking Response', 'Immediate actions when reporting suspected human trafficking.', 'safety',
    '[{"order":1,"instruction":"Do not confront suspected traffickers directly: this can endanger the victim and yourself.","warning":true},{"order":2,"instruction":"Call the DCI Hotline: 0800 722 203 (toll-free) to report what you have seen.","warning":false},{"order":3,"instruction":"Note identifying details safely if possible: location, vehicle, description, only if it does not put you at risk.","warning":false},{"order":4,"instruction":"If a victim is in immediate danger, call 999 or 112.","warning":true}]',
    'Standard first-responder guidance for suspected trafficking (structured approach reference)'),
  ('physical_assault_response', 'Physical Assault / Threat Response', 'Immediate actions after an assault or threat.', 'safety',
    '[{"order":1,"instruction":"Move to a safe location if possible.","warning":false},{"order":2,"instruction":"Call 999 or 112 if there is an ongoing threat.","warning":true},{"order":3,"instruction":"Seek medical attention for any injury, even if it seems minor.","warning":false},{"order":4,"instruction":"Once safe, report to the nearest police station for an Occurrence Book (OB) Number.","warning":false}]',
    'Standard first-responder guidance for assault (structured approach reference)'),
  ('torture_response', 'Torture Response', 'Immediate actions when reporting torture.', 'safety',
    '[{"order":1,"instruction":"If this is happening now and the person is in immediate danger, call 999 or 112.","warning":true},{"order":2,"instruction":"Seek medical attention as soon as possible.","warning":true},{"order":3,"instruction":"Report to the nearest police station for an Occurrence Book (OB) Number.","warning":false},{"order":4,"instruction":"Seek free legal assistance to document and pursue the case.","warning":false}]',
    'Standard human-rights case documentation guidance (structured approach reference)'),
  ('unlawful_arrest_response', 'Unlawful Arrest / Detention Response', 'Immediate actions for a suspected unlawful arrest or detention.', 'safety',
    '[{"order":1,"instruction":"Every arrested person has the right to be informed of the reason for arrest and to contact a lawyer and family.","warning":false},{"order":2,"instruction":"Note the time, location, and officers involved if it is safe to do so.","warning":false},{"order":3,"instruction":"Seek free legal assistance immediately.","warning":false},{"order":4,"instruction":"If misconduct is suspected, this may also fall within the Independent Policing Oversight Authority''s mandate.","warning":false}]',
    'Constitution of Kenya, Article 49 (arrested persons'' rights), structured approach reference')
) AS v(key, label, description, category, steps, source)
WHERE NOT EXISTS (SELECT 1 FROM "protocols" p WHERE p."key" = v.key);

-- === Evidence / case-handling checklists ====================================

INSERT INTO "checklists" ("key", "label", "description")
SELECT v.key, v.label, v.description
FROM (VALUES
  ('abduction_checklist', 'Abduction / Kidnapping Checklist', 'Information to capture for case handling.'),
  ('enforced_disappearance_checklist', 'Enforced Disappearance Checklist', 'Information to capture for case handling.'),
  ('extrajudicial_killing_checklist', 'Extrajudicial Killing Checklist', 'Information to capture for case handling.'),
  ('human_trafficking_checklist', 'Human Trafficking Checklist', 'Information to capture for case handling.'),
  ('physical_assault_checklist', 'Physical Assault Checklist', 'Information to capture for case handling.'),
  ('torture_checklist', 'Torture Checklist', 'Information to capture for case handling.'),
  ('unlawful_arrest_checklist', 'Unlawful Arrest / Detention Checklist', 'Information to capture for case handling.')
) AS v(key, label, description)
WHERE NOT EXISTS (SELECT 1 FROM "checklists" c WHERE c."key" = v.key);

INSERT INTO "checklist_items" ("checklistId", "key", "label", "itemType", "isRequired", "sequenceOrder")
SELECT c."id", v.key, v.label, v.item_type, v.is_required, v.seq
FROM (VALUES
  ('abduction_checklist', 'ransom_demand_details', 'Ransom or demand details, if any', 'text', false, 1),
  ('abduction_checklist', 'last_known_location', 'Last known location', 'text', false, 2),
  ('enforced_disappearance_checklist', 'suspected_involvement', 'Suspected agency or individuals involved, if known', 'text', false, 1),
  ('extrajudicial_killing_checklist', 'witnesses_present', 'Witnesses present', 'text', false, 1),
  ('extrajudicial_killing_checklist', 'scene_preserved', 'Scene preserved', 'boolean', false, 2),
  ('human_trafficking_checklist', 'suspected_location', 'Suspected location, if known', 'text', false, 1),
  ('human_trafficking_checklist', 'identifying_details', 'Identifying details noted safely', 'text', false, 2),
  ('physical_assault_checklist', 'injuries_present', 'Injuries present', 'boolean', false, 1),
  ('physical_assault_checklist', 'offender_description', 'Offender description, if known', 'text', false, 2),
  ('torture_checklist', 'medical_exam_completed', 'Medical exam completed', 'boolean', false, 1),
  ('unlawful_arrest_checklist', 'detention_location', 'Detention location, if known', 'text', false, 1),
  ('unlawful_arrest_checklist', 'lawyer_access_confirmed', 'Lawyer or family access confirmed', 'boolean', false, 2)
) AS v(checklist_key, key, label, item_type, is_required, seq)
JOIN "checklists" c ON c."key" = v.checklist_key
WHERE NOT EXISTS (SELECT 1 FROM "checklist_items" ci WHERE ci."checklistId" = c."id" AND ci."key" = v.key);

-- === Pathways ================================================================

INSERT INTO "pathways" ("key", "label", "description", "domainGroup")
SELECT v.key, v.label, v.description, v.domain_group
FROM (VALUES
  ('abduction_response_pathway', 'Abduction / Kidnapping Response', 'Assess captivity status and route to the correct response.', 'criminal_security'),
  ('enforced_disappearance_response_pathway', 'Enforced Disappearance Response', 'Assess last known contact and route to documentation and oversight.', 'criminal_security'),
  ('extrajudicial_killing_response_pathway', 'Extrajudicial Killing Response', 'Assess danger to others and route to reporting.', 'criminal_security'),
  ('human_trafficking_response_pathway', 'Human Trafficking Response', 'Assess immediate danger and route to safe reporting.', 'criminal_security'),
  ('physical_assault_response_pathway', 'Physical Assault / Threat Response', 'Assess immediate threat and route to safety and reporting.', 'criminal_security'),
  ('torture_response_pathway', 'Torture Response', 'Assess whether this is ongoing and route accordingly.', 'criminal_security'),
  ('unlawful_arrest_response_pathway', 'Unlawful Arrest / Detention Response', 'Assess access to legal counsel and route to legal assistance.', 'criminal_security')
) AS v(key, label, description, domain_group)
WHERE NOT EXISTS (SELECT 1 FROM "pathways" p WHERE p."key" = v.key);

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "isBranchPoint", "questionId")
SELECT p."id", v.stage_key, v.label, v.description, 1, true, q."id"
FROM "pathways" p, "questions" q,
  (VALUES
    ('abduction_response_pathway', 'assess_abduction_status', 'Assess captivity status', 'Determine whether the person is still being held.', 'abduction_still_captive'),
    ('enforced_disappearance_response_pathway', 'assess_disappearance_context', 'Assess last known contact', 'Determine whether security agency involvement is suspected.', 'disappearance_state_actor_suspected'),
    ('extrajudicial_killing_response_pathway', 'assess_eok_danger', 'Assess danger to others', 'Determine whether other people are in immediate danger.', 'eok_others_at_risk'),
    ('human_trafficking_response_pathway', 'assess_trafficking_danger', 'Assess immediate danger', 'Determine whether the person is in immediate danger.', 'trafficking_victim_immediate_danger'),
    ('physical_assault_response_pathway', 'assess_assault_threat', 'Assess immediate threat', 'Determine whether the offender is still present.', 'assault_offender_present'),
    ('torture_response_pathway', 'assess_torture_status', 'Assess whether this is ongoing', 'Determine whether this is happening now or already occurred.', 'torture_ongoing'),
    ('unlawful_arrest_response_pathway', 'assess_arrest_legal_access', 'Assess access to legal counsel', 'Determine whether the person has been allowed access to a lawyer or family.', 'arrest_access_to_lawyer')
  ) AS v(pathway_key, stage_key, label, description, question_key)
WHERE p."key" = v.pathway_key AND q."key" = v.question_key
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = v.stage_key);

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "protocolId", "checklistId")
SELECT p."id", v.stage_key, v.label, v.description, 2, pr."id", c."id"
FROM "pathways" p, "protocols" pr, "checklists" c,
  (VALUES
    ('abduction_response_pathway', 'abduction_reporting', 'Reporting', 'Follow abduction response protocol and capture case details.', 'abduction_response', 'abduction_checklist'),
    ('enforced_disappearance_response_pathway', 'disappearance_reporting', 'Reporting', 'Follow enforced disappearance response protocol and capture case details.', 'enforced_disappearance_response', 'enforced_disappearance_checklist'),
    ('extrajudicial_killing_response_pathway', 'eok_reporting', 'Reporting', 'Follow extrajudicial killing response protocol and capture case details.', 'extrajudicial_killing_response', 'extrajudicial_killing_checklist'),
    ('human_trafficking_response_pathway', 'trafficking_reporting', 'Reporting', 'Follow human trafficking response protocol and capture case details.', 'human_trafficking_response', 'human_trafficking_checklist'),
    ('physical_assault_response_pathway', 'assault_safety_and_reporting', 'Safety and reporting', 'Follow physical assault response protocol and capture case details.', 'physical_assault_response', 'physical_assault_checklist'),
    ('torture_response_pathway', 'torture_care_and_reporting', 'Care and reporting', 'Follow torture response protocol and capture case details.', 'torture_response', 'torture_checklist'),
    ('unlawful_arrest_response_pathway', 'arrest_legal_assistance', 'Legal assistance', 'Follow unlawful arrest response protocol and capture case details.', 'unlawful_arrest_response', 'unlawful_arrest_checklist')
  ) AS v(pathway_key, stage_key, label, description, protocol_key, checklist_key)
WHERE p."key" = v.pathway_key AND pr."key" = v.protocol_key AND c."key" = v.checklist_key
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = v.stage_key);

UPDATE "pathway_stages" ps1
SET "nextStageIds" = (
  SELECT json_build_array(ps2."id") FROM "pathway_stages" ps2, "pathways" p2
  WHERE ps2."pathwayId" = p2."id" AND p2."key" = v.pathway_key AND ps2."key" = v.second_key
)
FROM "pathways" p1, (VALUES
  ('abduction_response_pathway', 'assess_abduction_status', 'abduction_reporting'),
  ('enforced_disappearance_response_pathway', 'assess_disappearance_context', 'disappearance_reporting'),
  ('extrajudicial_killing_response_pathway', 'assess_eok_danger', 'eok_reporting'),
  ('human_trafficking_response_pathway', 'assess_trafficking_danger', 'trafficking_reporting'),
  ('physical_assault_response_pathway', 'assess_assault_threat', 'assault_safety_and_reporting'),
  ('torture_response_pathway', 'assess_torture_status', 'torture_care_and_reporting'),
  ('unlawful_arrest_response_pathway', 'assess_arrest_legal_access', 'arrest_legal_assistance')
) AS v(pathway_key, first_key, second_key)
WHERE ps1."pathwayId" = p1."id" AND p1."key" = v.pathway_key AND ps1."key" = v.first_key
AND (ps1."nextStageIds" IS NULL OR ps1."nextStageIds"::text = '[]');

-- === Scenario-scoped bindings: additive on top of the existing generic
-- police_reporting dimension-level binding from 0055. =======================

INSERT INTO "pathway_bindings" ("dimensionTypeId", "scenarioId", "pathwayId", "activationType")
SELECT dt."id", s."id", p."id", 'required'
FROM (VALUES
  ('abduction_kidnapping', 'criminal_security', 'abduction_response_pathway'),
  ('enforced_disappearance', 'criminal_security', 'enforced_disappearance_response_pathway'),
  ('extrajudicial_killing', 'criminal_security', 'extrajudicial_killing_response_pathway'),
  ('human_trafficking', 'criminal_security', 'human_trafficking_response_pathway'),
  ('physical_assault_or_threat', 'criminal_security', 'physical_assault_response_pathway'),
  ('torture', 'criminal_security', 'torture_response_pathway'),
  ('unlawful_arrest_detention', 'criminal_security', 'unlawful_arrest_response_pathway')
) AS v(scenario_key, dimension_key, pathway_key)
JOIN "emergency_scenarios" s ON s."key" = v.scenario_key
JOIN "emergency_dimension_types" dt ON dt."key" = v.dimension_key
JOIN "pathways" p ON p."key" = v.pathway_key
WHERE NOT EXISTS (SELECT 1 FROM "pathway_bindings" pb WHERE pb."dimensionTypeId" = dt."id" AND pb."scenarioId" = s."id" AND pb."pathwayId" = p."id");
