-- Emergency Architecture, phase 1b: scenario-specific playbooks for the
-- three dimension types that currently have ZERO pathway content --
-- gbv (domestic_violence, femicide, sexual_assault), mental_health
-- (mental_health_crisis, suicide_self_harm), and child_protection
-- (child_abuse, fgm, child_labour). Confirmed via direct production query
-- (scripts/inspect-emergency-taxonomy.ts) that these 8 scenarios exist
-- and are citizen-reportable today but activatePathwaysForDimension
-- returns nothing for them -- no critical questions, no safety protocol,
-- no case tracking, on the highest safety/legal-stakes categories in the
-- whole taxonomy. Prioritized ahead of the remaining lower-stakes gaps
-- (medical sub-type differentiation, road_traffic_accident, earthquake,
-- etc. -- next pass) per explicit user direction: build what changes
-- safety, dispatch, investigation, treatment, escalation, or legal
-- protection first, not what merely fills a taxonomy gap.
--
-- Same additive discipline as 0085: every insert is idempotent
-- (WHERE NOT EXISTS), nothing existing is altered, one small pathway
-- (branch-point question stage + protocol/checklist stage) per scenario.
--
-- Sourcing discipline: guidance steps are drawn from the same real,
-- already-vetted hotlines this codebase already surfaces client-side
-- (client/src/pages/Emergency.tsx CATEGORY_GUIDANCE -- GBV Hotline 1195,
-- Childline Kenya 116, Mental Health Helpline 0800 723 253 / Befrienders
-- Kenya) plus WHO's own structured reference frameworks for GBV clinical
-- care and mhGAP crisis intervention -- the same "structured approach
-- reference, not a fabricated clinical source" discipline 0055/0085 used
-- for CPR/evacuation. No new phone number or facility is invented here.
--
-- Critical-question design follows the explicit brief: every question
-- must change what happens next (immediate danger triage, dispatch
-- urgency, whether a medical or child_protection dimension should also
-- be opened, whether a time-sensitive medical window still applies) --
-- never a question asked merely because a field exists to hold the
-- answer.
--
-- CAUTION FOR FUTURE EDITS: see 0085's own header -- the PGlite
-- migration runner splits on bare semicolons and strips double-hyphens
-- to end-of-line even inside quoted strings. No semicolon or literal
-- double-hyphen inside any string value in this file.

-- === Critical questions =====================================================

