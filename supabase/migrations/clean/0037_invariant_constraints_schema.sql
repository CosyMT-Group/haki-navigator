-- Migration: 0037_invariant_constraints_schema.sql
-- Source: UERS Chapter 44 (System Invariant Constraints & Relational
--         Guardrails Domain Entities), DAC Chapter 38
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS invariant_constraints;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('invariant_constraints', 'System Invariant Constraints & Relational Guardrails Domain', 'UERS Chapter 44', 32)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- invariant_constraints.invariant_constraint_definitions (UERS Ch.44:
-- "The canonical, versioned specification of a mathematical or business-
-- rule constraint enforced at the storage layer, including its condition,
-- owning table, and constitutional authority.") Classification: Metadata.
-- Many-to-One RESTRICT to Schema Registry Entry (Chapter 41).
-- ----------------------------------------------------------------------------
CREATE TABLE invariant_constraints.invariant_constraint_definitions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    schema_registry_schema_name   TEXT NOT NULL REFERENCES master_data.schema_registry_entries(schema_name) ON DELETE RESTRICT, -- references the existing bare registry table by natural key, same pattern as master_data.field_standard_schema_entries (0031)
    -- GAP: no constraint-condition/owning-table/constitutional-authority
    -- column specified beyond "including its condition, owning table, and
    -- constitutional authority" -- no shape given for any of the three
    -- named components (the condition is a rule specification, the owning
    -- table is already captured by the schema_registry_schema_name FK,
    -- the constitutional authority is a citation to DAC §38).
    owning_domain               TEXT NOT NULL DEFAULT 'System Invariant Constraints & Relational Guardrails Domain',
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

CREATE INDEX idx_invariant_constraint_defs_schema_name ON invariant_constraints.invariant_constraint_definitions (schema_registry_schema_name);

CREATE OR REPLACE TRIGGER trg_invariant_constraint_defs_updated_at BEFORE UPDATE ON invariant_constraints.invariant_constraint_definitions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_invariant_constraint_defs_lifecycle BEFORE UPDATE ON invariant_constraints.invariant_constraint_definitions
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_invariant_constraint_defs_audit AFTER INSERT OR UPDATE OR DELETE ON invariant_constraints.invariant_constraint_definitions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE invariant_constraints.invariant_constraint_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE invariant_constraints.invariant_constraint_definitions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS invariant_constraint_defs_authenticated_select ON invariant_constraints.invariant_constraint_definitions;
CREATE POLICY invariant_constraint_defs_authenticated_select ON invariant_constraints.invariant_constraint_definitions FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- invariant_constraints.constraint_violation_logs (UERS Ch.44: "An
-- immutable record of an attempted database operation that was rejected
-- by an enforced constraint, retained for forensic and quality-assurance
-- purposes.") Classification: Audit Data. Many-to-One RESTRICT to
-- Invariant Constraint Definition. Many-to-One RESTRICT to User or
-- system role -- "where attribution is possible" signals the FK is
-- nullable, not a closed exactly-one CHECK, same treatment as
-- security.threat_log_entries (0021).
-- ----------------------------------------------------------------------------
CREATE TABLE invariant_constraints.constraint_violation_logs (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invariant_constraint_definition_id UUID NOT NULL REFERENCES invariant_constraints.invariant_constraint_definitions(id) ON DELETE RESTRICT,
    principal_user_id            UUID REFERENCES identity.users(id) ON DELETE RESTRICT, -- nullable: "where attribution is possible"
    principal_role_id            UUID REFERENCES identity.roles(id) ON DELETE RESTRICT,
    -- GAP: no rejected-operation/rejection-timestamp column specified
    -- beyond "attempted database operation that was rejected" -- no shape
    -- given for the operation representation itself (audit.audit_events
    -- already captures the generic operation pattern; this table's
    -- distinguishing content is the constraint-specific attribution).
    owning_domain               TEXT NOT NULL DEFAULT 'System Invariant Constraints & Relational Guardrails Domain',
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

CREATE INDEX idx_constraint_violation_logs_constraint_id ON invariant_constraints.constraint_violation_logs (invariant_constraint_definition_id);
CREATE INDEX idx_constraint_violation_logs_user_id ON invariant_constraints.constraint_violation_logs (principal_user_id);
CREATE INDEX idx_constraint_violation_logs_role_id ON invariant_constraints.constraint_violation_logs (principal_role_id);

CREATE OR REPLACE TRIGGER trg_constraint_violation_logs_audit AFTER INSERT OR UPDATE OR DELETE ON invariant_constraints.constraint_violation_logs
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: immutable Audit Data, append-only.

ALTER TABLE invariant_constraints.constraint_violation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE invariant_constraints.constraint_violation_logs FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS constraint_violation_logs_no_select_yet ON invariant_constraints.constraint_violation_logs;
CREATE POLICY constraint_violation_logs_no_select_yet ON invariant_constraints.constraint_violation_logs FOR SELECT
    USING (false); -- Audit Data default, closed pending Part VIII role provisioning

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.44, verified in source): Core
-- structural invariants may never be bypassed or disabled during
-- operation (DAC §38 governance) -- realized by the lifecycle_status
-- forward-only discipline on invariant_constraint_definitions (a
-- constraint definition can be superseded or retired, but never silently
-- disabled). The platform's database-level constraints execute even where
-- application servers are compromised (DAC §38 database self-defense
-- principle) -- this is the PostgreSQL-native CHECK/EXCLUDE/FK
-- constraint layer itself, not an additional DDL object this migration
-- creates. Constraint Violation Logs supply forensic evidence to the
-- Security & Compliance Domain (Chapter 29) and to platform quality
-- assurance -- realized by the principal_user_id/principal_role_id FKs
-- linking to identity tables, plus the standard audit trigger. Tables
-- carrying Audit classification are subject to §56.5 non-destructive
-- immutability: DELETE revoked at the role level (Part VIII, deferred).
-- ----------------------------------------------------------------------------
-- [REMOVED PROSE]: 0038_non_repudiation_schema.sql
-- ============================================================================
