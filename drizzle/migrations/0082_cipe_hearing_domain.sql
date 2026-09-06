-- CIPE Six-Domain Architecture, Phase 4 (final domain): HEARING.
--
-- Real-world grounding: a public hearing (bill hearings, county budget
-- hearings, EIA/NEMA hearings) is a SCHEDULING and RECORD-OF-PROCEEDINGS
-- problem, not an aggregation problem -- a fixed date/time/venue (or
-- virtual link), a limited number of oral-submission slots, and the
-- outcome is a minutes/transcript document, not a percentage. This is the
-- clearest illustration in the whole six-domain architecture of "do not
-- force a generic aggregate shape onto a domain that doesn't produce
-- one": civic_hearing_minutes carries no distribution/percentage column
-- at all.
--
-- Same shared architecture as every other domain: the generic
-- prevent_civic_research_record_mutation() immutability trigger on every
-- confirmed registration and published minutes record, a BEFORE DELETE
-- block on the hearing itself, the same correction/audit-event table
-- shape, requireOrgAccess for the convening organization.

CREATE TABLE IF NOT EXISTS civic_hearings (
  id serial PRIMARY KEY,
  slug varchar(512) NOT NULL UNIQUE,
  title varchar(512) NOT NULL,
  "organizationId" integer REFERENCES organizations(id) ON DELETE SET NULL,
  "createdByUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "scheduledStart" timestamp NOT NULL,
  "scheduledEnd" timestamp,
  "venueName" varchar(255),
  "venueAddress" text,
  "isVirtual" boolean NOT NULL DEFAULT false,
  "virtualLink" varchar(512),
  "registrationOpensAt" timestamp,
  "registrationClosesAt" timestamp,
  "maxOralSubmissionSlots" integer NOT NULL,
  "agendaText" text,
  "relatedMandateUrl" varchar(512),
  jurisdiction varchar(64),
  county varchar(128),
  -- scheduled -> registration_open -> registration_closed -> held ->
  -- minutes_published -> archived | cancelled (cancelled reachable from
  -- any pre-held state)
  status varchar(32) NOT NULL DEFAULT 'scheduled',
  "publishedByUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "isDemo" boolean NOT NULL DEFAULT false,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS civic_hearings_organization_id_idx ON civic_hearings ("organizationId");

-- One row per registrant. Waitlisting (status='waitlisted', slotNumber
-- NULL once maxOralSubmissionSlots is reached) is unique to this domain
-- among all six -- nothing else in CIPE has a capacity limit.
CREATE TABLE IF NOT EXISTS civic_hearing_registrations (
  id serial PRIMARY KEY,
  "hearingId" integer NOT NULL REFERENCES civic_hearings(id),
  "registrantUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "registrantName" varchar(255) NOT NULL,
  "organizationRepresenting" varchar(255),
  "submissionTopic" text,
  "slotNumber" integer,
  status varchar(24) NOT NULL DEFAULT 'confirmed', -- confirmed | waitlisted | cancelled | attended | no_show
  "identityHash" varchar(128),
  "integrityHash" varchar(64),
  "submissionChannel" varchar(32) NOT NULL DEFAULT 'web',
  "registeredAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS civic_hearing_registrations_hearing_id_idx ON civic_hearing_registrations ("hearingId");

-- The outcome artifact -- append-only, versioned like an aggregate
-- republish, but a document/transcript record, not a distribution.
CREATE TABLE IF NOT EXISTS civic_hearing_minutes (
  id serial PRIMARY KEY,
  "hearingId" integer NOT NULL REFERENCES civic_hearings(id),
  "publishedByUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "minutesDocumentUrl" varchar(512),
  "transcriptText" text,
  "attendanceCount" integer,
  "keyIssuesRaisedJson" json,
  "publishedAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS civic_hearing_minutes_hearing_id_idx ON civic_hearing_minutes ("hearingId");

CREATE TABLE IF NOT EXISTS civic_hearing_corrections (
  id serial PRIMARY KEY,
  "hearingId" integer NOT NULL REFERENCES civic_hearings(id),
  "correctedByUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "correctionType" varchar(64) NOT NULL,
  "fieldName" varchar(128),
  "previousValueJson" json,
  "newValueJson" json,
  reason text,
  "createdAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS civic_hearing_corrections_hearing_id_idx ON civic_hearing_corrections ("hearingId");

CREATE TABLE IF NOT EXISTS civic_hearing_audit_events (
  id serial PRIMARY KEY,
  "hearingId" integer NOT NULL REFERENCES civic_hearings(id),
  "actorUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "actorRole" varchar(32),
  "eventType" varchar(64) NOT NULL,
  metadata json,
  "createdAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS civic_hearing_audit_events_hearing_id_idx ON civic_hearing_audit_events ("hearingId");

-- ═══════════════════════════════════════════════════════════════════════
-- Integrity hash on civic_hearing_registrations.
-- ═══════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION compute_civic_hearing_registration_integrity_hash() RETURNS trigger AS $$
BEGIN
  NEW."integrityHash" := encode(
    digest(
      NEW.id::text || '|' || NEW."hearingId"::text || '|' || NEW."registrantName" || '|' || NEW."registeredAt"::text,
      'sha256'
    ),
    'hex'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_civic_hearing_registrations_integrity_hash ON civic_hearing_registrations;
CREATE TRIGGER trg_civic_hearing_registrations_integrity_hash
  BEFORE INSERT ON civic_hearing_registrations
  FOR EACH ROW EXECUTE FUNCTION compute_civic_hearing_registration_integrity_hash();

-- ═══════════════════════════════════════════════════════════════════════
-- Registration status is genuinely NOT append-only the way a vote,
-- signature, or survey answer is -- a real hearing legitimately promotes
-- a waitlisted registrant when a slot opens up, and records
-- attended/no_show on the day. This is the one deliberate divergence from
-- every other CIPE participation table's absolute UPDATE-block: forcing
-- hearing registrations into that same shape would misrepresent normal
-- event logistics as tampering. What stays constitutionally absolute is
-- DELETE (a registration can never be made to disappear -- cancel via
-- status='cancelled' instead) and a full mechanical audit trail of every
-- UPDATE, so the "distinct where the real process requires it" principle
-- cuts both ways: this table is honestly mutable, but every mutation is
-- permanently logged, never silent.
-- ═══════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION prevent_civic_hearing_registration_delete() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'HAKI_IMMUTABLE_RECORD: DELETE on civic_hearing_registrations is not permitted. A registration cannot be removed once created -- set status=''cancelled'' instead, which preserves the historical record.'
    USING ERRCODE = '23514';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_civic_hearing_registrations_no_delete ON civic_hearing_registrations;
CREATE TRIGGER trg_civic_hearing_registrations_no_delete
  BEFORE DELETE ON civic_hearing_registrations
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_hearing_registration_delete();

CREATE OR REPLACE FUNCTION audit_civic_hearing_registration_raw_update() RETURNS trigger AS $$
BEGIN
  INSERT INTO civic_hearing_audit_events ("hearingId", "actorUserId", "actorRole", "eventType", metadata)
  VALUES (OLD."hearingId", NULL, 'unattributed', 'registration_status_changed', json_build_object('registrationId', OLD.id, 'before', row_to_json(OLD), 'after', row_to_json(NEW)));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_civic_hearing_registrations_audit_update ON civic_hearing_registrations;
CREATE TRIGGER trg_civic_hearing_registrations_audit_update
  AFTER UPDATE ON civic_hearing_registrations
  FOR EACH ROW EXECUTE FUNCTION audit_civic_hearing_registration_raw_update();

DROP TRIGGER IF EXISTS trg_civic_hearing_minutes_immutable ON civic_hearing_minutes;
CREATE TRIGGER trg_civic_hearing_minutes_immutable
  BEFORE UPDATE OR DELETE ON civic_hearing_minutes
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

DROP TRIGGER IF EXISTS trg_civic_hearing_corrections_immutable ON civic_hearing_corrections;
CREATE TRIGGER trg_civic_hearing_corrections_immutable
  BEFORE UPDATE OR DELETE ON civic_hearing_corrections
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

DROP TRIGGER IF EXISTS trg_civic_hearing_audit_events_immutable ON civic_hearing_audit_events;
CREATE TRIGGER trg_civic_hearing_audit_events_immutable
  BEFORE UPDATE OR DELETE ON civic_hearing_audit_events
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

CREATE OR REPLACE FUNCTION prevent_civic_hearing_delete() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'HAKI_IMMUTABLE_RECORD: DELETE on civic_hearings is not permitted. A hearing cannot be removed once created -- set status=''cancelled'' or ''archived'' instead, which preserves it and every registration/minutes record against it.'
    USING ERRCODE = '23514';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_civic_hearings_no_delete ON civic_hearings;
CREATE TRIGGER trg_civic_hearings_no_delete
  BEFORE DELETE ON civic_hearings
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_hearing_delete();

CREATE OR REPLACE FUNCTION audit_civic_hearing_raw_update() RETURNS trigger AS $$
BEGIN
  IF (to_jsonb(OLD) - 'updatedAt') IS DISTINCT FROM (to_jsonb(NEW) - 'updatedAt') THEN
    INSERT INTO civic_hearing_audit_events ("hearingId", "actorUserId", "actorRole", "eventType", metadata)
    VALUES (OLD.id, NULL, 'unattributed', 'raw_row_update_detected', json_build_object('before', row_to_json(OLD), 'after', row_to_json(NEW)));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_civic_hearings_audit_update ON civic_hearings;
CREATE TRIGGER trg_civic_hearings_audit_update
  AFTER UPDATE ON civic_hearings
  FOR EACH ROW EXECUTE FUNCTION audit_civic_hearing_raw_update();