INSERT INTO "questions" ("key", "label", "answerType", "isRequired", "sensitivity", "choices")
SELECT v.key, v.label, v.answer_type, v.is_required, 'sensitive', v.choices::json
FROM (VALUES
  -- Domestic violence: is the person still able to reach the caller right
  -- now (dispatch urgency / safe-location instruction), do they need
  -- medical care now, do they have somewhere safe to go, are children
  -- also at risk (whether to also open a child_protection dimension).
  ('dv_abuser_has_access_now', 'Is the person who harmed you present or able to reach you right now?', 'boolean', true, NULL),
  ('dv_needs_medical_care', 'Do you need medical attention right now?', 'boolean', true, NULL),
  ('dv_has_safe_place', 'Do you have a safe place you can go to right now?', 'boolean', false, NULL),
  ('dv_children_at_risk', 'Are there children in the home who may also be at risk?', 'boolean', false, NULL),

  -- Sexual assault: the 72-hour window is a real, WHO-recognised clinical
  -- threshold (post-exposure HIV prophylaxis and emergency contraception
  -- are most effective within it) -- genuinely changes how urgently a
  -- medical referral matters, not an arbitrary field.
  ('sa_within_72_hours', 'Did this happen within the last 72 hours?', 'boolean', true, NULL),
  ('sa_abuser_has_access_now', 'Is the person who did this present or able to reach you right now?', 'boolean', true, NULL),
  ('sa_needs_medical_care', 'Do you need medical attention right now?', 'boolean', true, NULL),

  -- Femicide (a killing or attempted killing in a GBV context, reported by
  -- the victim, a witness, or family): whether the person is still alive
  -- is the single question that determines whether this is primarily a
  -- medical dispatch or a police/mortuary matter, and whether others
  -- nearby remain in danger determines dispatch urgency for them.
  ('fem_victim_status', 'Is the person still alive right now?', 'choice', true, '["Yes, alive", "No, deceased", "Unknown / not certain"]'),
  ('fem_others_in_danger', 'Are other people (such as children) in immediate danger right now?', 'boolean', true, NULL),
  ('fem_suspect_present', 'Is the suspect still present or nearby?', 'boolean', false, NULL),

  -- Suicide / self-harm: plan + means + intent is the standard crisis-line
  -- triage question set (WHO mhGAP) -- these three specifically determine
  -- whether this needs an immediate emergency dispatch versus a crisis
  -- helpline referral, and whether removing access to means is urgent.
  ('suicide_has_plan', 'Does the person have a specific plan to end their life right now?', 'boolean', true, NULL),
  ('suicide_has_means_access', 'Does the person have access to the means (such as pills, a weapon, or a height) right now?', 'boolean', true, NULL),
  ('suicide_already_harmed', 'Has the person already harmed themselves?', 'boolean', true, NULL),
  ('suicide_someone_present', 'Is someone able to stay with the person right now?', 'boolean', false, NULL),

  -- Mental health crisis (not necessarily suicidal -- acute psychosis,
  -- severe panic, agitation): risk-to-self-or-others and physical
  -- location safety are the two questions that change dispatch urgency.
  ('mhc_risk_to_self_or_others', 'Is the person at risk of harming themselves or someone else right now?', 'boolean', true, NULL),
  ('mhc_safe_location', 'Is the person in a safe physical location right now (not near a road, water, or height)?', 'boolean', true, NULL),

  -- Child abuse: is the child still with the alleged abuser (dispatch
  -- urgency and whether the child can be safely left where they are),
  -- and whether medical care is needed now.
  ('childabuse_with_alleged_abuser', 'Is the child with the person who may have harmed them right now?', 'boolean', true, NULL),
  ('childabuse_needs_medical_care', 'Does the child need medical attention right now?', 'boolean', true, NULL),

  -- FGM: whether this is prevention or aftercare fundamentally changes
  -- the response (police/chief intervention to stop it, vs. medical care
  -- plus reporting after the fact) -- the single most decision-relevant
  -- question for this scenario.
  ('fgm_procedure_status', 'Has this already happened, or are you trying to prevent it?', 'choice', true, '["Trying to prevent it", "At immediate risk, has not happened yet", "Already happened"]'),
  ('fgm_needs_medical_care', 'Does the child need medical attention right now?', 'boolean', true, NULL),

  -- Child labour: immediate physical danger changes whether this is an
  -- urgent dispatch or a standard report for follow-up investigation.
  ('childlabour_immediate_danger', 'Is the child in immediate physical danger right now?', 'boolean', true, NULL)
) AS v(key, label, answer_type, is_required, choices)
WHERE NOT EXISTS (SELECT 1 FROM "questions" q WHERE q."key" = v.key);

-- === Safety protocols ========================================================
-- Every phone number here already appears in client/src/pages/Emergency.tsx's
-- own vetted CATEGORY_GUIDANCE / STATIC_CONTACTS -- nothing new invented.

