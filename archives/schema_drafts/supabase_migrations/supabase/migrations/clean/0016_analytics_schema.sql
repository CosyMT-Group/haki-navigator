-- Migration: 0016_analytics_schema.sql
-- Source: UERS Chapter 24 (Analytics & Intelligence Domain Entities)
--         UERS Chapter 52 (Canonical Knowledge Model Cross-Domain
--           Relationships)
--         DSS Chapter 24 (Analytics & Intelligence Schema)
--         DSS Part III Chapter 52 (CKM Cross-Schema Foreign Keys)
--         DSS Part VII (Performance Architecture -- Polymorphic References)
--         DAC Chapter 18 (Analytics & Intelligence Domain)
--
-- See 0009's header note on citation format (Chapter/Section, not ¶-number).
--
-- *** SCHEMA-REVIEW FLAG -- THREE-WAY SOURCE INCONSISTENCY ON THE
-- analytical_metrics SOURCE RELATIONSHIP, SURFACED RATHER THAN SILENTLY
-- PICKED ***
--
-- Three passages describe this relationship differently:
--   1. UERS Chapter 24's own Relationship Register: "Analytical Metric
--      -(Many-to-One, RESTRICT)-> source operational entities (traceable
--      lineage, e.g., to Engagement Case, Chapter 21, or Fee Transaction,
--      Chapter 34): every metric must resolve to its producing records."
--      -- names OPERATIONAL entities, with an "e.g." open-set qualifier.
--   2. DSS Part III Chapter 52 ("CKM Cross-Schema Foreign Keys"): "analytics.
--      analytical_metrics.source_entity_id (polymorphic) -> CKM entities,
--      ON DELETE RESTRICT" -- groups this relationship under CKM, not
--      Operational entities, and asserts the target is CKM specifically.
--   3. DSS Part VII's own enumerated "Polymorphic references (Chapter I
--      pattern, used for Trust Profile, Audit Event subject, Search Index
--      source, Translation source, External Identity Cross-Reference
--      target)" list does not mention analytical_metrics at all, despite
--      Part III Chapter 52 explicitly calling it polymorphic two sections
--      earlier in the same document.
--
-- This migration follows UERS Chapter 24 -- the Level 2 source that
-- actually defines the entity and its relationship -- over DSS Part III's
-- looser cross-schema grouping, since a Level 3 restatement should not
-- silently narrow a Level 2 relationship from "operational entities,
-- e.g. ..." to "CKM entities" when those are materially different target
-- sets. The polymorphic discriminator pattern is used (consistent with
-- Part III's own characterization and with this migration set's precedent
-- in 0006-0008, 0012, 0014), because the "e.g." qualifier signals an
-- open-ended target set, the same reasoning applied to communication.
-- dispatched_notifications.originating_event (0014). The Part VII omission
-- is flagged as an incompleteness in that Part's own list, not a reason to
-- avoid the pattern here.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS analytics;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('analytics', 'Analytics & Intelligence Domain', 'UERS Chapter 24', 12)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- analytics.analytical_metrics  (UERS Ch.24 Entity Register: Analytical
-- Metric). "A governed, named indicator computed from operational or
-- canonical data, with a fixed, declared formula." Classification:
-- Intelligence Data (registered as a governed exception to §2.3's
-- derived-artefact exclusion, since UERS Ch.24 states its formula and
-- definition are "constitutionally significant and versioned").
--
-- formula_definition: "with a fixed, declared formula" is this entity's
-- defining characteristic in the same sense that "rendered content" defines
-- Dispatched Notification (0014) -- without somewhere to declare the
-- formula, the table cannot be what its own name and classification-carve-
-- out reasoning describe. Stored as a JSONB container, consistent with the
-- precedent of knowledge_governance.knowledge_versions.content_snapshot
-- (0008) and search.relevance_configurations.parameters (0012) for
-- unspecified-shape declared content -- INFERRED, flagged, not business
-- content in the sense of a specific formula's actual text.
-- ----------------------------------------------------------------------------
CREATE TABLE analytics.analytical_metrics (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_schema                TEXT,
    source_table                  TEXT,
    source_entity_id              UUID,
    formula_definition            JSONB, -- INFERRED least-assumption container; see note above
    -- GAP: no name column specified (UERS Ch.24: "governed, named
    -- indicator" -- "named" is stated but no name column is enumerated,
    -- same treatment as udre.rule_sets, 0009).
    owning_domain               TEXT NOT NULL DEFAULT 'Analytics & Intelligence Domain',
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

CREATE INDEX idx_analytical_metrics_source ON analytics.analytical_metrics (source_schema, source_table, source_entity_id); -- discriminator-leading, per DSS Part VII
CREATE INDEX idx_analytical_metrics_formula ON analytics.analytical_metrics USING GIN (formula_definition);

CREATE OR REPLACE TRIGGER trg_analytical_metrics_updated_at BEFORE UPDATE ON analytics.analytical_metrics
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_analytical_metrics_lifecycle BEFORE UPDATE ON analytics.analytical_metrics
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_analytical_metrics_audit AFTER INSERT OR UPDATE OR DELETE ON analytics.analytical_metrics
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

-- Existence check for the polymorphic source, same pattern as 0010/0012/0014.
-- Nullable together (source may be absent, e.g. for a metric still in
-- proposed/under_review stage before lineage is fully wired) -- the "every
-- metric must resolve to its producing records" governance rule (UERS
-- Ch.24) is read as a Published/Active-stage requirement (consistent with
-- the universal Provenance-Before-Publication discipline, UERS §56.4)
-- rather than an unconditional NOT NULL, since a metric proposal may
-- legitimately predate its lineage wiring. FLAGGED as an interpretive
-- choice, not a verbatim rule.
CREATE OR REPLACE FUNCTION enforce_analytical_metric_source_exists()
RETURNS TRIGGER AS $$
DECLARE
    found_id UUID;
