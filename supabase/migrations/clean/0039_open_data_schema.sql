-- Migration: 0039_open_data_schema.sql
-- Source: UERS Chapter 47 (Open-Data Ingress/Egress & Public API Views
--         Domain Entities), DAC Chapter 45
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS open_data;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('open_data', 'Open-Data Ingress/Egress & Public API Views Domain', 'UERS Chapter 47', 34)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- open_data.public_data_feeds (UERS Ch.47: "A governed, versioned
-- definition of an open-data export or API view, specifying its exposed
-- entity types, field projections, refresh cadence, and classification
-- constraints.") Classification: Metadata.
-- ----------------------------------------------------------------------------
CREATE TABLE open_data.public_data_feeds (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no feed-name/refresh-cadence/field-projection column specified
    -- beyond the entity description's prose -- no shape given for any of
    -- the four named components ("exposed entity types, field projections,
    -- refresh cadence, and classification constraints").
    owning_domain               TEXT NOT NULL DEFAULT 'Open-Data Ingress/Egress & Public API Views Domain',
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

CREATE OR REPLACE TRIGGER trg_public_data_feeds_updated_at BEFORE UPDATE ON open_data.public_data_feeds
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_public_data_feeds_lifecycle BEFORE UPDATE ON open_data.public_data_feeds
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_public_data_feeds_audit AFTER INSERT OR UPDATE OR DELETE ON open_data.public_data_feeds
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE open_data.public_data_feeds ENABLE ROW LEVEL SECURITY;
ALTER TABLE open_data.public_data_feeds FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS public_data_feeds_authenticated_select ON open_data.public_data_feeds;
CREATE POLICY public_data_feeds_authenticated_select ON open_data.public_data_feeds FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- open_data.data_export_records (UERS Ch.47: "An immutable record of a
-- specific bulk-export execution, including its Public Data Feed version,
-- execution timestamp, row count, and the privacy-validation outcome
-- confirming no Sensitive Personal Data was disclosed.") Classification:
-- Audit Data. Many-to-One RESTRICT to Public Data Feed (specific version).
-- ----------------------------------------------------------------------------
CREATE TABLE open_data.data_export_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    public_data_feed_id          UUID NOT NULL REFERENCES open_data.public_data_feeds(id) ON DELETE RESTRICT,
    executed_at                  TIMESTAMPTZ NOT NULL DEFAULT now(), -- "execution timestamp" -- named directly
    row_count                    BIGINT, -- "row count" -- named directly
    -- GAP: no privacy-validation-outcome column specified beyond
    -- "privacy-validation outcome confirming no Sensitive Personal Data
    -- was disclosed" -- no shape given (a BOOLEAN is_plausibly_clean flag
    -- is plausible but no column name is given in source).
    owning_domain               TEXT NOT NULL DEFAULT 'Open-Data Ingress/Egress & Public API Views Domain',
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

CREATE INDEX idx_data_export_records_feed_id ON open_data.data_export_records (public_data_feed_id);

CREATE OR REPLACE TRIGGER trg_data_export_records_audit AFTER INSERT OR UPDATE OR DELETE ON open_data.data_export_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: immutable Audit Data, append-only.

ALTER TABLE open_data.data_export_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE open_data.data_export_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS data_export_records_no_select_yet ON open_data.data_export_records;
CREATE POLICY data_export_records_no_select_yet ON open_data.data_export_records FOR SELECT
    USING (false); -- Audit Data default, closed pending Part VIII role provisioning

-- ----------------------------------------------------------------------------
-- open_data.ingress_source_registrations (UERS Ch.47: "The canonical
-- registration of an external open-data source from which the platform
-- ingests reference or supplementary knowledge, carrying its data quality
-- covenant and provenance classification.") Classification: Metadata,
-- Official Data. Many-to-One RESTRICT to Source (Chapter 14).
-- ----------------------------------------------------------------------------
CREATE TABLE open_data.ingress_source_registrations (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id                    UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    -- GAP: no data-quality-covenant/provenance-classification column
    -- specified beyond "carrying its data quality covenant and provenance
    -- classification" -- no shape given for either.
    owning_domain               TEXT NOT NULL DEFAULT 'Open-Data Ingress/Egress & Public API Views Domain',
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

CREATE INDEX idx_ingress_source_registrations_source_id ON open_data.ingress_source_registrations (source_id);

CREATE OR REPLACE TRIGGER trg_ingress_source_registrations_updated_at BEFORE UPDATE ON open_data.ingress_source_registrations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_ingress_source_registrations_lifecycle BEFORE UPDATE ON open_data.ingress_source_registrations
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_ingress_source_registrations_audit AFTER INSERT OR UPDATE OR DELETE ON open_data.ingress_source_registrations
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE open_data.ingress_source_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE open_data.ingress_source_registrations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ingress_source_registrations_public_select ON open_data.ingress_source_registrations;
CREATE POLICY ingress_source_registrations_public_select ON open_data.ingress_source_registrations FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- Junction: Public Data Feed <-> CKM Entity type (UERS Ch.47: "Public
-- Data Feed -(Many-to-Many)-> CKM Entity type: a feed may expose multiple
-- entity types; an entity type may appear in multiple feeds." No cascade
-- stated; RESTRICT applied as the Chapter G constitutional default.
-- Realized with polymorphic schema/table discriminator since "CKM Entity
-- type" spans all Chapter 14 tables.
-- ----------------------------------------------------------------------------
CREATE TABLE open_data.public_data_feed_ckm_entities (
    public_data_feed_id         UUID NOT NULL REFERENCES open_data.public_data_feeds(id) ON DELETE RESTRICT,
    ckm_schema_name             TEXT NOT NULL,
    ckm_table_name              TEXT NOT NULL,
    PRIMARY KEY (public_data_feed_id, ckm_schema_name, ckm_table_name)
);
ALTER TABLE open_data.public_data_feed_ckm_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE open_data.public_data_feed_ckm_entities FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS public_data_feed_ckm_entities_authenticated_select ON open_data.public_data_feed_ckm_entities;
CREATE POLICY public_data_feed_ckm_entities_authenticated_select ON open_data.public_data_feed_ckm_entities FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- Junction: Ingress Source Registration <-> CKM Entity type (UERS Ch.47:
-- "Ingress Source Registration -(Many-to-Many)-> CKM Entity type: an
-- ingress source may supply data for multiple entity types." No cascade
-- stated; RESTRICT applied as the Chapter G constitutional default.
-- ----------------------------------------------------------------------------
CREATE TABLE open_data.ingress_source_ckm_entities (
    ingress_source_registration_id UUID NOT NULL REFERENCES open_data.ingress_source_registrations(id) ON DELETE RESTRICT,
    ckm_schema_name             TEXT NOT NULL,
    ckm_table_name              TEXT NOT NULL,
    PRIMARY KEY (ingress_source_registration_id, ckm_schema_name, ckm_table_name)
);
ALTER TABLE open_data.ingress_source_ckm_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE open_data.ingress_source_ckm_entities FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ingress_source_ckm_entities_authenticated_select ON open_data.ingress_source_ckm_entities;
CREATE POLICY ingress_source_ckm_entities_authenticated_select ON open_data.ingress_source_ckm_entities FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.47, verified in source): Every
-- open-data export passes validation preventing accidental disclosure of
-- Sensitive Personal Data (DAC §45 governance) -- application-layer
-- concern (PIS Part X validation functions), not a declarative DDL
-- constraint; the data_export_records row captures the outcome of that
-- validation. Public Data Feeds expose through standardized open
-- endpoints to encourage civic innovation (DAC §45 public open access
-- default) -- realized by the public_data_feeds table carrying Metadata
-- classification with an authenticated-select default (not fully
-- ============================================================================