INSERT INTO "protocols" ("key", "label", "description", "category", "stepsJson", "sourceName")
SELECT v.key, v.label, v.description, v.category, v.steps::json, v.source
FROM (VALUES
  ('domestic_violence_safety', 'Domestic Violence Safety', 'Immediate actions for domestic or gender-based violence.', 'safety',
    '[{"order":1,"instruction":"If it is safe to do so, move to a location the other person cannot access.","warning":false},{"order":2,"instruction":"Call the GBV Hotline: 1195 (toll-free) for confidential support and safe-shelter referral.","warning":false},{"order":3,"instruction":"Call 999 or 112 if there is an immediate physical threat.","warning":true},{"order":4,"instruction":"Do not confront the person who harmed you.","warning":true},{"order":5,"instruction":"Seek medical attention for any injury, even if it seems minor.","warning":false}]',
    'WHO Health Care for Women Subjected to Intimate Partner Violence (structured approach reference)'),
  ('sexual_assault_response', 'Sexual Assault Response', 'Immediate actions after a sexual assault.', 'safety',
    '[{"order":1,"instruction":"Your safety comes first: get to a safe location.","warning":false},{"order":2,"instruction":"Seek medical care as soon as possible: some treatments are most effective within 72 hours.","warning":true},{"order":3,"instruction":"If possible, avoid washing, changing clothes, or cleaning up before a medical exam so evidence is preserved, but your safety and wellbeing still come first.","warning":true},{"order":4,"instruction":"Call the GBV Hotline: 1195 (toll-free). A counsellor can guide you through medical care and reporting at your own pace.","warning":false}]',
    'WHO Clinical Management of Rape and Intimate Partner Violence Survivors (structured approach reference)'),
  ('femicide_response', 'Femicide / Lethal GBV Threat Response', 'Immediate actions when reporting a killing, attempted killing, or imminent lethal threat in a gender-based violence context.', 'safety',
    '[{"order":1,"instruction":"If the person may still be alive, call 999 or 112 immediately for medical dispatch.","warning":true},{"order":2,"instruction":"If others, including children, are in danger, help them get to safety first.","warning":true},{"order":3,"instruction":"Do not disturb the scene if a crime may have occurred.","warning":true},{"order":4,"instruction":"Contact the nearest police station to obtain an Occurrence Book (OB) Number.","warning":false}]',
    'Standard first-responder scene-preservation guidance (structured approach reference)'),
  ('suicide_self_harm_response', 'Suicide / Self-Harm Response', 'Immediate actions for suicide risk or self-harm.', 'safety',
    '[{"order":1,"instruction":"If there is immediate danger to life, call 999 or 112.","warning":true},{"order":2,"instruction":"Call the Mental Health Helpline: 0800 723 253 (toll-free), Befrienders Kenya crisis support.","warning":false},{"order":3,"instruction":"If it is safe to do so, remove access to the means of self-harm.","warning":true},{"order":4,"instruction":"Do not leave the person alone if it is safe for you to stay with them.","warning":false},{"order":5,"instruction":"Listen without judgment: you do not need to have the answers, just help them reach real support.","warning":false}]',
    'WHO mhGAP Intervention Guide, self-harm/suicide module (structured approach reference)'),
  ('mental_health_crisis_response', 'Mental Health Crisis Response', 'Immediate actions for an acute mental health crisis.', 'safety',
    '[{"order":1,"instruction":"Speak calmly and avoid arguing with or directly challenging what the person is experiencing.","warning":false},{"order":2,"instruction":"If safe to do so, move away from immediate hazards such as roads, water, or heights.","warning":true},{"order":3,"instruction":"Call the Mental Health Helpline: 0800 723 253 (toll-free) for guidance.","warning":false},{"order":4,"instruction":"If there is danger to the person or others, call 999 or 112.","warning":true}]',
    'WHO mhGAP Intervention Guide, acute crisis module (structured approach reference)'),
  ('child_abuse_response', 'Child Abuse Response', 'Immediate actions when a child may be being abused.', 'safety',
    '[{"order":1,"instruction":"If the child is in immediate danger, call 999 or 112.","warning":true},{"order":2,"instruction":"Call Childline Kenya: 116 (toll-free) to report concerns about a child''s safety.","warning":false},{"order":3,"instruction":"Do not confront a suspected abuser directly.","warning":true},{"order":4,"instruction":"Where possible, avoid leaving the child alone with the suspected abuser.","warning":true}]',
    'Standard child-safeguarding first-response guidance (structured approach reference)'),
  ('fgm_response', 'FGM Response', 'Immediate actions whether trying to prevent FGM or responding after it has occurred.', 'safety',
    '[{"order":1,"instruction":"Call Childline Kenya: 116 (toll-free) immediately for guidance. They can advise whether this is a prevention or aftercare situation.","warning":false},{"order":2,"instruction":"If the child is in immediate danger, call 999 or 112, or alert the nearest police station or chief''s office.","warning":true},{"order":3,"instruction":"If the procedure has already happened, seek medical attention immediately: FGM can cause serious bleeding and other complications.","warning":true},{"order":4,"instruction":"Avoid confronting family members directly if doing so may increase danger to the child.","warning":true}]',
    'Standard child-safeguarding first-response guidance (structured approach reference)'),
  ('child_labour_response', 'Child Labour Response', 'Immediate actions when a child may be in exploitative or hazardous labour.', 'safety',
    '[{"order":1,"instruction":"If the child is in immediate physical danger, call 999 or 112.","warning":true},{"order":2,"instruction":"Call Childline Kenya: 116 (toll-free) to report.","warning":false},{"order":3,"instruction":"Avoid confronting the employer or responsible adult directly if doing so may increase risk to the child.","warning":true}]',
    'Standard child-safeguarding first-response guidance (structured approach reference)')
) AS v(key, label, description, category, steps, source)
WHERE NOT EXISTS (SELECT 1 FROM "protocols" p WHERE p."key" = v.key);

