-- Migration: 0031_master_data_schema.sql
-- Source: UERS Chapter 41 (Master Data Management & Schema Registry Domain
--         Entities), DAC Chapter 35
--
-- *** SCHEMA-REVIEW FLAG -- master_data.schema_registry_entries ALREADY
-- EXISTS AS A BARE BOOKKEEPING TABLE, NOT AS THE FULL "SCHEMA REGISTRY
-- ENTRY" CANONICAL ENTITY ***
--
-- Every migration since 0005 has issued `INSERT INTO master_data.
-- schema_registry_entries (schema_name, owning_domain, uers_source_chapter,
-- dependency_rank) VALUES (...)` against a table this migration set never
-- formally CREATEd -- it was assumed to exist from "0001 master data
-- foundation" (referenced in file headers but not among the documents
-- reviewed for this continuation). That bare table is NOT the same thing
-- as the "Schema Registry Entry" Canonical Entity UERS Ch.41 registers:
-- Ch.41 gives it full universal columns, a One-to-One Composition CASCADE
-- to its own Schema Manifest, and a Many-to-One FK to "Domain (Chapter 6
-- reference)" -- none of which the bookkeeping table carries. Retrofitting
-- the bookkeeping table into the full entity would require touching the
-- INSERT statements in every prior migration (0005 through 0030), which is
-- out of scope for a single migration and would violate the forward-only
-- migration policy (PIS Part XI) against a table that already has data.
--
-- This migration therefore does NOT alter master_data.schema_registry_
-- entries. It builds the three entities Chapter 41 registers that have no
-- prior physical realization (Schema Manifest, Field Standard Definition,
-- Schema Alignment Report), and flags the schema_registry_entries
-- reconciliation as an open schema-review item: a future migration should
-- either (a) ALTER the existing table to add the missing universal columns
-- and the schema_manifest_id composition FK, transitioning existing rows
-- forward, or (b) formally establish that the existing bare table is a
-- deliberate, permanent Level 4 simplification of the Level 2 entity and
-- amend the DSS to say so. Neither is decided here.
-- ============================================================================

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('master_data', 'Master Data Management & Schema Registry Domain', 'UERS Chapter 41', 26)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- master_data.schema_manifests (UERS Ch.41: "The versioned, authoritative
-- record of a database schema's structural signature (column checksums,
-- constraint definitions, index definitions) at a specific point in time,
-- used for cross-region alignment validation.") Classification: Metadata.
-- Polymorphic subject: targets a SCHEMA (not a row), same registry-
-- validated pattern as security.row_level_security_policies (0021) and
-- admin.vacuum_schedules (0023) -- subject_schema only, no subject_table,
-- since the manifest is schema-wide, not per-table.
-- ----------------------------------------------------------------------------
CREATE TABLE master_data.schema_manifests (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_schema                TEXT NOT NULL,
    structural_checksum            TEXT, -- "structural signature (column checksums, constraint definitions, index definitions)" -- INFERRED structural minimum: a single composite checksum value, since no per-component column breakdown is named in source
    owning_domain               TEXT NOT NULL DEFAULT 'Master Data Management & Schema Registry Domain',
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

CREATE OR REPLACE FUNCTION enforce_schema_manifest_subject_registered()
RETURNS TRIGGER AS $$
DECLARE
    found_schema TEXT;
BEGIN
    SELECT schema_name INTO found_schema
    FROM master_data.schema_registry_entries
    WHERE schema_name = NEW.subject_schema;
    IF found_schema IS NULL THEN
        RAISE EXCEPTION 'Schema Manifest subject schema not registered: % (UERS Ch.41)', NEW.subject_schema;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_schema_manifests_subject_exists BEFORE INSERT OR UPDATE ON master_data.schema_manifests
    FOR EACH ROW EXECUTE FUNCTION enforce_schema_manifest_subject_registered();

CREATE INDEX idx_schema_manifests_subject_schema ON master_data.schema_manifests (subject_schema);

CREATE OR REPLACE TRIGGER trg_schema_manifests_updated_at BEFORE UPDATE ON master_data.schema_manifests
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_schema_manifests_audit AFTER INSERT OR UPDATE OR DELETE ON master_data.schema_manifests
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: "versioned...record...at a specific point in
-- time" reads as an append-only version series (each manifest a frozen
-- snapshot), same reasoning as udre.decision_traces (0009) and peers.

ALTER TABLE master_data.schema_manifests ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_data.schema_manifests FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS schema_manifests_authenticated_select ON master_data.schema_manifests;
CREATE POLICY schema_manifests_authenticated_select ON master_data.schema_manifests FOR SELECT
    USING (auth.role() = 'authenticated'); -- Metadata component, no explicit RLS family; nearest documented analogue applied

