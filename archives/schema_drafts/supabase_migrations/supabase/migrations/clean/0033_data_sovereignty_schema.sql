-- Migration: 0033_data_sovereignty_schema.sql
-- Source: UERS Chapter 37 (Data Sovereignty & Regional Geofencing Domain
--         Entities), DAC Chapter 31
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS data_sovereignty;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('data_sovereignty', 'Data Sovereignty & Regional Geofencing Domain', 'UERS Chapter 37', 28)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- data_sovereignty.sovereignty_zones (UERS Ch.37: "The canonical
-- registration of a national or regional boundary within which specific
-- data classifications must physically reside, per the applicable legal
-- framework.") Classification: Official Data, Regulated Data. Created
-- first: everything else depends on it.
-- ----------------------------------------------------------------------------
CREATE TABLE data_sovereignty.sovereignty_zones (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no name/jurisdiction/legal-framework-reference column specified
    -- beyond the entity description's prose -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Data Sovereignty & Regional Geofencing Domain',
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

CREATE OR REPLACE TRIGGER trg_sovereignty_zones_updated_at BEFORE UPDATE ON data_sovereignty.sovereignty_zones
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_sovereignty_zones_lifecycle BEFORE UPDATE ON data_sovereignty.sovereignty_zones
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_sovereignty_zones_audit AFTER INSERT OR UPDATE OR DELETE ON data_sovereignty.sovereignty_zones
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE data_sovereignty.sovereignty_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_sovereignty.sovereignty_zones FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sovereignty_zones_public_select ON data_sovereignty.sovereignty_zones;
CREATE POLICY sovereignty_zones_public_select ON data_sovereignty.sovereignty_zones FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- data_sovereignty.data_residency_rules (UERS Ch.37: "A governed mapping
-- between a Data Classification and a Sovereignty Zone, specifying that
-- data of that classification must be physically stored only within that
-- zone.") Classification: Regulated Data, Metadata. Many-to-One RESTRICT
-- to Sovereignty Zone. Many-to-One RESTRICT to Data Classification
-- reference -- classification is realized as a text-tag convention per
-- DSS Chapter D (not a governed lookup table), so stored as TEXT rather
-- than an FK to a nonexistent table, same treatment as
-- security.anonymization_rules.data_classification (0021).
-- ----------------------------------------------------------------------------
CREATE TABLE data_sovereignty.data_residency_rules (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sovereignty_zone_id          UUID NOT NULL REFERENCES data_sovereignty.sovereignty_zones(id) ON DELETE RESTRICT,
    data_classification            TEXT NOT NULL, -- FLAGGED: should be an FK once/if Data Classification is reified as a table; see note above
    -- GAP: no storage-location-specification column given beyond "must be
    -- physically stored only within that zone" -- the zone itself defines
    -- the boundary, but no per-rule override column shape is specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Data Sovereignty & Regional Geofencing Domain',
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

CREATE INDEX idx_data_residency_rules_zone_id ON data_sovereignty.data_residency_rules (sovereignty_zone_id);

CREATE OR REPLACE TRIGGER trg_data_residency_rules_updated_at BEFORE UPDATE ON data_sovereignty.data_residency_rules
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_data_residency_rules_lifecycle BEFORE UPDATE ON data_sovereignty.data_residency_rules
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_data_residency_rules_audit AFTER INSERT OR UPDATE OR DELETE ON data_sovereignty.data_residency_rules
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE data_sovereignty.data_residency_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_sovereignty.data_residency_rules FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS data_residency_rules_authenticated_select ON data_sovereignty.data_residency_rules;
CREATE POLICY data_residency_rules_authenticated_select ON data_sovereignty.data_residency_rules FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- data_sovereignty.geofencing_boundary_records (UERS Ch.37: "A versioned
-- record of a physical server location's assignment to a Sovereignty
-- Zone, used to validate data-routing compliance.") Classification:
-- Operational Data, Regulated Data. Many-to-One RESTRICT to Sovereignty
-- Zone.
-- ----------------------------------------------------------------------------
CREATE TABLE data_sovereignty.geofencing_boundary_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sovereignty_zone_id          UUID NOT NULL REFERENCES data_sovereignty.sovereignty_zones(id) ON DELETE RESTRICT,
    -- GAP: no server-location/assignment-timestamp column specified beyond
    -- "physical server location's assignment" -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Data Sovereignty & Regional Geofencing Domain',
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

CREATE INDEX idx_geofencing_boundary_records_zone_id ON data_sovereignty.geofencing_boundary_records (sovereignty_zone_id);

CREATE OR REPLACE TRIGGER trg_geofencing_boundary_records_updated_at BEFORE UPDATE ON data_sovereignty.geofencing_boundary_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_geofencing_boundary_records_lifecycle BEFORE UPDATE ON data_sovereignty.geofencing_boundary_records
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_geofencing_boundary_records_audit AFTER INSERT OR UPDATE OR DELETE ON data_sovereignty.geofencing_boundary_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE data_sovereignty.geofencing_boundary_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_sovereignty.geofencing_boundary_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS geofencing_boundary_records_authenticated_select ON data_sovereignty.geofencing_boundary_records;
CREATE POLICY geofencing_boundary_records_authenticated_select ON data_sovereignty.geofencing_boundary_records FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- data_sovereignty.cross_border_query_logs (UERS Ch.37: "An immutable
-- record of every query path that traverses a Sovereignty Zone boundary,
-- retained as evidence of compliance with applicable international privacy
-- compacts.") Classification: Audit Data, Regulated Data. Many-to-One
-- RESTRICT to Sovereignty Zone for both origin and destination.
-- ----------------------------------------------------------------------------
CREATE TABLE data_sovereignty.cross_border_query_logs (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    origin_sovereignty_zone_id    UUID NOT NULL REFERENCES data_sovereignty.sovereignty_zones(id) ON DELETE RESTRICT,
    destination_sovereignty_zone_id UUID NOT NULL REFERENCES data_sovereignty.sovereignty_zones(id) ON DELETE RESTRICT,
    -- GAP: no query-path/traversal-timestamp column specified beyond
    -- "every query path that traverses a Sovereignty Zone boundary" -- no
    -- shape given for the path representation itself.
    owning_domain               TEXT NOT NULL DEFAULT 'Data Sovereignty & Regional Geofencing Domain',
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

CREATE INDEX idx_cross_border_query_logs_origin_zone ON data_sovereignty.cross_border_query_logs (origin_sovereignty_zone_id);
CREATE INDEX idx_cross_border_query_logs_dest_zone ON data_sovereignty.cross_border_query_logs (destination_sovereignty_zone_id);

CREATE OR REPLACE TRIGGER trg_cross_border_query_logs_audit AFTER INSERT OR UPDATE OR DELETE ON data_sovereignty.cross_border_query_logs
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: immutable Audit Data, append-only,
-- same reasoning as udre.decision_traces (0009) and peers throughout.

ALTER TABLE data_sovereignty.cross_border_query_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_sovereignty.cross_border_query_logs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS cross_border_query_logs_no_select_yet ON data_sovereignty.cross_border_query_logs;
CREATE POLICY cross_border_query_logs_no_select_yet ON data_sovereignty.cross_border_query_logs FOR SELECT
    USING (false); -- Audit + Regulated, closed default pending Part VIII role provisioning

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.37, verified in source): Only
-- anonymized metadata synchronizes globally; Regulated and Sensitive
-- Personal Data remain physically hosted within sovereign borders (DAC
-- §31 local data boundary principle) -- realized structurally by
-- data_residency_rules mapping classifications to zones, with the
-- enforcement being an application-layer/data-routing concern (PIS Part
-- XIV) rather than a declarative DDL constraint. Cross-Border Query Logs
-- are immutable Audit Data and adapt dynamically to evolving international
-- privacy compacts through amendment to Data Residency Rules -- realized
-- by the forward-only lifecycle discipline on data_residency_rules
-- (amendment = new version, not mutation of published rules). Tables
-- carrying Regulated/Audit classification are subject to §56.5
-- non-destructive immutability: DELETE revoked at the role level (Part
-- VIII, deferred as throughout this migration set).
-- ----------------------------------------------------------------------------
-- [REMOVED PROSE]: 0034_institutional_hierarchy_schema.sql
-- ============================================================================
