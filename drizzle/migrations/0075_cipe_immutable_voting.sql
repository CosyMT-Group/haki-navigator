-- CIPE Immutable Voting & Research Workspace Architecture.
--
-- Constitutional rule (user mandate, 2026-09-05): once a civic poll response
-- is submitted, it can NEVER be deleted, edited, overwritten, or silently
-- recalculated by the research organization, its staff, HAKI administrators,
-- developers through the normal application, or any other user. This must
-- be enforced at the database level, not merely through UI/API restrictions,
-- because the application's own connection role has rolbypassrls=true (see
-- migration 0057's own header) -- Row Level Security cannot be the
-- enforcement mechanism here. Postgres triggers fire for every role
-- regardless of RLS-bypass status, including the table owner, so they are
-- used as the real, unconditional enforcement boundary below.
--
-- Known, honest limitation: a Postgres role with the privilege to run
-- `ALTER TABLE ... DISABLE TRIGGER` could disable this protection before
-- acting. That is a schema-administration/superuser action, categorically
-- different from the adversarial scenarios this migration defends against
-- (an organization admin, a HAKI application admin, or a developer/script
-- using the application's normal database credentials to run ordinary
-- UPDATE/DELETE statements) -- all of which this migration does stop.
--
-- Additive only: no existing table is dropped, no existing column is
-- altered in a breaking way, no existing row is modified except a one-time,
-- pre-immutability backfill of the new integrity-hash column on the two
-- real response rows that already existed before this rule existed (see
-- Part 3 below) -- done BEFORE the update-blocking trigger is created, and
-- never repeated after.

-- ═══════════════════════════════════════════════════════════════════════
-- PART 1 — Research organization workspace (reuses the canonical
-- `organizations`/`organization_memberships` spine and the existing,
-- previously-unused `requireOrgAccess` primitive in server/_core/orgAccess.ts
-- -- not a parallel org system).
-- ═══════════════════════════════════════════════════════════════════════

ALTER TABLE civic_polls ADD COLUMN IF NOT EXISTS "organizationId" integer REFERENCES organizations(id) ON DELETE SET NULL;
ALTER TABLE civic_polls ADD COLUMN IF NOT EXISTS "createdByUserId" integer REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE civic_polls ADD COLUMN IF NOT EXISTS "publishedAt" timestamp;
ALTER TABLE civic_polls ADD COLUMN IF NOT EXISTS "publishedByUserId" integer REFERENCES users(id) ON DELETE SET NULL;
-- "public" (published aggregate visible to any visitor) | "organization_only"
-- (published aggregate visible only to the owning organization's own
-- members) | "restricted" (nobody outside HAKI admin can view, e.g. while a
-- research project is still being recalibrated pre-launch). Never affects
-- whether raw civic_poll_responses rows are exposed -- that is governed
-- entirely separately, at the API layer, which never returns respondent-
-- level rows to anyone outside the immutability audit path.
ALTER TABLE civic_polls ADD COLUMN IF NOT EXISTS "resultsVisibility" varchar(24) NOT NULL DEFAULT 'public';

CREATE INDEX IF NOT EXISTS civic_polls_organization_id_idx ON civic_polls ("organizationId");

-- ═══════════════════════════════════════════════════════════════════════
-- PART 2 — Referential integrity that was missing entirely (civic_poll_
-- responses/receipts/aggregates carried bare integer "pollId"/"responseId"
-- columns with zero FK constraints declared anywhere). Added now because
-- the immutability guarantee below is only meaningful if a response can be
-- proven to belong to a real, permanent poll row.
-- ═══════════════════════════════════════════════════════════════════════

ALTER TABLE civic_poll_responses
  ADD CONSTRAINT civic_poll_responses_poll_id_fkey
  FOREIGN KEY ("pollId") REFERENCES civic_polls(id);

ALTER TABLE civic_poll_receipts
  ADD CONSTRAINT civic_poll_receipts_response_id_fkey
  FOREIGN KEY ("responseId") REFERENCES civic_poll_responses(id);

