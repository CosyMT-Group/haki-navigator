-- CIPE Six-Domain Architecture, Phase 2a: CONSULTATION hardening.
--
-- Live-data check performed before writing this migration (2026-09-05):
-- `consultations` currently contains ONLY 6 real rows, all
-- mode='official_consultation', status='open', isDemo=false -- and ZERO
-- rows exist with mode='community_pulse'. So despite the `mode` column
-- existing, this table is already, in production, CONSULTATION-only.
-- participation_responses/response_answers/response_receipts/
-- cipe_memoranda/aggregate_publications are all confirmed 0 rows (these 6
-- consultations have never received a single real submission yet). No
-- data migration or table fork is needed here -- SURVEY is instead built
-- as an entirely fresh, empty domain in migration 0080, since there is no
-- live community_pulse data to separate out.
--
-- This migration hardens what's already here with the exact same
-- immutability-trigger and organization-workspace treatment migration
-- 0075 gave civic_polls. Additive only: the 6 existing rows are untouched
-- except gaining a new nullable organizationId column (left NULL for them
-- -- their verifiedIssuerId is a free-typed admin-supplied number today,
-- not a verified organizations.id, so it would be unsafe to guess a real
-- organization for them retroactively; new consultations created after
-- this migration should supply a real organizationId instead).

ALTER TABLE consultations ADD COLUMN IF NOT EXISTS "organizationId" integer REFERENCES organizations(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS consultations_organization_id_idx ON consultations ("organizationId");

-- ═══════════════════════════════════════════════════════════════════════
-- Referential integrity that was missing entirely (same gap
-- civic_poll_responses had before migration 0075).
-- ═══════════════════════════════════════════════════════════════════════

ALTER TABLE participation_responses
  ADD CONSTRAINT participation_responses_consultation_id_fkey
  FOREIGN KEY ("consultationId") REFERENCES consultations(id);

ALTER TABLE response_answers
  ADD CONSTRAINT response_answers_response_id_fkey
  FOREIGN KEY ("responseId") REFERENCES participation_responses(id);

ALTER TABLE response_answers
  ADD CONSTRAINT response_answers_question_id_fkey
  FOREIGN KEY ("questionId") REFERENCES consultation_questions(id);

ALTER TABLE response_receipts
  ADD CONSTRAINT response_receipts_response_id_fkey
  FOREIGN KEY ("responseId") REFERENCES participation_responses(id);

ALTER TABLE cipe_memoranda
  ADD CONSTRAINT cipe_memoranda_consultation_id_fkey
  FOREIGN KEY ("consultationId") REFERENCES consultations(id);

-- ═══════════════════════════════════════════════════════════════════════
-- Integrity hash on participation_responses -- same pattern as
-- civic_poll_responses. No backfill needed (0 existing rows).
-- ═══════════════════════════════════════════════════════════════════════

ALTER TABLE participation_responses ADD COLUMN IF NOT EXISTS "integrityHash" varchar(64);
ALTER TABLE participation_responses ADD COLUMN IF NOT EXISTS "submissionChannel" varchar(32) NOT NULL DEFAULT 'web';

CREATE OR REPLACE FUNCTION compute_participation_response_integrity_hash() RETURNS trigger AS $$
BEGIN
  NEW."integrityHash" := encode(
    digest(
      NEW.id::text || '|' || NEW."consultationId"::text || '|' ||
      COALESCE(NEW."respondentId"::text, '') || '|' || COALESCE(NEW."sessionToken", '') || '|' ||
      NEW."submittedAt"::text,
      'sha256'
    ),
    'hex'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_participation_responses_integrity_hash ON participation_responses;
CREATE TRIGGER trg_participation_responses_integrity_hash
  BEFORE INSERT ON participation_responses
  FOR EACH ROW EXECUTE FUNCTION compute_participation_response_integrity_hash();

-- ═══════════════════════════════════════════════════════════════════════
-- Immutability: reuse the exact same generic function migration 0075
-- created (prevent_civic_research_record_mutation) -- it is
-- TG_TABLE_NAME-aware and was written to be attachable to any CIPE
-- participation table, not just civic_poll_*.
-- ═══════════════════════════════════════════════════════════════════════

DROP TRIGGER IF EXISTS trg_participation_responses_immutable ON participation_responses;
CREATE TRIGGER trg_participation_responses_immutable
  BEFORE UPDATE OR DELETE ON participation_responses
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

DROP TRIGGER IF EXISTS trg_response_answers_immutable ON response_answers;
CREATE TRIGGER trg_response_answers_immutable
  BEFORE UPDATE OR DELETE ON response_answers
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

DROP TRIGGER IF EXISTS trg_response_receipts_immutable ON response_receipts;
CREATE TRIGGER trg_response_receipts_immutable
  BEFORE UPDATE OR DELETE ON response_receipts
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

DROP TRIGGER IF EXISTS trg_cipe_memoranda_immutable ON cipe_memoranda;
CREATE TRIGGER trg_cipe_memoranda_immutable
  BEFORE UPDATE OR DELETE ON cipe_memoranda
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

-- aggregate_publications is already append-only in spirit (a new row per
-- publish, never an in-place rewrite) -- make that enforced, not just
-- conventional.
DROP TRIGGER IF EXISTS trg_aggregate_publications_immutable ON aggregate_publications;
CREATE TRIGGER trg_aggregate_publications_immutable
  BEFORE UPDATE OR DELETE ON aggregate_publications
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

-- consultations itself is the CONSULTATION's own configuration (title,
-- mandate, deadline, status) -- an org may still edit/recalibrate it (see
-- the correction log below), so UPDATE stays allowed. DELETE does not:
-- archive via status='archived' instead, preserving it and every
-- memorandum/response ever recorded against it.
CREATE OR REPLACE FUNCTION prevent_consultation_delete() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'HAKI_IMMUTABLE_RECORD: DELETE on consultations is not permitted. A consultation cannot be removed once created -- set status=''archived'' instead, which preserves it and every memorandum/response recorded against it.'
    USING ERRCODE = '23514';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_consultations_no_delete ON consultations;
CREATE TRIGGER trg_consultations_no_delete
  BEFORE DELETE ON consultations
  FOR EACH ROW EXECUTE FUNCTION prevent_consultation_delete();

-- ═══════════════════════════════════════════════════════════════════════
-- Correction log + audit events, same shape as
-- civic_poll_corrections/civic_poll_audit_events. consultation_audit_events
-- already existed (pre-session) but never had an immutability trigger.
-- ═══════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS consultation_corrections (
  id serial PRIMARY KEY,
  "consultationId" integer NOT NULL REFERENCES consultations(id),
  "correctedByUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "correctionType" varchar(64) NOT NULL,
  "fieldName" varchar(128),
  "previousValueJson" json,
  "newValueJson" json,
  reason text,
  "createdAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS consultation_corrections_consultation_id_idx ON consultation_corrections ("consultationId");

DROP TRIGGER IF EXISTS trg_consultation_corrections_immutable ON consultation_corrections;
CREATE TRIGGER trg_consultation_corrections_immutable
  BEFORE UPDATE OR DELETE ON consultation_corrections
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

DROP TRIGGER IF EXISTS trg_consultation_audit_events_immutable ON consultation_audit_events;
CREATE TRIGGER trg_consultation_audit_events_immutable
  BEFORE UPDATE OR DELETE ON consultation_audit_events
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();
