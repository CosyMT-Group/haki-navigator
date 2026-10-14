-- Migration: 0007_taxonomy_schema.sql
-- Source: UERS Chapter 15 (Taxonomy Domain Entities) ¶237-253
--         DSS Chapter 15 (Taxonomy Schema) ¶125-142
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS taxonomy;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('taxonomy', 'Taxonomy Domain', 'UERS Chapter 15', 3)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- taxonomy.classification_domains  (UERS ¶241, DSS ¶128)
-- ----------------------------------------------------------------------------
CREATE TABLE taxonomy.classification_domains (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no name column specified (UERS ¶241 gives only an example, "Service Subject Matter").
    owning_domain               TEXT NOT NULL DEFAULT 'Taxonomy Domain',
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

CREATE OR REPLACE TRIGGER trg_classification_domains_updated_at BEFORE UPDATE ON taxonomy.classification_domains
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_classification_domains_lifecycle BEFORE UPDATE ON taxonomy.classification_domains
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_classification_domains_audit AFTER INSERT OR UPDATE OR DELETE ON taxonomy.classification_domains
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE taxonomy.classification_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE taxonomy.classification_domains FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS classification_domains_public_select ON taxonomy.classification_domains;
CREATE POLICY classification_domains_public_select ON taxonomy.classification_domains FOR SELECT USING (true);

-- ----------------------------------------------------------------------------
-- taxonomy.hierarchies  (UERS ¶243, DSS ¶130)
-- ----------------------------------------------------------------------------
CREATE TABLE taxonomy.hierarchies (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hierarchy_kind              TEXT NOT NULL CHECK (hierarchy_kind IN ('subject','administrative','service','regulatory')), -- UERS ¶243 names exactly these four kinds
    owning_domain               TEXT NOT NULL DEFAULT 'Taxonomy Domain',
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

CREATE OR REPLACE TRIGGER trg_hierarchies_updated_at BEFORE UPDATE ON taxonomy.hierarchies
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_hierarchies_lifecycle BEFORE UPDATE ON taxonomy.hierarchies
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_hierarchies_audit AFTER INSERT OR UPDATE OR DELETE ON taxonomy.hierarchies
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE taxonomy.hierarchies ENABLE ROW LEVEL SECURITY;
ALTER TABLE taxonomy.hierarchies FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS hierarchies_public_select ON taxonomy.hierarchies;
CREATE POLICY hierarchies_public_select ON taxonomy.hierarchies FOR SELECT USING (true);

-- ----------------------------------------------------------------------------
-- taxonomy.categories  (UERS ¶242, DSS ¶129)
-- Composition CASCADE from classification_domains (UERS ¶249, DSS ¶136).
-- Scoped to a Hierarchy (UERS ¶243's "organizing a set of Categories") and
-- self-referencing recursive parent_id (UERS ¶250, DSS ¶137), RESTRICT,
-- with acyclicity enforced.
-- ----------------------------------------------------------------------------
CREATE TABLE taxonomy.categories (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    classification_domain_id    UUID NOT NULL REFERENCES taxonomy.classification_domains(id) ON DELETE CASCADE,
    hierarchy_id                UUID NOT NULL REFERENCES taxonomy.hierarchies(id) ON DELETE RESTRICT,
    parent_id                   UUID REFERENCES taxonomy.categories(id) ON DELETE RESTRICT,
    -- GAP: no name/label column specified (UERS ¶242: "a single node," no attributes enumerated).
    owning_domain               TEXT NOT NULL DEFAULT 'Taxonomy Domain',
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

CREATE INDEX idx_categories_classification_domain_id ON taxonomy.categories (classification_domain_id);
CREATE INDEX idx_categories_hierarchy_id ON taxonomy.categories (hierarchy_id);
CREATE INDEX idx_categories_parent_id ON taxonomy.categories (parent_id); -- DSS ¶771: recursive-hierarchy tables index parent_id

CREATE OR REPLACE TRIGGER trg_categories_updated_at BEFORE UPDATE ON taxonomy.categories
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_categories_lifecycle BEFORE UPDATE ON taxonomy.categories
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_categories_acyclic BEFORE INSERT OR UPDATE ON taxonomy.categories
    FOR EACH ROW EXECUTE FUNCTION enforce_acyclic_hierarchy(); -- UERS ¶250: cycles constitutionally prohibited
CREATE OR REPLACE TRIGGER trg_categories_audit AFTER INSERT OR UPDATE OR DELETE ON taxonomy.categories
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE taxonomy.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE taxonomy.categories FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS categories_public_select ON taxonomy.categories;
CREATE POLICY categories_public_select ON taxonomy.categories FOR SELECT USING (true);

-- ----------------------------------------------------------------------------
-- taxonomy.tags  (UERS ¶244, DSS ¶131)
-- NOTE: UERS ¶244 describes Tags as "attachable to CKM entities," but the
-- Relationship Register (¶249-252) does NOT register a Tag→CKM-Entity
-- relationship — only Category→CKM Entity is registered (¶251). No
-- attachment junction table is created here for that reason: adding one
-- would mean inventing a relationship the register doesn't establish.
-- Flagged as a schema-review item, not resolved.
-- ----------------------------------------------------------------------------
CREATE TABLE taxonomy.tags (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no label column specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Taxonomy Domain',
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

CREATE OR REPLACE TRIGGER trg_tags_updated_at BEFORE UPDATE ON taxonomy.tags
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_tags_lifecycle BEFORE UPDATE ON taxonomy.tags
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_tags_audit AFTER INSERT OR UPDATE OR DELETE ON taxonomy.tags
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE taxonomy.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE taxonomy.tags FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tags_public_select ON taxonomy.tags;
CREATE POLICY tags_public_select ON taxonomy.tags FOR SELECT USING (true);

-- ----------------------------------------------------------------------------
-- taxonomy.controlled_vocabularies  (UERS ¶245, DSS ¶132)
-- ----------------------------------------------------------------------------
CREATE TABLE taxonomy.controlled_vocabularies (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no name/term-list columns specified. UERS ¶245 describes a
    -- "governed, closed set of permissible terms" but individual terms are
    -- not registered as their own entity anywhere in Chapter 15 — meaning
    -- there is no citable structure for term-level rows at all yet.
    owning_domain               TEXT NOT NULL DEFAULT 'Taxonomy Domain',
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

CREATE OR REPLACE TRIGGER trg_controlled_vocabularies_updated_at BEFORE UPDATE ON taxonomy.controlled_vocabularies
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_controlled_vocabularies_lifecycle BEFORE UPDATE ON taxonomy.controlled_vocabularies
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_controlled_vocabularies_audit AFTER INSERT OR UPDATE OR DELETE ON taxonomy.controlled_vocabularies
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE taxonomy.controlled_vocabularies ENABLE ROW LEVEL SECURITY;
ALTER TABLE taxonomy.controlled_vocabularies FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS controlled_vocabularies_public_select ON taxonomy.controlled_vocabularies;
CREATE POLICY controlled_vocabularies_public_select ON taxonomy.controlled_vocabularies FOR SELECT USING (true);

-- ----------------------------------------------------------------------------
-- taxonomy.synonym_rings  (UERS ¶246, DSS ¶133)
-- Many-to-Many with Controlled Vocabulary (UERS ¶252, DSS ¶139). Because
-- "term" isn't its own registered entity (see controlled_vocabularies note
-- above), this junction links at the Controlled Vocabulary grain, which is
-- coarser than the UERS text's "Controlled Vocabulary term" — flagged, not
-- silently resolved.
-- ----------------------------------------------------------------------------
CREATE TABLE taxonomy.synonym_rings (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owning_domain               TEXT NOT NULL DEFAULT 'Taxonomy Domain',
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

CREATE OR REPLACE TRIGGER trg_synonym_rings_updated_at BEFORE UPDATE ON taxonomy.synonym_rings
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_synonym_rings_lifecycle BEFORE UPDATE ON taxonomy.synonym_rings
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_synonym_rings_audit AFTER INSERT OR UPDATE OR DELETE ON taxonomy.synonym_rings
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE taxonomy.synonym_rings ENABLE ROW LEVEL SECURITY;
ALTER TABLE taxonomy.synonym_rings FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS synonym_rings_public_select ON taxonomy.synonym_rings;
CREATE POLICY synonym_rings_public_select ON taxonomy.synonym_rings FOR SELECT USING (true);

CREATE TABLE taxonomy.synonym_ring_vocabularies (
    synonym_ring_id           UUID NOT NULL REFERENCES taxonomy.synonym_rings(id) ON DELETE RESTRICT,
    controlled_vocabulary_id  UUID NOT NULL REFERENCES taxonomy.controlled_vocabularies(id) ON DELETE RESTRICT,
    PRIMARY KEY (synonym_ring_id, controlled_vocabulary_id)
);
CREATE INDEX idx_synonym_ring_vocabularies_vocab_id ON taxonomy.synonym_ring_vocabularies (controlled_vocabulary_id);
ALTER TABLE taxonomy.synonym_ring_vocabularies ENABLE ROW LEVEL SECURITY;
ALTER TABLE taxonomy.synonym_ring_vocabularies FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS synonym_ring_vocabularies_public_select ON taxonomy.synonym_ring_vocabularies;
CREATE POLICY synonym_ring_vocabularies_public_select ON taxonomy.synonym_ring_vocabularies FOR SELECT USING (true);

-- ----------------------------------------------------------------------------
-- taxonomy.semantic_relationships  (UERS ¶247, DSS ¶134)
-- "typed association between two Taxonomy entities" — polymorphic, same
-- inferred pattern and same caveat as ckm.knowledge_relationships (0006).
-- ----------------------------------------------------------------------------
CREATE TABLE taxonomy.semantic_relationships (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    relationship_type           TEXT NOT NULL CHECK (relationship_type IN (
                                    'broader','narrower','related','equivalent','supersedes'
                                 )), -- exact enum given verbatim in UERS ¶247
    from_table_name              TEXT NOT NULL,
    from_entity_id                UUID NOT NULL,
    to_table_name                 TEXT NOT NULL,
    to_entity_id                   UUID NOT NULL,
    owning_domain               TEXT NOT NULL DEFAULT 'Taxonomy Domain',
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

CREATE INDEX idx_semantic_relationships_from ON taxonomy.semantic_relationships (from_table_name, from_entity_id);
CREATE INDEX idx_semantic_relationships_to ON taxonomy.semantic_relationships (to_table_name, to_entity_id);

CREATE OR REPLACE TRIGGER trg_semantic_relationships_updated_at BEFORE UPDATE ON taxonomy.semantic_relationships
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_semantic_relationships_lifecycle BEFORE UPDATE ON taxonomy.semantic_relationships
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_semantic_relationships_audit AFTER INSERT OR UPDATE OR DELETE ON taxonomy.semantic_relationships
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE taxonomy.semantic_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE taxonomy.semantic_relationships FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS semantic_relationships_public_select ON taxonomy.semantic_relationships;
CREATE POLICY semantic_relationships_public_select ON taxonomy.semantic_relationships FOR SELECT USING (true);

-- ----------------------------------------------------------------------------
-- taxonomy.category_ckm_entities  (UERS ¶251, DSS ¶138)
-- Many-to-Many, Category -> any CKM Entity, RESTRICT default. Polymorphic
-- target since "CKM Entity" spans all Chapter 14 tables.
-- ----------------------------------------------------------------------------
CREATE TABLE taxonomy.category_ckm_entities (
    category_id     UUID NOT NULL REFERENCES taxonomy.categories(id) ON DELETE RESTRICT,
    ckm_table_name  TEXT NOT NULL,
    ckm_entity_id   UUID NOT NULL,
    PRIMARY KEY (category_id, ckm_table_name, ckm_entity_id)
);
CREATE INDEX idx_category_ckm_entities_target ON taxonomy.category_ckm_entities (ckm_table_name, ckm_entity_id);
ALTER TABLE taxonomy.category_ckm_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE taxonomy.category_ckm_entities FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS category_ckm_entities_public_select ON taxonomy.category_ckm_entities;
CREATE POLICY category_ckm_entities_public_select ON taxonomy.category_ckm_entities FOR SELECT USING (true);
-- ============================================================================
