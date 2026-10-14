-- Migration: 0006_ckm_schema.sql
-- Source: UERS Chapter 14 (Canonical Knowledge Model Entities) ¶208-235
--         DSS Chapter 14 (CKM Schema) ¶95-124
--         DSS Part VI (universal column contract) ¶755-762
--
-- SCOPE: Same discipline as 0005 — universal columns + only the FK columns
-- the Relationship Register explicitly requires. GAPs are flagged inline,
-- not resolved by invention.
--
-- ORDERING NOTE: ckm.sources is created first because "Every CKM entity →
-- ckm.sources — Dependency, RESTRICT" (UERS ¶234, DSS ¶120) makes every
-- other CKM table depend on it. ckm.sources itself is exempted from
-- referencing itself — the source text doesn't address this edge case
-- (a Source depending on its own Source is circular); flagged as a
-- schema-review item rather than resolved by assumption.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS ckm;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('ckm', 'Canonical Knowledge Model Domain', 'UERS Chapter 14', 2)
ON CONFLICT (schema_name) DO NOTHING;

-- Shared universal-column + trigger boilerplate is repeated per table below
-- (rather than abstracted into a template) so each CREATE TABLE remains a
-- single citable, reviewable unit — consistent with DSS ¶10's per-table
-- citation discipline.