-- === Evidence / case-handling checklists ====================================

INSERT INTO "checklists" ("key", "label", "description")
SELECT v.key, v.label, v.description
FROM (VALUES
  ('domestic_violence_checklist', 'Domestic Violence Checklist', 'Information to capture for case handling and protection planning.'),
  ('sexual_assault_checklist', 'Sexual Assault Checklist', 'Information to capture for medical and legal case handling.'),
  ('femicide_checklist', 'Femicide / Lethal Threat Checklist', 'Information to capture for police and case handling.'),
  ('suicide_self_harm_checklist', 'Suicide / Self-Harm Checklist', 'Information to capture for crisis follow-up.'),
  ('mental_health_crisis_checklist', 'Mental Health Crisis Checklist', 'Information to capture for crisis handover.'),
  ('child_abuse_checklist', 'Child Abuse Checklist', 'Information to capture for child protection case handling.'),
  ('fgm_checklist', 'FGM Checklist', 'Information to capture for prevention or aftercare case handling.'),
  ('child_labour_checklist', 'Child Labour Checklist', 'Information to capture for investigation.')
) AS v(key, label, description)
WHERE NOT EXISTS (SELECT 1 FROM "checklists" c WHERE c."key" = v.key);

INSERT INTO "checklist_items" ("checklistId", "key", "label", "itemType", "isRequired", "sequenceOrder")
SELECT c."id", v.key, v.label, v.item_type, v.is_required, v.seq
FROM (VALUES
  ('domestic_violence_checklist', 'incident_is_recurring', 'Is this a recurring pattern or a first reported incident', 'boolean', false, 1),
  ('domestic_violence_checklist', 'injuries_present', 'Injuries present', 'boolean', false, 2),
  ('domestic_violence_checklist', 'protection_order_exists', 'An existing protection order is in place', 'boolean', false, 3),
  ('sexual_assault_checklist', 'medical_exam_completed', 'Medical exam completed', 'boolean', false, 1),
  ('sexual_assault_checklist', 'forensic_exam_referral_offered', 'Forensic medical exam referral offered', 'boolean', false, 2),
  ('femicide_checklist', 'suspect_relationship_to_victim', 'Suspect''s relationship to the victim, if known', 'text', false, 1),
  ('femicide_checklist', 'dependents_at_risk', 'Children or other dependents who may also be at risk', 'text', false, 2),
  ('suicide_self_harm_checklist', 'means_removed', 'Means of self-harm removed where safely possible', 'boolean', false, 1),
  ('suicide_self_harm_checklist', 'known_mental_health_history', 'Known prior mental health history', 'boolean', false, 2),
  ('mental_health_crisis_checklist', 'known_condition_or_medication', 'Known condition or medication, if any', 'text', false, 1),
  ('child_abuse_checklist', 'abuser_relationship_to_child', 'Alleged abuser''s relationship to the child, if known', 'text', false, 1),
  ('child_abuse_checklist', 'other_children_at_risk', 'Other children who may also be at risk', 'boolean', false, 2),
  ('fgm_checklist', 'medical_care_arranged', 'Medical care arranged', 'boolean', false, 1),
  ('child_labour_checklist', 'nature_of_work', 'Nature of the work involved', 'text', false, 1),
  ('child_labour_checklist', 'employer_or_responsible_party', 'Employer or responsible party, if known', 'text', false, 2)
) AS v(checklist_key, key, label, item_type, is_required, seq)
JOIN "checklists" c ON c."key" = v.checklist_key
WHERE NOT EXISTS (SELECT 1 FROM "checklist_items" ci WHERE ci."checklistId" = c."id" AND ci."key" = v.key);

-- === Pathways: one branch-point (critical question) stage + one
-- protocol/checklist stage per scenario, identical shape to 0085. ==========

