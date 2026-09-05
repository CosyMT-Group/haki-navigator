-- CIPE Six-Domain Architecture, Phase 2b: SURVEY, a fresh new domain.
--
-- Unlike CONSULTATION (migration 0079, hardened an existing table with
-- real data), SURVEY has ZERO live data to build on -- the
-- `consultations.mode = 'community_pulse'` path that conceptually
-- resembles a survey has never been used in production (confirmed 0 rows
-- before writing this migration). So SURVEY is built as an entirely new,
-- empty domain from the start, on the shared architecture contract proven
-- by POLL (migration 0075) and CONSULTATION (migration 0079): the same
-- generic prevent_civic_research_record_mutation() immutability trigger,
-- the same organization-workspace model via requireOrgAccess, the same
-- integrity-hash-on-insert pattern, the same correction/audit-event
-- table shape.
--
-- What makes SURVEY genuinely distinct from POLL (not just a reskin): one
-- civic_survey_responses row is ONE RESPONDENT'S FULL SUBMISSION covering
-- every question in the instrument (civic_survey_answers, one row per
-- question answered) -- POLL has no equivalent, since a poll is always a
-- single question. This is the "multi-question single-submission
-- instrument" shape the CIPE architecture plan calls for.

CREATE TABLE IF NOT EXISTS civic_surveys (
  id serial PRIMARY KEY,
  "organizationId" integer REFERENCES organizations(id) ON DELETE SET NULL,
  "createdByUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  title varchar(512) NOT NULL,
  slug varchar(512) NOT NULL UNIQUE,
  description text,
  category varchar(128),
  jurisdiction varchar(64),
  county varchar(128),
  "whyItMatters" text,
  "essentialBackground" text,
  status varchar(32) NOT NULL DEFAULT 'draft', -- draft | open | closed | archived
  "resultsVisibility" varchar(24) NOT NULL DEFAULT 'public', -- public | organization_only | restricted
  "researchProjectId" integer REFERENCES civic_research_projects(id),
  "isDemo" boolean NOT NULL DEFAULT false,
  "publishedAt" timestamp,
  "publishedByUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "totalResponses" integer NOT NULL DEFAULT 0,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS civic_surveys_organization_id_idx ON civic_surveys ("organizationId");

CREATE TABLE IF NOT EXISTS civic_survey_questions (
  id serial PRIMARY KEY,
  "surveyId" integer NOT NULL REFERENCES civic_surveys(id),
  "questionNumber" integer NOT NULL,
  "questionText" text NOT NULL,
  "questionType" varchar(32) NOT NULL DEFAULT 'text', -- text | single_choice | multiple_choice | rating_1_5 | yes_no
  "optionsJson" json,
  "isRequired" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS civic_survey_questions_survey_id_idx ON civic_survey_questions ("surveyId");

CREATE TABLE IF NOT EXISTS civic_survey_responses (
  id serial PRIMARY KEY,
  "surveyId" integer NOT NULL REFERENCES civic_surveys(id),
  "respondentId" integer REFERENCES users(id) ON DELETE SET NULL,
  "sessionToken" varchar(128),
  county varchar(128),
  "isAnonymous" boolean NOT NULL DEFAULT true,
  "consentGiven" boolean NOT NULL DEFAULT false,
  "identityHash" varchar(128),
  "isIdentityVerified" boolean NOT NULL DEFAULT false,
  "integrityHash" varchar(64),
  "submissionChannel" varchar(32) NOT NULL DEFAULT 'web',
  "isSeedData" boolean NOT NULL DEFAULT false,
  "submittedAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS civic_survey_responses_survey_id_idx ON civic_survey_responses ("surveyId");

CREATE TABLE IF NOT EXISTS civic_survey_answers (
  id serial PRIMARY KEY,
  "responseId" integer NOT NULL REFERENCES civic_survey_responses(id),
  "questionId" integer NOT NULL REFERENCES civic_survey_questions(id),
  "answerText" text,
  "answerChoicesJson" json
);
CREATE INDEX IF NOT EXISTS civic_survey_answers_response_id_idx ON civic_survey_answers ("responseId");

CREATE TABLE IF NOT EXISTS civic_survey_receipts (
  id serial PRIMARY KEY,
  "responseId" integer NOT NULL UNIQUE REFERENCES civic_survey_responses(id),
  "receiptCode" varchar(64) NOT NULL UNIQUE,
  "issuedAt" timestamp NOT NULL DEFAULT now()
);

-- Append-only. Distinct from civic_poll_aggregates: carries a
-- per-QUESTION distribution array plus an optional cross-tabulation
-- across a respondent's full answer set -- something POLL structurally
-- cannot produce, since a poll has only one question to aggregate.
CREATE TABLE IF NOT EXISTS civic_survey_aggregates (
  id serial PRIMARY KEY,
  "surveyId" integer NOT NULL REFERENCES civic_surveys(id),
  "totalResponses" integer NOT NULL,
  "perQuestionJson" json NOT NULL,
  "crossTabJson" json,
  "methodologyNotes" text,
  "isPublished" boolean NOT NULL DEFAULT true,
  "publishedAt" timestamp NOT NULL DEFAULT now(),
  "publishedBy" integer REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS civic_survey_aggregates_survey_id_idx ON civic_survey_aggregates ("surveyId");

CREATE TABLE IF NOT EXISTS civic_survey_corrections (
  id serial PRIMARY KEY,
  "surveyId" integer NOT NULL REFERENCES civic_surveys(id),
  "correctedByUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "correctionType" varchar(64) NOT NULL,
  "fieldName" varchar(128),
  "previousValueJson" json,
  "newValueJson" json,
  reason text,
  "createdAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS civic_survey_corrections_survey_id_idx ON civic_survey_corrections ("surveyId");

CREATE TABLE IF NOT EXISTS civic_survey_audit_events (
  id serial PRIMARY KEY,
  "surveyId" integer NOT NULL REFERENCES civic_surveys(id),
  "actorUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "actorRole" varchar(32),
  "eventType" varchar(64) NOT NULL,
  metadata json,
  "createdAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS civic_survey_audit_events_survey_id_idx ON civic_survey_audit_events ("surveyId");

-- ═══════════════════════════════════════════════════════════════════════
-- Integrity hash on civic_survey_responses (mirrors civic_poll_responses).
-- ═══════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION compute_civic_survey_response_integrity_hash() RETURNS trigger AS $$
BEGIN
  NEW."integrityHash" := encode(
    digest(
      NEW.id::text || '|' || NEW."surveyId"::text || '|' ||
      COALESCE(NEW."respondentId"::text, '') || '|' || COALESCE(NEW."sessionToken", '') || '|' ||
      NEW."submittedAt"::text,
      'sha256'
    ),
    'hex'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_civic_survey_responses_integrity_hash ON civic_survey_responses;
CREATE TRIGGER trg_civic_survey_responses_integrity_hash
  BEFORE INSERT ON civic_survey_responses
  FOR EACH ROW EXECUTE FUNCTION compute_civic_survey_response_integrity_hash();

-- ═══════════════════════════════════════════════════════════════════════
-- Immutability -- reuse the same generic function every other CIPE
-- domain uses.
-- ═══════════════════════════════════════════════════════════════════════

DROP TRIGGER IF EXISTS trg_civic_survey_responses_immutable ON civic_survey_responses;
CREATE TRIGGER trg_civic_survey_responses_immutable
  BEFORE UPDATE OR DELETE ON civic_survey_responses
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

DROP TRIGGER IF EXISTS trg_civic_survey_answers_immutable ON civic_survey_answers;
CREATE TRIGGER trg_civic_survey_answers_immutable
  BEFORE UPDATE OR DELETE ON civic_survey_answers
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

DROP TRIGGER IF EXISTS trg_civic_survey_receipts_immutable ON civic_survey_receipts;
CREATE TRIGGER trg_civic_survey_receipts_immutable
  BEFORE UPDATE OR DELETE ON civic_survey_receipts
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

DROP TRIGGER IF EXISTS trg_civic_survey_aggregates_immutable ON civic_survey_aggregates;
CREATE TRIGGER trg_civic_survey_aggregates_immutable
  BEFORE UPDATE OR DELETE ON civic_survey_aggregates
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

DROP TRIGGER IF EXISTS trg_civic_survey_corrections_immutable ON civic_survey_corrections;
CREATE TRIGGER trg_civic_survey_corrections_immutable
  BEFORE UPDATE OR DELETE ON civic_survey_corrections
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

DROP TRIGGER IF EXISTS trg_civic_survey_audit_events_immutable ON civic_survey_audit_events;
CREATE TRIGGER trg_civic_survey_audit_events_immutable
  BEFORE UPDATE OR DELETE ON civic_survey_audit_events
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

-- civic_surveys itself is the instrument's own configuration (title,
-- question set, status) -- UPDATE stays allowed (correction log above),
-- DELETE does not: archive via status='archived' instead.
CREATE OR REPLACE FUNCTION prevent_civic_survey_delete() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'HAKI_IMMUTABLE_RECORD: DELETE on civic_surveys is not permitted. A survey cannot be removed once created -- set status=''archived'' instead, which preserves it and every response recorded against it.'
    USING ERRCODE = '23514';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_civic_surveys_no_delete ON civic_surveys;
CREATE TRIGGER trg_civic_surveys_no_delete
  BEFORE DELETE ON civic_surveys
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_survey_delete();

-- Mechanical, trigger-captured raw-update audit -- mirrors
-- audit_civic_poll_raw_update(), skips logging pure
-- totalResponses/updatedAt-only changes (that traffic is already fully
-- accounted for by the response rows themselves).
CREATE OR REPLACE FUNCTION audit_civic_survey_raw_update() RETURNS trigger AS $$
BEGIN
  IF (to_jsonb(OLD) - 'totalResponses' - 'updatedAt') IS DISTINCT FROM (to_jsonb(NEW) - 'totalResponses' - 'updatedAt') THEN
    INSERT INTO civic_survey_audit_events ("surveyId", "actorUserId", "actorRole", "eventType", metadata)
    VALUES (OLD.id, NULL, 'unattributed', 'raw_row_update_detected', json_build_object('before', row_to_json(OLD), 'after', row_to_json(NEW)));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_civic_surveys_audit_update ON civic_surveys;
CREATE TRIGGER trg_civic_surveys_audit_update
  AFTER UPDATE ON civic_surveys
  FOR EACH ROW EXECUTE FUNCTION audit_civic_survey_raw_update();