-- ----------------------------------------------------------------------------
-- master_data.field_standard_definitions (UERS Ch.41: "A governed,
-- reusable canonical definition of a data field type (e.g., phone number,
-- national ID format, postal code) that multiple tables reference to
-- ensure structural consistency across the platform.") Classification:
-- Metadata. No FK of its own; the Many-to-Many to Schema Registry Entry
-- realized below.
-- ----------------------------------------------------------------------------
CREATE TABLE master_data.field_standard_definitions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no field-type-name/validation-pattern column specified beyond
    -- the illustrative examples ("phone number, national ID format,
    -- postal code") -- prose examples, not an enumerated attribute value
    -- set, same "e.g." treatment as integration.integration_endpoints
    -- (0020) and dpi.dpi_standard_references (0022).
    owning_domain               TEXT NOT NULL DEFAULT 'Master Data Management & Schema Registry Domain',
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

CREATE OR REPLACE TRIGGER trg_field_standard_definitions_updated_at BEFORE UPDATE ON master_data.field_standard_definitions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_field_standard_definitions_lifecycle BEFORE UPDATE ON master_data.field_standard_definitions
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_field_standard_definitions_audit AFTER INSERT OR UPDATE OR DELETE ON master_data.field_standard_definitions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE master_data.field_standard_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_data.field_standard_definitions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS field_standard_definitions_public_select ON master_data.field_standard_definitions;
CREATE POLICY field_standard_definitions_public_select ON master_data.field_standard_definitions FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- master_data.field_standard_schema_entries (junction realizing "Field
-- Standard Definition -(Many-to-Many)-> Schema Registry Entry" -- UERS
-- Ch.41 states no cascade policy for this bullet (unlike its other three,
-- which all say RESTRICT or CASCADE explicitly); RESTRICT applied as the
-- Chapter G constitutional default for any relationship the source leaves
-- unstated, per DSS Chapter G's own instruction ("Dependency -- realized
-- as ON DELETE RESTRICT by default...the constitutional default for any
-- cross-domain reference not otherwise specified"). References the
-- existing bare schema_registry_entries table by its natural key
-- (schema_name) rather than a surrogate id, since that table -- per this
-- migration's header flag -- was never built with a UUID primary key
-- matching the universal contract; schema_name is that table's only
-- practical unique handle.
-- ----------------------------------------------------------------------------
CREATE TABLE master_data.field_standard_schema_entries (
    field_standard_definition_id  UUID NOT NULL REFERENCES master_data.field_standard_definitions(id) ON DELETE RESTRICT,
    schema_registry_schema_name    TEXT NOT NULL REFERENCES master_data.schema_registry_entries(schema_name) ON DELETE RESTRICT,
    PRIMARY KEY (field_standard_definition_id, schema_registry_schema_name)
);
CREATE INDEX idx_field_standard_schema_entries_schema_name ON master_data.field_standard_schema_entries (schema_registry_schema_name);
ALTER TABLE master_data.field_standard_schema_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_data.field_standard_schema_entries FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS field_standard_schema_entries_authenticated_select ON master_data.field_standard_schema_entries;
CREATE POLICY field_standard_schema_entries_authenticated_select ON master_data.field_standard_schema_entries FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- master_data.schema_alignment_reports (UERS Ch.41: "An immutable, dated
-- record of the outcome of comparing a remote schema instance against the
-- central Schema Manifest, confirming or flagging structural divergence.")
-- Classification: Audit Data, Operational Data. Many-to-One RESTRICT to
-- Schema Manifest.
-- ----------------------------------------------------------------------------
CREATE TABLE master_data.schema_alignment_reports (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    schema_manifest_id            UUID NOT NULL REFERENCES master_data.schema_manifests(id) ON DELETE RESTRICT,
    -- GAP: no divergence-outcome column specified beyond "confirming or
    -- flagging structural divergence" -- no shape given (a BOOLEAN
    -- is_aligned flag plus a JSONB divergence detail is plausible, but no
    -- column names are given in the source).
    owning_domain               TEXT NOT NULL DEFAULT 'Master Data Management & Schema Registry Domain',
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

CREATE INDEX idx_schema_alignment_reports_manifest_id ON master_data.schema_alignment_reports (schema_manifest_id);

CREATE OR REPLACE TRIGGER trg_schema_alignment_reports_audit AFTER INSERT OR UPDATE OR DELETE ON master_data.schema_alignment_reports
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: "immutable, dated record," append-only,
-- same reasoning as peers throughout ("Schema Alignment Reports are
-- immutable and retained permanently in the Audit Layer" -- UERS Ch.41
-- Governance Note, direct citation).

ALTER TABLE master_data.schema_alignment_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_data.schema_alignment_reports FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS schema_alignment_reports_no_select_yet ON master_data.schema_alignment_reports;
CREATE POLICY schema_alignment_reports_no_select_yet ON master_data.schema_alignment_reports FOR SELECT
    USING (false); -- Audit component -> closed default, Highest Protection Prevails

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.41, verified in source): Schema
-- Consistency is Absolute -- remote installations must maintain matching
-- structural signatures to guarantee cross-region replication integrity
-- (DAC §35) -- realized by schema_manifests' structural_checksum column
-- plus schema_alignment_reports' comparison-outcome mechanism above; the
-- actual checksum-computation and comparison logic is an Edge
-- Function/scheduled-job concern (PIS Part XIV), not DDL, and is not built
-- here. Schema adjustments require formal Architecture Review Board
-- consensus before execution through Appendix H -- a governance-process
-- requirement, not a declarative constraint any table here can enforce.
-- Schema Alignment Reports are immutable and retained permanently in the
-- Audit Layer -- realized above (append-only, DELETE revoked at the role
-- level per §56.5, Part VIII, deferred as throughout this migration set).
-- ----------------------------------------------------------------------------
-- [REMOVED PROSE]: 0032 reference data schema
-- ============================================================================
