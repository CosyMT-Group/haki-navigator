-- CIPE Six-Domain Architecture, Phase 3: PETITION, entirely new domain.
--
-- Real-world grounding: Article 37 (right to petition), the Petition to
-- Parliament (Procedure) Act 2012, and County Assembly petition rules --
-- a citizen (not an organization) drafts a petition addressed to a
-- specific body, gathers signatures toward a public threshold, and
-- reaching that threshold creates a real procedural obligation on the
-- receiving body to respond. This is the one CIPE domain where
-- requireOrgAccess/the org-workspace model does NOT apply to the
-- initiator -- a citizen petitions; an organization can only optionally
-- co-sponsor. It is also the only domain whose outcome is "signature
-- count vs. threshold plus a formal-response-obligation record," not a
-- percentage distribution.
--
-- Same shared architecture as POLL/SURVEY/CONSULTATION: the generic
-- prevent_civic_research_record_mutation() immutability trigger on every
-- submitted signature, a BEFORE DELETE block on the petition itself
-- (archive instead), and the same correction/audit-event table shape.

CREATE TABLE IF NOT EXISTS civic_petitions (
  id serial PRIMARY KEY,
  slug varchar(512) NOT NULL UNIQUE,
  title varchar(512) NOT NULL,
  "summaryOfIssue" text NOT NULL,
  "fullPetitionText" text NOT NULL,
  "initiatingCitizenUserId" integer NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  "sponsoringOrganizationId" integer REFERENCES organizations(id) ON DELETE SET NULL,
  "addressedToBody" varchar(255) NOT NULL,
  jurisdiction varchar(64),
  county varchar(128),
  "legalBasis" varchar(255) NOT NULL DEFAULT 'Article 37 / Petition to Parliament (Procedure) Act 2012',
  "signatureThreshold" integer NOT NULL,
  -- draft (editable) -> collecting (frozen, signatures open) ->
  -- threshold_met -> submitted_to_body -> responded -> closed | archived
  status varchar(32) NOT NULL DEFAULT 'draft',
  "submittedToBodyAt" timestamp,
  "responseReceivedAt" timestamp,
  "responseSummary" text,
  "totalSignatures" integer NOT NULL DEFAULT 0,
  "isDemo" boolean NOT NULL DEFAULT false,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS civic_petitions_initiator_idx ON civic_petitions ("initiatingCitizenUserId");
CREATE INDEX IF NOT EXISTS civic_petitions_sponsor_org_idx ON civic_petitions ("sponsoringOrganizationId");

-- One row per signer, immutable. UNIQUE(petitionId, signerUserId) enforces
-- one signature per verified account per petition -- a petition's
-- legitimacy depends on real, non-duplicative support, unlike an
-- anonymous poll vote.
CREATE TABLE IF NOT EXISTS civic_petition_signatures (
  id serial PRIMARY KEY,
  "petitionId" integer NOT NULL REFERENCES civic_petitions(id),
  "signerUserId" integer NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  "identityHash" varchar(128),
  county varchar(128),
  comment text,
  "integrityHash" varchar(64),
  "submissionChannel" varchar(32) NOT NULL DEFAULT 'web',
  "signedAt" timestamp NOT NULL DEFAULT now(),
  UNIQUE ("petitionId", "signerUserId")
);
CREATE INDEX IF NOT EXISTS civic_petition_signatures_petition_id_idx ON civic_petition_signatures ("petitionId");

CREATE TABLE IF NOT EXISTS civic_petition_corrections (
  id serial PRIMARY KEY,
  "petitionId" integer NOT NULL REFERENCES civic_petitions(id),
  "correctedByUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "correctionType" varchar(64) NOT NULL,
  "fieldName" varchar(128),
  "previousValueJson" json,
  "newValueJson" json,
  reason text,
  "createdAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS civic_petition_corrections_petition_id_idx ON civic_petition_corrections ("petitionId");

CREATE TABLE IF NOT EXISTS civic_petition_audit_events (
  id serial PRIMARY KEY,
  "petitionId" integer NOT NULL REFERENCES civic_petitions(id),
  "actorUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "actorRole" varchar(32),
  "eventType" varchar(64) NOT NULL,
  metadata json,
  "createdAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS civic_petition_audit_events_petition_id_idx ON civic_petition_audit_events ("petitionId");

-- ═══════════════════════════════════════════════════════════════════════
-- Integrity hash on civic_petition_signatures.
-- ═══════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION compute_civic_petition_signature_integrity_hash() RETURNS trigger AS $$
BEGIN
  NEW."integrityHash" := encode(
    digest(
      NEW.id::text || '|' || NEW."petitionId"::text || '|' || NEW."signerUserId"::text || '|' || NEW."signedAt"::text,
      'sha256'
    ),
    'hex'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_civic_petition_signatures_integrity_hash ON civic_petition_signatures;
CREATE TRIGGER trg_civic_petition_signatures_integrity_hash
  BEFORE INSERT ON civic_petition_signatures
  FOR EACH ROW EXECUTE FUNCTION compute_civic_petition_signature_integrity_hash();

-- ═══════════════════════════════════════════════════════════════════════
-- Immutability -- a signature, once cast, can never be withdrawn/edited
-- through any path (a citizen who changes their mind can be reflected via
-- a NEW correction-adjacent process in a future pass; this constitutional
-- guarantee is deliberately absolute, matching the same rule POLL/SURVEY/
-- CONSULTATION already enforce).
-- ═══════════════════════════════════════════════════════════════════════

DROP TRIGGER IF EXISTS trg_civic_petition_signatures_immutable ON civic_petition_signatures;
CREATE TRIGGER trg_civic_petition_signatures_immutable
  BEFORE UPDATE OR DELETE ON civic_petition_signatures
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

DROP TRIGGER IF EXISTS trg_civic_petition_corrections_immutable ON civic_petition_corrections;
CREATE TRIGGER trg_civic_petition_corrections_immutable
  BEFORE UPDATE OR DELETE ON civic_petition_corrections
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

DROP TRIGGER IF EXISTS trg_civic_petition_audit_events_immutable ON civic_petition_audit_events;
CREATE TRIGGER trg_civic_petition_audit_events_immutable
  BEFORE UPDATE OR DELETE ON civic_petition_audit_events
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

CREATE OR REPLACE FUNCTION prevent_civic_petition_delete() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'HAKI_IMMUTABLE_RECORD: DELETE on civic_petitions is not permitted. A petition cannot be removed once created -- set status=''archived'' instead, which preserves it and every signature recorded against it.'
    USING ERRCODE = '23514';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_civic_petitions_no_delete ON civic_petitions;
CREATE TRIGGER trg_civic_petitions_no_delete
  BEFORE DELETE ON civic_petitions
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_petition_delete();

CREATE OR REPLACE FUNCTION audit_civic_petition_raw_update() RETURNS trigger AS $$
BEGIN
  IF (to_jsonb(OLD) - 'totalSignatures' - 'updatedAt') IS DISTINCT FROM (to_jsonb(NEW) - 'totalSignatures' - 'updatedAt') THEN
    INSERT INTO civic_petition_audit_events ("petitionId", "actorUserId", "actorRole", "eventType", metadata)
    VALUES (OLD.id, NULL, 'unattributed', 'raw_row_update_detected', json_build_object('before', row_to_json(OLD), 'after', row_to_json(NEW)));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_civic_petitions_audit_update ON civic_petitions;
CREATE TRIGGER trg_civic_petitions_audit_update
  AFTER UPDATE ON civic_petitions
  FOR EACH ROW EXECUTE FUNCTION audit_civic_petition_raw_update();
