-- Migration: 0040_legacy_coexistence_schema.sql
-- Source: UERS Chapter 48 (Legacy Data Ingestion & Coexistence Adapter
--         Domain Entities), DAC Chapter 48
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS legacy_coexistence;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('legacy_coexistence', 'Legacy Data Ingestion & Coexistence Adapter Domain', 'UERS Chapter 48', 35)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- legacy_coexistence.legacy_source_registrations (UERS Ch.48: "The
-- canonical registration of a legacy institutional database or system
-- from which data is being migrated or synchronized, carrying its
-- structural mapping covenant and data quality assessment.")
-- Classification: Metadata, Official Data. Created first: everything else
-- depends on it.
-- ----------------------------------------------------------------------------
CREATE TABLE legacy_coexistence.legacy_source_registrations (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no source-name/connection-string/data-quality-assessment column
    -- specified beyond the entity description's prose -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Legacy Data Ingestion & Coexistence Adapter Domain',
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

CREATE OR REPLACE TRIGGER trg_legacy_source_registrations_updated_at BEFORE UPDATE ON legacy_coexistence.legacy_source_registrations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_legacy_source_registrations_lifecycle BEFORE UPDATE ON legacy_coexistence.legacy_source_registrations
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_legacy_source_registrations_audit AFTER INSERT OR UPDATE OR DELETE ON legacy_coexistence.legacy_source_registrations
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE legacy_coexistence.legacy_source_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE legacy_coexistence.legacy_source_registrations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS legacy_source_registrations_public_select ON legacy_coexistence.legacy_source_registrations;
CREATE POLICY legacy_source_registrations_public_select ON legacy_coexistence.legacy_source_registrations FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- legacy_coexistence.legacy_field_mappings (UERS Ch.48: "A governed
-- specification of how a legacy source field maps to a canonical platform
-- entity attribute, including the transformation logic required (e.g.,
-- format normalization, null handling).") Classification: Metadata.
-- Composition CASCADE from Legacy Source Registration.
-- ----------------------------------------------------------------------------
CREATE TABLE legacy_coexistence.legacy_field_mappings (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    legacy_source_registration_id UUID NOT NULL REFERENCES legacy_coexistence.legacy_source_registrations(id) ON DELETE CASCADE,
    -- GAP: no source-field-name/target-attribute/transformation-logic
    -- column specified beyond the entity description's prose -- no shape
    -- given for any of the three named components.
    owning_domain               TEXT NOT NULL DEFAULT 'Legacy Data Ingestion & Coexistence Adapter Domain',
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

CREATE INDEX idx_legacy_field_mappings_source_id ON legacy_coexistence.legacy_field_mappings (legacy_source_registration_id);

CREATE OR REPLACE TRIGGER trg_legacy_field_mappings_updated_at BEFORE UPDATE ON legacy_coexistence.legacy_field_mappings
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_legacy_field_mappings_lifecycle BEFORE UPDATE ON legacy_coexistence.legacy_field_mappings
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_legacy_field_mappings_audit AFTER INSERT OR UPDATE OR DELETE ON legacy_coexistence.legacy_field_mappings
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE legacy_coexistence.legacy_field_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE legacy_coexistence.legacy_field_mappings FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS legacy_field_mappings_authenticated_select ON legacy_coexistence.legacy_field_mappings;
CREATE POLICY legacy_field_mappings_authenticated_select ON legacy_coexistence.legacy_field_mappings FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- legacy_coexistence.coexistence_staging_records (UERS Ch.48: "A
-- temporary record holding a legacy entity in its transformed-but-
-- unvalidated state within the adapter's intermediary staging schema,
-- prior to Knowledge Governance review (Chapter 16) and promotion to
-- canonical status.") Classification: Operational Data. Many-to-One
-- RESTRICT to Legacy Source Registration and to Legacy Field Mapping.
-- Many-to-One RESTRICT to Knowledge Governance Verification Record
-- (Chapter 16) -- "promoted staging records enter Knowledge Governance
-- as Verification Record candidates."
-- ----------------------------------------------------------------------------
CREATE TABLE legacy_coexistence.coexistence_staging_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    legacy_source_registration_id UUID NOT NULL REFERENCES legacy_coexistence.legacy_source_registrations(id) ON DELETE RESTRICT,
    legacy_field_mapping_id      UUID NOT NULL REFERENCES legacy_coexistence.legacy_field_mappings(id) ON DELETE RESTRICT,
    verification_record_id       UUID REFERENCES knowledge_governance.verification_records(id) ON DELETE RESTRICT, -- nullable: not yet promoted
    -- GAP: no transformed-legacy-data/staging-state column specified
    -- beyond "transformed-but-unvalidated state" -- no shape given for
    -- the staging payload itself.
    owning_domain               TEXT NOT NULL DEFAULT 'Legacy Data Ingestion & Coexistence Adapter Domain',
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

CREATE INDEX idx_coexistence_staging_records_source_id ON legacy_coexistence.coexistence_staging_records (legacy_source_registration_id);
CREATE INDEX idx_coexistence_staging_records_mapping_id ON legacy_coexistence.coexistence_staging_records (legacy_field_mapping_id);
CREATE INDEX idx_coexistence_staging_records_verification_id ON legacy_coexistence.coexistence_staging_records (verification_record_id);

CREATE OR REPLACE TRIGGER trg_coexistence_staging_records_updated_at BEFORE UPDATE ON legacy_coexistence.coexistence_staging_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_coexistence_staging_records_lifecycle BEFORE UPDATE ON legacy_coexistence.coexistence_staging_records
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_coexistence_staging_records_audit AFTER INSERT OR UPDATE OR DELETE ON legacy_coexistence.coexistence_staging_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE legacy_coexistence.coexistence_staging_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE legacy_coexistence.coexistence_staging_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS coexistence_staging_records_authenticated_select ON legacy_coexistence.coexistence_staging_records;
CREATE POLICY coexistence_staging_records_authenticated_select ON legacy_coexistence.coexistence_staging_records FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- legacy_coexistence.migration_batch_records (UERS Ch.48: "An immutable
-- record of a specific legacy-data ingestion execution, including its
-- Legacy Source Registration, row-count processed, validation outcome,
-- and the canonical entities created or updated.") Classification: Audit
-- Data, Operational Data. Many-to-One RESTRICT to Legacy Source
-- Registration. One-to-Many RESTRICT to Coexistence Staging Record.
-- ----------------------------------------------------------------------------
CREATE TABLE legacy_coexistence.migration_batch_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    legacy_source_registration_id UUID NOT NULL REFERENCES legacy_coexistence.legacy_source_registrations(id) ON DELETE RESTRICT,
    row_count                    BIGINT, -- "row-count processed" -- named directly
    -- GAP: no validation-outcome/canonical-entities-created column
    -- specified beyond "validation outcome, and the canonical entities
    -- created or updated" -- no shape given for either.
    owning_domain               TEXT NOT NULL DEFAULT 'Legacy Data Ingestion & Coexistence Adapter Domain',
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

CREATE INDEX idx_migration_batch_records_source_id ON legacy_coexistence.migration_batch_records (legacy_source_registration_id);

CREATE OR REPLACE TRIGGER trg_migration_batch_records_audit AFTER INSERT OR UPDATE OR DELETE ON legacy_coexistence.migration_batch_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: immutable Audit Data, append-only.

ALTER TABLE legacy_coexistence.migration_batch_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE legacy_coexistence.migration_batch_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS migration_batch_records_no_select_yet ON legacy_coexistence.migration_batch_records;
CREATE POLICY migration_batch_records_no_select_yet ON legacy_coexistence.migration_batch_records FOR SELECT
    USING (false); -- Audit Data default, closed pending Part VIII role provisioning

-- ----------------------------------------------------------------------------
-- Junction: Migration Batch Record <-> Coexistence Staging Record
-- (UERS Ch.48: "Migration Batch Record -(One-to-Many, RESTRICT)->
-- Coexistence Staging Record: a batch references all staging records it
-- produced." RESTRICT default, not CASCADE -- the staging records may
-- outlive the batch in the knowledge governance pipeline.
-- ----------------------------------------------------------------------------
CREATE TABLE legacy_coexistence.migration_batch_staging_records (
    migration_batch_record_id   UUID NOT NULL REFERENCES legacy_coexistence.migration_batch_records(id) ON DELETE RESTRICT,
    coexistence_staging_record_id UUID NOT NULL REFERENCES legacy_coexistence.coexistence_staging_records(id) ON DELETE RESTRICT,
    PRIMARY KEY (migration_batch_record_id, coexistence_staging_record_id)
);
ALTER TABLE legacy_coexistence.migration_batch_staging_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE legacy_coexistence.migration_batch_staging_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS migration_batch_staging_records_authenticated_select ON legacy_coexistence.migration_batch_staging_records;
CREATE POLICY migration_batch_staging_records_authenticated_select ON legacy_coexistence.migration_batch_staging_records FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.48, verified in source): Legacy
-- government data structures map through distinct staging schemas,
-- keeping the modern relational model insulated from legacy schema
-- idiosyncrasies (DAC §48 adapter isolation) -- realized by the separate
-- legacy_coexistence schema and the coexistence_staging_records table
-- that holds transformed-but-unvalidated data, never writing directly to
-- ckm.* tables. Every migration batch undergoes cleansing validation
-- before canonical promotion -- application-layer concern (PIS Part X
-- validation), not DDL; the migration_batch_records row captures the
-- outcome. Coexistence Staging Records are temporary and retired once
-- their corresponding canonical entity is successfully created, but their
-- Migration Batch Record remains permanently as an audit trail -- realized
-- by the lifecycle_status forward-only discipline on
-- coexistence_staging_records (can be retired) and the immutable
-- migration_batch_records (append-only, no lifecycle trigger). Tables
-- carrying Audit classification are subject to §56.5 non-destructive
-- immutability: DELETE revoked at the role level (Part VIII, deferred).
-- ----------------------------------------------------------------------------
-- [REMOVED PROSE]: 0041_constitutional_amendment_schema.sql
-- ============================================================================
