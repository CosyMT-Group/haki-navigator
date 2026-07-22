-- Migration: 0001_master_data_foundation.sql (CORRECTED)
-- Purpose: Create the schema_registry_entries bookkeeping table that every
--          subsequent migration depends on for self-registration.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS master_data;

CREATE TABLE IF NOT EXISTS master_data.schema_registry_entries (
    schema_name         TEXT PRIMARY KEY,
    owning_domain       TEXT NOT NULL,
    uers_source_chapter TEXT,
    dependency_rank     INTEGER
);

COMMENT ON TABLE master_data.schema_registry_entries IS
    'Bare bookkeeping table for migration self-registration. NOT the full
     Schema Registry Entry Canonical Entity (UERS Ch.41) -- that requires
-- [REMOVED PROSE]: universal columns + schema_manifest_id composition FK per 0031 header
-- [REMOVED PROSE]: flag. This minimal version exists solely to satisfy the INSERT INTO
-- [REMOVED PROSE]: statements in migrations 0005-0034.';

CREATE SCHEMA IF NOT EXISTS master_data;






-- ============================================================================
-- FIX MIGRATION 0001: master_data.schema_registry_entries
-- Inserted before 0005. Critical: every migration from 0005-0034 INSERTs
-- into this table, but it was never CREATEd. This is the MINIMAL fix.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS master_data;

CREATE TABLE IF NOT EXISTS master_data.schema_registry_entries (
    schema_name         TEXT PRIMARY KEY,
    owning_domain       TEXT NOT NULL,
    uers_source_chapter TEXT,
    dependency_rank     INTEGER
);

COMMENT ON TABLE master_data.schema_registry_entries IS
    'Bare bookkeeping table for migration self-registration. NOT the full '
    'Schema Registry Entry Canonical Entity (UERS Ch.41) -- that requires '
    'universal columns, lifecycle triggers, provenance_record_id FK, and a '
    'schema_manifest_id composition FK. This minimal version exists solely to '
    'satisfy INSERT INTO statements in migrations 0005-0034. Reconciliation '
    'flagged in 0031: either ALTER forward or DSS amendment declaring this '
    'a permanent Level 4 simplification.';

-- ============================================================================
-- FIX MIGRATION 0004a: Shared Functions Completion
-- Inserted after 0004. Provides bodies for functions named in triggers
-- but never implemented.
-- ============================================================================

-- 1. Payment state machine (0026) — six-state graph
CREATE OR REPLACE FUNCTION enforce_payment_state_transition()
RETURNS TRIGGER AS $$
DECLARE
    valid_transitions TEXT[][] := ARRAY[
        ARRAY['initiated','pending'], ARRAY['initiated','failed'],
        ARRAY['pending','confirmed'], ARRAY['pending','failed'],
        ARRAY['confirmed','settled'], ARRAY['confirmed','failed'],
        ARRAY['confirmed','refunded'], ARRAY['settled','refunded'],
        ARRAY['failed','refunded']
    ];
    found BOOLEAN := false; t TEXT[];
BEGIN
    IF TG_OP = 'INSERT' AND NEW.state <> 'initiated' THEN
        RAISE EXCEPTION 'Payment state INSERT must be initiated, got % (UERS Ch.34)', NEW.state;
    END IF;
    IF TG_OP = 'UPDATE' AND OLD.state IS DISTINCT FROM NEW.state THEN
        FOR t IN SELECT * FROM unnest(valid_transitions) LOOP
            IF t[1] = OLD.state AND t[2] = NEW.state THEN found := true; EXIT; END IF;
        END LOOP;
        IF NOT found THEN
            RAISE EXCEPTION 'Invalid payment state transition: % -> % (UERS Ch.34)', OLD.state, NEW.state;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_payment_states_transition
    BEFORE UPDATE ON fees.payment_states
    FOR EACH ROW EXECUTE FUNCTION enforce_payment_state_transition();

-- 2. Revenue allocation cross-row sum (0026)
CREATE OR REPLACE FUNCTION enforce_revenue_allocation_sums_to_transaction()
RETURNS TRIGGER AS $$
DECLARE
    txn_amount NUMERIC(18,4); allocated_sum NUMERIC(18,4); target_id UUID;
BEGIN
    target_id := COALESCE(NEW.fee_transaction_id, OLD.fee_transaction_id);
    SELECT amount INTO txn_amount FROM fees.fee_transactions WHERE id = target_id;
    IF txn_amount IS NULL THEN RETURN COALESCE(NEW, OLD); END IF;
    SELECT COALESCE(SUM(share_amount), 0) INTO allocated_sum
    FROM fees.revenue_allocation_records WHERE fee_transaction_id = target_id;
    IF ABS(allocated_sum - txn_amount) > 0.0001 THEN
        RAISE EXCEPTION 'Revenue allocation sum (%) != transaction amount (%) for % (UERS Ch.34)',
            allocated_sum, txn_amount, target_id;
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- NOTE: Requires share_amount column on revenue_allocation_records.
-- That column was a GAP in 0026. Add it before enabling this trigger:
-- ALTER TABLE fees.revenue_allocation_records ADD COLUMN share_amount NUMERIC(18,4);

