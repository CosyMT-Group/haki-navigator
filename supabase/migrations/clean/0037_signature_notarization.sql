-- Migration: 0037_signature_notarization.sql
-- Source: UERS Chapter 46, DAC Chapter 38
-- Resolves: trust.trust_evidences ← signature_validation_record FK (deferred in 0010)
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS signature_notarization;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('signature_notarization', 'Digital Signature & Notarization Domain', 'UERS Chapter 46', 32)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- signature_notarization.signature_validation_records (UERS Ch.46:
-- "The immutable cryptographic verification record attesting that a digital
-- signature on a document or transaction is valid, non-repudiable, and
-- traceable to a trusted certificate authority.")
-- Classification: Audit Data, Regulated Data. Many-to-One RESTRICT to
-- trust.trust_evidences (UERS Ch.53 cross-domain relationship).
-- ----------------------------------------------------------------------------
CREATE TABLE signature_notarization.signature_validation_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trust_evidence_id            UUID NOT NULL REFERENCES trust.trust_evidences(id) ON DELETE RESTRICT,
    -- GAP: no signature-algorithm/certificate-chain column specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Digital Signature & Notarization Domain',
    lifecycle_status             TEXT NOT NULL DEFAULT 'proposed' CHECK (lifecycle_status IN (
                                    'proposed','under_review','verified','validated',
                                    'approved','published','active','superseded','retired','archived'
                                 )),
    lifecycle_transitioned_at   TIMESTAMPTZ,
    lifecycle_transitioned_by   UUID REFERENCES identity.users(id),
    lifecycle_transition_rationale TEXT,
    provenance_record_id        UUID NOT NULL REFERENCES knowledge_governance.provenance_records(id),
    known_since                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE TRIGGER trg_signature_validation_records_updated_at BEFORE UPDATE ON signature_notarization.signature_validation_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_signature_validation_records_audit AFTER INSERT OR UPDATE OR DELETE ON signature_notarization.signature_validation_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE signature_notarization.signature_validation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE signature_notarization.signature_validation_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS signature_validation_records_no_select_yet ON signature_notarization.signature_validation_records;
CREATE POLICY signature_validation_records_no_select_yet ON signature_notarization.signature_validation_records FOR SELECT
    USING (false);

-- ============================================================================