INSERT INTO "pathways" ("key", "label", "description", "domainGroup")
SELECT v.key, v.label, v.description, v.domain_group
FROM (VALUES
  ('domestic_violence_response', 'Domestic Violence Response', 'Assess immediate danger and route to safety and support.', 'gbv'),
  ('sexual_assault_response_pathway', 'Sexual Assault Response', 'Assess the medical time window and immediate danger, and route to care and support.', 'gbv'),
  ('femicide_response_pathway', 'Femicide / Lethal GBV Threat Response', 'Assess survival status and danger to others, and route to the correct emergency response.', 'gbv'),
  ('suicide_self_harm_response_pathway', 'Suicide / Self-Harm Response', 'Assess immediate risk and route to emergency dispatch or crisis support.', 'mental_health'),
  ('mental_health_crisis_response_pathway', 'Mental Health Crisis Response', 'Assess risk and physical safety, and route to crisis support.', 'mental_health'),
  ('child_abuse_response_pathway', 'Child Abuse Response', 'Assess immediate danger to the child and route to safety and reporting.', 'child_protection'),
  ('fgm_response_pathway', 'FGM Response', 'Determine whether this is prevention or aftercare and route accordingly.', 'child_protection'),
  ('child_labour_response_pathway', 'Child Labour Response', 'Assess immediate danger and route to investigation.', 'child_protection')
) AS v(key, label, description, domain_group)
WHERE NOT EXISTS (SELECT 1 FROM "pathways" p WHERE p."key" = v.key);

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "isBranchPoint", "questionId")
SELECT p."id", v.stage_key, v.label, v.description, 1, true, q."id"
FROM "pathways" p, "questions" q,
  (VALUES
    ('domestic_violence_response', 'assess_dv_danger', 'Assess immediate danger', 'Determine whether the person who caused harm can still reach the survivor.', 'dv_abuser_has_access_now'),
    ('sexual_assault_response_pathway', 'assess_sa_window', 'Assess the medical time window', 'Determine whether this happened within the last 72 hours.', 'sa_within_72_hours'),
    ('femicide_response_pathway', 'assess_fem_status', 'Assess survival status', 'Determine whether the person is still alive.', 'fem_victim_status'),
    ('suicide_self_harm_response_pathway', 'assess_suicide_risk', 'Assess immediate risk', 'Determine whether the person has a plan and access to means.', 'suicide_has_plan'),
    ('mental_health_crisis_response_pathway', 'assess_mhc_risk', 'Assess risk to self or others', 'Determine whether the person is at risk of harming themselves or others.', 'mhc_risk_to_self_or_others'),
    ('child_abuse_response_pathway', 'assess_childabuse_danger', 'Assess immediate danger to the child', 'Determine whether the child is still with the alleged abuser.', 'childabuse_with_alleged_abuser'),
    ('fgm_response_pathway', 'assess_fgm_status', 'Determine prevention or aftercare', 'Determine whether this is being prevented or has already happened.', 'fgm_procedure_status'),
    ('child_labour_response_pathway', 'assess_childlabour_danger', 'Assess immediate danger', 'Determine whether the child is in immediate physical danger.', 'childlabour_immediate_danger')
  ) AS v(pathway_key, stage_key, label, description, question_key)
WHERE p."key" = v.pathway_key AND q."key" = v.question_key
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = v.stage_key);

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "protocolId", "checklistId")
SELECT p."id", v.stage_key, v.label, v.description, 2, pr."id", c."id"
FROM "pathways" p, "protocols" pr, "checklists" c,
  (VALUES
    ('domestic_violence_response', 'dv_safety_and_support', 'Safety and support', 'Follow domestic violence safety protocol and capture case details.', 'domestic_violence_safety', 'domestic_violence_checklist'),
    ('sexual_assault_response_pathway', 'sa_care_and_support', 'Care and support', 'Follow sexual assault response protocol and capture case details.', 'sexual_assault_response', 'sexual_assault_checklist'),
    ('femicide_response_pathway', 'fem_dispatch_and_reporting', 'Dispatch and reporting', 'Follow femicide response protocol and capture case details.', 'femicide_response', 'femicide_checklist'),
    ('suicide_self_harm_response_pathway', 'suicide_crisis_support', 'Crisis support', 'Follow suicide/self-harm response protocol and capture case details.', 'suicide_self_harm_response', 'suicide_self_harm_checklist'),
    ('mental_health_crisis_response_pathway', 'mhc_crisis_support', 'Crisis support', 'Follow mental health crisis response protocol and capture case details.', 'mental_health_crisis_response', 'mental_health_crisis_checklist'),
    ('child_abuse_response_pathway', 'childabuse_safety_and_reporting', 'Safety and reporting', 'Follow child abuse response protocol and capture case details.', 'child_abuse_response', 'child_abuse_checklist'),
    ('fgm_response_pathway', 'fgm_prevention_or_aftercare', 'Prevention or aftercare', 'Follow FGM response protocol and capture case details.', 'fgm_response', 'fgm_checklist'),
    ('child_labour_response_pathway', 'childlabour_investigation', 'Investigation', 'Follow child labour response protocol and capture case details.', 'child_labour_response', 'child_labour_checklist')
  ) AS v(pathway_key, stage_key, label, description, protocol_key, checklist_key)
