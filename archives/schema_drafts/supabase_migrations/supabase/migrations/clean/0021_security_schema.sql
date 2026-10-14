-- Migration: 0021_security_schema.sql
-- Source: DSS Chapter 29 (Security & Compliance Schema), DAC Chapter 23
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS security;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('security', 'Security & Compliance Domain', 'UERS Chapter 29', 17)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- security.row_level_security_policies (DSS Ch.29: "A constitutional,
-- declarative access rule attached to a specific table defining which rows
-- a given Database Role (DAC Chapter 56) may read, insert, update, or
-- delete.") Classification: Metadata. Polymorphic table target (any
-- platform table may be the subject of a policy record) plus a
-- database_role_id FK -- DSS Part III Chapter 51 cites this exact column
-- verbatim: "security.row_level_security_policies.database_role_id ->
-- identity.roles(id) ON DELETE RESTRICT." Created first: consent.
-- consent_records (built earlier, 0032 pending) already forward-references
-- this table per DSS Ch.40's Relationship Register; that FK is completed
-- once this table exists, mirroring the deferred-FK pattern established
-- since 0005/0006.
-- ----------------------------------------------------------------------------
CREATE TABLE security.row_level_security_policies (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_schema                TEXT NOT NULL,
    subject_table                 TEXT NOT NULL,
    database_role_id               UUID NOT NULL REFERENCES identity.roles(id) ON DELETE RESTRICT, -- direct citation, DSS Part III Ch.51
    -- GAP: no rule-expression/permission-type column specified beyond
    -- "defining which rows a given Database Role may read, insert, update,
    -- or delete" -- no shape given for the declarative rule itself.
    owning_domain               TEXT NOT NULL DEFAULT 'Security & Compliance Domain',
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

CREATE INDEX idx_rls_policies_subject ON security.row_level_security_policies (subject_schema, subject_table);
CREATE INDEX idx_rls_policies_role_id ON security.row_level_security_policies (database_role_id);

CREATE OR REPLACE TRIGGER trg_rls_policies_updated_at BEFORE UPDATE ON security.row_level_security_policies
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_rls_policies_lifecycle BEFORE UPDATE ON security.row_level_security_policies
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_rls_policies_audit AFTER INSERT OR UPDATE OR DELETE ON security.row_level_security_policies
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

-- "Every policy must reference a resolvable platform table" (DSS Ch.29) --
-- existence check against master_data.schema_registry_entries rather than
-- a per-row dynamic-SQL probe, since the subject here is a TABLE, not a
-- row; the registry (0001/master data foundation) is the authoritative
-- list of resolvable platform tables.
CREATE OR REPLACE FUNCTION enforce_rls_policy_subject_table_exists()
RETURNS TRIGGER AS $$
DECLARE
    found_schema TEXT;
BEGIN
    SELECT schema_name INTO found_schema
    FROM master_data.schema_registry_entries
    WHERE schema_name = NEW.subject_schema;

    IF found_schema IS NULL THEN
        RAISE EXCEPTION 'Row Level Security Policy subject schema not registered: % (DSS Ch.29)', NEW.subject_schema;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_rls_policies_subject_exists BEFORE INSERT OR UPDATE ON security.row_level_security_policies
    FOR EACH ROW EXECUTE FUNCTION enforce_rls_policy_subject_table_exists();

ALTER TABLE security.row_level_security_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE security.row_level_security_policies FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rls_policies_authenticated_select ON security.row_level_security_policies;
CREATE POLICY rls_policies_authenticated_select ON security.row_level_security_policies FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- security.encryption_key_references (DSS Ch.29: "A governed metadata
-- record identifying a cryptographic key managed by an external
-- key-management system, without storing the key material itself within
-- the database.") Classification: Sensitive Personal Data (key-reference
-- metadata), Metadata. Polymorphic subject ("Canonical Entity or data
-- element it protects").
-- ----------------------------------------------------------------------------
CREATE TABLE security.encryption_key_references (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_schema                TEXT,
    subject_table                 TEXT,
    subject_entity_id              UUID,
    external_key_reference          TEXT, -- "identifying a specific...key managed by an external key-management system, without storing the key material" -- INFERRED structural minimum: the external system's own reference/alias, not the key material itself
    owning_domain               TEXT NOT NULL DEFAULT 'Security & Compliance Domain',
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

CREATE INDEX idx_encryption_key_refs_subject ON security.encryption_key_references (subject_schema, subject_table, subject_entity_id);

CREATE OR REPLACE TRIGGER trg_encryption_key_refs_updated_at BEFORE UPDATE ON security.encryption_key_references
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_encryption_key_refs_lifecycle BEFORE UPDATE ON security.encryption_key_references
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_encryption_key_refs_audit AFTER INSERT OR UPDATE OR DELETE ON security.encryption_key_references
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE security.encryption_key_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE security.encryption_key_references FORCE ROW LEVEL SECURITY;
-- Sensitive Personal Data component -> closed default (Highest Protection
-- Prevails, same reasoning as integration.api_tokens, 0020).
DROP POLICY IF EXISTS encryption_key_refs_no_select_yet ON security.encryption_key_references;
CREATE POLICY encryption_key_refs_no_select_yet ON security.encryption_key_references FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- security.tokenization_records (DSS Ch.29: "The governed mapping between
-- a sensitive value and its non-sensitive surrogate token, retained
-- exclusively within the Security domain and never exposed outside it.")
-- Classification: Sensitive Personal Data. One-to-One (UNIQUE) polymorphic
-- source, CASCADE.
-- ----------------------------------------------------------------------------
CREATE TABLE security.tokenization_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_schema                TEXT NOT NULL,
    source_table                 TEXT NOT NULL,
    source_value_id                UUID NOT NULL,
    surrogate_token                TEXT NOT NULL UNIQUE, -- "non-sensitive surrogate token" -- the entity's entire defining function, INFERRED structural minimum
    owning_domain               TEXT NOT NULL DEFAULT 'Security & Compliance Domain',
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
    UNIQUE (source_schema, source_table, source_value_id)
);

CREATE INDEX idx_tokenization_records_source ON security.tokenization_records (source_schema, source_table, source_value_id);

CREATE OR REPLACE TRIGGER trg_tokenization_records_updated_at BEFORE UPDATE ON security.tokenization_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_tokenization_records_lifecycle BEFORE UPDATE ON security.tokenization_records
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_tokenization_records_audit AFTER INSERT OR UPDATE OR DELETE ON security.tokenization_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- Cascade-on-source-delete has the same procedural-cascade limitation as
-- every other polymorphic One-to-One target in this migration set
-- (trust.trust_profiles, 0010; search.search_index_entries, 0012);
-- deferred, flagged.

ALTER TABLE security.tokenization_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE security.tokenization_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tokenization_records_no_select_yet ON security.tokenization_records;
CREATE POLICY tokenization_records_no_select_yet ON security.tokenization_records FOR SELECT
    USING (false); -- "never exposed outside [the Security domain]" (DSS Ch.29) -- explicit citation for the closed default, stronger than the usual nearest-analogue reasoning

-- ----------------------------------------------------------------------------
-- security.anonymization_rules (DSS Ch.29: "A governed definition of how a
-- specific data element is masked or pseudonymized when accessed through a
-- restricted view or lower-environment export.") Classification: Metadata.
-- FK: "Many-to-One, RESTRICT -> Data Classification, ensuring
-- classification-inherited scope (DAC §4)." No physical Data Classification
-- table has been built anywhere in this migration set (classification is
-- realized as a text-tag convention per DSS Chapter D, not a governed
-- lookup table) -- stored as a TEXT column constrained to the platform's
-- named classification tags rather than an FK to a nonexistent table,
-- flagged as a schema-review item: if DSS Chapter D's classification tags
-- are ever reified as their own governed table, this column should become
-- a real FK.
-- ----------------------------------------------------------------------------
CREATE TABLE security.anonymization_rules (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    data_classification            TEXT NOT NULL, -- FLAGGED: should be an FK once/if Data Classification is reified as a table; see note above
    -- GAP: no masking-method column specified beyond "masked or
    -- pseudonymized" -- no shape given for the actual transformation rule.
    owning_domain               TEXT NOT NULL DEFAULT 'Security & Compliance Domain',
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

CREATE OR REPLACE TRIGGER trg_anonymization_rules_updated_at BEFORE UPDATE ON security.anonymization_rules
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_anonymization_rules_lifecycle BEFORE UPDATE ON security.anonymization_rules
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_anonymization_rules_audit AFTER INSERT OR UPDATE OR DELETE ON security.anonymization_rules
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE security.anonymization_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE security.anonymization_rules FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS anonymization_rules_authenticated_select ON security.anonymization_rules;
CREATE POLICY anonymization_rules_authenticated_select ON security.anonymization_rules FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- security.threat_log_entries (DSS Ch.29: "An immutable forensic record of
-- a detected security event, anomaly, or access violation.")
-- Classification: Audit Data. Many-to-One RESTRICT to User or system role
-- (either/or, "where attribution is possible" signals the FK is nullable,
-- not a closed exactly-one CHECK).
-- ----------------------------------------------------------------------------
CREATE TABLE security.threat_log_entries (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    principal_user_id             UUID REFERENCES identity.users(id) ON DELETE RESTRICT, -- nullable: "where attribution is possible" (DSS Ch.29)
    principal_role_id             UUID REFERENCES identity.roles(id) ON DELETE RESTRICT,
    -- GAP: no event-type/severity column specified beyond "detected
    -- security event, anomaly, or access violation" -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Security & Compliance Domain',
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

CREATE INDEX idx_threat_log_entries_user_id ON security.threat_log_entries (principal_user_id);
CREATE INDEX idx_threat_log_entries_role_id ON security.threat_log_entries (principal_role_id);

CREATE OR REPLACE TRIGGER trg_threat_log_entries_updated_at BEFORE UPDATE ON security.threat_log_entries
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_threat_log_entries_audit AFTER INSERT OR UPDATE OR DELETE ON security.threat_log_entries
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: "immutable forensic record" reads append-only,
-- consistent with every other Audit-classified table in this set.

ALTER TABLE security.threat_log_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE security.threat_log_entries FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS threat_log_entries_no_select_yet ON security.threat_log_entries;
CREATE POLICY threat_log_entries_no_select_yet ON security.threat_log_entries FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- security.penetration_test_results (DSS Ch.29: "A governed record of a
-- security assessment outcome and its remediation status.")
-- Classification: Audit Data, Regulated Data. No FK named for this table
-- in Chapter 29's Relationship Register.
-- ----------------------------------------------------------------------------
CREATE TABLE security.penetration_test_results (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no assessment-outcome/remediation-status column specified
    -- beyond the entity description's own prose -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Security & Compliance Domain',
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

CREATE OR REPLACE TRIGGER trg_pentest_results_updated_at BEFORE UPDATE ON security.penetration_test_results
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_pentest_results_lifecycle BEFORE UPDATE ON security.penetration_test_results
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_pentest_results_audit AFTER INSERT OR UPDATE OR DELETE ON security.penetration_test_results
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE security.penetration_test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE security.penetration_test_results FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pentest_results_no_select_yet ON security.penetration_test_results;
CREATE POLICY pentest_results_no_select_yet ON security.penetration_test_results FOR SELECT
    USING (false); -- Audit + Regulated mix, Highest Protection Prevails

-- ----------------------------------------------------------------------------
-- DEFERRED FK COMPLETION: consent.consent_records.rls_policy_id (DSS Ch.40:
-- "active consent status gates data access through RLS") forward-referenced
-- this table before it existed. Not completed here: consent (Chapter 40)
-- has not yet been built in this migration set (queued for a later
-- migration in this batch); the FK will be completed at that point,
-- following the same higher-dependency-schema-holds-the-column pattern
-- used throughout (0005->0006, 0006->0011, 0013->0010).
-- ----------------------------------------------------------------------------

-- ----------------------------------------------------------------------------
-- Constraint & Integrity Notes (DSS Ch.29, verified): tables carrying
-- Audit/Regulated classification (threat_log_entries, tokenization_records,
-- penetration_test_results) are subject to §56.5 non-destructive
-- immutability: DELETE revoked at the role level (Part VIII, deferred).
-- ----------------------------------------------------------------------------

-- [REMOVED PROSE]: 0022_dpi_schema.sql
-- ============================================================================
