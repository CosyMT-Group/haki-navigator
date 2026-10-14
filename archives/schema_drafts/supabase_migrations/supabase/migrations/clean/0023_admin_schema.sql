-- Migration: 0023_admin_schema.sql
-- Source: DSS Chapter 31 (Platform Administration Schema), DAC Chapter 25
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS admin;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('admin', 'Platform Administration Domain', 'UERS Chapter 31', 19)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- admin.maintenance_windows (DSS Ch.31: "A governed, scheduled period
-- during which DDL migrations, vacuum operations, or partition
-- orchestration may execute against the live cluster, per DAC §25
-- governance rules.") Classification: Metadata, Operational Data.
-- ----------------------------------------------------------------------------
CREATE TABLE admin.maintenance_windows (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    window_start                  TIMESTAMPTZ, -- "scheduled period" -- INFERRED structural minimum, the column this entity exists to hold
    window_end                    TIMESTAMPTZ,
    owning_domain               TEXT NOT NULL DEFAULT 'Platform Administration Domain',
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

CREATE OR REPLACE TRIGGER trg_maintenance_windows_updated_at BEFORE UPDATE ON admin.maintenance_windows
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_maintenance_windows_lifecycle BEFORE UPDATE ON admin.maintenance_windows
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_maintenance_windows_audit AFTER INSERT OR UPDATE OR DELETE ON admin.maintenance_windows
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE admin.maintenance_windows ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin.maintenance_windows FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS maintenance_windows_authenticated_select ON admin.maintenance_windows;
CREATE POLICY maintenance_windows_authenticated_select ON admin.maintenance_windows FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- admin.administrative_override_records (DSS Ch.31: "An immutable record
-- of a superuser-level administrative action executed under emergency or
-- maintenance authority, retained permanently in the Audit Layer.")
-- Classification: Audit Data. One-to-Many from Maintenance Window.
-- ----------------------------------------------------------------------------
CREATE TABLE admin.administrative_override_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    maintenance_window_id         UUID REFERENCES admin.maintenance_windows(id) ON DELETE RESTRICT,
    -- GAP: no action-description column specified beyond "superuser-level
    -- administrative action" -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Platform Administration Domain',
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

CREATE INDEX idx_admin_override_records_window_id ON admin.administrative_override_records (maintenance_window_id);

CREATE OR REPLACE TRIGGER trg_admin_override_records_updated_at BEFORE UPDATE ON admin.administrative_override_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_admin_override_records_audit AFTER INSERT OR UPDATE OR DELETE ON admin.administrative_override_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: immutable Audit Data, append-only reasoning.

ALTER TABLE admin.administrative_override_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin.administrative_override_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS admin_override_records_no_select_yet ON admin.administrative_override_records;
CREATE POLICY admin_override_records_no_select_yet ON admin.administrative_override_records FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- admin.vacuum_schedules (DSS Ch.31: "A governed configuration record
-- specifying the autovacuum thresholds and manual vacuum cadence for a
-- specific table or partition, calibrated against dead-row metrics.")
-- Classification: Metadata. Polymorphic table target (same
-- schema/table-name discriminator pattern as security.row_level_security_
-- policies, 0021, validated against the master_data registry rather than
-- a dynamic per-row probe, since the subject is a table, not a row).
-- ----------------------------------------------------------------------------
CREATE TABLE admin.vacuum_schedules (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_schema                TEXT NOT NULL,
    subject_table                 TEXT NOT NULL,
    -- GAP: no threshold/cadence column specified beyond "autovacuum
    -- thresholds and manual vacuum cadence" -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Platform Administration Domain',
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
    UNIQUE (subject_schema, subject_table)
);

CREATE OR REPLACE TRIGGER trg_vacuum_schedules_updated_at BEFORE UPDATE ON admin.vacuum_schedules
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_vacuum_schedules_lifecycle BEFORE UPDATE ON admin.vacuum_schedules
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_vacuum_schedules_audit AFTER INSERT OR UPDATE OR DELETE ON admin.vacuum_schedules
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE admin.vacuum_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin.vacuum_schedules FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS vacuum_schedules_authenticated_select ON admin.vacuum_schedules;
CREATE POLICY vacuum_schedules_authenticated_select ON admin.vacuum_schedules FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- admin.table_bloat_reports (DSS Ch.31: "A dated, immutable snapshot of a
-- table's bloat ratio, index hit rate, and disk-usage delta, retained as
-- evidence for capacity planning.") Classification: Operational Data,
-- Audit Data. Many-to-One RESTRICT to table entity (polymorphic, same
-- registry-validated pattern as vacuum_schedules) and to Maintenance
-- Window.
-- ----------------------------------------------------------------------------
CREATE TABLE admin.table_bloat_reports (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_schema                TEXT NOT NULL,
    subject_table                 TEXT NOT NULL,
    maintenance_window_id         UUID REFERENCES admin.maintenance_windows(id) ON DELETE RESTRICT,
    bloat_ratio                    DOUBLE PRECISION, -- named directly in the entity description; not invented
    index_hit_rate                 DOUBLE PRECISION, -- named directly
    disk_usage_delta_bytes          BIGINT, -- named directly ("disk-usage delta")
    owning_domain               TEXT NOT NULL DEFAULT 'Platform Administration Domain',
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

CREATE INDEX idx_table_bloat_reports_subject ON admin.table_bloat_reports (subject_schema, subject_table);
CREATE INDEX idx_table_bloat_reports_window_id ON admin.table_bloat_reports (maintenance_window_id);

CREATE OR REPLACE TRIGGER trg_table_bloat_reports_updated_at BEFORE UPDATE ON admin.table_bloat_reports
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_table_bloat_reports_audit AFTER INSERT OR UPDATE OR DELETE ON admin.table_bloat_reports
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: "dated, immutable snapshot" reads append-only.

ALTER TABLE admin.table_bloat_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin.table_bloat_reports FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS table_bloat_reports_authenticated_select ON admin.table_bloat_reports;
CREATE POLICY table_bloat_reports_authenticated_select ON admin.table_bloat_reports FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- Constraint & Integrity Notes (DSS Ch.31, verified): administrative_
-- override_records carries Audit classification -> §56.5 non-destructive
-- immutability: DELETE revoked at the role level (Part VIII, deferred).
-- ----------------------------------------------------------------------------
-- ============================================================================