ALTER TABLE civic_poll_aggregates
  ADD CONSTRAINT civic_poll_aggregates_poll_id_fkey
  FOREIGN KEY ("pollId") REFERENCES civic_polls(id);

-- ═══════════════════════════════════════════════════════════════════════
-- PART 3 — Integrity protection: a tamper-evident hash computed by
-- Postgres itself at insert time (never trusted from the application),
-- over exactly the fields that define what was submitted. A later
-- direct-storage tamper (e.g. a restored backup with one field edited)
-- becomes detectable by recomputing and comparing.
-- ═══════════════════════════════════════════════════════════════════════

ALTER TABLE civic_poll_responses ADD COLUMN IF NOT EXISTS "integrityHash" varchar(64);
ALTER TABLE civic_poll_responses ADD COLUMN IF NOT EXISTS "submissionChannel" varchar(32) NOT NULL DEFAULT 'web';

-- One-time backfill for the real responses submitted before this rule
-- existed (2 real rows, confirmed via direct query before writing this
-- migration: ids 1-2, both on poll id 3). This is the last UPDATE these
-- specific rows -- or any row in this table -- will ever receive; the
-- blocking trigger created in Part 4 is what makes that permanent.
UPDATE civic_poll_responses SET "integrityHash" = encode(
  digest(
    id::text || '|' || "pollId"::text || '|' || "voteId" || '|' ||
    COALESCE("respondentId"::text, '') || '|' || COALESCE("sessionToken", '') || '|' ||
    "submittedAt"::text,
    'sha256'
  ),
  'hex'
) WHERE "integrityHash" IS NULL;

