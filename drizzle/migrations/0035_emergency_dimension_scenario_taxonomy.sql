-- Emergency Architecture Phase 3: EmergencyDimensionType / EmergencyScenario.
-- Additive only. Follows the same Architecture Decision Gate pattern as the
-- capability model (0034) and the canonical organization tables (0026-0028,
-- ADR-001/ADR-002): a NEW minimal, extensible-by-data table pair, not a
-- promotion of any existing table, not a fixed application-code enum.
--
-- emergency_dimension_types formalizes, as first-class rows, the same
-- vocabulary "capabilities.domainGroup" (0034) already uses informally as a
-- free-text convention (medical/safeguarding/shelter/rescue/transport/
-- legal) -- so a future phase can join scenario -> dimension without
-- guessing at string conventions. It does not retroactively constrain
-- capabilities.domainGroup to a foreign key -- that is a separate, later-
-- gated cleanup if ever undertaken, not this migration.
--
-- emergency_scenarios is a canonical, queryable vocabulary of nameable
-- emergency situations a citizen might report. Seed values are drawn
-- directly from the existing, already-approved EMERGENCY_KEYWORDS list in
-- server/routers/udre.ts (Feature Implementation 07, certified 2026-07-18)
-- rather than invented -- consolidated into named scenarios, not fabricated
-- new categories. Each scenario carries exactly one primary dimension --
-- a scenario may legitimately draw on capabilities from other domain groups
-- to actually respond to it, but that response-capability mapping is
-- deliberately deferred to the Incident/ResponseAction phases (0036/0037)
-- that consume this vocabulary, not decided here.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.

