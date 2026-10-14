-- Migration: 0019_i18n_schema.sql
-- Source: DSS Chapter 27 (Localization & Internationalization Schema),
--         DAC Chapter 21
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS i18n;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('i18n', 'Localization & Internationalization Domain', 'UERS Chapter 27', 15)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- i18n.locales (DSS Ch.27: "A governed combination of language (ISO
-- 639-1), country (ISO 3166-1 alpha-2), and formatting convention.")
-- Classification: Metadata. Created first: Translation depends on it.
-- The two ISO codes are named directly and verbatim in the entity
-- description, not invented.
-- ----------------------------------------------------------------------------
CREATE TABLE i18n.locales (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    language_code                CHAR(2) NOT NULL, -- ISO 639-1, named verbatim in DSS Ch.27
    country_code                 CHAR(2) NOT NULL, -- ISO 3166-1 alpha-2, named verbatim in DSS Ch.27
    -- GAP: no formatting-convention column shape given beyond the phrase
    -- itself (date/number/currency display rules are plausible but
    -- unspecified) -- withheld rather than invented.
    owning_domain               TEXT NOT NULL DEFAULT 'Localization & Internationalization Domain',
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
    UNIQUE (language_code, country_code)
);

CREATE OR REPLACE TRIGGER trg_locales_updated_at BEFORE UPDATE ON i18n.locales
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_locales_lifecycle BEFORE UPDATE ON i18n.locales
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_locales_audit AFTER INSERT OR UPDATE OR DELETE ON i18n.locales
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE i18n.locales ENABLE ROW LEVEL SECURITY;
ALTER TABLE i18n.locales FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS locales_public_select ON i18n.locales;
CREATE POLICY locales_public_select ON i18n.locales FOR SELECT USING (true); -- Metadata, constitutional reference list; same open-select treatment as trust.trust_dimensions (0010)

-- ----------------------------------------------------------------------------
-- i18n.translations (DSS Ch.27: "A governed, language-specific rendering
-- of a CKM or Taxonomy entity's text, referencing rather than duplicating
-- the entity's structural key.") Classification: Metadata. Polymorphic
-- source per DSS Part VII's own enumerated Chapter I pattern list (which,
-- unlike analytics.analytical_metrics in 0016, DOES explicitly name
-- "Translation source" as one of the five tables using this pattern --
-- a direct, verified citation, not an inferred extension).
-- ----------------------------------------------------------------------------
CREATE TABLE i18n.translations (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_schema                TEXT NOT NULL,
    source_table                 TEXT NOT NULL,
    source_entity_id              UUID NOT NULL,
    locale_id                    UUID NOT NULL REFERENCES i18n.locales(id) ON DELETE RESTRICT,
    translated_text               TEXT, -- "language-specific rendering of a ... entity's text" is this entity's defining function; INFERRED structural minimum, same reasoning as search.search_index_entries.search_vector (0012)
    owning_domain               TEXT NOT NULL DEFAULT 'Localization & Internationalization Domain',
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
    UNIQUE (source_schema, source_table, source_entity_id, locale_id)
);

CREATE INDEX idx_translations_source ON i18n.translations (source_schema, source_table, source_entity_id);
CREATE INDEX idx_translations_locale_id ON i18n.translations (locale_id);

CREATE OR REPLACE TRIGGER trg_translations_updated_at BEFORE UPDATE ON i18n.translations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_translations_lifecycle BEFORE UPDATE ON i18n.translations
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_translations_audit AFTER INSERT OR UPDATE OR DELETE ON i18n.translations
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

CREATE OR REPLACE FUNCTION enforce_translation_source_exists()
RETURNS TRIGGER AS $$
DECLARE
    found_id UUID;
BEGIN
    EXECUTE format('SELECT id FROM %I.%I WHERE id = $1', NEW.source_schema, NEW.source_table)
        INTO found_id
        USING NEW.source_entity_id;
    IF found_id IS NULL THEN
        RAISE EXCEPTION 'Translation source not found: %.%(%) does not exist (DSS Ch.27 / DSS Part VII Chapter I pattern)',
            NEW.source_schema, NEW.source_table, NEW.source_entity_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_translations_source_exists BEFORE INSERT OR UPDATE ON i18n.translations
    FOR EACH ROW EXECUTE FUNCTION enforce_translation_source_exists();
-- Cascade-on-source-delete ("Many-to-One FK, ON DELETE CASCADE. retired
-- when the source entity is retired," DSS Ch.27) has the same
-- procedural-cascade limitation as every other polymorphic target in this
-- migration set; deferred to the same not-yet-built Part IX reconciliation
-- job, flagged rather than silently unimplemented.

ALTER TABLE i18n.translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE i18n.translations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS translations_public_select ON i18n.translations;
CREATE POLICY translations_public_select ON i18n.translations FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- i18n.currency_references (DSS Ch.27: "A governed ISO 4217 currency
-- identifier used across Fee (Chapter 14) and Fee Transaction (Chapter 34)
-- entities.") Classification: Metadata. No FK named for this table in
-- Chapter 27's Relationship Register; ckm.fees and fees.fee_line_items
-- will reference it once built (fees.fee_line_items is built in 0026 and
-- carries the FK, per the higher-dependency-schema-holds-the-column
-- pattern established in 0011/0013).
-- ----------------------------------------------------------------------------
CREATE TABLE i18n.currency_references (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    iso_4217_code                CHAR(3) NOT NULL UNIQUE, -- ISO 4217, named verbatim in DSS Ch.27
    owning_domain               TEXT NOT NULL DEFAULT 'Localization & Internationalization Domain',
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

CREATE OR REPLACE TRIGGER trg_currency_references_updated_at BEFORE UPDATE ON i18n.currency_references
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_currency_references_lifecycle BEFORE UPDATE ON i18n.currency_references
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_currency_references_audit AFTER INSERT OR UPDATE OR DELETE ON i18n.currency_references
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE i18n.currency_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE i18n.currency_references FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS currency_references_public_select ON i18n.currency_references;
CREATE POLICY currency_references_public_select ON i18n.currency_references FOR SELECT USING (true);

-- ----------------------------------------------------------------------------
-- Constraint & Integrity Notes (DSS Ch.27, verified): every table carries
-- the mandatory universal columns of Part VI; RLS enabled/forced per Part
-- VIII. No Official/Regulated/Audit/Financial classification in this
-- schema, so §56.5 non-destructive immutability does not apply.
-- ----------------------------------------------------------------------------

-- ============================================================================
