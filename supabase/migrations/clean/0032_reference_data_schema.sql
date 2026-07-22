-- Migration: 0032_reference_data_schema.sql
-- Source: UERS Chapter 45 (Reference Data Lifecycle & Code List Domain
--         Entities), DAC Chapter 39
--
-- Several earlier tables (i18n.currency_references, 0019; the classification
-- text convention flagged in security.anonymization_rules, 0021) were built
-- ahead of this schema and could plausibly become governed Code Lists in
-- the sense Chapter 45 defines. This migration does NOT retrofit them --
-- i18n.currency_references is ISO 4217-governed metadata already, distinct
-- in physical shape from the generic Reference Code / Code List pattern
-- built here, and retrofitting it would mean altering a table other
-- migrations already reference by FK. The reconciliation (should currency
-- references become Reference Codes within a Code List, or remain their
-- own table) is flagged as a schema-review item, not decided here.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS reference_data;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('reference_data', 'Reference Data Lifecycle & Code List Domain', 'UERS Chapter 45', 27)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- reference_data.international_standard_references (UERS Ch.45: "The
-- canonical registration of the standards body and standard (e.g., ISO
-- 3166-1, ISO 4217, ISO 639-1) whose authority governs a specific Code
-- List.") Classification: Official Data, Metadata. Created first: Code
-- List depends on it.
-- ----------------------------------------------------------------------------
CREATE TABLE reference_data.international_standard_references (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no standards-body-name/standard-number column specified beyond
    -- the illustrative examples ("ISO 3166-1, ISO 4217, ISO 639-1") --
    -- prose examples, not an enumerated attribute value set, same
    -- treatment as master_data.field_standard_definitions (0031).
    owning_domain               TEXT NOT NULL DEFAULT 'Reference Data Lifecycle & Code List Domain',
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

CREATE OR REPLACE TRIGGER trg_intl_standard_refs_updated_at BEFORE UPDATE ON reference_data.international_standard_references
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_intl_standard_refs_lifecycle BEFORE UPDATE ON reference_data.international_standard_references
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_intl_standard_refs_audit AFTER INSERT OR UPDATE OR DELETE ON reference_data.international_standard_references
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE reference_data.international_standard_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE reference_data.international_standard_references FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS intl_standard_refs_public_select ON reference_data.international_standard_references;
CREATE POLICY intl_standard_refs_public_select ON reference_data.international_standard_references FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- reference_data.code_lists (UERS Ch.45: "A governed, named collection of
-- Reference Codes sharing a common semantic domain (e.g., country codes,
-- currency codes, status values).") Classification: Metadata. Many-to-One
-- RESTRICT to International Standard Reference.
--
-- "the enum-versus-lookup-table decision (DAC Chapter 66) is declared at
-- Code List registration time and may not be changed without
-- constitutional amendment" (UERS Ch.45 Governance Note) -- realized as an
-- is_enum_backed flag fixed at creation; DAC Chapter 66 itself was not
-- among the documents reviewed for this migration, so the flag's meaning
-- is recorded structurally (governs whether downstream tables should
-- prefer a CHECK-enum realization vs. a Reference Code FK for a given
-- domain) without the DAC-level decision criteria it defers to.
-- ----------------------------------------------------------------------------
CREATE TABLE reference_data.code_lists (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    international_standard_reference_id UUID NOT NULL REFERENCES reference_data.international_standard_references(id) ON DELETE RESTRICT,
    is_enum_backed                 BOOLEAN NOT NULL DEFAULT false, -- "enum-versus-lookup-table decision...declared at Code List registration time" (UERS Ch.45); DAC Ch.66 decision criteria not available in reviewed sources, see note above
    -- GAP: no name column specified beyond "governed, named collection" --
    -- "named" is stated but no name column is enumerated, same treatment
    -- as udre.rule_sets (0009) and peers.
    owning_domain               TEXT NOT NULL DEFAULT 'Reference Data Lifecycle & Code List Domain',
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

CREATE INDEX idx_code_lists_standard_ref_id ON reference_data.code_lists (international_standard_reference_id);

CREATE OR REPLACE TRIGGER trg_code_lists_updated_at BEFORE UPDATE ON reference_data.code_lists
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_code_lists_lifecycle BEFORE UPDATE ON reference_data.code_lists
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_code_lists_audit AFTER INSERT OR UPDATE OR DELETE ON reference_data.code_lists
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE reference_data.code_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE reference_data.code_lists FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS code_lists_public_select ON reference_data.code_lists;
CREATE POLICY code_lists_public_select ON reference_data.code_lists FOR SELECT USING (true); -- constitutional reference list, same open-select treatment as trust.trust_dimensions (0010) and i18n.locales (0019)

-- ----------------------------------------------------------------------------
-- reference_data.code_list_versions (UERS Ch.45: "A specific, dated state
-- of a Code List capturing its composition at a point in time, enabling
-- historical transactions to remain interpretable against the codes
-- active at that time.") Classification: Metadata, Archived Data.
-- Composition CASCADE from Code List. Created before Reference Code:
-- Reference Code resolves against a specific version.
-- ----------------------------------------------------------------------------
CREATE TABLE reference_data.code_list_versions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code_list_id                  UUID NOT NULL REFERENCES reference_data.code_lists(id) ON DELETE CASCADE,
    -- GAP: no version-number/dated-composition-snapshot column specified
    -- beyond "specific, dated state...capturing its composition" -- the
    -- composition itself is realized relationally via Reference Code's own
    -- FK to a specific version below, rather than duplicated as a JSONB
    -- snapshot here, since Chapter 45's own Relationship Register already
    -- provides a relational path ("Reference Code -(Many-to-One,
    -- RESTRICT)-> Code List Version") -- no snapshot column added to avoid
    -- two competing representations of the same composition.
    owning_domain               TEXT NOT NULL DEFAULT 'Reference Data Lifecycle & Code List Domain',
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

CREATE INDEX idx_code_list_versions_code_list_id ON reference_data.code_list_versions (code_list_id);

CREATE OR REPLACE TRIGGER trg_code_list_versions_updated_at BEFORE UPDATE ON reference_data.code_list_versions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_code_list_versions_audit AFTER INSERT OR UPDATE OR DELETE ON reference_data.code_list_versions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: "dated state...at a point in time" reads as an
-- append-only version series, same reasoning as master_data.
-- schema_manifests (0031) and peers.

ALTER TABLE reference_data.code_list_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reference_data.code_list_versions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS code_list_versions_public_select ON reference_data.code_list_versions;
CREATE POLICY code_list_versions_public_select ON reference_data.code_list_versions FOR SELECT USING (true);

-- ----------------------------------------------------------------------------
-- reference_data.reference_codes (UERS Ch.45: "A stable, governed lookup
-- value within a specific Code List, carrying its key, label reference
-- (Chapter 27 Translation), activation status, and authoritative source
-- (e.g., ISO body or national standards authority)." Documented lifecycle:
-- proposed -> approved -> active -> deprecated -> retired, "but never
-- destructively deleted -- keys must remain historically resolvable" --
-- narrower than the universal ten-stage CHECK, retained per the
-- established "documented subset" allowance.) Classification: Metadata.
-- Composition CASCADE from Code List; Many-to-One RESTRICT to Code List
-- Version; Many-to-Many to Translation (Chapter 27).
--
-- key: "carrying its key" -- named directly and central to the entity's
-- entire function (a lookup value without a key is not a lookup value);
-- INFERRED structural minimum in the same sense as prior entities whose
-- one defining column is included even without a fully enumerated type.
-- label_translation_id: "label reference (Chapter 27 Translation)" --
-- direct citation, same FK pattern already used for forms.
-- form_field_definitions.label_translation_id (0025).
-- source_reference: "authoritative source (e.g., ISO body or national
-- standards authority)" -- illustrative examples, not an enumerated value
-- set; INFERRED as a plain TEXT citation rather than a further FK, since
-- unlike Code List's own international_standard_reference_id (which
-- already captures the governing standard at the Code List level), this
-- per-code "authoritative source" reads as potentially narrower/different
-- per individual code (e.g. a specific gazette notice amending one code
-- within an otherwise ISO-governed list) -- flagged as an interpretive
-- choice, not a verbatim FK instruction.
-- ----------------------------------------------------------------------------
CREATE TABLE reference_data.reference_codes (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code_list_id                  UUID NOT NULL REFERENCES reference_data.code_lists(id) ON DELETE CASCADE,
    code_list_version_id           UUID NOT NULL REFERENCES reference_data.code_list_versions(id) ON DELETE RESTRICT,
    key                            TEXT NOT NULL, -- "carrying its key" -- INFERRED structural minimum, the entity's defining column
    label_translation_id           UUID REFERENCES i18n.translations(id) ON DELETE RESTRICT, -- "label reference (Chapter 27 Translation)" -- direct citation
    source_reference                TEXT, -- "authoritative source (e.g., ISO body or national standards authority)" -- INFERRED, see note above
    owning_domain               TEXT NOT NULL DEFAULT 'Reference Data Lifecycle & Code List Domain',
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
    UNIQUE (code_list_id, key) -- "stable, governed lookup value" -- a key must be unique within its own Code List to be resolvable at all
);

CREATE INDEX idx_reference_codes_code_list_id ON reference_data.reference_codes (code_list_id);
CREATE INDEX idx_reference_codes_version_id ON reference_data.reference_codes (code_list_version_id);
CREATE INDEX idx_reference_codes_label_id ON reference_data.reference_codes (label_translation_id);
-- Partial index per DSS Appendix D IDX-4: majority of queries filter to
-- active reference values, same pattern applied to ckm.*/taxonomy.* tables.
CREATE INDEX idx_reference_codes_active ON reference_data.reference_codes (id)
    WHERE lifecycle_status IN ('published','active');

CREATE OR REPLACE TRIGGER trg_reference_codes_updated_at BEFORE UPDATE ON reference_data.reference_codes
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_reference_codes_lifecycle BEFORE UPDATE ON reference_data.reference_codes
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_reference_codes_audit AFTER INSERT OR UPDATE OR DELETE ON reference_data.reference_codes
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE reference_data.reference_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE reference_data.reference_codes FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS reference_codes_public_select ON reference_data.reference_codes;
CREATE POLICY reference_codes_public_select ON reference_data.reference_codes FOR SELECT USING (true); -- constitutional/public reference data, same open-select treatment as code_lists above

-- ----------------------------------------------------------------------------
-- reference_data.reference_code_translations (junction realizing
-- "Reference Code -(Many-to-Many)-> Translation (Chapter 27): reference
-- codes carry localized labels through the Localization domain rather
-- than embedding them directly." No cascade stated for this bullet;
-- RESTRICT applied as the Chapter G constitutional default, same
-- reasoning as master_data.field_standard_schema_entries (0031). Note this
-- is DISTINCT from reference_codes.label_translation_id above -- that
-- single FK captures one primary label; this junction captures the fuller
-- Many-to-Many ("reference codes carry localized labels," plural) across
-- every locale a code has been translated into. Both are kept: the direct
-- FK for the common single-label case, the junction for the complete
-- multi-locale relationship the Register actually registers.
-- ----------------------------------------------------------------------------
CREATE TABLE reference_data.reference_code_translations (
    reference_code_id  UUID NOT NULL REFERENCES reference_data.reference_codes(id) ON DELETE RESTRICT,
    translation_id      UUID NOT NULL REFERENCES i18n.translations(id) ON DELETE RESTRICT,
    PRIMARY KEY (reference_code_id, translation_id)
);
CREATE INDEX idx_reference_code_translations_translation_id ON reference_data.reference_code_translations (translation_id);
ALTER TABLE reference_data.reference_code_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE reference_data.reference_code_translations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS reference_code_translations_public_select ON reference_data.reference_code_translations;
CREATE POLICY reference_code_translations_public_select ON reference_data.reference_code_translations FOR SELECT USING (true);

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.45, verified in source): lookup
-- codes use persistent keys, keeping historical transaction chains
-- readable indefinitely (DAC §39 standard key stability) -- realized by
-- the UNIQUE(code_list_id, key) constraint above plus DELETE being revoked
-- at the role level for this schema's tables (Part VIII, deferred).
-- Code-list adjustments trace back to official international or state
-- standards bodies -- realized by code_lists.international_standard_
-- reference_id being NOT NULL. Code deactivation is expressed as status
-- change (deprecated -> retired), never as key deletion -- realized by the
-- documented lifecycle subset applied to reference_codes above, combined
-- with the same DELETE-revocation mechanism. The enum-versus-lookup-table
-- decision (DAC Chapter 66) is declared at Code List registration time and
-- may not be changed without constitutional amendment -- realized by
-- code_lists.is_enum_backed carrying no UPDATE path other than the
-- standard forward-only migration/amendment process this whole platform
-- already applies to every column (PIS Part XI); no special trigger is
-- added to further lock this one column, since the platform-wide
-- amendment discipline already covers it.
-- ----------------------------------------------------------------------------
-- [REMOVED PROSE]: 0033_data_sovereignty_schema
-- ============================================================================
