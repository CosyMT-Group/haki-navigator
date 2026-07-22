-- Migration: 0012_search_schema.sql
-- Source: UERS Chapter 20 (Search & Discovery Domain Entities)
--         DSS Chapter 20 (Search & Discovery Schema)
--         DSS Chapter I (Trust Attachment Implementation -- polymorphic
--           reference pattern, explicitly extended to Search Index source)
--         DAC Chapter 14 (Search & Discovery Domain)
--
-- See 0009's header note on citation format (Chapter/Section, not ¶-number).
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS search;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('search', 'Search & Discovery Domain', 'UERS Chapter 20', 8)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- search.search_index_entries  (UERS Ch.20 Entity Register: Search Index
-- Entry). "A derived, non-canonical lexical or semantic representation of a
-- CKM or Taxonomy entity, existing solely to enable discovery."
-- Classification: Metadata (never independently authoritative; excluded
-- from Canonical Entity status under UERS §2.3).
--
-- Polymorphic source reference: DSS Part VII explicitly lists "Search Index
-- source" among the entities using "the Chapter I pattern" (discriminator
-- columns + trigger, not a declarative FK) -- this is a direct, verified
-- citation for using that pattern here, not an inferred extension of it.
-- ----------------------------------------------------------------------------
CREATE TABLE search.search_index_entries (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_schema                TEXT NOT NULL,
    source_table                 TEXT NOT NULL,
    source_entity_id             UUID NOT NULL,
    -- search_vector / language: DAC Ch.14 Architecture Requirements state
    -- "Native tsvector/tsquery structures with GIN indexing" and "every
    -- supported language has an independent, native lexeme-processing
    -- pipeline." UERS Ch.20's own entity description does not restate this
    -- in attribute form (unlike Trust Dimension's explicit DAC §12
    -- cross-reference in Chapter 18) -- so, per the same DSS Chapter K
    -- discipline applied to udre.rules' withheld versioning columns (0009),
    -- this is flagged as an INFERRED structural minimum rather than a fully
    -- citation-chained column: the tsvector/GIN mechanism is what makes a
    -- "Search Index Entry" queryable at all (without it the table cannot
    -- perform the function its own name and classification describe), so
    -- it is included as the least-assumption structural implication -- not
    -- business content -- and flagged as such rather than silently added
    -- or silently omitted.
    search_vector                TSVECTOR,      -- INFERRED structural minimum; see note above
    language_code                TEXT,          -- INFERRED: multilingual pipeline requirement (DAC §14); ISO 639-1 form assumed per DAC Ch.13's own fallback-determinism citation elsewhere in the corpus, not independently invented here
    owning_domain               TEXT NOT NULL DEFAULT 'Search & Discovery Domain',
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

-- Discriminator-leading index, per DSS Part VII: "every polymorphic join is
-- expected to filter first on the discriminator column before joining."
CREATE INDEX idx_search_index_entries_source ON search.search_index_entries (source_schema, source_table, source_entity_id);
-- GIN index on the tsvector column, per DAC Ch.14 / DSS Part VII explicit instruction.
CREATE INDEX idx_search_index_entries_vector ON search.search_index_entries USING GIN (search_vector);

CREATE OR REPLACE TRIGGER trg_search_index_entries_updated_at BEFORE UPDATE ON search.search_index_entries
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_search_index_entries_lifecycle BEFORE UPDATE ON search.search_index_entries
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_search_index_entries_audit AFTER INSERT OR UPDATE OR DELETE ON search.search_index_entries
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

-- Existence check for the polymorphic source, reusing the same
-- enforce_trust_subject_exists()-style compensating control DSS Chapter I
-- requires wherever a physical FK cannot be declared. A dedicated function
-- is defined (rather than literally reusing trust's function, which is
-- named for its own domain) so the exception message and trigger ownership
-- stay scoped to this schema, consistent with Part IX's SECURITY DEFINER /
-- schema-ownership discipline.
CREATE OR REPLACE FUNCTION enforce_search_source_exists()
RETURNS TRIGGER AS $$
DECLARE
    found_id UUID;
BEGIN
    EXECUTE format('SELECT id FROM %I.%I WHERE id = $1', NEW.source_schema, NEW.source_table)
        INTO found_id
        USING NEW.source_entity_id;

    IF found_id IS NULL THEN
        RAISE EXCEPTION
            'Search Index Entry source not found: %.%(%) does not exist (DSS Chapter I pattern)',
            NEW.source_schema, NEW.source_table, NEW.source_entity_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_search_index_entries_source_exists BEFORE INSERT OR UPDATE ON search.search_index_entries
    FOR EACH ROW EXECUTE FUNCTION enforce_search_source_exists();

-- Cascade-on-source-delete ("Many-to-One, CASCADE -> source CKM/Taxonomy
-- entity," UERS Ch.20: "an index entry is retired automatically when its
-- source entity is retired") has the same procedural-cascade limitation as
-- trust.trust_profiles (0010): no declarative ON DELETE CASCADE is possible
-- against a polymorphic target. Deferred to the same not-yet-built Part IX
-- reconciliation mechanism, flagged rather than silently unimplemented.

ALTER TABLE search.search_index_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE search.search_index_entries FORCE ROW LEVEL SECURITY;
-- Metadata: no explicit RLS default stated in Part VIII; nearest documented
-- analogue applied (same as identity.roles/permissions, 0005; trust.
-- trust_dimensions, 0010), flagged.
DROP POLICY IF EXISTS search_index_entries_authenticated_select ON search.search_index_entries;
CREATE POLICY search_index_entries_authenticated_select ON search.search_index_entries FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- search.relevance_configurations  (UERS Ch.20 Entity Register: Relevance
-- Configuration). "A governed, published parameter set controlling ranking
-- behavior." Classification: Metadata. No relationship-register bullet
-- names any FK for this table.
-- ----------------------------------------------------------------------------
CREATE TABLE search.relevance_configurations (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no individual parameter columns specified -- "parameter set" is
    -- named but not enumerated anywhere in the source documents reviewed.
    -- Stored as a JSONB container as the least-assumption structure,
    -- consistent with knowledge_governance.knowledge_versions.
    -- content_snapshot in 0008 -- INFERRED container, not invented business
    -- content.
    parameters                  JSONB, -- INFERRED least-assumption container; see note above
    owning_domain               TEXT NOT NULL DEFAULT 'Search & Discovery Domain',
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

-- GIN index on the JSONB parameters column, per DSS Part VII's general
-- instruction to GIN-index JSONB payload columns queried by key path.
CREATE INDEX idx_relevance_configurations_parameters ON search.relevance_configurations USING GIN (parameters);

CREATE OR REPLACE TRIGGER trg_relevance_configurations_updated_at BEFORE UPDATE ON search.relevance_configurations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_relevance_configurations_lifecycle BEFORE UPDATE ON search.relevance_configurations
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_relevance_configurations_audit AFTER INSERT OR UPDATE OR DELETE ON search.relevance_configurations
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE search.relevance_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE search.relevance_configurations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS relevance_configurations_authenticated_select ON search.relevance_configurations;
CREATE POLICY relevance_configurations_authenticated_select ON search.relevance_configurations FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.20, verified in source): Relevance
-- Configuration changes require Taxonomy Domain (Chapter 15) governance
-- approval. No structural mechanism enforces this yet -- it is a workflow/
-- process requirement, not a declarative constraint this schema can encode
-- on its own; flagged as a Part IX / application-layer follow-up.
-- ----------------------------------------------------------------------------
-- ============================================================================
