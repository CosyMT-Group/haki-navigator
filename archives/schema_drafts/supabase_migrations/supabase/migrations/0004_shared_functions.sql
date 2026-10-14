-- Migration: 0004_shared_functions.sql
-- Source: DSS Part IX ¶802 (canonical function set), Part I Chapter E
--         ¶38-39 (lifecycle), Chapter G ¶54 (recursive relationships)
-- Purpose: Functions applied to every domain schema's tables via triggers
--          declared at table-creation time (Part II). Built once here per
--          DSS ¶41's stated goal of "keeping the merge/split mechanism
--          uniform across all 37 domains."
-- ============================================================================

-- set_updated_at() — DSS ¶761: Level 4 operational bookkeeping.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- enforce_lifecycle_sequence() — DSS ¶38-39. Forward-only progression
-- through the fixed lifecycle_status sequence, rejecting any transition to
-- an earlier stage except a documented, separately-authorized restoration
-- path (¶39). The "documented, separately-authorized" exception mechanism
-- itself is not specified in the source documents reviewed — flagged as a
-- gap rather than invented here; this function currently enforces strict
-- forward-only with no restoration bypass.
CREATE OR REPLACE FUNCTION enforce_lifecycle_sequence()
RETURNS TRIGGER AS $$
DECLARE
    stage_order TEXT[] := ARRAY[
        'proposed','under_review','verified','validated',
        'approved','published','active','superseded','retired','archived'
    ];
    old_rank INTEGER;
    new_rank INTEGER;
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.lifecycle_status IS DISTINCT FROM NEW.lifecycle_status THEN
        old_rank := array_position(stage_order, OLD.lifecycle_status);
        new_rank := array_position(stage_order, NEW.lifecycle_status);

        IF old_rank IS NULL OR new_rank IS NULL THEN
            RAISE EXCEPTION 'Invalid lifecycle_status value: % -> %', OLD.lifecycle_status, NEW.lifecycle_status;
        END IF;

        IF new_rank < old_rank THEN
            RAISE EXCEPTION
                'Lifecycle regression rejected: % -> % (forward-only per DSS ¶39, UERS §6)',
                OLD.lifecycle_status, NEW.lifecycle_status;
        END IF;

        NEW.lifecycle_transitioned_at := now();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- enforce_acyclic_hierarchy() — DSS ¶54, ¶771. Generic recursive
-- self-reference guard for any table with a parent_id column. Table name
-- and PK/FK column names are read dynamically via TG_TABLE_SCHEMA/
-- TG_TABLE_NAME so one function serves every recursive-hierarchy table.
CREATE OR REPLACE FUNCTION enforce_acyclic_hierarchy()
RETURNS TRIGGER AS $$
DECLARE
    cursor_id UUID := NEW.parent_id;
    depth INTEGER := 0;
    max_depth CONSTANT INTEGER := 1000; -- guard against pathological loops
    sql TEXT;
    found_id UUID;
BEGIN
    IF NEW.parent_id IS NULL THEN
        RETURN NEW;
    END IF;
    IF NEW.parent_id = NEW.id THEN
        RAISE EXCEPTION 'Self-referencing parent_id rejected (DSS ¶54)';
    END IF;

    sql := format('SELECT parent_id FROM %I.%I WHERE id = $1', TG_TABLE_SCHEMA, TG_TABLE_NAME);

    LOOP
        EXIT WHEN cursor_id IS NULL OR depth > max_depth;
        IF cursor_id = NEW.id THEN
            RAISE EXCEPTION 'Cyclic hierarchy rejected: % would create a cycle (DSS ¶54)', NEW.id;
        END IF;
        EXECUTE sql INTO found_id USING cursor_id;
        cursor_id := found_id;
        depth := depth + 1;
    END LOOP;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- log_audit_event() — DSS ¶793. Generic AFTER trigger writing to
-- audit.audit_events (+ audit.mutation_records for UPDATE). actor_user_id
-- is sourced from auth.uid() per the Supabase profile (DSS ¶841-843);
-- NULL outside an authenticated request context (e.g. migrations, seeds).
CREATE OR REPLACE FUNCTION log_audit_event()
RETURNS TRIGGER AS $$
DECLARE
    event_id UUID;
    subject UUID;
BEGIN
    subject := COALESCE(NEW.id, OLD.id);

    INSERT INTO audit.audit_events (subject_schema, subject_table, subject_id, operation, actor_user_id)
    VALUES (TG_TABLE_SCHEMA, TG_TABLE_NAME, subject, TG_OP, auth.uid())
    RETURNING id INTO event_id;

    IF TG_OP = 'UPDATE' THEN
        INSERT INTO audit.mutation_records (id, before_state, after_state)
        VALUES (event_id, to_jsonb(OLD), to_jsonb(NEW));
    END IF;

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
0005 identity schema · SQL
-- ============================================================================
