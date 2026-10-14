-- Migration: 0008_knowledge_governance_schema.sql
-- Source: UERS Chapter 16 (Knowledge Governance Domain Entities) ¶255-269
--         DSS Chapter 16 (Knowledge Governance Schema) ¶143-159
--
-- NOTE: the `knowledge_governance` schema and its `provenance_records`
-- table already exist (migration 0003, created early because every
-- entity table's provenance_record_id depends on it). This migration adds
-- the remaining Chapter 16 tables to that same schema.
-- ============================================================================

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('knowledge_governance', 'Knowledge Governance Domain', 'UERS Chapter 16', 4)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- knowledge_governance.knowledge_stewardship_records  (UERS ¶259, DSS ¶146)
-- One-to-One (UNIQUE) RESTRICT to subject CKM/Taxonomy entity (UERS ¶266,
-- DSS ¶153). Polymorphic subject per the discriminator pattern used
-- elsewhere (flagged as inferred, consistent with 0006/0007's caveat).
-- ----------------------------------------------------------------------------
CREATE TABLE knowledge_governance.knowledge_stewardship_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_table_name          TEXT NOT NULL,
    subject_entity_id           UUID NOT NULL,
    steward_user_id             UUID NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT, -- "formal assignment of accountability" (UERS ¶259) implies an accountable party; identity.users is the only accountable-party table this migration set has built
    owning_domain               TEXT NOT NULL DEFAULT 'Knowledge Governance Domain',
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
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (subject_table_name, subject_entity_id) -- One-to-One per DSS ¶153
);

CREATE INDEX idx_stewardship_records_subject ON knowledge_governance.knowledge_stewardship_records (subject_table_name, subject_entity_id);
CREATE INDEX idx_stewardship_records_steward ON knowledge_governance.knowledge_stewardship_records (steward_user_id);

CREATE OR REPLACE TRIGGER trg_stewardship_records_updated_at BEFORE UPDATE ON knowledge_governance.knowledge_stewardship_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_stewardship_records_lifecycle BEFORE UPDATE ON knowledge_governance.knowledge_stewardship_records
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_stewardship_records_audit AFTER INSERT OR UPDATE OR DELETE ON knowledge_governance.knowledge_stewardship_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE knowledge_governance.knowledge_stewardship_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_governance.knowledge_stewardship_records FORCE ROW LEVEL SECURITY;
-- Metadata + Audit Data mix: append-only-style default per DSS ¶786 (Audit
-- Data default), the more restrictive of the two classifications, per the
-- Highest Protection Prevails rule (DSS ¶35).
DROP POLICY IF EXISTS stewardship_records_reviewer_select ON knowledge_governance.knowledge_stewardship_records;
CREATE POLICY stewardship_records_reviewer_select ON knowledge_governance.knowledge_stewardship_records FOR SELECT
    USING (steward_user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- knowledge_governance.verification_records  (UERS ¶260, DSS ¶147)
-- knowledge_governance.validation_records   (UERS ¶261, DSS ¶148)
-- knowledge_governance.approval_records     (UERS ¶262, DSS ¶149)
-- All three: Many-to-One RESTRICT to subject entity (UERS ¶267, DSS ¶154).
-- Classification: Audit Data for all three — append-only per DSS ¶786.
-- ----------------------------------------------------------------------------
CREATE TABLE knowledge_governance.verification_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_table_name          TEXT NOT NULL,
    subject_entity_id           UUID NOT NULL,
    verified_by_user_id         UUID REFERENCES identity.users(id), -- "documented act" (UERS ¶260) implies an actor; nullable since automated verification isn't ruled out or in by the source text
    -- GAP: no outcome/status column specified beyond "documented act and outcome" (UERS ¶260).
    owning_domain               TEXT NOT NULL DEFAULT 'Knowledge Governance Domain',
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
CREATE INDEX idx_verification_records_subject ON knowledge_governance.verification_records (subject_table_name, subject_entity_id);
CREATE OR REPLACE TRIGGER trg_verification_records_updated_at BEFORE UPDATE ON knowledge_governance.verification_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_verification_records_audit AFTER INSERT OR UPDATE OR DELETE ON knowledge_governance.verification_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
ALTER TABLE knowledge_governance.verification_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_governance.verification_records FORCE ROW LEVEL SECURITY;
-- Audit Data default (DSS ¶786): INSERT to writer role, SELECT gated to
-- audit/compliance roles. Role architecture (Part VIII) not yet built —
-- policy below is a placeholder restricting to platform admins only until
-- role_audit_reader (DSS ¶788) exists as a real grant target.
DROP POLICY IF EXISTS verification_records_no_select_yet ON knowledge_governance.verification_records;
CREATE POLICY verification_records_no_select_yet ON knowledge_governance.verification_records FOR SELECT
    USING (false); -- deliberately closed pending Part VIII role migration; see note above

CREATE TABLE knowledge_governance.validation_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_table_name          TEXT NOT NULL,
    subject_entity_id           UUID NOT NULL,
    validated_by_user_id        UUID REFERENCES identity.users(id),
    -- GAP: no outcome/status column specified beyond "documented act and outcome" (UERS ¶261).
    owning_domain               TEXT NOT NULL DEFAULT 'Knowledge Governance Domain',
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
CREATE INDEX idx_validation_records_subject ON knowledge_governance.validation_records (subject_table_name, subject_entity_id);
CREATE OR REPLACE TRIGGER trg_validation_records_updated_at BEFORE UPDATE ON knowledge_governance.validation_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_validation_records_audit AFTER INSERT OR UPDATE OR DELETE ON knowledge_governance.validation_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
ALTER TABLE knowledge_governance.validation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_governance.validation_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS validation_records_no_select_yet ON knowledge_governance.validation_records;
CREATE POLICY validation_records_no_select_yet ON knowledge_governance.validation_records FOR SELECT
    USING (false); -- see verification_records note above

CREATE TABLE knowledge_governance.approval_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_table_name          TEXT NOT NULL,
    subject_entity_id           UUID NOT NULL,
    approved_by_user_id         UUID NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT, -- "formal, accountable act" (UERS ¶262) requires an accountable human; not nullable, unlike verification/validation which allow for automated checks
    owning_domain               TEXT NOT NULL DEFAULT 'Knowledge Governance Domain',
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
CREATE INDEX idx_approval_records_subject ON knowledge_governance.approval_records (subject_table_name, subject_entity_id);
CREATE OR REPLACE TRIGGER trg_approval_records_updated_at BEFORE UPDATE ON knowledge_governance.approval_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_approval_records_audit AFTER INSERT OR UPDATE OR DELETE ON knowledge_governance.approval_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
ALTER TABLE knowledge_governance.approval_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_governance.approval_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS approval_records_no_select_yet ON knowledge_governance.approval_records;
CREATE POLICY approval_records_no_select_yet ON knowledge_governance.approval_records FOR SELECT
    USING (false); -- see verification_records note above

-- ----------------------------------------------------------------------------
-- knowledge_governance.knowledge_versions  (UERS ¶263, DSS ¶150)
-- One-to-Many Composition CASCADE from subject entity (UERS ¶268, DSS ¶155).
-- ----------------------------------------------------------------------------
CREATE TABLE knowledge_governance.knowledge_versions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_table_name          TEXT NOT NULL,
    subject_entity_id           UUID NOT NULL,
    change_category             TEXT NOT NULL CHECK (change_category IN ('editorial','semantic','structural')), -- exact three categories named verbatim in UERS ¶263
    content_snapshot            JSONB, -- GAP: "discrete, dated state of an entity's content" (UERS ¶263) implies a content snapshot; shape not specified, stored as JSONB as the least-assumption container
    owning_domain               TEXT NOT NULL DEFAULT 'Knowledge Governance Domain',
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
-- No explicit CASCADE-owning parent FK exists structurally (subject is
-- polymorphic, not a single referenceable table), so "composition CASCADE"
-- (DSS ¶155) cannot be enforced as a real FK constraint here — it would
-- need to be enforced procedurally (a trigger on each subject table's
-- DELETE), which is deferred as Part IX-level work once all subject
-- tables exist. FLAGGED rather than silently dropped.
CREATE INDEX idx_knowledge_versions_subject ON knowledge_governance.knowledge_versions (subject_table_name, subject_entity_id);
CREATE OR REPLACE TRIGGER trg_knowledge_versions_updated_at BEFORE UPDATE ON knowledge_governance.knowledge_versions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_knowledge_versions_audit AFTER INSERT OR UPDATE OR DELETE ON knowledge_governance.knowledge_versions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
ALTER TABLE knowledge_governance.knowledge_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_governance.knowledge_versions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS knowledge_versions_public_select ON knowledge_governance.knowledge_versions;
CREATE POLICY knowledge_versions_public_select ON knowledge_governance.knowledge_versions FOR SELECT
    USING (lifecycle_status IN ('published','active')); -- Metadata classification default (DSS ¶785)

-- ----------------------------------------------------------------------------
-- knowledge_governance.governance_audit_entries  (UERS ¶264, DSS ¶151)
-- No explicit FK named in the Chapter 16 Relationship Register beyond the
-- general governance note (UERS ¶269: "no entity advances a lifecycle
-- stage without a corresponding Governance Audit Entry"). Modeled with the
-- same polymorphic subject discriminator for consistency.
-- ----------------------------------------------------------------------------
CREATE TABLE knowledge_governance.governance_audit_entries (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_table_name          TEXT NOT NULL,
    subject_entity_id           UUID NOT NULL,
    actor_user_id                UUID REFERENCES identity.users(id),
    -- GAP: no action-type/description column specified beyond "immutable
    -- record of a governance action" (UERS ¶264).
    owning_domain               TEXT NOT NULL DEFAULT 'Knowledge Governance Domain',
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
CREATE INDEX idx_governance_audit_entries_subject ON knowledge_governance.governance_audit_entries (subject_table_name, subject_entity_id);
CREATE OR REPLACE TRIGGER trg_governance_audit_entries_updated_at BEFORE UPDATE ON knowledge_governance.governance_audit_entries
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_governance_audit_entries_audit AFTER INSERT OR UPDATE OR DELETE ON knowledge_governance.governance_audit_entries
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
ALTER TABLE knowledge_governance.governance_audit_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_governance.governance_audit_entries FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS governance_audit_entries_no_select_yet ON knowledge_governance.governance_audit_entries;
CREATE POLICY governance_audit_entries_no_select_yet ON knowledge_governance.governance_audit_entries FOR SELECT
    USING (false); -- Audit Data default (DSS ¶786); see verification_records note above
-- [REMOVED PROSE]: 0009 udre schema · SQL
-- ============================================================================
