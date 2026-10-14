-- Migration: 0017_ai_schema.sql
-- Source: DSS Chapter 25 (Artificial Intelligence Schema), DAC Chapter 19
--
-- Continues the Chapter/Section citation format adopted from 0009 onward
-- (pilcrow numbers in 0005-0008 are not verifiable against the source
-- .docx files; see 0009's header note). dependency_rank continues the
-- sequence from 0016 (analytics = 12).
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS ai;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('ai', 'Artificial Intelligence Domain', 'UERS Chapter 25', 13)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- ai.ai_model_references (DSS Ch.25: "A governed record identifying a
-- specific AI model version in use.") Classification: Metadata.
-- ----------------------------------------------------------------------------
CREATE TABLE ai.ai_model_references (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no name/vendor/version-string column specified; DSS Ch.25 gives
    -- purpose only ("identifying a specific AI model version"), not an
    -- attribute enumeration -- same treatment as udre.rule_sets (0009).
    owning_domain               TEXT NOT NULL DEFAULT 'Artificial Intelligence Domain',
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

CREATE OR REPLACE TRIGGER trg_ai_model_references_updated_at BEFORE UPDATE ON ai.ai_model_references
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_ai_model_references_lifecycle BEFORE UPDATE ON ai.ai_model_references
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_ai_model_references_audit AFTER INSERT OR UPDATE OR DELETE ON ai.ai_model_references
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ai.ai_model_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai.ai_model_references FORCE ROW LEVEL SECURITY;
-- Metadata: no explicit RLS default family (DSS Part VIII / PIS Part XIII
-- name only three families); nearest documented analogue applied, same as
-- identity.roles (0005), communication.notification_templates (0014).
DROP POLICY IF EXISTS ai_model_references_authenticated_select ON ai.ai_model_references;
CREATE POLICY ai_model_references_authenticated_select ON ai.ai_model_references FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- ai.semantic_embeddings (DSS Ch.25: "A derived vector representation of a
-- CKM or Taxonomy entity, used for similarity matching, never authoritative
-- over the entity's meaning.") Classification: AI-Generated Data.
--
-- Polymorphic source (CKM or Taxonomy entity), same discriminator +
-- existence-check-trigger pattern as search.search_index_entries (0012),
-- since "CKM or Taxonomy entity" is an open-ended target set spanning many
-- physical tables. DSS Ch.25 states the FK as "Many-to-One FK, ON DELETE
-- CASCADE" -- the same procedural-cascade limitation flagged for
-- trust.trust_profiles (0010) and search.search_index_entries (0012)
-- applies here: no declarative ON DELETE CASCADE is possible against a
-- polymorphic target, so it is deferred to the same not-yet-built Part IX
-- reconciliation job, flagged rather than silently unimplemented.
--
-- vector_embedding: "vector representation" is this entity's entire
-- defining characteristic -- without a column to hold it the table cannot
-- do what its own definition describes. Stored as a raw FLOAT8[] array
-- rather than the pgvector extension type, since no extension requirement
-- for embeddings is cited anywhere in DAC Chapter 19 as reviewed (contrast
-- PostGIS in 0011, which DAC Ch.13 names explicitly) -- flagged as an
-- INFERRED least-assumption container, not an invented dependency on an
-- unrequested extension.
-- ----------------------------------------------------------------------------
CREATE TABLE ai.semantic_embeddings (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_schema                TEXT NOT NULL,
    source_table                 TEXT NOT NULL,
    source_entity_id              UUID NOT NULL,
    vector_embedding              DOUBLE PRECISION[], -- INFERRED least-assumption container; see note above
    ai_model_reference_id         UUID REFERENCES ai.ai_model_references(id) ON DELETE RESTRICT, -- INFERRED: an embedding's vector space is meaningless without the model version that produced it; not separately bulleted in DSS Ch.25 but structurally necessary, flagged
    owning_domain               TEXT NOT NULL DEFAULT 'Artificial Intelligence Domain',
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

CREATE INDEX idx_semantic_embeddings_source ON ai.semantic_embeddings (source_schema, source_table, source_entity_id);
CREATE INDEX idx_semantic_embeddings_model_id ON ai.semantic_embeddings (ai_model_reference_id);

CREATE OR REPLACE TRIGGER trg_semantic_embeddings_updated_at BEFORE UPDATE ON ai.semantic_embeddings
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_semantic_embeddings_lifecycle BEFORE UPDATE ON ai.semantic_embeddings
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_semantic_embeddings_audit AFTER INSERT OR UPDATE OR DELETE ON ai.semantic_embeddings
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

CREATE OR REPLACE FUNCTION enforce_semantic_embedding_source_exists()
RETURNS TRIGGER AS $$
DECLARE
    found_id UUID;
BEGIN
    EXECUTE format('SELECT id FROM %I.%I WHERE id = $1', NEW.source_schema, NEW.source_table)
        INTO found_id
        USING NEW.source_entity_id;
    IF found_id IS NULL THEN
        RAISE EXCEPTION 'Semantic Embedding source not found: %.%(%) does not exist (DSS Ch.25)',
            NEW.source_schema, NEW.source_table, NEW.source_entity_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_semantic_embeddings_source_exists BEFORE INSERT OR UPDATE ON ai.semantic_embeddings
    FOR EACH ROW EXECUTE FUNCTION enforce_semantic_embedding_source_exists();

ALTER TABLE ai.semantic_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai.semantic_embeddings FORCE ROW LEVEL SECURITY;
-- AI-Generated Data has no explicit RLS default family; nearest documented
-- analogue applied (same treatment as udre.eligibility_evaluations, 0009).
DROP POLICY IF EXISTS semantic_embeddings_authenticated_select ON ai.semantic_embeddings;
CREATE POLICY semantic_embeddings_authenticated_select ON ai.semantic_embeddings FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- ai.ai_inference_records (DSS Ch.25: "A logged output of an AI Model
-- applied to specific input, including its supporting distance score and
-- source references.") Classification: AI-Generated Data.
--
-- "source references" (plural) is read as the same open-ended
-- "source entity" polymorphic pattern as semantic_embeddings above, per
-- DSS Ch.25's own relationship bullet: "AI Inference Record -(Many-to-One,
-- RESTRICT)-> AI Model Reference, source entity (e.g., CKM entity,
-- Chapter 14)." The "e.g." qualifier signals an open, not exhaustive,
-- target set -- same reasoning as communication.dispatched_notifications'
-- originating_event (0014).
-- ----------------------------------------------------------------------------
CREATE TABLE ai.ai_inference_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ai_model_reference_id        UUID NOT NULL REFERENCES ai.ai_model_references(id) ON DELETE RESTRICT,
    source_schema                TEXT,
    source_table                 TEXT,
    source_entity_id              UUID,
    distance_score                DOUBLE PRECISION, -- "supporting distance score" named directly in DSS Ch.25 entity description; not invented
    owning_domain               TEXT NOT NULL DEFAULT 'Artificial Intelligence Domain',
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

CREATE INDEX idx_ai_inference_records_model_id ON ai.ai_inference_records (ai_model_reference_id);
CREATE INDEX idx_ai_inference_records_source ON ai.ai_inference_records (source_schema, source_table, source_entity_id);

CREATE OR REPLACE TRIGGER trg_ai_inference_records_updated_at BEFORE UPDATE ON ai.ai_inference_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_ai_inference_records_lifecycle BEFORE UPDATE ON ai.ai_inference_records
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_ai_inference_records_audit AFTER INSERT OR UPDATE OR DELETE ON ai.ai_inference_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

CREATE OR REPLACE FUNCTION enforce_ai_inference_source_exists()
RETURNS TRIGGER AS $$
DECLARE
    found_id UUID;
BEGIN
    IF NEW.source_schema IS NULL AND NEW.source_table IS NULL AND NEW.source_entity_id IS NULL THEN
        RETURN NEW; -- "e.g." open-set reading: source reference is optional, mirrors 0014's originating_event
    END IF;
    EXECUTE format('SELECT id FROM %I.%I WHERE id = $1', NEW.source_schema, NEW.source_table)
        INTO found_id
        USING NEW.source_entity_id;
    IF found_id IS NULL THEN
        RAISE EXCEPTION 'AI Inference Record source not found: %.%(%) does not exist',
            NEW.source_schema, NEW.source_table, NEW.source_entity_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_ai_inference_records_source_exists BEFORE INSERT OR UPDATE ON ai.ai_inference_records
    FOR EACH ROW EXECUTE FUNCTION enforce_ai_inference_source_exists();

ALTER TABLE ai.ai_inference_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai.ai_inference_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ai_inference_records_authenticated_select ON ai.ai_inference_records;
CREATE POLICY ai_inference_records_authenticated_select ON ai.ai_inference_records FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- ai.agent_audit_entries (DSS Ch.25: "A record of an autonomous agent's
-- action, subject to human review before any canonical effect.")
-- Classification: Audit Data. Many-to-One RESTRICT to AI Inference Record.
-- ----------------------------------------------------------------------------
CREATE TABLE ai.agent_audit_entries (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ai_inference_record_id       UUID NOT NULL REFERENCES ai.ai_inference_records(id) ON DELETE RESTRICT,
    -- GAP: no action-description/human-review-outcome column specified
    -- beyond "record of an autonomous agent's action, subject to human
    -- review" -- no shape given for either the action or the review outcome.
    owning_domain               TEXT NOT NULL DEFAULT 'Artificial Intelligence Domain',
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

CREATE INDEX idx_agent_audit_entries_inference_id ON ai.agent_audit_entries (ai_inference_record_id);

CREATE OR REPLACE TRIGGER trg_agent_audit_entries_updated_at BEFORE UPDATE ON ai.agent_audit_entries
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_agent_audit_entries_audit AFTER INSERT OR UPDATE OR DELETE ON ai.agent_audit_entries
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: Audit Data classification, same append-only
-- reasoning as udre.decision_traces (0009) and peers.

ALTER TABLE ai.agent_audit_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai.agent_audit_entries FORCE ROW LEVEL SECURITY;
-- Audit Data default (DSS Part VIII): closed pending Part VIII role
-- provisioning, same placeholder pattern as knowledge_governance.
-- verification_records (0008) and peers throughout this migration set.
DROP POLICY IF EXISTS agent_audit_entries_no_select_yet ON ai.agent_audit_entries;
CREATE POLICY agent_audit_entries_no_select_yet ON ai.agent_audit_entries FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- Constraint & Integrity Notes (restated from DSS Ch.25, verified in
-- source): tables carrying Audit classification here (agent_audit_entries)
-- are subject to the non-destructive immutability rule (DSS Part IV
-- §56.5): physical DELETE revoked at the role level, Part VIII (not yet
-- built -- see recurring scope note in prior migrations).
--
-- UERS §56.7 ("AI-Generated Data May Not Override Canonical Data") names a
-- constitutionally required enforce_ai_generated_governance_gate() trigger
-- that blocks writes to CKM tables from an ai_generated_source session
-- unless a knowledge_governance.approval_records row is present. That
-- trigger is cross-cutting (it must attach to ckm.* tables, not to any
-- table this migration owns) and is deferred to the dedicated Part IV
-- integrity-catalog migration rather than retrofitted piecemeal here.
-- ----------------------------------------------------------------------------

-- ============================================================================
