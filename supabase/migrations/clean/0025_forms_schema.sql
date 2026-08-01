-- Migration: 0025_forms_schema.sql
-- Source: DSS Chapter 33 (Form Generation Engine Schema), DAC Chapter 27
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS forms;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('forms', 'Form Generation Engine Domain', 'UERS Chapter 33', 21)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- forms.form_schemas (DSS Ch.33: "A versioned, JSONB-validated definition
-- of a digital government form's field structure, input rules, and
-- validation constraints.") Classification: Official Data, Metadata.
-- Documented lifecycle subset: draft -> validated -> published -> active ->
-- superseded -> retired (narrower than the universal ten-stage CHECK,
-- retained per the established "documented subset" allowance).
-- Many-to-One RESTRICT to the canonical ckm.forms it renders.
-- ----------------------------------------------------------------------------
CREATE TABLE forms.form_schemas (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ckm_form_id                  UUID NOT NULL REFERENCES ckm.forms(id) ON DELETE RESTRICT,
    schema_definition              JSONB, -- "JSONB-validated definition of...field structure" -- direct citation, not inferred
    owning_domain               TEXT NOT NULL DEFAULT 'Form Generation Engine Domain',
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

CREATE INDEX idx_form_schemas_ckm_form_id ON forms.form_schemas (ckm_form_id);
CREATE INDEX idx_form_schemas_definition ON forms.form_schemas USING GIN (schema_definition);

CREATE OR REPLACE TRIGGER trg_form_schemas_updated_at BEFORE UPDATE ON forms.form_schemas
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_form_schemas_lifecycle BEFORE UPDATE ON forms.form_schemas
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_form_schemas_audit AFTER INSERT OR UPDATE OR DELETE ON forms.form_schemas
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE forms.form_schemas ENABLE ROW LEVEL SECURITY;
ALTER TABLE forms.form_schemas FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS form_schemas_public_select ON forms.form_schemas;
CREATE POLICY form_schemas_public_select ON forms.form_schemas FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- forms.form_field_definitions (DSS Ch.33: "A constituent field within a
-- Form Schema, carrying its label reference, data type constraint,
-- validation rule, and required/optional classification.") Classification:
-- Official Data, Metadata. Composition CASCADE from Form Schema.
-- ----------------------------------------------------------------------------
CREATE TABLE forms.form_field_definitions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    form_schema_id                UUID NOT NULL REFERENCES forms.form_schemas(id) ON DELETE CASCADE,
    label_translation_id          UUID REFERENCES i18n.translations(id) ON DELETE RESTRICT, -- "label reference" -- INFERRED FK to the Localization domain's own governed label mechanism, consistent with reference_data.reference_codes' i18n linkage pattern (0037 planned)
    data_type                     TEXT, -- "data type constraint" -- named directly, no enumerated value set given
    is_required                    BOOLEAN NOT NULL DEFAULT false, -- "required/optional classification" -- named directly
    owning_domain               TEXT NOT NULL DEFAULT 'Form Generation Engine Domain',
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

CREATE INDEX idx_form_field_definitions_schema_id ON forms.form_field_definitions (form_schema_id);
CREATE INDEX idx_form_field_definitions_label_id ON forms.form_field_definitions (label_translation_id);

CREATE OR REPLACE TRIGGER trg_form_field_definitions_updated_at BEFORE UPDATE ON forms.form_field_definitions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_form_field_definitions_lifecycle BEFORE UPDATE ON forms.form_field_definitions
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_form_field_definitions_audit AFTER INSERT OR UPDATE OR DELETE ON forms.form_field_definitions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE forms.form_field_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE forms.form_field_definitions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS form_field_definitions_public_select ON forms.form_field_definitions;
CREATE POLICY form_field_definitions_public_select ON forms.form_field_definitions FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- forms.form_submissions (DSS Ch.33: "A citizen-originated, validated
-- instance of a completed Form Schema, bound to the specific schema
-- version active at submission time.") Classification: Personal Data,
-- Operational Data. "Locks to the schema version active at submission time
-- and may never be reinterpreted against a later version" (DSS Ch.33) --
-- realized simply as a direct FK to the specific forms.form_schemas row
-- (already a specific version, not a mutable "current" pointer), which is
-- the natural way a foreign key already provides this guarantee.
-- ----------------------------------------------------------------------------
CREATE TABLE forms.form_submissions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    form_schema_id                UUID NOT NULL REFERENCES forms.form_schemas(id) ON DELETE RESTRICT,
    user_id                      UUID REFERENCES identity.users(id) ON DELETE SET NULL, -- "a submission may be anonymized on request" (DSS Ch.33)
    submitted_field_values         JSONB, -- "completed Form Schema" instance -- INFERRED least-assumption container for the citizen's actual answers, same reasoning as prior JSONB payload columns
    owning_domain               TEXT NOT NULL DEFAULT 'Form Generation Engine Domain',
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

CREATE INDEX idx_form_submissions_schema_id ON forms.form_submissions (form_schema_id);
CREATE INDEX idx_form_submissions_user_id ON forms.form_submissions (user_id);
CREATE INDEX idx_form_submissions_values ON forms.form_submissions USING GIN (submitted_field_values);

CREATE OR REPLACE TRIGGER trg_form_submissions_updated_at BEFORE UPDATE ON forms.form_submissions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_form_submissions_lifecycle BEFORE UPDATE ON forms.form_submissions
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_form_submissions_audit AFTER INSERT OR UPDATE OR DELETE ON forms.form_submissions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE forms.form_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE forms.form_submissions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS form_submissions_owner_select ON forms.form_submissions;
CREATE POLICY form_submissions_owner_select ON forms.form_submissions FOR SELECT
    USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- forms.form_revisions (DSS Ch.33: "A record of a change to a published
-- Form Schema, distinguishing editorial changes (non-breaking) from
-- structural changes (requiring a new schema version).") Classification:
-- Audit Data, Metadata. Many-to-One RESTRICT to Form Schema.
-- ----------------------------------------------------------------------------
CREATE TABLE forms.form_revisions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    form_schema_id                UUID NOT NULL REFERENCES forms.form_schemas(id) ON DELETE RESTRICT,
    change_category                 TEXT NOT NULL CHECK (change_category IN ('editorial','structural')), -- exact two categories named verbatim in DSS Ch.33
    owning_domain               TEXT NOT NULL DEFAULT 'Form Generation Engine Domain',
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

CREATE INDEX idx_form_revisions_schema_id ON forms.form_revisions (form_schema_id);

CREATE OR REPLACE TRIGGER trg_form_revisions_updated_at BEFORE UPDATE ON forms.form_revisions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_form_revisions_audit AFTER INSERT OR UPDATE OR DELETE ON forms.form_revisions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: "revisions accumulate against a schema version
-- without overwriting it" (DSS Ch.33) reads append-only.

ALTER TABLE forms.form_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE forms.form_revisions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS form_revisions_no_select_yet ON forms.form_revisions;
CREATE POLICY form_revisions_no_select_yet ON forms.form_revisions FOR SELECT
    USING (false); -- Audit Data component, closed default pending Part VIII role provisioning

-- ----------------------------------------------------------------------------
-- Constraint & Integrity Notes (DSS Ch.33, verified): Official/Regulated-
-- adjacent tables (form_schemas, form_field_definitions) and form_revisions
-- (Audit) are subject to §56.5 non-destructive immutability: DELETE
-- revoked at the role level (Part VIII, deferred).
-- ----------------------------------------------------------------------------
-- [REMOVED PROSE]: 0026 fees schema · SQL
-- ============================================================================