BEGIN
    IF NEW.source_schema IS NULL AND NEW.source_table IS NULL AND NEW.source_entity_id IS NULL THEN
        RETURN NEW;
    END IF;

    EXECUTE format('SELECT id FROM %I.%I WHERE id = $1', NEW.source_schema, NEW.source_table)
        INTO found_id
        USING NEW.source_entity_id;

    IF found_id IS NULL THEN
        RAISE EXCEPTION
            'Analytical Metric source not found: %.%(%) does not exist',
            NEW.source_schema, NEW.source_table, NEW.source_entity_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_analytical_metrics_source_exists BEFORE INSERT OR UPDATE ON analytics.analytical_metrics
    FOR EACH ROW EXECUTE FUNCTION enforce_analytical_metric_source_exists();

ALTER TABLE analytics.analytical_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics.analytical_metrics FORCE ROW LEVEL SECURITY;
-- Intelligence Data has no explicit RLS default family (DSS Part VIII /
-- PIS Part XIII name only three families). Nearest documented analogue
-- applied, flagged, same treatment as other undefined classifications.
DROP POLICY IF EXISTS analytical_metrics_authenticated_select ON analytics.analytical_metrics;
CREATE POLICY analytical_metrics_authenticated_select ON analytics.analytical_metrics FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- analytics.analytical_dimensions  (UERS Ch.24 Entity Register: Analytical
-- Dimension). "A governed categorical axis (time, geography, service type)
-- along which Metrics are reported." Classification: Metadata. No FK
-- registered for this entity in Chapter 24's Relationship Register.
-- ----------------------------------------------------------------------------
CREATE TABLE analytics.analytical_dimensions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no name/axis-type column specified; "time, geography, service
    -- type" are given as illustrative examples in prose, not an enumerated
    -- attribute value set (same reasoning as geospatial.spatial_boundaries'
    -- withheld boundary_level enum, 0011 -- contrast trust.trust_benchmarks.
    -- benchmark_scope, which WAS a stated enumeration, 0010).
    owning_domain               TEXT NOT NULL DEFAULT 'Analytics & Intelligence Domain',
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