CREATE OR REPLACE FUNCTION compute_civic_poll_response_integrity_hash() RETURNS trigger AS $$
BEGIN
  NEW."integrityHash" := encode(
    digest(
      NEW.id::text || '|' || NEW."pollId"::text || '|' || NEW."voteId" || '|' ||
      COALESCE(NEW."respondentId"::text, '') || '|' || COALESCE(NEW."sessionToken", '') || '|' ||
      NEW."submittedAt"::text,
      'sha256'
    ),
    'hex'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_civic_poll_responses_integrity_hash ON civic_poll_responses;
CREATE TRIGGER trg_civic_poll_responses_integrity_hash
  BEFORE INSERT ON civic_poll_responses
  FOR EACH ROW EXECUTE FUNCTION compute_civic_poll_response_integrity_hash();

-- ═══════════════════════════════════════════════════════════════════════
-- PART 4 — The core constitutional rule: append-only, unconditional,
-- role-independent. Fires on every UPDATE/DELETE attempt against a
-- submitted response, its receipt, or a published aggregate -- from the
-- application, an admin script, or a raw SQL client using the same
-- database credentials the application itself uses.
-- ═══════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION prevent_civic_research_record_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'HAKI_IMMUTABLE_RECORD: % on %.% is not permitted. Submitted CIPE research records are permanent, append-only historical records under the platform''s constitutional immutability rule and cannot be updated or deleted through any path, including administrator access. If a correction is required, record it as a new correction event and preserve the original.', TG_OP, TG_TABLE_SCHEMA, TG_TABLE_NAME
    USING ERRCODE = '23514';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_civic_poll_responses_immutable ON civic_poll_responses;
CREATE TRIGGER trg_civic_poll_responses_immutable
  BEFORE UPDATE OR DELETE ON civic_poll_responses
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

DROP TRIGGER IF EXISTS trg_civic_poll_receipts_immutable ON civic_poll_receipts;
CREATE TRIGGER trg_civic_poll_receipts_immutable
  BEFORE UPDATE OR DELETE ON civic_poll_receipts
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

-- Published aggregates are append-only too: a corrected aggregate is a NEW
-- row (civic_poll_aggregates already supports this -- callers order by
-- generatedAt desc and read the latest), never an in-place rewrite of a
-- previously published one.
DROP TRIGGER IF EXISTS trg_civic_poll_aggregates_immutable ON civic_poll_aggregates;
CREATE TRIGGER trg_civic_poll_aggregates_immutable
  BEFORE UPDATE OR DELETE ON civic_poll_aggregates
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

-- civic_polls itself is the research PROJECT's configuration (title,
-- question, options, methodology, status) -- an organization may still
-- edit/recalibrate it (see Part 5's correction-log table), so UPDATE stays
-- allowed here. DELETE does not: once a research project exists, it cannot
-- be made to disappear -- retire it via status='archived' instead, which
-- preserves it (and, transitively, every response ever recorded against
-- it) as a permanent, inspectable historical record.
CREATE OR REPLACE FUNCTION prevent_civic_poll_delete() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'HAKI_IMMUTABLE_RECORD: DELETE on civic_polls is not permitted. A research project cannot be removed once created -- set status=''archived'' instead, which preserves it and every response recorded against it.'
    USING ERRCODE = '23514';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_civic_polls_no_delete ON civic_polls;
CREATE TRIGGER trg_civic_polls_no_delete
  BEFORE DELETE ON civic_polls
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_poll_delete();

-- ═══════════════════════════════════════════════════════════════════════
-- PART 5 — Audit trail + correction/versioning mechanism. Every configure/
-- publish/close action an organization takes (rich, application-supplied
-- context) AND every raw row-level UPDATE to civic_polls regardless of
-- path (mechanical, trigger-captured before/after diff, defense in depth
-- against an edit that bypasses the application entirely) are both
-- recorded, permanently, in their own append-only tables.
-- ═══════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS civic_poll_corrections (
  id serial PRIMARY KEY,
  "pollId" integer NOT NULL REFERENCES civic_polls(id),
  "correctedByUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "correctionType" varchar(64) NOT NULL,
  "fieldName" varchar(128),
  "previousValueJson" json,
  "newValueJson" json,
  reason text,
  "createdAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS civic_poll_audit_events (
  id serial PRIMARY KEY,
  "pollId" integer NOT NULL REFERENCES civic_polls(id),
  "actorUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "actorRole" varchar(32),
  "eventType" varchar(64) NOT NULL,
  metadata json,
  "createdAt" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS civic_poll_corrections_poll_id_idx ON civic_poll_corrections ("pollId");
CREATE INDEX IF NOT EXISTS civic_poll_audit_events_poll_id_idx ON civic_poll_audit_events ("pollId");

-- These two audit/correction tables are themselves append-only historical
-- records for exactly the same constitutional reason as the responses
-- they describe -- an actor who altered a poll should not be able to also
-- erase the record that they did so.
DROP TRIGGER IF EXISTS trg_civic_poll_corrections_immutable ON civic_poll_corrections;
CREATE TRIGGER trg_civic_poll_corrections_immutable
  BEFORE UPDATE OR DELETE ON civic_poll_corrections
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

DROP TRIGGER IF EXISTS trg_civic_poll_audit_events_immutable ON civic_poll_audit_events;
CREATE TRIGGER trg_civic_poll_audit_events_immutable
  BEFORE UPDATE OR DELETE ON civic_poll_audit_events
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

-- Skips logging when the ONLY thing that changed is the totalResponses
-- counter (incremented once per vote by submitResponse) and/or updatedAt --
-- that traffic is already fully accounted for by the response rows
-- themselves, and logging it here would drown the meaningful configuration-
-- change history in one audit row per vote.
CREATE OR REPLACE FUNCTION audit_civic_poll_raw_update() RETURNS trigger AS $$
BEGIN
  IF (to_jsonb(OLD) - 'totalResponses' - 'updatedAt') IS DISTINCT FROM (to_jsonb(NEW) - 'totalResponses' - 'updatedAt') THEN
    INSERT INTO civic_poll_audit_events ("pollId", "actorUserId", "actorRole", "eventType", metadata)
    VALUES (OLD.id, NULL, 'unattributed', 'raw_row_update_detected', json_build_object('before', row_to_json(OLD), 'after', row_to_json(NEW)));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_civic_polls_audit_update ON civic_polls;
CREATE TRIGGER trg_civic_polls_audit_update
  AFTER UPDATE ON civic_polls
  FOR EACH ROW EXECUTE FUNCTION audit_civic_poll_raw_update();