CREATE TABLE IF NOT EXISTS "emergency_dimension_types" (
  "id" serial PRIMARY KEY,
  "key" varchar(64) NOT NULL UNIQUE,
  "label" text NOT NULL,
  "description" text,
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "emergency_scenarios" (
  "id" serial PRIMARY KEY,
  "key" varchar(64) NOT NULL UNIQUE,
  "label" text NOT NULL,
  "description" text,
  "dimensionTypeId" integer NOT NULL REFERENCES "emergency_dimension_types"("id") ON DELETE RESTRICT,
  "isActive" boolean NOT NULL DEFAULT true,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "emergency_scenarios_dimension_idx"
  ON "emergency_scenarios" ("dimensionTypeId") WHERE "isActive" = true;

-- Seed the dimension VOCABULARY, matching the six domain groups already in
-- production use by "capabilities.domainGroup" (0034). Idempotent.
INSERT INTO "emergency_dimension_types" ("key", "label", "description")
SELECT v.key, v.label, v.description
FROM (VALUES
  ('medical', 'Medical', 'Life- or health-threatening medical situations requiring emergency clinical response.'),
  ('safeguarding', 'Safeguarding', 'Threats to a person''s safety, rights, or protection from violence, abuse, or unlawful treatment.'),
  ('shelter', 'Shelter', 'Loss of, or urgent need for, safe housing.'),
  ('rescue', 'Rescue', 'Physical hazard or disaster situations requiring extraction, firefighting, or technical rescue response.'),
  ('transport', 'Transport', 'Urgent need to move a person to safety or care.'),
  ('legal', 'Legal', 'Situations requiring immediate legal intervention or rights protection through legal process.')
) AS v(key, label, description)
WHERE NOT EXISTS (SELECT 1 FROM "emergency_dimension_types" d WHERE d."key" = v.key);

-- Seed the scenario VOCABULARY, drawn from the existing, already-approved
-- EMERGENCY_KEYWORDS list (server/routers/udre.ts). Idempotent -- resolves
-- each scenario's dimension by key join rather than a hardcoded id.
INSERT INTO "emergency_scenarios" ("key", "label", "description", "dimensionTypeId")
SELECT v.key, v.label, v.description, dt."id"
FROM (VALUES
  ('structure_fire', 'Fire', 'An active fire threatening people, a structure, or property.', 'rescue'),
  ('flood', 'Flood', 'Rising or fast-moving water threatening people or property.', 'rescue'),
  ('building_collapse', 'Building collapse', 'A structure has collapsed or is collapsing, with people potentially trapped.', 'rescue'),
  ('gas_leak', 'Gas leak', 'An uncontrolled gas leak posing an explosion or poisoning risk.', 'rescue'),
  ('explosion', 'Explosion', 'An explosion has occurred or is imminent.', 'rescue'),
  ('earthquake', 'Earthquake', 'Ground-shaking seismic event causing or threatening injury or structural damage.', 'rescue'),
  ('landslide', 'Landslide', 'A landslide or mudslide threatening people or property.', 'rescue'),
  ('road_traffic_accident', 'Road traffic accident', 'A road accident with injury, entrapment, or immediate danger.', 'rescue'),
  ('medical_emergency', 'Medical emergency', 'A general life- or health-threatening medical situation requiring urgent clinical response.', 'medical'),
  ('cardiac_arrest', 'Heart attack', 'Suspected heart attack or cardiac arrest.', 'medical'),
  ('stroke', 'Stroke', 'Suspected stroke, requiring urgent medical attention.', 'medical'),
  ('unconscious_collapse', 'Unconscious person', 'A person has collapsed or is unconscious and unresponsive.', 'medical'),
  ('overdose', 'Overdose', 'A suspected drug or medication overdose.', 'medical'),
  ('poisoning', 'Poisoning', 'Suspected poisoning requiring urgent medical attention.', 'medical'),
  ('suicide_self_harm', 'Suicide or self-harm', 'A person is at risk of suicide or is self-harming.', 'medical'),
  ('mental_health_crisis', 'Mental health crisis', 'An acute psychiatric or mental-health emergency.', 'medical'),
  ('domestic_violence', 'Domestic or gender-based violence', 'Ongoing or imminent domestic violence or gender-based violence.', 'safeguarding'),
  ('sexual_assault', 'Sexual assault', 'A sexual assault or rape has occurred or is occurring.', 'safeguarding'),
  ('femicide', 'Femicide', 'A killing of a woman or girl motivated by gender-based violence.', 'safeguarding'),
  ('physical_assault_or_threat', 'Physical assault or threat', 'A person has been physically attacked or is under direct threat of attack.', 'safeguarding'),
  ('abduction_kidnapping', 'Abduction or kidnapping', 'A person has been abducted or kidnapped.', 'safeguarding'),
  ('missing_person', 'Missing person', 'A person is missing and their safety is unknown.', 'safeguarding'),
  ('child_abuse', 'Child abuse', 'A child is being abused or is at risk of abuse.', 'safeguarding'),
  ('child_labour', 'Child labour', 'A child is being subjected to exploitative or hazardous labour.', 'safeguarding'),
  ('human_trafficking', 'Human trafficking', 'Suspected human trafficking in progress or discovered.', 'safeguarding'),
  ('fgm', 'FGM', 'Female genital mutilation has occurred or is imminent.', 'safeguarding'),
  ('unlawful_arrest_detention', 'Unlawful arrest or detention', 'A person has been arrested, detained, or subjected to police brutality unlawfully.', 'safeguarding'),
  ('torture', 'Torture', 'A person is being or has been subjected to torture.', 'safeguarding'),
  ('enforced_disappearance', 'Enforced disappearance', 'A person has disappeared in circumstances suggesting state or agent involvement.', 'safeguarding'),
  ('extrajudicial_killing', 'Extrajudicial killing', 'A killing carried out outside due legal process.', 'safeguarding')
) AS v(key, label, description, dimension_key)
JOIN "emergency_dimension_types" dt ON dt."key" = v.dimension_key
WHERE NOT EXISTS (SELECT 1 FROM "emergency_scenarios" s WHERE s."key" = v.key);
