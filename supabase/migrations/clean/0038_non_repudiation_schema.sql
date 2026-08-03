-- Migration: 0038_non_repudiation_schema.sql
-- Source: UERS Chapter 46 (Non-Repudiation Relational Anchoring Domain
--         Entities), DAC Chapter 46
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS non_repudiation;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('non_repudiation', 'Non-Repudiation Relational Anchoring Domain', 'UERS Chapter 46', 33)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- non_repudiation.root_certificate_registry_entries (UERS Ch.46: "The
-- governed registration of a legally authorized root certificate
-- authority whose certificates may be used for platform signature
-- validation.") Classification: Official Data, Regulated Data. Created
-- first: Cryptographic Signature Record depends on it. Many-to-One
-- RESTRICT to Source (Chapter 14).
-- ----------------------------------------------------------------------------
CREATE TABLE non_repudiation.root_certificate_registry_entries (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id                    UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    -- GAP: no certificate-authority-name/certificate-pem column specified
    -- beyond "legally authorized root certificate authority" -- no shape
    -- given.
    owning_domain               TEXT NOT NULL DEFAULT 'Non-Repudiation Relational Anchoring Domain',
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

CREATE INDEX idx_root_certificate_registry_entries_source_id ON non_repudiation.root_certificate_registry_entries (source_id);

CREATE OR REPLACE TRIGGER trg_root_certificate_registry_entries_updated_at BEFORE UPDATE ON non_repudiation.root_certificate_registry_entries
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_root_certificate_registry_entries_lifecycle BEFORE UPDATE ON non_repudiation.root_certificate_registry_entries
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_root_certificate_registry_entries_audit AFTER INSERT OR UPDATE OR DELETE ON non_repudiation.root_certificate_registry_entries
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE non_repudiation.root_certificate_registry_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE non_repudiation.root_certificate_registry_entries FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS root_certificate_registry_entries_public_select ON non_repudiation.root_certificate_registry_entries;
CREATE POLICY root_certificate_registry_entries_public_select ON non_repudiation.root_certificate_registry_entries FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- non_repudiation.cryptographic_signature_records (UERS Ch.46: "The
-- canonical binding of a cryptographic signature to a specific workflow
-- transaction row, making the operational record legally binding and
-- independently verifiable.") Classification: Regulated Data, Audit Data.
-- Immutable once created. One-to-One RESTRICT to workflow transaction
-- entity (polymorphic: "e.g., Fee Transaction, Chapter 34; Decision
-- Trace, Chapter 17" -- the "e.g." signals an open set, same reasoning
-- as communication.dispatched_notifications.originating_event, 0014).
-- Many-to-One RESTRICT to Root Certificate Registry Entry.
-- ----------------------------------------------------------------------------
CREATE TABLE non_repudiation.cryptographic_signature_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    root_certificate_registry_entry_id UUID NOT NULL REFERENCES non_repudiation.root_certificate_registry_entries(id) ON DELETE RESTRICT,
    subject_schema               TEXT NOT NULL,
    subject_table                TEXT NOT NULL,
    subject_entity_id            UUID NOT NULL,
    -- GAP: no signature-value/algorithm column specified beyond
    -- "cryptographic signature (e.g., PKCS#7)" -- no shape given for the
    -- signature payload itself.
    owning_domain               TEXT NOT NULL DEFAULT 'Non-Repudiation Relational Anchoring Domain',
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
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (subject_schema, subject_table, subject_entity_id) -- One-to-One per UERS Ch.46
);

CREATE INDEX idx_cryptographic_signature_records_subject ON non_repudiation.cryptographic_signature_records (subject_schema, subject_table, subject_entity_id);
CREATE INDEX idx_cryptographic_signature_records_root_cert_id ON non_repudiation.cryptographic_signature_records (root_certificate_registry_entry_id);

CREATE OR REPLACE TRIGGER trg_cryptographic_signature_records_audit AFTER INSERT OR UPDATE OR DELETE ON non_repudiation.cryptographic_signature_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: "immutable once created" (UERS Ch.46)
-- is a stronger guarantee than forward-only lifecycle progression, same
-- reasoning as fees.fee_transactions (0026) and udre.decision_traces
-- (0009). True UPDATE-blocking immutability enforcement is a shared-
-- functions-layer gap, same as those peers.

ALTER TABLE non_repudiation.cryptographic_signature_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE non_repudiation.cryptographic_signature_records FORCE ROW LEVEL SECURITY;
-- Regulated + Audit Data mix, Highest Protection Prevails -> closed
-- default pending Part VIII role provisioning.
DROP POLICY IF EXISTS cryptographic_signature_records_no_select_yet ON non_repudiation.cryptographic_signature_records;
CREATE POLICY cryptographic_signature_records_no_select_yet ON non_repudiation.cryptographic_signature_records FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- non_repudiation.state_hashes (UERS Ch.46: "An immutable cryptographic
-- digest of a workflow transaction's state at a specific lifecycle point,
-- enabling instant integrity verification without access to the full
-- transaction.") Classification: Metadata, Audit Data. One-to-One
-- RESTRICT to workflow transaction entity at a specific lifecycle point
-- (polymorphic, same open-set reasoning as cryptographic_signature_records
-- above).
-- ----------------------------------------------------------------------------
CREATE TABLE non_repudiation.state_hashes (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_schema               TEXT NOT NULL,
    subject_table                TEXT NOT NULL,
    subject_entity_id            UUID NOT NULL,
    -- GAP: no hash-value/algorithm/lifecycle-point column specified
    -- beyond "cryptographic digest...at a specific lifecycle point" -- no
    -- shape given for the digest itself or the point marker.
    owning_domain               TEXT NOT NULL DEFAULT 'Non-Repudiation Relational Anchoring Domain',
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

CREATE INDEX idx_state_hashes_subject ON non_repudiation.state_hashes (subject_schema, subject_table, subject_entity_id);

CREATE OR REPLACE TRIGGER trg_state_hashes_audit AFTER INSERT OR UPDATE OR DELETE ON non_repudiation.state_hashes
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: "immutable," append-only.

ALTER TABLE non_repudiation.state_hashes ENABLE ROW LEVEL SECURITY;
ALTER TABLE non_repudiation.state_hashes FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS state_hashes_no_select_yet ON non_repudiation.state_hashes;
CREATE POLICY state_hashes_no_select_yet ON non_repudiation.state_hashes FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- non_repudiation.signature_validation_records (UERS Ch.46: "An
-- immutable record of a cryptographic validation event, confirming or
-- denying the integrity of a Cryptographic Signature Record against its
-- originating public key.") Classification: Audit Data. Many-to-One
-- RESTRICT to Cryptographic Signature Record.
-- ----------------------------------------------------------------------------
CREATE TABLE non_repudiation.signature_validation_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cryptographic_signature_record_id UUID NOT NULL REFERENCES non_repudiation.cryptographic_signature_records(id) ON DELETE RESTRICT,
    -- GAP: no validation-outcome/timestamp column specified beyond
    -- "confirming or denying the integrity" -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Non-Repudiation Relational Anchoring Domain',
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

CREATE INDEX idx_signature_validation_records_sig_id ON non_repudiation.signature_validation_records (cryptographic_signature_record_id);

CREATE OR REPLACE TRIGGER trg_signature_validation_records_audit AFTER INSERT OR UPDATE OR DELETE ON non_repudiation.signature_validation_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: "immutable record," append-only.

ALTER TABLE non_repudiation.signature_validation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE non_repudiation.signature_validation_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS signature_validation_records_no_select_yet ON non_repudiation.signature_validation_records;
CREATE POLICY signature_validation_records_no_select_yet ON non_repudiation.signature_validation_records FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.46, verified in source):
-- Verification keys originate only from officially recognized, legally
-- authorized root certificate registries (DAC §46 governance) -- realized
-- by root_certificate_registry_entries.source_id FK (every root cert
-- traces to an official source). Cryptographic Signature Records persist
-- as part of the transaction row, enabling instant integrity checks
-- (DAC §46 relational proof stability) -- realized by the One-to-One
-- polymorphic subject relationship above. Signature Validation Records
-- feed trust-dimension evidence (Chapter 18, Trust Infrastructure) into
-- the Trust Profile of the anchored entity -- UERS Ch.53 (Cross-Domain
-- Relationships) registers "Signature Validation Record -(Many-to-One,
-- RESTRICT)-> Trust Evidence" (Chapter 18); that FK is deferred since
-- trust.trust_evidences (0010) carries no FK for this relationship in
-- its own Chapter 18 Relationship Register, and adding one would be
-- invention. Tables carrying Regulated/Audit classification are subject
-- to §56.5 non-destructive immutability: DELETE revoked at the role
-- level (Part VIII, deferred).
-- ----------------------------------------------------------------------------
-- ============================================================================