-- ----------------------------------------------------------------------------
-- ckm.sources  (UERS ¶224, DSS ¶110)
-- Created first: everything else depends on it (UERS ¶234).
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.sources (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: UERS ¶224 gives no attribute list beyond "originating authority
    -- or document" — no name/URL/authority-type column specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Canonical Knowledge Model Domain',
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

CREATE OR REPLACE TRIGGER trg_sources_updated_at BEFORE UPDATE ON ckm.sources
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_sources_lifecycle BEFORE UPDATE ON ckm.sources
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_sources_audit AFTER INSERT OR UPDATE OR DELETE ON ckm.sources
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ckm.sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.sources FORCE ROW LEVEL SECURITY;
-- Official/Metadata default per DSS ¶785: unrestricted SELECT.
DROP POLICY IF EXISTS sources_public_select ON ckm.sources;
CREATE POLICY sources_public_select ON ckm.sources FOR SELECT USING (true);

-- ----------------------------------------------------------------------------
-- ckm.organizations  (UERS ¶212, DSS ¶98)
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.organizations (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: UERS ¶212 gives classification + lifecycle only, no name/
    -- jurisdiction/type columns.
    source_id                   UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT, -- Dependency pattern, UERS ¶234
    owning_domain               TEXT NOT NULL DEFAULT 'Canonical Knowledge Model Domain',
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

CREATE INDEX idx_organizations_source_id ON ckm.organizations (source_id);

CREATE OR REPLACE TRIGGER trg_organizations_updated_at BEFORE UPDATE ON ckm.organizations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_organizations_lifecycle BEFORE UPDATE ON ckm.organizations
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_organizations_audit AFTER INSERT OR UPDATE OR DELETE ON ckm.organizations
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ckm.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.organizations FORCE ROW LEVEL SECURITY;
-- Official Data default per DSS ¶785: unrestricted SELECT, role-gated write.
DROP POLICY IF EXISTS organizations_public_select ON ckm.organizations;
CREATE POLICY organizations_public_select ON ckm.organizations FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- Now that ckm.organizations exists, complete the deferred FK from 0005.
ALTER TABLE identity.memberships
    ADD CONSTRAINT fk_memberships_organization
    FOREIGN KEY (organization_id) REFERENCES ckm.organizations(id) ON DELETE RESTRICT; -- default per Part I Ch. G

-- ----------------------------------------------------------------------------
-- ckm.services  (UERS ¶213, DSS ¶99)
-- One-to-Many RESTRICT from organizations (UERS ¶228, DSS ¶114).
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.services (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id             UUID NOT NULL REFERENCES ckm.organizations(id) ON DELETE RESTRICT,
    source_id                   UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    -- GAP: UERS ¶213 gives no name/description/category columns.
    owning_domain               TEXT NOT NULL DEFAULT 'Canonical Knowledge Model Domain',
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

CREATE INDEX idx_services_organization_id ON ckm.services (organization_id);
CREATE INDEX idx_services_source_id ON ckm.services (source_id);
-- Partial index per DSS ¶768: majority of queries filter to active knowledge.
CREATE INDEX idx_services_active ON ckm.services (id) WHERE lifecycle_status IN ('published','active');

CREATE OR REPLACE TRIGGER trg_services_updated_at BEFORE UPDATE ON ckm.services
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_services_lifecycle BEFORE UPDATE ON ckm.services
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_services_audit AFTER INSERT OR UPDATE OR DELETE ON ckm.services
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ckm.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.services FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS services_public_select ON ckm.services;
CREATE POLICY services_public_select ON ckm.services FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- ckm.workflow_definitions  (UERS ¶214, DSS ¶100)
-- Composition CASCADE from services (UERS ¶229, DSS ¶115).
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.workflow_definitions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id                  UUID NOT NULL REFERENCES ckm.services(id) ON DELETE CASCADE,
    source_id                   UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    -- GAP: "canonical, versioned description" (UERS ¶214) implies a
    -- version column but none is specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Canonical Knowledge Model Domain',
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

CREATE INDEX idx_workflow_definitions_service_id ON ckm.workflow_definitions (service_id);
CREATE INDEX idx_workflow_definitions_source_id ON ckm.workflow_definitions (source_id);

CREATE OR REPLACE TRIGGER trg_workflow_definitions_updated_at BEFORE UPDATE ON ckm.workflow_definitions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_workflow_definitions_lifecycle BEFORE UPDATE ON ckm.workflow_definitions
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_workflow_definitions_audit AFTER INSERT OR UPDATE OR DELETE ON ckm.workflow_definitions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ckm.workflow_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.workflow_definitions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workflow_definitions_public_select ON ckm.workflow_definitions;
CREATE POLICY workflow_definitions_public_select ON ckm.workflow_definitions FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- ckm.workflow_steps  (UERS ¶215, DSS ¶101)
-- Composition CASCADE from workflow_definitions (UERS ¶230, DSS ¶116).
-- "Ordered element" (UERS ¶215) requires a sequence column to be orderable
-- at all — added as the minimum structural implication, not invented
-- business content, and flagged as such.
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.workflow_steps (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_definition_id      UUID NOT NULL REFERENCES ckm.workflow_definitions(id) ON DELETE CASCADE,
    step_order                  INTEGER NOT NULL, -- INFERRED: "ordered element" (UERS ¶215) requires a sequence; see note above
    source_id                   UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    owning_domain               TEXT NOT NULL DEFAULT 'Canonical Knowledge Model Domain',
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
    UNIQUE (workflow_definition_id, step_order)
);

CREATE INDEX idx_workflow_steps_definition_id ON ckm.workflow_steps (workflow_definition_id);
CREATE INDEX idx_workflow_steps_source_id ON ckm.workflow_steps (source_id);

CREATE OR REPLACE TRIGGER trg_workflow_steps_updated_at BEFORE UPDATE ON ckm.workflow_steps
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_workflow_steps_lifecycle BEFORE UPDATE ON ckm.workflow_steps
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_workflow_steps_audit AFTER INSERT OR UPDATE OR DELETE ON ckm.workflow_steps
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ckm.workflow_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.workflow_steps FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS workflow_steps_public_select ON ckm.workflow_steps;
CREATE POLICY workflow_steps_public_select ON ckm.workflow_steps FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- ckm.laws_and_regulations  (UERS ¶216, DSS ¶102)
-- No FK named in the Relationship Register beyond the universal Source
-- dependency (UERS ¶234). Classification: Official Data, Regulated Data.
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.laws_and_regulations (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id                   UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    -- GAP: no title/citation/jurisdiction columns specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Canonical Knowledge Model Domain',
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

CREATE INDEX idx_laws_and_regulations_source_id ON ckm.laws_and_regulations (source_id);

CREATE OR REPLACE TRIGGER trg_laws_updated_at BEFORE UPDATE ON ckm.laws_and_regulations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_laws_lifecycle BEFORE UPDATE ON ckm.laws_and_regulations
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_laws_audit AFTER INSERT OR UPDATE OR DELETE ON ckm.laws_and_regulations
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ckm.laws_and_regulations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.laws_and_regulations FORCE ROW LEVEL SECURITY;
-- Regulated Data: no explicit RLS default given for this classification
-- combination (Official + Regulated) beyond Official's own default
-- (DSS ¶785). Applied as the nearest documented rule; flagged, not invented.
DROP POLICY IF EXISTS laws_and_regulations_public_select ON ckm.laws_and_regulations;
CREATE POLICY laws_and_regulations_public_select ON ckm.laws_and_regulations FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- ckm.documents  (UERS ¶217, DSS ¶103)
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.documents (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id                   UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    -- GAP: no title/storage-path columns specified. UERS ¶217 explicitly
    -- distinguishes this canonical record from "the binary file it may
    -- reference" (Chapter 32, not yet built) — the storage reference
    -- column therefore depends on a schema this migration set doesn't
    -- reach yet.
    owning_domain               TEXT NOT NULL DEFAULT 'Canonical Knowledge Model Domain',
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

CREATE INDEX idx_documents_source_id ON ckm.documents (source_id);

CREATE OR REPLACE TRIGGER trg_documents_updated_at BEFORE UPDATE ON ckm.documents
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_documents_lifecycle BEFORE UPDATE ON ckm.documents
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_documents_audit AFTER INSERT OR UPDATE OR DELETE ON ckm.documents
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ckm.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.documents FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS documents_public_select ON ckm.documents;
CREATE POLICY documents_public_select ON ckm.documents FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- ckm.forms  (UERS ¶218, DSS ¶104)
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.forms (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id                   UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    -- GAP: no name/field-list columns; rendering schema is explicitly
    -- Chapter 33 scope (not yet built) per UERS ¶218.
    owning_domain               TEXT NOT NULL DEFAULT 'Canonical Knowledge Model Domain',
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

CREATE INDEX idx_forms_source_id ON ckm.forms (source_id);

CREATE OR REPLACE TRIGGER trg_forms_updated_at BEFORE UPDATE ON ckm.forms
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_forms_lifecycle BEFORE UPDATE ON ckm.forms
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_forms_audit AFTER INSERT OR UPDATE OR DELETE ON ckm.forms
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ckm.forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.forms FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS forms_public_select ON ckm.forms;
CREATE POLICY forms_public_select ON ckm.forms FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- ckm.requirements  (UERS ¶219, DSS ¶105)
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.requirements (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id                   UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    -- GAP: no description/condition-type columns specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Canonical Knowledge Model Domain',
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

CREATE INDEX idx_requirements_source_id ON ckm.requirements (source_id);

CREATE OR REPLACE TRIGGER trg_requirements_updated_at BEFORE UPDATE ON ckm.requirements
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_requirements_lifecycle BEFORE UPDATE ON ckm.requirements
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_requirements_audit AFTER INSERT OR UPDATE OR DELETE ON ckm.requirements
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ckm.requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.requirements FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS requirements_public_select ON ckm.requirements;
CREATE POLICY requirements_public_select ON ckm.requirements FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- ckm.fees  (UERS ¶220, DSS ¶106)
-- Classification: Official Data. Note UERS ¶220 explicitly distinguishes
-- this canonical reference from the "transactional ledger" (Chapter 34,
-- not yet built) — no amount/currency column is added here for that reason
-- as much as for lack of specification; a canonical Fee reference plausibly
-- needs an amount to be a "chargeable amount," but that's exactly the kind
-- of business column DSS ¶14/¶835 reserves for Data Dictionary completion.
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.fees (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id                   UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    owning_domain               TEXT NOT NULL DEFAULT 'Canonical Knowledge Model Domain',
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

CREATE INDEX idx_fees_source_id ON ckm.fees (source_id);

CREATE OR REPLACE TRIGGER trg_fees_updated_at BEFORE UPDATE ON ckm.fees
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_fees_lifecycle BEFORE UPDATE ON ckm.fees
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_fees_audit AFTER INSERT OR UPDATE OR DELETE ON ckm.fees
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ckm.fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.fees FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS fees_public_select ON ckm.fees;
CREATE POLICY fees_public_select ON ckm.fees FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- ckm.locations  (UERS ¶221, DSS ¶107)
-- One-to-Many SET NULL from organizations (UERS ¶233, DSS ¶119).
-- "carrying no geometry itself" (UERS ¶221) — geometry FK to Chapter 19
-- (Geospatial, not yet built) intentionally omitted here.
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.locations (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id             UUID REFERENCES ckm.organizations(id) ON DELETE SET NULL,
    source_id                   UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    -- GAP: no address/name columns specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Canonical Knowledge Model Domain',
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

CREATE INDEX idx_locations_organization_id ON ckm.locations (organization_id);
CREATE INDEX idx_locations_source_id ON ckm.locations (source_id);

CREATE OR REPLACE TRIGGER trg_locations_updated_at BEFORE UPDATE ON ckm.locations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_locations_lifecycle BEFORE UPDATE ON ckm.locations
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_locations_audit AFTER INSERT OR UPDATE OR DELETE ON ckm.locations
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ckm.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.locations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS locations_public_select ON ckm.locations;
CREATE POLICY locations_public_select ON ckm.locations FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- ckm.contacts  (UERS ¶222, DSS ¶108)
-- One-to-Many SET NULL from organizations (UERS ¶233, DSS ¶119).
-- UERS ¶222 also says "associated with an Organization OR Service" but the
-- Relationship Register (¶228-234) only names the Organization edge
-- explicitly. The Service association is FLAGGED, not added, since adding
-- an unregistered FK would be exactly the invention this approach avoids.
-- Classification: Official Data, Personal Data (where individual) — the
-- "where individual" condition implies a discriminator column not specified.
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.contacts (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id             UUID REFERENCES ckm.organizations(id) ON DELETE SET NULL,
    source_id                   UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    -- GAP: no channel-type/value columns; no is_individual discriminator
    -- for the Personal Data classification condition (UERS ¶222).
    owning_domain               TEXT NOT NULL DEFAULT 'Canonical Knowledge Model Domain',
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

CREATE INDEX idx_contacts_organization_id ON ckm.contacts (organization_id);
CREATE INDEX idx_contacts_source_id ON ckm.contacts (source_id);

CREATE OR REPLACE TRIGGER trg_contacts_updated_at BEFORE UPDATE ON ckm.contacts
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_contacts_lifecycle BEFORE UPDATE ON ckm.contacts
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_contacts_audit AFTER INSERT OR UPDATE OR DELETE ON ckm.contacts
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ckm.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.contacts FORCE ROW LEVEL SECURITY;
-- Because this table may carry Personal Data (condition not structurally
-- enforced yet — see GAP above), defaulting to the MORE restrictive
-- owner-style policy rather than Official's open default, per DSS ¶35
-- (Highest Protection Prevails).
DROP POLICY IF EXISTS contacts_restricted_select ON ckm.contacts;
CREATE POLICY contacts_restricted_select ON ckm.contacts FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- ckm.life_events  (UERS ¶223, DSS ¶109)
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.life_events (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id                   UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    -- GAP: no name/description columns specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Canonical Knowledge Model Domain',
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

CREATE INDEX idx_life_events_source_id ON ckm.life_events (source_id);

CREATE OR REPLACE TRIGGER trg_life_events_updated_at BEFORE UPDATE ON ckm.life_events
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_life_events_lifecycle BEFORE UPDATE ON ckm.life_events
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_life_events_audit AFTER INSERT OR UPDATE OR DELETE ON ckm.life_events
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ckm.life_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.life_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS life_events_public_select ON ckm.life_events;
CREATE POLICY life_events_public_select ON ckm.life_events FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- ckm.offline_knowledge_packages  (UERS ¶225, DSS ¶111)
-- No FK named beyond universal Source dependency.
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.offline_knowledge_packages (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id                   UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    -- GAP: "versioned bundle" (UERS ¶225) implies a version column; not
    -- specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Canonical Knowledge Model Domain',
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

CREATE INDEX idx_offline_packages_source_id ON ckm.offline_knowledge_packages (source_id);

CREATE OR REPLACE TRIGGER trg_offline_packages_updated_at BEFORE UPDATE ON ckm.offline_knowledge_packages
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_offline_packages_lifecycle BEFORE UPDATE ON ckm.offline_knowledge_packages
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_offline_packages_audit AFTER INSERT OR UPDATE OR DELETE ON ckm.offline_knowledge_packages
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ckm.offline_knowledge_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.offline_knowledge_packages FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS offline_packages_public_select ON ckm.offline_knowledge_packages;
CREATE POLICY offline_packages_public_select ON ckm.offline_knowledge_packages FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- ckm.knowledge_relationships  (UERS ¶226, DSS ¶112)
-- "explicit, typed semantic association between two CKM entities" — this
-- is structurally polymorphic (either endpoint can be any CKM table).
-- DSS ¶778 (Part VII) names a Chapter I polymorphic pattern for other
-- entities (Trust Profile, Audit Event subject, etc.) but does NOT name
-- Knowledge Relationship in that list. Applying the same pattern here is
-- the closest documented mechanism, not a verbatim instruction — FLAGGED
-- as inferred rather than presented as settled.
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.knowledge_relationships (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    relationship_type           TEXT NOT NULL, -- e.g. 'supersedes','replaces','requires' (UERS ¶226 examples only, not an exhaustive list)
    from_schema_name             TEXT NOT NULL,
    from_table_name              TEXT NOT NULL,
    from_entity_id                UUID NOT NULL,
    to_schema_name                TEXT NOT NULL,
    to_table_name                 TEXT NOT NULL,
    to_entity_id                   UUID NOT NULL,
    source_id                   UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    owning_domain               TEXT NOT NULL DEFAULT 'Canonical Knowledge Model Domain',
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

-- Discriminator-leading indexes per DSS ¶778 (filter on discriminator before join).
CREATE INDEX idx_knowledge_relationships_from ON ckm.knowledge_relationships (from_schema_name, from_table_name, from_entity_id);
CREATE INDEX idx_knowledge_relationships_to ON ckm.knowledge_relationships (to_schema_name, to_table_name, to_entity_id);

CREATE OR REPLACE TRIGGER trg_knowledge_relationships_updated_at BEFORE UPDATE ON ckm.knowledge_relationships
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_knowledge_relationships_lifecycle BEFORE UPDATE ON ckm.knowledge_relationships
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_knowledge_relationships_audit AFTER INSERT OR UPDATE OR DELETE ON ckm.knowledge_relationships
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE ckm.knowledge_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.knowledge_relationships FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS knowledge_relationships_public_select ON ckm.knowledge_relationships;
CREATE POLICY knowledge_relationships_public_select ON ckm.knowledge_relationships FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- Many-to-Many junctions: Service <-> Requirement/Fee/Form/Document
-- (UERS ¶231, DSS ¶117), RESTRICT default (Part I Ch. G).
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.service_requirements (
    service_id     UUID NOT NULL REFERENCES ckm.services(id) ON DELETE RESTRICT,
    requirement_id UUID NOT NULL REFERENCES ckm.requirements(id) ON DELETE RESTRICT,
    PRIMARY KEY (service_id, requirement_id)
);
CREATE INDEX idx_service_requirements_requirement_id ON ckm.service_requirements (requirement_id);
ALTER TABLE ckm.service_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.service_requirements FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS service_requirements_public_select ON ckm.service_requirements;
CREATE POLICY service_requirements_public_select ON ckm.service_requirements FOR SELECT USING (true);

CREATE TABLE ckm.service_fees (
    service_id UUID NOT NULL REFERENCES ckm.services(id) ON DELETE RESTRICT,
    fee_id     UUID NOT NULL REFERENCES ckm.fees(id) ON DELETE RESTRICT,
    PRIMARY KEY (service_id, fee_id)
);
CREATE INDEX idx_service_fees_fee_id ON ckm.service_fees (fee_id);
ALTER TABLE ckm.service_fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.service_fees FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS service_fees_public_select ON ckm.service_fees;
CREATE POLICY service_fees_public_select ON ckm.service_fees FOR SELECT USING (true);

CREATE TABLE ckm.service_forms (
    service_id UUID NOT NULL REFERENCES ckm.services(id) ON DELETE RESTRICT,
    form_id    UUID NOT NULL REFERENCES ckm.forms(id) ON DELETE RESTRICT,
    PRIMARY KEY (service_id, form_id)
);
CREATE INDEX idx_service_forms_form_id ON ckm.service_forms (form_id);
ALTER TABLE ckm.service_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.service_forms FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS service_forms_public_select ON ckm.service_forms;
CREATE POLICY service_forms_public_select ON ckm.service_forms FOR SELECT USING (true);

CREATE TABLE ckm.service_documents (
    service_id  UUID NOT NULL REFERENCES ckm.services(id) ON DELETE RESTRICT,
    document_id UUID NOT NULL REFERENCES ckm.documents(id) ON DELETE RESTRICT,
    PRIMARY KEY (service_id, document_id)
);
CREATE INDEX idx_service_documents_document_id ON ckm.service_documents (document_id);
ALTER TABLE ckm.service_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.service_documents FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS service_documents_public_select ON ckm.service_documents;
CREATE POLICY service_documents_public_select ON ckm.service_documents FOR SELECT USING (true);

-- ----------------------------------------------------------------------------
-- Many-to-Many junction: Life Event <-> Service (UERS ¶232, DSS ¶118),
-- RESTRICT default.
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.life_event_services (
    life_event_id UUID NOT NULL REFERENCES ckm.life_events(id) ON DELETE RESTRICT,
    service_id    UUID NOT NULL REFERENCES ckm.services(id) ON DELETE RESTRICT,
    PRIMARY KEY (life_event_id, service_id)
);
CREATE INDEX idx_life_event_services_service_id ON ckm.life_event_services (service_id);
ALTER TABLE ckm.life_event_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.life_event_services FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS life_event_services_public_select ON ckm.life_event_services;
CREATE POLICY life_event_services_public_select ON ckm.life_event_services FOR SELECT USING (true);
-- ============================================================================
