-- Emergency Architecture: Pathway / Protocol / Checklist / Question layer.
-- Same Architecture Decision Gate pattern as 0034-0052: additive only,
-- idempotent (CREATE TABLE IF NOT EXISTS / WHERE NOT EXISTS), no destructive
-- change to any existing table.
--
-- Built from EMERGENCY_ARCHITECTURE_DESIGN_GATE.md's Part C (this repo's own
-- root-level doc, committed 129fda9) -- read that file for the full
-- reasoning and the gap analysis this design closes. Three deviations from
-- Part C's own sketch, made during concrete design and documented there
-- too: (1) pathway_bindings binds primarily on dimensionTypeId, not
-- scenarioId -- a dimension can be created two ways (seeded from the
-- incident's scenario, or added later via addDimension), and only
-- dimensionTypeId is guaranteed present either way. scenarioId is an
-- optional narrowing column, not the primary key. (2) protocol steps and
-- per-item checklist completions are JSON columns on their parent row, not
-- separate tables -- both are always read/written as one unit, matching
-- institutional_reports.reportPackage's own precedent. (3) "required"
-- bindings auto-instantiate. "optional" bindings never auto-instantiate,
-- matching this session's "recommended is never automatic" discipline
-- already established for police-report eligibility.
--
-- CRITICAL ARCHITECTURAL PRINCIPLE (do not violate when extending this):
-- pathway_instances is keyed to incident_dimensions.id, never to
-- incidents.id. This is what lets a road-accident incident's rescue
-- dimension and its later-added medical dimension each run their own,
-- fully independent set of active pathways -- no single "currentStep"
-- cursor for the whole incident, ever (see 0041's own note on
-- IncidentSubject/IncidentDimension for the same rule applied one layer
-- up, and the design gate's Finding 4 for why active_journeys' single-cursor
-- shape was rejected as a reuse candidate for exactly this reason).
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character, and strips
-- "--" to end-of-line even inside a quoted string literal. Do not put a
-- semicolon or a literal "--" inside any string value in this file.

-- ─── Config: authored content ────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "response_requirements" (
  "id" serial PRIMARY KEY,
  "key" varchar(64) NOT NULL UNIQUE,
  "label" text NOT NULL,
  "description" text,
  "dimensionTypeId" integer REFERENCES "emergency_dimension_types"("id") ON DELETE SET NULL,
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "pathways" (
  "id" serial PRIMARY KEY,
  "key" varchar(64) NOT NULL UNIQUE,
  "label" text NOT NULL,
  "description" text,
  -- Same domainGroup vocabulary capabilities.domainGroup already uses --
  -- not a second, competing classification scheme.
  "domainGroup" varchar(64) NOT NULL DEFAULT 'general',
  "isActive" boolean NOT NULL DEFAULT true,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "protocols" (
  "id" serial PRIMARY KEY,
  "key" varchar(64) NOT NULL UNIQUE,
  "label" text NOT NULL,
  "description" text,
  "category" text NOT NULL DEFAULT 'first_aid', -- 'first_aid' | 'safety' | 'other'
  -- Ordered step array as JSON -- always read/rendered together as one
  -- unit, never queried per-step, so a separate protocol_steps table would
  -- only add join overhead with no real benefit (matches
  -- institutional_reports.reportPackage's own precedent for this exact
  -- shape of decision).
  "stepsJson" json NOT NULL DEFAULT '[]',
  "sourceName" text,
  "sourceUrl" text,
  "isActive" boolean NOT NULL DEFAULT true,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "checklists" (
  "id" serial PRIMARY KEY,
  "key" varchar(64) NOT NULL UNIQUE,
  "label" text NOT NULL,
  "description" text,
  "isActive" boolean NOT NULL DEFAULT true,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "checklist_items" (
  "id" serial PRIMARY KEY,
  "checklistId" integer NOT NULL REFERENCES "checklists"("id") ON DELETE CASCADE,
  "key" varchar(64) NOT NULL,
  "label" text NOT NULL,
  "itemType" text NOT NULL DEFAULT 'text', -- 'text' | 'boolean' | 'photo' | 'document' | 'location'
  "isRequired" boolean NOT NULL DEFAULT true,
  "sequenceOrder" integer NOT NULL DEFAULT 0,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "checklist_items_checklist_key_unique"
  ON "checklist_items" ("checklistId", "key");

CREATE TABLE IF NOT EXISTS "questions" (
  "id" serial PRIMARY KEY,
  "key" varchar(64) NOT NULL UNIQUE,
  "label" text NOT NULL,
  "answerType" text NOT NULL DEFAULT 'boolean', -- 'boolean' | 'text' | 'choice' | 'number'
  "choices" json,
  "isRequired" boolean NOT NULL DEFAULT true,
  "sensitivity" text NOT NULL DEFAULT 'standard', -- 'standard' | 'sensitive'
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "pathway_stages" (
  "id" serial PRIMARY KEY,
  "pathwayId" integer NOT NULL REFERENCES "pathways"("id") ON DELETE CASCADE,
  "key" varchar(64) NOT NULL,
  "label" text NOT NULL,
  "description" text,
  "sequenceOrder" integer NOT NULL DEFAULT 0,
  "isBranchPoint" boolean NOT NULL DEFAULT false,
  -- Same key=value condition shape evaluateCondition() parses (server/
  -- pathwayEngine/evaluateCondition.ts) -- intentionally simple, not a
  -- general expression language, matching the eligibility matrix's own
  -- config-driven-not-a-rule-DSL precedent.
  "branchCondition" text,
  -- Ordered array of pathway_stages.id this stage can advance to. Empty
  -- array means "pathway completes here." Mirrors journey_nodes.nextNodeIds'
  -- own proven graph-traversal shape (drizzle/schema.ts's journeyNodes).
  "nextStageIds" json NOT NULL DEFAULT '[]',
  "protocolId" integer REFERENCES "protocols"("id") ON DELETE SET NULL,
  "checklistId" integer REFERENCES "checklists"("id") ON DELETE SET NULL,
  "questionId" integer REFERENCES "questions"("id") ON DELETE SET NULL,
  "requiresResponderAction" boolean NOT NULL DEFAULT false,
  "isOptional" boolean NOT NULL DEFAULT false,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "pathway_stages_pathway_key_unique"
  ON "pathway_stages" ("pathwayId", "key");

CREATE TABLE IF NOT EXISTS "pathway_bindings" (
  "id" serial PRIMARY KEY,
  "dimensionTypeId" integer NOT NULL REFERENCES "emergency_dimension_types"("id") ON DELETE CASCADE,
  "scenarioId" integer REFERENCES "emergency_scenarios"("id") ON DELETE CASCADE,
  "requirementId" integer REFERENCES "response_requirements"("id") ON DELETE SET NULL,
  "pathwayId" integer NOT NULL REFERENCES "pathways"("id") ON DELETE CASCADE,
  "activationType" text NOT NULL DEFAULT 'required', -- 'required' | 'optional' | 'conditional'
  "activationCondition" text,
  "sequenceOrder" integer,
  "parallelGroup" text,
  "severityThreshold" text,
  "subjectScope" text NOT NULL DEFAULT 'subject', -- 'subject' | 'incident'
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "pathway_bindings_dimension_type_idx"
  ON "pathway_bindings" ("dimensionTypeId");

CREATE TABLE IF NOT EXISTS "escalation_policies" (
  "id" serial PRIMARY KEY,
  "trigger" text NOT NULL UNIQUE, -- matches escalations.trigger's own documented enum
  "label" text NOT NULL,
  "description" text,
  "defaultRequiresAuthorization" boolean NOT NULL DEFAULT false,
  "autoEscalateAfterMinutes" integer,
  "targetInstitutionType" text,
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

-- ─── Runtime: actual incidents' composed responses ───────────────────────

CREATE TABLE IF NOT EXISTS "pathway_instances" (
  "id" serial PRIMARY KEY,
  "dimensionId" integer NOT NULL REFERENCES "incident_dimensions"("id") ON DELETE CASCADE,
  "pathwayId" integer NOT NULL REFERENCES "pathways"("id") ON DELETE RESTRICT,
  "bindingId" integer REFERENCES "pathway_bindings"("id") ON DELETE SET NULL,
  "status" text NOT NULL DEFAULT 'active', -- 'active' | 'blocked' | 'completed' | 'skipped' | 'failed' | 'closed'
  "currentStageId" integer REFERENCES "pathway_stages"("id") ON DELETE SET NULL,
  "startedAt" timestamp NOT NULL DEFAULT now(),
  "completedAt" timestamp,
  "closedAt" timestamp,
  "notes" text,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "pathway_instances_dimension_idx"
  ON "pathway_instances" ("dimensionId");

CREATE TABLE IF NOT EXISTS "stage_instances" (
  "id" serial PRIMARY KEY,
  "pathwayInstanceId" integer NOT NULL REFERENCES "pathway_instances"("id") ON DELETE CASCADE,
  "stageId" integer NOT NULL REFERENCES "pathway_stages"("id") ON DELETE RESTRICT,
  "status" text NOT NULL DEFAULT 'pending', -- 'pending' | 'active' | 'blocked' | 'completed' | 'skipped' | 'failed' | 'waiting_external'
  "startedAt" timestamp,
  "completedAt" timestamp,
  "blockedReason" text,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "stage_instances_pathway_instance_idx"
  ON "stage_instances" ("pathwayInstanceId");

CREATE TABLE IF NOT EXISTS "checklist_executions" (
  "id" serial PRIMARY KEY,
  "stageInstanceId" integer NOT NULL REFERENCES "stage_instances"("id") ON DELETE CASCADE,
  "checklistId" integer NOT NULL REFERENCES "checklists"("id") ON DELETE RESTRICT,
  -- Per-item completion state as JSON, keyed by checklist_items.id --
  -- always read/written together with the execution row, same reasoning
  -- as protocols.stepsJson above.
  "itemCompletions" json NOT NULL DEFAULT '{}',
  "status" text NOT NULL DEFAULT 'in_progress', -- 'in_progress' | 'completed'
  "completedAt" timestamp,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "question_answers" (
  "id" serial PRIMARY KEY,
  "dimensionId" integer NOT NULL REFERENCES "incident_dimensions"("id") ON DELETE CASCADE,
  "questionId" integer NOT NULL REFERENCES "questions"("id") ON DELETE RESTRICT,
  "answeredByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "answerValue" text NOT NULL,
  "createdAt" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "question_answers_dimension_idx"
  ON "question_answers" ("dimensionId");

-- Named emergency_audit_events, not audit_events: production already has
-- an unrelated, platform-owned "audit_events" table (uuid keys, snake_case
-- columns -- confirmed via information_schema before writing this file,
-- not assumed). A same-named CREATE TABLE IF NOT EXISTS would have
-- silently no-op'd against that incompatible table, and every insert this
-- module makes would have failed at runtime against its real column
-- shape. This table is deliberately Emergency-scoped, matching what this
-- pass actually needed in practice despite being described more broadly
-- in the design gate document.
CREATE TABLE IF NOT EXISTS "emergency_audit_events" (
  "id" serial PRIMARY KEY,
  "entityType" text NOT NULL,
  "entityId" integer NOT NULL,
  "actorUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "eventType" text NOT NULL,
  "description" text,
  "metadata" json,
  "createdAt" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "emergency_audit_events_entity_idx"
  ON "emergency_audit_events" ("entityType", "entityId");

-- ─── Seed: the reusable pathway/protocol/checklist/question content for the
-- three Design Gate proof scenarios (Road Accident, Missing Child,
-- Theft+Stabbing). Same idempotent WHERE NOT EXISTS pattern as every prior
-- Emergency taxonomy seed (0035/0039/0052).

INSERT INTO "pathways" ("key", "label", "description", "domainGroup")
SELECT v.key, v.label, v.description, v.domain_group
FROM (VALUES
  ('immediate_safety', 'Immediate Safety', 'Establish scene safety before any other response begins.', 'general'),
  ('medical_response', 'Medical Response', 'Assess and treat a medical or trauma condition.', 'medical'),
  ('ambulance_transport', 'Ambulance / Transport', 'Arrange emergency transport to an appropriate facility.', 'medical'),
  ('rescue', 'Rescue', 'Extract a person from danger (entrapment, collapse, fire, water).', 'rescue'),
  ('police_reporting', 'Police Reporting', 'Prepare and submit an institutional police report for a criminal-security dimension.', 'criminal_security'),
  ('missing_person_search', 'Missing Person Search', 'Coordinate search, candidate matching and reunification.', 'missing_person'),
  ('child_protection', 'Child Protection', 'Safeguarding-specific coordination for a minor subject.', 'child_protection')
) AS v(key, label, description, domain_group)
WHERE NOT EXISTS (SELECT 1 FROM "pathways" p WHERE p."key" = v.key);

INSERT INTO "protocols" ("key", "label", "description", "category", "stepsJson", "sourceName")
SELECT v.key, v.label, v.description, 'first_aid', v.steps::json, 'WHO Basic Emergency Care (structured approach reference)'
FROM (VALUES
  ('severe_bleeding', 'Severe Bleeding', 'Control of severe external bleeding pending professional care.',
    '[{"order":1,"instruction":"Apply firm, direct pressure to the wound with a clean cloth or dressing.","warning":false},{"order":2,"instruction":"Do not remove the cloth if it soaks through: add more on top.","warning":false},{"order":3,"instruction":"Keep the injured area elevated above heart level if possible.","warning":false},{"order":4,"instruction":"Do not apply a tourniquet unless trained to do so and bleeding is life-threatening and uncontrolled.","warning":true}]'),
  ('cpr', 'CPR (Cardiopulmonary Resuscitation)', 'For a person who is unresponsive and not breathing normally.',
    '[{"order":1,"instruction":"Check responsiveness and breathing before starting.","warning":false},{"order":2,"instruction":"Call for emergency help before beginning compressions.","warning":false},{"order":3,"instruction":"Push hard and fast in the centre of the chest, at least 100 to 120 compressions per minute.","warning":false},{"order":4,"instruction":"Continue until professional help arrives or the person shows signs of life.","warning":true}]')
) AS v(key, label, description, steps)
WHERE NOT EXISTS (SELECT 1 FROM "protocols" p WHERE p."key" = v.key);

INSERT INTO "checklists" ("key", "label", "description")
SELECT v.key, v.label, v.description
FROM (VALUES
  ('accident_scene_checklist', 'Accident Scene Checklist', 'Information to capture at a road accident scene.'),
  ('missing_person_checklist', 'Missing Person Checklist', 'Information to capture when a person is reported missing.')
) AS v(key, label, description)
WHERE NOT EXISTS (SELECT 1 FROM "checklists" c WHERE c."key" = v.key);

INSERT INTO "checklist_items" ("checklistId", "key", "label", "itemType", "isRequired", "sequenceOrder")
SELECT c."id", v.key, v.label, v.item_type, v.is_required, v.seq
FROM (VALUES
  ('accident_scene_checklist', 'vehicles_involved', 'Number of vehicles involved', 'text', true, 1),
  ('accident_scene_checklist', 'injured_count', 'Number of injured people', 'text', true, 2),
  ('accident_scene_checklist', 'scene_photo', 'Photo of the scene (only if safe to take)', 'photo', false, 3),
  ('accident_scene_checklist', 'hazards_present', 'Hazards present (fuel leak, fire, blocked road)', 'text', false, 4),
  ('missing_person_checklist', 'last_seen_location', 'Last known location', 'text', true, 1),
  ('missing_person_checklist', 'last_seen_time', 'Time last seen', 'text', true, 2),
  ('missing_person_checklist', 'recent_photo', 'Recent clear photograph', 'photo', true, 3),
  ('missing_person_checklist', 'clothing_description', 'Clothing and distinguishing characteristics', 'text', false, 4)
) AS v(checklist_key, key, label, item_type, is_required, seq)
JOIN "checklists" c ON c."key" = v.checklist_key
WHERE NOT EXISTS (SELECT 1 FROM "checklist_items" ci WHERE ci."checklistId" = c."id" AND ci."key" = v.key);

INSERT INTO "questions" ("key", "label", "answerType", "isRequired", "sensitivity")
SELECT v.key, v.label, v.answer_type, v.is_required, v.sensitivity
FROM (VALUES
  ('is_anyone_unconscious', 'Is anyone unconscious or not breathing normally?', 'boolean', true, 'standard')
) AS v(key, label, answer_type, is_required, sensitivity)
WHERE NOT EXISTS (SELECT 1 FROM "questions" q WHERE q."key" = v.key);

-- Stages: kept deliberately small per pathway (1-2 stages each) -- proving
-- the graph/branching mechanics end-to-end, not authoring a full clinical
-- curriculum. immediate_safety, rescue, ambulance_transport,
-- police_reporting, missing_person_search and child_protection each get
-- one real stage. medical_response gets two, demonstrating the branch
-- (is_anyone_unconscious) that Section 14 exists to prove.

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "isBranchPoint", "branchCondition", "questionId")
SELECT p."id", 'assess', 'Establish scene safety', 'Determine whether the scene is currently safe to approach.', 1, false, NULL, NULL
FROM "pathways" p WHERE p."key" = 'immediate_safety'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'assess');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "isBranchPoint", "requiresResponderAction")
SELECT p."id", 'extract', 'Extract and stabilise', 'Physically extract the person from danger and stabilise before transport.', 1, false, true
FROM "pathways" p WHERE p."key" = 'rescue'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'extract');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "requiresResponderAction")
SELECT p."id", 'arrange_transport', 'Arrange emergency transport', 'Locate and request an available ambulance/transport response.', 1, true
FROM "pathways" p WHERE p."key" = 'ambulance_transport'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'arrange_transport');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "requiresResponderAction")
SELECT p."id", 'route_report', 'Route and prepare institutional report', 'Determine the correct police station and prepare the structured report package.', 1, true
FROM "pathways" p WHERE p."key" = 'police_reporting'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'route_report');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "checklistId")
SELECT p."id", 'capture_details', 'Capture missing-person details', 'Record the checklist information needed to begin an effective search.', 1, c."id"
FROM "pathways" p, "checklists" c WHERE p."key" = 'missing_person_search' AND c."key" = 'missing_person_checklist'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'capture_details');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "requiresResponderAction")
SELECT p."id", 'safeguarding_coordination', 'Safeguarding coordination', 'Coordinate with child-protection responders for a minor subject.', 1, true
FROM "pathways" p WHERE p."key" = 'child_protection'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'safeguarding_coordination');

-- medical_response's two stages, with the real branch: the first stage
-- asks is_anyone_unconscious. Its nextStageIds always points at the second
-- stage regardless of answer -- the branch changes SEVERITY/urgency
-- handling within advanceStage, not which stage comes next, since only one
-- real next-step (arrange care) exists in this deliberately small seed.
INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "isBranchPoint", "questionId", "protocolId")
SELECT p."id", 'triage', 'Initial triage', 'Determine acuity before selecting a first-aid protocol.', 1, true, q."id", NULL
FROM "pathways" p, "questions" q WHERE p."key" = 'medical_response' AND q."key" = 'is_anyone_unconscious'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'triage');

INSERT INTO "pathway_stages" ("pathwayId", "key", "label", "description", "sequenceOrder", "protocolId")
SELECT p."id", 'apply_first_aid', 'Apply first aid', 'Apply the appropriate protocol pending professional care.', 2, pr."id"
FROM "pathways" p, "protocols" pr WHERE p."key" = 'medical_response' AND pr."key" = 'severe_bleeding'
AND NOT EXISTS (SELECT 1 FROM "pathway_stages" ps WHERE ps."pathwayId" = p."id" AND ps."key" = 'apply_first_aid');

-- Link triage -> apply_first_aid via nextStageIds now that both rows exist.
UPDATE "pathway_stages" ps1
SET "nextStageIds" = (
  SELECT json_build_array(ps2."id")
  FROM "pathway_stages" ps2, "pathways" p2
  WHERE ps2."pathwayId" = p2."id" AND p2."key" = 'medical_response' AND ps2."key" = 'apply_first_aid'
)
FROM "pathways" p1
WHERE ps1."pathwayId" = p1."id" AND p1."key" = 'medical_response' AND ps1."key" = 'triage'
AND (ps1."nextStageIds" IS NULL OR ps1."nextStageIds"::text = '[]');

-- Bindings: dimensionTypeId is the primary key (see header comment).
INSERT INTO "pathway_bindings" ("dimensionTypeId", "pathwayId", "activationType")
SELECT dt."id", p."id", v.activation_type
FROM (VALUES
  ('rescue', 'immediate_safety', 'required'),
  ('rescue', 'rescue', 'required'),
  ('medical', 'medical_response', 'required'),
  ('medical', 'ambulance_transport', 'required'),
  ('criminal_security', 'police_reporting', 'required'),
  ('missing_person', 'missing_person_search', 'required')
) AS v(dimension_key, pathway_key, activation_type)
JOIN "emergency_dimension_types" dt ON dt."key" = v.dimension_key
JOIN "pathways" p ON p."key" = v.pathway_key
WHERE NOT EXISTS (SELECT 1 FROM "pathway_bindings" pb WHERE pb."dimensionTypeId" = dt."id" AND pb."pathwayId" = p."id");

-- child_protection is the one conditional binding in this seed --
-- activates only when the subject is a minor, proving the conditional
-- engine actually evaluates rather than always firing. Bound to the
-- missing_person dimension type (not a separate child_protection
-- dimension type): a missing-child report is still a missing_person
-- dimension (that is what reportIncident actually creates from the
-- missing_person scenario) -- child_protection is an ADDITIONAL pathway
-- on that same dimension when the subject is a minor, not a different
-- dimension of its own. See EMERGENCY_ARCHITECTURE_DESIGN_GATE.md's
-- Missing Child stress test for the reasoning.
INSERT INTO "pathway_bindings" ("dimensionTypeId", "pathwayId", "activationType", "activationCondition")
SELECT dt."id", p."id", 'conditional', 'isMinor=true'
FROM "emergency_dimension_types" dt, "pathways" p
WHERE dt."key" = 'missing_person' AND p."key" = 'child_protection'
AND NOT EXISTS (SELECT 1 FROM "pathway_bindings" pb WHERE pb."dimensionTypeId" = dt."id" AND pb."pathwayId" = p."id");