CREATE OR REPLACE TRIGGER trg_analytical_dimensions_updated_at BEFORE UPDATE ON analytics.analytical_dimensions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_analytical_dimensions_lifecycle BEFORE UPDATE ON analytics.analytical_dimensions
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_analytical_dimensions_audit AFTER INSERT OR UPDATE OR DELETE ON analytics.analytical_dimensions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE analytics.analytical_dimensions ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics.analytical_dimensions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS analytical_dimensions_authenticated_select ON analytics.analytical_dimensions;
CREATE POLICY analytical_dimensions_authenticated_select ON analytics.analytical_dimensions FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- analytics.analytical_snapshots  (UERS Ch.24 Entity Register: Analytical
-- Snapshot). "A dated, immutable capture of Metric values for a reporting
-- period." Many-to-One Composition CASCADE from Analytical Metric.
-- Classification: Intelligence Data, Archived Data.
--
-- snapshot_values: "capture of Metric values" is this entity's defining
-- function; without a column to hold the captured values, the table
-- cannot do what its name describes. JSONB container, INFERRED, same
-- reasoning as analytical_metrics.formula_definition above.
-- ----------------------------------------------------------------------------
CREATE TABLE analytics.analytical_snapshots (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    analytical_metric_id         UUID NOT NULL REFERENCES analytics.analytical_metrics(id) ON DELETE CASCADE,
    snapshot_values               JSONB, -- INFERRED least-assumption container; see note above
    owning_domain               TEXT NOT NULL DEFAULT 'Analytics & Intelligence Domain',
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

CREATE INDEX idx_analytical_snapshots_metric_id ON analytics.analytical_snapshots (analytical_metric_id);
CREATE INDEX idx_analytical_snapshots_values ON analytics.analytical_snapshots USING GIN (snapshot_values);

CREATE OR REPLACE TRIGGER trg_analytical_snapshots_updated_at BEFORE UPDATE ON analytics.analytical_snapshots
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_analytical_snapshots_audit AFTER INSERT OR UPDATE OR DELETE ON analytics.analytical_snapshots
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: "dated, immutable capture" (UERS Ch.24) reads as
-- append-only, same reasoning as udre.decision_traces (0009), trust.
-- trust_histories (0010), and geospatial.spatial_versions (0011).

ALTER TABLE analytics.analytical_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics.analytical_snapshots FORCE ROW LEVEL SECURITY;
-- Intelligence Data + Archived Data mix, neither with an explicit family;
-- nearest analogue applied, consistent with analytical_metrics above
-- rather than the "true"/open treatment given to geospatial.spatial_versions
-- (0011), since that choice there was reasoned specifically from the
-- Governance Note's "historically queryable, meant to remain visible"
-- language -- no equivalent statement exists for Analytical Snapshot.
DROP POLICY IF EXISTS analytical_snapshots_authenticated_select ON analytics.analytical_snapshots;
CREATE POLICY analytical_snapshots_authenticated_select ON analytics.analytical_snapshots FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.24 / DAC Ch.18, verified in
-- source): analytical outputs never contain re-identifiable raw personal
-- data; a Metric's formula may not be silently redefined -- any change is
-- a new, distinctly versioned Metric definition. The second rule is
-- naturally realized by this schema's forward-only lifecycle discipline
-- (superseding rather than mutating a published Metric row); the first
-- (de-identification) is a content discipline no CHECK constraint can
-- verify against arbitrary JSONB and is deferred as an application-layer/
-- validation-function follow-up, same treatment as communication.
-- dispatched_notifications' sensitive-content discipline (0014).
--
-- Partitioning: DAC Ch.18 Architecture Requirements name "time-bucketed
-- analytical structures using native partitioning" and PIS Part VII/IX
-- restrict native partitioning to exactly the four Appendix E tables
-- (0002/0010/0011's partitioning notes), none of which are these two
-- tables. This is flagged as a genuine, direct DAC-level citation
-- (time-bucketed partitioning IS constitutionally required for this
-- domain) that Appendix E's four-table list does not accommodate --
-- another schema-review item for reconciliation, not silently resolved by
-- adding a fifth Appendix E table unilaterally.
-- ----------------------------------------------------------------------------
-- ============================================================================
