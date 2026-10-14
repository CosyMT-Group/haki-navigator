-- Migration: 0001a_master_data_schema_only.sql
-- Purpose: Create the schema_registry_entries bookkeeping table that every
--          subsequent migration depends on for self-registration.
--          This is split from 0001_master_data_foundation.sql to avoid
--          cross-schema trigger dependencies on fees/temporal schemas
--          that don't exist yet.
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
