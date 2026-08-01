-- Migration: 0003_knowledge_governance_foundation.sql
-- Source: DSS Part I, Chapter H ¶57-59 (Provenance Implementation),
--         DSS Part VI ¶759 (mandatory universal column contract)
-- Purpose: Every entity table in every domain carries
--          `provenance_record_id UUID NOT NULL REFERENCES
--          knowledge_governance.provenance_records(id)` (DSS ¶759). This
--          table must therefore exist before any domain schema is created.
--
-- ORDERING NOTE (flagged, not silently resolved — DSS ¶10 discipline):
-- DSS ¶21 fixes cross-schema FK direction as Identity → Canonical Knowledge
-- → Knowledge Governance → ... (UERS §50.1), which would put Identity
-- before Knowledge Governance. But DSS ¶759 makes provenance_record_id
-- mandatory on EVERY table including Identity's, creating a dependency
-- knowledge_governance is created first, ahead of its position in the
-- §50.1 domain order. This is a migration-ordering necessity, not a
-- domain-priority claim, and should be recorded as a schema-review item
-- per DSS ¶10 ("flagged as a schema-review item rather than treated as
-- settled") if you want it formally reconciled in the DSS/UERS text.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS knowledge_governance;

-- GAP: UERS §61's full attribute register for Provenance Record was not
-- provided in the source documents reviewed. Columns below are limited to
-- what DSS ¶58 explicitly names: source_id, acquisition_method,
-- verification_status, steward_user_id, captured_at.
CREATE TABLE knowledge_governance.provenance_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id                   UUID,   -- FK to ckm.sources; added once ckm
                                         -- schema exists (not yet built)
    acquisition_method          TEXT NOT NULL,
    verification_status         TEXT NOT NULL,
    steward_user_id             UUID,   -- FK to identity.users; added in 0005
    captured_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    supersedes_provenance_record_id UUID REFERENCES knowledge_governance.provenance_records(id)
);

COMMENT ON TABLE knowledge_governance.provenance_records IS
    'Realizes UERS Chapter 10 / §61. INSERT-only at application layer; '
    'corrections are new rows via supersedes_provenance_record_id, never '
    'UPDATE (DSS ¶58, UERS §10.4 Provenance Immutability).';

ALTER TABLE knowledge_governance.provenance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_governance.provenance_records FORCE ROW LEVEL SECURITY;

-- Enforces DSS ¶59: blocks lifecycle_status transition to published/active
-- where provenance/verification prerequisites aren't met. Body is a stub —
-- the exact prerequisite check depends on Data Dictionary completion
-- (DSS ¶835) for the tables it will guard, which hasn't happened yet.
CREATE OR REPLACE FUNCTION knowledge_governance.enforce_provenance_before_publication()
RETURNS TRIGGER AS $$
BEGIN
    -- GAP: prerequisite logic not yet specified beyond DSS ¶59's prose
    -- description. Implement once Data Dictionary rows exist for the
    -- guarded table (DSS ¶835 completion discipline).
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
0004 shared functions · SQL
-- ============================================================================
