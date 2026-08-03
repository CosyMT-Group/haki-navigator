-- Migration: 0002_audit_foundation.sql
-- Source: DSS Part IX ¶793 (Audit Implementation), DSS Part I Chapter F
--         ¶44 (shared-primary-key specialization pattern), UERS Chapter 36
--         (Audit Trail & Forensic Lineage)
-- Purpose: Created before any domain schema because every entity table's
--          AFTER INSERT/UPDATE/DELETE trigger (log_audit_event(), DSS ¶793)
--          writes here. Ordering dependency, not a domain-priority claim.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS audit;

-- Audit Event — UERS Chapter 36 root entity for forensic lineage.
-- GAP: UERS Chapter 36's full attribute register was not provided in the
-- source documents reviewed for this migration. Columns below are limited
-- to what DSS ¶793 explicitly requires the trigger to capture (subject
-- table/row, operation, actor, timestamp). Additional attributes await
-- Data Dictionary completion (DSS ¶835) before this table is production-final.
CREATE TABLE audit.audit_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_schema  TEXT NOT NULL,
    subject_table   TEXT NOT NULL,
    subject_id      UUID NOT NULL,
    operation       TEXT NOT NULL CHECK (operation IN ('INSERT','UPDATE','DELETE')),
    actor_user_id   UUID,              -- FK to identity.users added in 0005
                                        -- after identity schema exists
    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Partitioning per DSS Part VII ¶773 (monthly, range on recorded_at) is a
-- Level 4 tuning decision deferred here per the same paragraph's own
-- statement that boundary tuning is "made against production query load."
CREATE INDEX idx_audit_events_subject ON audit.audit_events (subject_schema, subject_table, subject_id);
CREATE INDEX idx_audit_events_recorded_at ON audit.audit_events (recorded_at);

-- Mutation Record — shared-primary-key specialization of Audit Event,
-- realizing the Chapter F pattern verbatim (DSS ¶44).
CREATE TABLE audit.mutation_records (
    id            UUID PRIMARY KEY REFERENCES audit.audit_events(id) ON DELETE CASCADE,
    before_state  JSONB,
    after_state   JSONB
);

COMMENT ON TABLE audit.mutation_records IS
    'Shared-primary-key specialization of audit.audit_events per DSS Part I '
    'Chapter F ¶44-45 pattern (Mutation Record → Audit Event).';

-- Realizes DSS ¶786: append-only. INSERT permitted to writing role,
-- UPDATE/DELETE revoked entirely. Role grants are defined in the Security
-- Architecture migration (not yet built — see response for scope note).
ALTER TABLE audit.audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit.audit_events FORCE ROW LEVEL SECURITY;
ALTER TABLE audit.mutation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit.mutation_records FORCE ROW LEVEL SECURITY;
0002 audit foundation · SQL
-- ============================================================================

-- Migration: 0002_audit_foundation.sql
-- Source: DSS Part IX ¶793 (Audit Implementation), DSS Part I Chapter F
--         ¶44 (shared-primary-key specialization pattern), UERS Chapter 36
--         (Audit Trail & Forensic Lineage)
-- Purpose: Created before any domain schema because every entity table's
--          AFTER INSERT/UPDATE/DELETE trigger (log_audit_event(), DSS ¶793)
--          writes here. Ordering dependency, not a domain-priority claim.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS audit;

-- Audit Event — UERS Chapter 36 root entity for forensic lineage.
-- GAP: UERS Chapter 36's full attribute register was not provided in the
-- source documents reviewed for this migration. Columns below are limited
-- to what DSS ¶793 explicitly requires the trigger to capture (subject
-- table/row, operation, actor, timestamp). Additional attributes await
-- Data Dictionary completion (DSS ¶835) before this table is production-final.
CREATE TABLE audit.audit_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_schema  TEXT NOT NULL,
    subject_table   TEXT NOT NULL,
    subject_id      UUID NOT NULL,
    operation       TEXT NOT NULL CHECK (operation IN ('INSERT','UPDATE','DELETE')),
    actor_user_id   UUID,              -- FK to identity.users added in 0005
                                        -- after identity schema exists
    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Partitioning per DSS Part VII ¶773 (monthly, range on recorded_at) is a
-- Level 4 tuning decision deferred here per the same paragraph's own
-- statement that boundary tuning is "made against production query load."
CREATE INDEX idx_audit_events_subject ON audit.audit_events (subject_schema, subject_table, subject_id);
CREATE INDEX idx_audit_events_recorded_at ON audit.audit_events (recorded_at);

-- Mutation Record — shared-primary-key specialization of Audit Event,
-- realizing the Chapter F pattern verbatim (DSS ¶44).
CREATE TABLE audit.mutation_records (
    id            UUID PRIMARY KEY REFERENCES audit.audit_events(id) ON DELETE CASCADE,
    before_state  JSONB,
    after_state   JSONB
);

COMMENT ON TABLE audit.mutation_records IS
    'Shared-primary-key specialization of audit.audit_events per DSS Part I '
    'Chapter F ¶44-45 pattern (Mutation Record → Audit Event).';

-- Realizes DSS ¶786: append-only. INSERT permitted to writing role,
-- UPDATE/DELETE revoked entirely. Role grants are defined in the Security
-- Architecture migration (not yet built — see response for scope note).
ALTER TABLE audit.audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit.audit_events FORCE ROW LEVEL SECURITY;
ALTER TABLE audit.mutation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit.mutation_records FORCE ROW LEVEL SECURITY;
0003 knowledge governance foundation · SQL
-- ============================================================================
