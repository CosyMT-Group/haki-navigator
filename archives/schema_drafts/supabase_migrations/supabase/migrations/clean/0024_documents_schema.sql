-- Migration: 0024_documents_schema.sql
-- Source: DSS Chapter 32 (Document Storage Architecture Schema), DAC Ch.26
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS documents;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('documents', 'Document Storage Architecture Domain', 'UERS Chapter 32', 20)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- documents.file_access_policies (DSS Ch.32: "A governed rule restricting
-- read or write access to a specific File Metadata Record, derived from
-- its classification and applied through Row Level Security.")
-- Classification: Metadata. Created first: File Metadata Record depends
-- on it.
-- ----------------------------------------------------------------------------
CREATE TABLE documents.file_access_policies (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no rule-expression column specified beyond "restricting read or
    -- write access" -- no shape given for the declarative rule itself
    -- (same treatment as security.row_level_security_policies, 0021).
    owning_domain               TEXT NOT NULL DEFAULT 'Document Storage Architecture Domain',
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

CREATE OR REPLACE TRIGGER trg_file_access_policies_updated_at BEFORE UPDATE ON documents.file_access_policies
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_file_access_policies_lifecycle BEFORE UPDATE ON documents.file_access_policies
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_file_access_policies_audit AFTER INSERT OR UPDATE OR DELETE ON documents.file_access_policies
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE documents.file_access_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents.file_access_policies FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS file_access_policies_authenticated_select ON documents.file_access_policies;
CREATE POLICY file_access_policies_authenticated_select ON documents.file_access_policies FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- documents.file_metadata_records (DSS Ch.32: "The canonical relational
-- record of a binary file stored in an external storage bucket (Supabase
-- Storage or equivalent), carrying the file's cryptographic hash, MIME
-- type, storage URI, and access classification.") Classification:
-- Metadata, Operational Data. Owner FK is either/or User or Organization
-- per DSS Ch.32 ("attributed to its uploader or owning institution") --
-- no "e.g." qualifier, read as closed either/or, same exactly-one pattern
-- as emergency.incidents (0015). Governing-entity FK is polymorphic
-- ("Canonical Entity").
-- ----------------------------------------------------------------------------
CREATE TABLE documents.file_metadata_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    governing_entity_schema       TEXT NOT NULL,
    governing_entity_table        TEXT NOT NULL,
    governing_entity_id            UUID NOT NULL,
    file_access_policy_id         UUID NOT NULL REFERENCES documents.file_access_policies(id) ON DELETE RESTRICT,
    uploader_user_id               UUID REFERENCES identity.users(id) ON DELETE RESTRICT,
    owning_organization_id         UUID REFERENCES ckm.organizations(id) ON DELETE RESTRICT,
    mime_type                      TEXT, -- named directly in the entity description
    storage_uri                    TEXT, -- named directly
    owning_domain               TEXT NOT NULL DEFAULT 'Document Storage Architecture Domain',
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
    CONSTRAINT chk_file_metadata_records_single_owner CHECK (
        (uploader_user_id IS NOT NULL AND owning_organization_id IS NULL) OR
        (uploader_user_id IS NULL AND owning_organization_id IS NOT NULL)
    )
);

CREATE INDEX idx_file_metadata_records_governing_entity ON documents.file_metadata_records (governing_entity_schema, governing_entity_table, governing_entity_id);
CREATE INDEX idx_file_metadata_records_policy_id ON documents.file_metadata_records (file_access_policy_id);
CREATE INDEX idx_file_metadata_records_uploader_id ON documents.file_metadata_records (uploader_user_id);
CREATE INDEX idx_file_metadata_records_org_id ON documents.file_metadata_records (owning_organization_id);

CREATE OR REPLACE TRIGGER trg_file_metadata_records_updated_at BEFORE UPDATE ON documents.file_metadata_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_file_metadata_records_lifecycle BEFORE UPDATE ON documents.file_metadata_records
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_file_metadata_records_audit AFTER INSERT OR UPDATE OR DELETE ON documents.file_metadata_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

CREATE OR REPLACE FUNCTION enforce_file_metadata_governing_entity_exists()
RETURNS TRIGGER AS $$
DECLARE
    found_id UUID;
BEGIN
    EXECUTE format('SELECT id FROM %I.%I WHERE id = $1', NEW.governing_entity_schema, NEW.governing_entity_table)
        INTO found_id
        USING NEW.governing_entity_id;
    IF found_id IS NULL THEN
        RAISE EXCEPTION 'File Metadata Record governing entity not found: %.%(%) does not exist',
            NEW.governing_entity_schema, NEW.governing_entity_table, NEW.governing_entity_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_file_metadata_records_governing_exists BEFORE INSERT OR UPDATE ON documents.file_metadata_records
    FOR EACH ROW EXECUTE FUNCTION enforce_file_metadata_governing_entity_exists();

ALTER TABLE documents.file_metadata_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents.file_metadata_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS file_metadata_records_owner_select ON documents.file_metadata_records;
CREATE POLICY file_metadata_records_owner_select ON documents.file_metadata_records FOR SELECT
    USING (uploader_user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- documents.file_hashes (DSS Ch.32: "The immutable SHA-256 cryptographic
-- fingerprint of a stored binary file's content, used to detect silent
-- tampering.") Classification: Metadata. One-to-One (UNIQUE) Composition
-- CASCADE, shared-primary-key pattern per Chapter F (parallel to
-- audit.mutation_records, 0002, and communication.delivery_receipts, 0014).
-- ----------------------------------------------------------------------------
CREATE TABLE documents.file_hashes (
    id                          UUID PRIMARY KEY REFERENCES documents.file_metadata_records(id) ON DELETE CASCADE,
    sha256_hash                   TEXT NOT NULL -- "immutable SHA-256 cryptographic fingerprint" -- named and typed directly, not invented
);

COMMENT ON TABLE documents.file_hashes IS
    'Shared-primary-key specialization (One-to-One Composition) of '
    'documents.file_metadata_records, per DSS Chapter F pattern (DSS Ch.32).';
-- No independent universal-column set or triggers: same reasoning as
-- audit.mutation_records (0002) and communication.delivery_receipts (0014)
-- -- the parent row's own triggers already govern this shared identity.

ALTER TABLE documents.file_hashes ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents.file_hashes FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS file_hashes_owner_select ON documents.file_hashes;
CREATE POLICY file_hashes_owner_select ON documents.file_hashes FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM documents.file_metadata_records f
        WHERE f.id = documents.file_hashes.id AND f.uploader_user_id = auth.uid()
    ));

-- ----------------------------------------------------------------------------
-- Constraint & Integrity Notes (DSS Ch.32, verified): no Official/
-- Regulated/Audit/Financial classification in this schema, so §56.5 does
-- not apply here directly (individual files' classification is inherited
-- from their governing entity per the file_access_policy_id linkage, not
-- from this schema's own tables).
-- ----------------------------------------------------------------------------
-- ============================================================================
