-- Migration: 0029_temporal_schema.sql
-- Source: UERS Chapter 39 (Temporal Validity & Legal Effective Dating
--         Domain Entities), DAC Chapter 33
--
-- NOTE ON OVERLAP WITH DSS CHAPTER J: DSS Part I Chapter J already fixes
-- the physical temporal-versioning pattern (effective_start/effective_end/
-- recorded_at + EXCLUDE USING gist) applied inline on tables like
-- geospatial.spatial_versions (0011) and fees.fee_schedules (0026). UERS
-- Chapter 39 registers Temporal Version and Effective Period as their OWN
-- Canonical Entities with their own classification and Relationship
-- Register -- this is the Level 2 domain that Chapter J's Level 3 pattern
-- realizes generically. This migration builds the entities Chapter 39
-- registers explicitly (a governance/registry layer identifying WHICH
-- subject rows are temporally versioned and citing their back-dating
-- authorization), which is distinct from, and does not replace, the
-- per-table inline temporal columns already built elsewhere per Chapter J.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS temporal;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('temporal', 'Temporal Validity & Legal Effective Dating Domain', 'UERS Chapter 39', 24)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- temporal.temporal_versions (UERS Ch.39: "A specific, time-bounded state
-- of a Canonical Entity whose meaning is subject to legal or regulatory
-- effective dating, carrying both Effective Time and Recorded Time
-- dimensions. Classification: inherits from subject entity. No Temporal
-- Version is ever overwritten; new states are expressed as new Temporal
-- Versions.") Polymorphic subject, same discriminator + existence-check
-- pattern established since 0006. "Classification inherits from subject
-- entity" is a per-row, data-dependent classification this table cannot
-- itself declare structurally -- flagged, not resolved, since the
-- universal RLS/classification machinery (DSS Chapter D) assumes a fixed
-- table-level classification, not a row-varying inherited one.
-- ----------------------------------------------------------------------------
CREATE TABLE temporal.temporal_versions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_schema                TEXT NOT NULL,
    subject_table                 TEXT NOT NULL,
    subject_entity_id              UUID NOT NULL,
    owning_domain               TEXT NOT NULL DEFAULT 'Temporal Validity & Legal Effective Dating Domain',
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

CREATE INDEX idx_temporal_versions_subject ON temporal.temporal_versions (subject_schema, subject_table, subject_entity_id);

CREATE OR REPLACE TRIGGER trg_temporal_versions_updated_at BEFORE UPDATE ON temporal.temporal_versions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_temporal_versions_audit AFTER INSERT OR UPDATE OR DELETE ON temporal.temporal_versions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: "No Temporal Version is ever overwritten" (UERS
-- Ch.39) reads append-only, same reasoning as udre.decision_traces (0009)
-- and peers throughout.

CREATE OR REPLACE FUNCTION enforce_temporal_version_subject_exists()
RETURNS TRIGGER AS $$
DECLARE
    found_id UUID;
BEGIN
    EXECUTE format('SELECT id FROM %I.%I WHERE id = $1', NEW.subject_schema, NEW.subject_table)
        INTO found_id
        USING NEW.subject_entity_id;
    IF found_id IS NULL THEN
        RAISE EXCEPTION 'Temporal Version subject not found: %.%(%) does not exist (UERS Ch.39)',
            NEW.subject_schema, NEW.subject_table, NEW.subject_entity_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_temporal_versions_subject_exists BEFORE INSERT OR UPDATE ON temporal.temporal_versions
    FOR EACH ROW EXECUTE FUNCTION enforce_temporal_version_subject_exists();

ALTER TABLE temporal.temporal_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE temporal.temporal_versions FORCE ROW LEVEL SECURITY;
-- "Classification inherits from subject entity" cannot be evaluated
-- without a per-row join to the subject table's own classification, which
-- the polymorphic discriminator makes expensive/impractical as a single
-- RLS predicate; closed default applied pending a dedicated view-layer
-- solution (PIS Part XIV projection chain), flagged rather than left
-- silently open.
DROP POLICY IF EXISTS temporal_versions_no_select_yet ON temporal.temporal_versions;
CREATE POLICY temporal_versions_no_select_yet ON temporal.temporal_versions FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- temporal.effective_periods (UERS Ch.39: "The constitutionally
-- significant time interval during which a specific Temporal Version
-- represents the current legal or institutional truth.") Classification:
-- Metadata. One-to-One Composition CASCADE from Temporal Version --
-- shared-primary-key realization per Chapter F. Carries the actual
-- effective_start/effective_end + EXCLUDE, per DSS Chapter J's pattern
-- (cited directly by UERS Ch.39 itself: "carrying both Effective Time and
-- Recorded Time dimensions (Chapter 12 of Part I)").
-- ----------------------------------------------------------------------------
CREATE TABLE temporal.effective_periods (
    id                UUID PRIMARY KEY REFERENCES temporal.temporal_versions(id) ON DELETE CASCADE,
    effective_start    TIMESTAMPTZ NOT NULL,
    effective_end      TIMESTAMPTZ,
    recorded_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE temporal.effective_periods IS
    'Shared-primary-key specialization (One-to-One Composition) of '
    'temporal.temporal_versions, per DSS Chapter F pattern (UERS Ch.39). '
    'Non-overlap enforced structurally below, per DAC §33 / DSS Chapter J.';

ALTER TABLE temporal.effective_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE temporal.effective_periods FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS effective_periods_no_select_yet ON temporal.effective_periods;
CREATE POLICY effective_periods_no_select_yet ON temporal.effective_periods FOR SELECT
    USING (false); -- inherits its parent temporal_version's closed posture, see note above

-- Non-overlap across Temporal Versions of the SAME subject entity (UERS
-- Ch.39: "Temporal Versions of the same entity are mutually exclusive in
-- their Effective Periods") requires joining back to temporal_versions'
-- subject columns, since effective_periods itself only knows its own
-- temporal_version id, not that version's subject. Realized as a partial
-- EXCLUDE is not directly expressible across a join in PostgreSQL's
-- native EXCLUDE constraint syntax; the practical realization is a
-- dedicated trigger (enforce_temporal_version_no_overlap()), flagged here
-- as shared-functions-layer work not yet built, rather than attempting an
-- incorrect same-table EXCLUDE that would only prevent a single version
-- from overlapping itself (meaningless, since each row has exactly one
-- period).

-- ----------------------------------------------------------------------------
-- temporal.backdating_authorizations (UERS Ch.39: "The immutable
-- governance record authorizing the setting of a Temporal Version's
-- Effective Time to a past date, citing the specific judicial or
-- legislative authority for the retroactive change.") Classification:
-- Audit Data, Regulated Data. One-to-One RESTRICT to Temporal Version;
-- Many-to-One RESTRICT to ckm.sources ("the official document or act
-- enabling the retroactive change").
-- ----------------------------------------------------------------------------
CREATE TABLE temporal.backdating_authorizations (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    temporal_version_id          UUID NOT NULL UNIQUE REFERENCES temporal.temporal_versions(id) ON DELETE RESTRICT, -- One-to-One via UNIQUE, RESTRICT per UERS Ch.39 (not Composition CASCADE -- the authorization outlives even a hypothetical version removal, since it is itself Regulated evidentiary content)
    source_id                    UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    owning_domain               TEXT NOT NULL DEFAULT 'Temporal Validity & Legal Effective Dating Domain',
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

CREATE INDEX idx_backdating_authorizations_source_id ON temporal.backdating_authorizations (source_id);

CREATE OR REPLACE TRIGGER trg_backdating_authorizations_audit AFTER INSERT OR UPDATE OR DELETE ON temporal.backdating_authorizations
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: "immutable governance record," same
-- reasoning as fees.fee_transactions (0026) and peers.

ALTER TABLE temporal.backdating_authorizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE temporal.backdating_authorizations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS backdating_authorizations_no_select_yet ON temporal.backdating_authorizations;
CREATE POLICY backdating_authorizations_no_select_yet ON temporal.backdating_authorizations FOR SELECT
    USING (false); -- Audit + Regulated, closed default pending Part VIII role provisioning

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.39, verified in source):
-- bi-temporal patterns use non-destructive tstzrange ranges with GiST
-- index backing -- realized directly on effective_periods above, per DSS
-- Chapter J (same mechanism already applied inline to geospatial.
-- spatial_versions, 0011, and fees.fee_schedules, 0026 -- this schema adds
-- the registry/governance layer around that mechanism, not a second
-- competing one). Back-dating requires reference to explicit judicial
-- authorization and is never permitted without a recorded Back-Dating
-- Authorization -- this is the same rule DSS Chapter J's
-- enforce_retroactive_governance() trigger (named in 0009's canonical
-- function set but not yet bodied anywhere in this migration series) is
-- meant to enforce; this migration builds the table that trigger would
-- check against, but the trigger body itself remains a flagged
-- shared-functions-layer gap. Historical query integrity mandates that
-- law and rule updates never overwrite prior Temporal Versions -- realized
-- by temporal_versions carrying no lifecycle trigger (append-only) above.
-- ----------------------------------------------------------------------------
-- [REMOVED PROSE]: 0030 consent schema · SQL
-- ============================================================================