-- 3. Temporal version non-overlap (0029)
CREATE OR REPLACE FUNCTION enforce_temporal_version_no_overlap()
RETURNS TRIGGER AS $$
DECLARE
    v_schema TEXT; v_table TEXT; v_entity UUID; overlap_count INTEGER;
BEGIN
    SELECT subject_schema, subject_table, subject_entity_id
    INTO v_schema, v_table, v_entity
    FROM temporal.temporal_versions WHERE id = NEW.id;
    SELECT COUNT(*) INTO overlap_count
    FROM temporal.effective_periods ep
    JOIN temporal.temporal_versions tv ON tv.id = ep.id
    WHERE tv.subject_schema = v_schema AND tv.subject_table = v_table
      AND tv.subject_entity_id = v_entity AND ep.id <> NEW.id
      AND tstzrange(ep.effective_start, ep.effective_end)
          && tstzrange(NEW.effective_start, NEW.effective_end);
    IF overlap_count > 0 THEN
        RAISE EXCEPTION 'Temporal Version periods overlap for %.%(%) (UERS Ch.39)',
            v_schema, v_table, v_entity;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_effective_periods_no_overlap
    BEFORE INSERT OR UPDATE ON temporal.effective_periods
    FOR EACH ROW EXECUTE FUNCTION enforce_temporal_version_no_overlap();

-- 4. Retroactive governance gate (0029)
CREATE OR REPLACE FUNCTION enforce_retroactive_governance()
RETURNS TRIGGER AS $$
DECLARE has_auth BOOLEAN;
BEGIN
    IF NEW.effective_start < now() THEN
        SELECT EXISTS (
            SELECT 1 FROM temporal.backdating_authorizations
            WHERE temporal_version_id = NEW.id
              AND lifecycle_status IN ('published','active')
        ) INTO has_auth;
        IF NOT has_auth THEN
            RAISE EXCEPTION 'Retroactive effective_start (%) requires Back-Dating Authorization (UERS Ch.39)',
                NEW.effective_start;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_effective_periods_retroactive
    BEFORE INSERT OR UPDATE ON temporal.effective_periods
    FOR EACH ROW EXECUTE FUNCTION enforce_retroactive_governance();

-- 5. AI-generated governance gate (0017) — cross-cutting on ckm.*
CREATE OR REPLACE FUNCTION enforce_ai_generated_governance_gate()
RETURNS TRIGGER AS $$
DECLARE has_approval BOOLEAN; src TEXT;
BEGIN
    src := current_setting('app.ai_generated_source', true);
    IF src = 'true' THEN
        SELECT EXISTS (
            SELECT 1 FROM knowledge_governance.approval_records
            WHERE subject_table_name = TG_TABLE_NAME
              AND subject_entity_id = NEW.id
              AND lifecycle_status IN ('published','active')
        ) INTO has_approval;
        IF NOT has_approval THEN
            RAISE EXCEPTION 'AI-generated write to %.% blocked without approval (UERS §56.7)',
                TG_TABLE_SCHEMA, TG_TABLE_NAME;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Applied dynamically to all existing ckm tables
DO $$
DECLARE tbl TEXT;
BEGIN
    FOR tbl IN SELECT tablename FROM pg_tables WHERE schemaname = 'ckm' LOOP
        EXECUTE format(
            'CREATE OR REPLACE TRIGGER trg_%I_ai_governance_gate BEFORE INSERT OR UPDATE ON ckm.%I FOR EACH ROW EXECUTE FUNCTION enforce_ai_generated_governance_gate()',
            tbl, tbl
        );
    END LOOP;
END $$;

-- 6. Notification content validation (0014) — application-layer helper
CREATE OR REPLACE FUNCTION validate_dispatched_notifications_content(p_content TEXT)
RETURNS BOOLEAN AS $$
DECLARE pat TEXT;
BEGIN
    FOR pat IN SELECT * FROM unnest(ARRAY[
        '\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b',
        '\bpassword\s*[:=]\s*\S+', '\bsecret\s*[:=]\s*\S+',
        '\btoken\s*[:=]\s*\S+', '\bapi[_-]?key\s*[:=]\s*\S+'
    ]) LOOP
        IF p_content ~* pat THEN
            RAISE EXCEPTION 'Notification content contains forbidden pattern % (UERS Ch.22)', pat;
        END IF;
    END LOOP;
    RETURN true;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