WHERE p."key" = v.pathway_key AND pr."key" = v.protocol_key AND c."key" = v.checklist_key
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = v.stage_key);

-- Chain each pathway's first stage to its second now both rows exist.
UPDATE "pathway_stages" ps1
SET "nextStageIds" = (
  SELECT json_build_array(ps2."id") FROM "pathway_stages" ps2, "pathways" p2
  WHERE ps2."pathwayId" = p2."id" AND p2."key" = v.pathway_key AND ps2."key" = v.second_key
)
FROM "pathways" p1, (VALUES
  ('domestic_violence_response', 'assess_dv_danger', 'dv_safety_and_support'),
  ('sexual_assault_response_pathway', 'assess_sa_window', 'sa_care_and_support'),
  ('femicide_response_pathway', 'assess_fem_status', 'fem_dispatch_and_reporting'),
  ('suicide_self_harm_response_pathway', 'assess_suicide_risk', 'suicide_crisis_support'),
  ('mental_health_crisis_response_pathway', 'assess_mhc_risk', 'mhc_crisis_support'),
  ('child_abuse_response_pathway', 'assess_childabuse_danger', 'childabuse_safety_and_reporting'),
  ('fgm_response_pathway', 'assess_fgm_status', 'fgm_prevention_or_aftercare'),
  ('child_labour_response_pathway', 'assess_childlabour_danger', 'childlabour_investigation')
) AS v(pathway_key, first_key, second_key)
WHERE ps1."pathwayId" = p1."id" AND p1."key" = v.pathway_key AND ps1."key" = v.first_key
AND (ps1."nextStageIds" IS NULL OR ps1."nextStageIds"::text = '[]');

-- === Scenario-scoped bindings ===============================================
-- gbv, mental_health, and child_protection dimension types had ZERO
-- pathway_bindings of any kind before this migration -- these are each
-- that scenario's first and only pathway, not an additive layer on top
-- of an existing generic one (unlike 0085's rescue/criminal_security
-- scenarios, which already had dimension-level fallbacks).

INSERT INTO "pathway_bindings" ("dimensionTypeId", "scenarioId", "pathwayId", "activationType")
SELECT dt."id", s."id", p."id", 'required'
FROM (VALUES
  ('domestic_violence', 'gbv', 'domestic_violence_response'),
  ('sexual_assault', 'gbv', 'sexual_assault_response_pathway'),
  ('femicide', 'gbv', 'femicide_response_pathway'),
  ('suicide_self_harm', 'mental_health', 'suicide_self_harm_response_pathway'),
  ('mental_health_crisis', 'mental_health', 'mental_health_crisis_response_pathway'),
  ('child_abuse', 'child_protection', 'child_abuse_response_pathway'),
  ('fgm', 'child_protection', 'fgm_response_pathway'),
  ('child_labour', 'child_protection', 'child_labour_response_pathway')
) AS v(scenario_key, dimension_key, pathway_key)
JOIN "emergency_scenarios" s ON s."key" = v.scenario_key
JOIN "emergency_dimension_types" dt ON dt."key" = v.dimension_key
JOIN "pathways" p ON p."key" = v.pathway_key
WHERE NOT EXISTS (SELECT 1 FROM "pathway_bindings" pb WHERE pb."dimensionTypeId" = dt."id" AND pb."scenarioId" = s."id" AND pb."pathwayId" = p."id");
