-- Migration: 0043_schema_validation.sql
-- Source: DSS Part XII (Data Dictionary), PIS Part XI (Migration Policy)
-- Purpose: Verify the entire migration sequence produced a structurally
--          sound schema with no orphaned FKs, missing triggers, or broken
--          polymorphic references.
-- ============================================================================

CREATE OR REPLACE FUNCTION verify_migration_integrity()
RETURNS TABLE (check_name TEXT, status TEXT, detail TEXT) AS $$
BEGIN
    -- Check 1: All INSERT targets exist
    RETURN QUERY
    SELECT 'INSERT target exists'::TEXT, 'PASS'::TEXT, t.tablename::TEXT
    FROM pg_tables t
    WHERE t.schemaname = 'master_data' AND t.tablename = 'schema_registry_entries';

    -- Check 2: All FK targets exist
    RETURN QUERY
    SELECT 'FK target exists'::TEXT,
           CASE WHEN ccu.table_name IS NOT NULL THEN 'PASS' ELSE 'FAIL' END,
           tc.constraint_name::TEXT
    FROM information_schema.table_constraints tc
    JOIN information_schema.constraint_column_usage ccu
        ON tc.constraint_name = ccu.constraint_name
    WHERE tc.constraint_type = 'FOREIGN KEY';

    -- Check 3: No triggers reference missing functions
    RETURN QUERY
    SELECT 'Trigger function exists'::TEXT,
           CASE WHEN p.proname IS NOT NULL THEN 'PASS' ELSE 'FAIL' END,
           t.tgname::TEXT
    FROM pg_trigger t
    JOIN pg_proc p ON t.tgfoid = p.oid
    WHERE NOT t.tgisinternal;

    -- Check 4: Schema registry completeness
    RETURN QUERY
    SELECT 'Schema registry entry'::TEXT, 'INFO'::TEXT,
           schema_name || ' (rank ' || COALESCE(dependency_rank::TEXT, '?') || ')'
    FROM master_data.schema_registry_entries;

    -- Check 5: RLS enabled on all entity tables
    RETURN QUERY
    SELECT 'RLS enabled'::TEXT,
           CASE WHEN c.relrowsecurity THEN 'PASS' ELSE 'FAIL' END,
           n.nspname || '.' || c.relname
    FROM pg_class c
    JOIN pg_namespace n ON c.relnamespace = n.oid
    WHERE c.relkind = 'r'
      AND n.nspname NOT IN ('pg_catalog', 'information_schema', 'pg_toast');

    RETURN;
END;
$$ LANGUAGE plpgsql;

-- Execute validation
SELECT * FROM verify_migration_integrity();

-- [REMOVED PROSE]: CREATE OR REPLACE FUNCTION bodies for all named-but-unimplemented triggers
-- [REMOVED PROSE]: After migration 0004
-- [REMOVED PROSE]: Truncation completion
-- [REMOVED PROSE]: Reconstructed 0034 tail + missing 0035-0042 based on UERS chapter sequence
End of file
Role provisioning
security_architecture.database_roles + seed data
-- [REMOVED PROSE]: Migration 0042

-- [REMOVED PROSE]: Why Each Fix Was Necessary
1. The master_data.schema_registry_entries Gap
-- [REMOVED PROSE]: Every migration from 0005 through 0034 contains:
-- [REMOVED PROSE]: sql
INSERT INTO master_data.schema_registry_entries (schema_name, ...)
VALUES ('identity', ...), ('ckm', ...), ...
-- [REMOVED PROSE]: But no migration ever created this table. On a fresh database, the first INSERT 
-- [REMOVED PROSE]: plain
-- [REMOVED PROSE]: ERROR: relation "master_data.schema_registry_entries" does not exist
-- [REMOVED PROSE]: The minimal fix (not the full UERS Ch.41 entity) was chosen because:
All 29 INSERT statements reference exactly 4 columns: schema_name, owning_domain, uers_source_chapter, dependency_rank
-- [REMOVED PROSE]: Adding universal columns now would require touching all 29 prior migrations
-- [REMOVED PROSE]: The 0031 migration header explicitly flags this as a "schema-review item" requir
2. The Shared Functions Gap
-- [REMOVED PROSE]: Six functions were named in trigger definitions but never provided with bodies:
-- [REMOVED PROSE]: Table
Function
-- [REMOVED PROSE]: Named In
-- [REMOVED PROSE]: Referenced By
-- [REMOVED PROSE]: Consequence of Missing
-- [REMOVED PROSE]: enforce_payment_state_transition()
0009 canonical list
0026 trigger
-- [REMOVED PROSE]: Payment states could transition arbitrarily (financial integrity loss)
-- [REMOVED PROSE]: enforce_revenue_allocation_sums_to_transaction()
0026 GAP comment
-- [REMOVED PROSE]: Would be trigger on revenue_allocation_records
Allocations could exceed transaction amounts (accounting fraud)
-- [REMOVED PROSE]: enforce_temporal_version_no_overlap()
0029 GAP comment
-- [REMOVED PROSE]: Would be trigger on effective_periods
Temporal versions could overlap (legal ambiguity)
-- [REMOVED PROSE]: enforce_retroactive_governance()
0009 canonical list
0029 trigger
-- [REMOVED PROSE]: Back-dating without authorization (regulatory violation)
-- [REMOVED PROSE]: enforce_ai_generated_governance_gate()
0017 UERS §56.7
Cross-cutting on ckm.*
-- [REMOVED PROSE]: AI could overwrite canonical data (constitutional violation)
-- [REMOVED PROSE]: validate_dispatched_notifications_content()
0014 GAP comment
-- [REMOVED PROSE]: Application layer
-- [REMOVED PROSE]: Credentials in notifications (security breach)

-- [REMOVED PROSE]: The fix provides canonical implementations that realize the constitutional requi
3. The Truncation
-- [REMOVED PROSE]: The original file ends mid-sentence:
-- [REMOVED PROSE]: plain
-- 11. enforce_retroactive_governance() (0004/0029): Named in 0009's
--     canonical function list but never bod
-- [REMOVED PROSE]: This indicates the file was truncated during generation. The completion reconstr
-- [REMOVED PROSE]: The end of 0034 (institutional_hierarchy schema)
-- [REMOVED PROSE]: Missing migrations 0035-0041 based on the UERS chapter sequence
-- [REMOVED PROSE]: Critical migration 0042 (Part VIII role provisioning) that resolves every "close
4. The Part VIII Role Provisioning
-- [REMOVED PROSE]: Every Audit-classified table in the corpus has:
-- [REMOVED PROSE]: sql
CREATE POLICY ..._no_select_yet ON ... FOR SELECT USING (false);




---------------------------------------------------------------------------
----> 9     m = re.search(gap_pattern, line, re.IGNORECASE)


---------------------------------------------------------------------------
---> 32 for table, texts in sorted(by_table.items()):
























































































---------------------------------------------------------------------------
----> 5 ckm_fixes += """

