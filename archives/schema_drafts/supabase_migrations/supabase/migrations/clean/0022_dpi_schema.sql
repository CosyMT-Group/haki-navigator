-- Migration: 0022_dpi_schema.sql
-- Source: DSS Chapter 30 (Digital Public Infrastructure Schema), DAC Ch.24
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS dpi;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('dpi', 'Digital Public Infrastructure Domain', 'UERS Chapter 30', 18)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- dpi.dpi_standard_references (DSS Ch.30: "The canonical registration of
-- an open international architecture standard (e.g., X-Road, MOSIP,
-- GovStack) with which the platform is aligned, including its version and
-- applicable jurisdiction.") Classification: Official Data, Metadata.
-- Created first: everything else depends on it.
-- ----------------------------------------------------------------------------
CREATE TABLE dpi.dpi_standard_references (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no name/version/jurisdiction columns enumerated beyond the
    -- entity description's own illustrative examples (X-Road, MOSIP,
    -- GovStack) -- same "prose example, not enumerated attribute" treatment
    -- as geospatial.spatial_boundaries (0011).
    owning_domain               TEXT NOT NULL DEFAULT 'Digital Public Infrastructure Domain',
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

CREATE OR REPLACE TRIGGER trg_dpi_standard_refs_updated_at BEFORE UPDATE ON dpi.dpi_standard_references
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_dpi_standard_refs_lifecycle BEFORE UPDATE ON dpi.dpi_standard_references
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_dpi_standard_refs_audit AFTER INSERT OR UPDATE OR DELETE ON dpi.dpi_standard_references
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE dpi.dpi_standard_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE dpi.dpi_standard_references FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS dpi_standard_refs_public_select ON dpi.dpi_standard_references;
CREATE POLICY dpi_standard_refs_public_select ON dpi.dpi_standard_references FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- dpi.dpi_conformance_records (DSS Ch.30: "A governed attestation that a
-- specific platform interface or schema pattern satisfies a declared DPI
-- Standard Reference, produced through conformance testing.")
-- Classification: Audit Data, Official Data. The "platform interface or
-- schema pattern" subject is polymorphic per DSS Part III Chapter 55's
-- direct citation: "dpi.dpi_conformance_records.organization_or_service_id
-- (polymorphic) -> ckm.organizations/ckm.services, ON DELETE RESTRICT" --
-- narrower than the entity description's own prose, since Part III
-- specifically names organizations/services as the realized target set
-- rather than an open "interface or schema pattern" notion; followed here
-- as the more specific, physically-realizable citation.
-- ----------------------------------------------------------------------------
CREATE TABLE dpi.dpi_conformance_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dpi_standard_reference_id    UUID NOT NULL REFERENCES dpi.dpi_standard_references(id) ON DELETE RESTRICT,
    organization_id              UUID REFERENCES ckm.organizations(id) ON DELETE RESTRICT,
    service_id                   UUID REFERENCES ckm.services(id) ON DELETE RESTRICT,
    owning_domain               TEXT NOT NULL DEFAULT 'Digital Public Infrastructure Domain',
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
    CONSTRAINT chk_dpi_conformance_records_single_target CHECK (
        (organization_id IS NOT NULL AND service_id IS NULL) OR
        (organization_id IS NULL AND service_id IS NOT NULL)
    ) -- DSS Part III's "organizations/services" reads as either/or, no "e.g." qualifier; same exactly-one pattern as emergency.incidents (0015)
);

CREATE INDEX idx_dpi_conformance_records_standard_id ON dpi.dpi_conformance_records (dpi_standard_reference_id);
CREATE INDEX idx_dpi_conformance_records_org_id ON dpi.dpi_conformance_records (organization_id);
CREATE INDEX idx_dpi_conformance_records_service_id ON dpi.dpi_conformance_records (service_id);

CREATE OR REPLACE TRIGGER trg_dpi_conformance_records_updated_at BEFORE UPDATE ON dpi.dpi_conformance_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_dpi_conformance_records_audit AFTER INSERT OR UPDATE OR DELETE ON dpi.dpi_conformance_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: Audit-classified attestation record, append-only
-- reasoning consistent with the rest of this migration set.

ALTER TABLE dpi.dpi_conformance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE dpi.dpi_conformance_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS dpi_conformance_records_public_select ON dpi.dpi_conformance_records;
CREATE POLICY dpi_conformance_records_public_select ON dpi.dpi_conformance_records FOR SELECT
    USING (true); -- Official Data component; conformance attestations are meant to be publicly verifiable per DAC Ch.24's transparency framing -- flagged as inferred, not verbatim

-- ----------------------------------------------------------------------------
-- dpi.public_certificates (DSS Ch.30: "A digitally signed, verifiable
-- credential issued or recognized by the platform in accordance with an
-- applicable DPI Standard, carrying its own signature and expiry.")
-- Classification: Official Data, Regulated Data.
-- ----------------------------------------------------------------------------
CREATE TABLE dpi.public_certificates (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dpi_standard_reference_id    UUID NOT NULL REFERENCES dpi.dpi_standard_references(id) ON DELETE RESTRICT,
    -- GAP: no signature/expiry column specified beyond "carrying its own
    -- signature and expiry" -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Digital Public Infrastructure Domain',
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

CREATE INDEX idx_public_certificates_standard_id ON dpi.public_certificates (dpi_standard_reference_id);

CREATE OR REPLACE TRIGGER trg_public_certificates_updated_at BEFORE UPDATE ON dpi.public_certificates
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_public_certificates_lifecycle BEFORE UPDATE ON dpi.public_certificates
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_public_certificates_audit AFTER INSERT OR UPDATE OR DELETE ON dpi.public_certificates
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE dpi.public_certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE dpi.public_certificates FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS public_certificates_public_select ON dpi.public_certificates;
CREATE POLICY public_certificates_public_select ON dpi.public_certificates FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- dpi.national_identity_token_mappings (DSS Ch.30: "The governed
-- association between a nationally issued digital identity assertion and
-- an internal User or Organization, established through cryptographically
-- verified exchange.") Classification: Sensitive Personal Data, Regulated
-- Data. DSS Ch.30's own relationship bullet narrows this to "-> identity.
-- users -- Many-to-One FK, ON DELETE RESTRICT" only (the Organization leg
-- named in the entity's prose description does not appear in the
-- Relationship Register bullet) -- followed here as the more specific,
-- registered relationship, same discipline as ckm.contacts' withheld
-- Service FK (0006).
--
-- One-to-One CASCADE from Public Certificate: "Public Certificate
-- -(One-to-One, CASCADE)-> National Identity Token Mapping where the
-- certificate is the verifiable proof of the mapping" (DSS Ch.30).
-- ----------------------------------------------------------------------------
CREATE TABLE dpi.national_identity_token_mappings (
    id                          UUID PRIMARY KEY REFERENCES dpi.public_certificates(id) ON DELETE CASCADE, -- shared-primary-key realization of the cited One-to-One Composition, per Chapter F pattern
    user_id                     UUID NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT,
    -- GAP: no assertion-payload column specified beyond "nationally issued
    -- digital identity assertion" -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Digital Public Infrastructure Domain',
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

CREATE INDEX idx_national_identity_token_mappings_user_id ON dpi.national_identity_token_mappings (user_id);

CREATE OR REPLACE TRIGGER trg_national_identity_token_mappings_updated_at BEFORE UPDATE ON dpi.national_identity_token_mappings
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_national_identity_token_mappings_lifecycle BEFORE UPDATE ON dpi.national_identity_token_mappings
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_national_identity_token_mappings_audit AFTER INSERT OR UPDATE OR DELETE ON dpi.national_identity_token_mappings
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE dpi.national_identity_token_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE dpi.national_identity_token_mappings FORCE ROW LEVEL SECURITY;
-- Sensitive Personal Data + Regulated -> owner-or-delegated default (DSS
-- Part VIII Personal Data family), scoped by the user_id column this table
-- does carry (contrast integration.api_tokens' closed default, 0020,
-- which has no owner column to scope by).
DROP POLICY IF EXISTS national_identity_token_mappings_owner_select ON dpi.national_identity_token_mappings;
CREATE POLICY national_identity_token_mappings_owner_select ON dpi.national_identity_token_mappings FOR SELECT
    USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- dpi.crossborder_exchange_agreements (DSS Ch.30: "The canonical
-- registration of a bilateral or multilateral data-routing treaty
-- obligation governing the terms under which Inbound or Outbound Payloads
-- traverse a border.") Classification: Official Data, Regulated Data.
-- ----------------------------------------------------------------------------
CREATE TABLE dpi.crossborder_exchange_agreements (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dpi_standard_reference_id    UUID NOT NULL REFERENCES dpi.dpi_standard_references(id) ON DELETE RESTRICT,
    -- GAP: no treaty-terms/party-jurisdiction column specified beyond
    -- "bilateral or multilateral data-routing treaty obligation" -- no
    -- shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Digital Public Infrastructure Domain',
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

CREATE INDEX idx_crossborder_exchange_agreements_standard_id ON dpi.crossborder_exchange_agreements (dpi_standard_reference_id);

CREATE OR REPLACE TRIGGER trg_crossborder_exchange_agreements_updated_at BEFORE UPDATE ON dpi.crossborder_exchange_agreements
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_crossborder_exchange_agreements_lifecycle BEFORE UPDATE ON dpi.crossborder_exchange_agreements
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_crossborder_exchange_agreements_audit AFTER INSERT OR UPDATE OR DELETE ON dpi.crossborder_exchange_agreements
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE dpi.crossborder_exchange_agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE dpi.crossborder_exchange_agreements FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS crossborder_exchange_agreements_public_select ON dpi.crossborder_exchange_agreements;
CREATE POLICY crossborder_exchange_agreements_public_select ON dpi.crossborder_exchange_agreements FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- Constraint & Integrity Notes (DSS Ch.30, verified): tables carrying
-- Official/Regulated classification (all five tables in this schema) are
-- subject to §56.5 non-destructive immutability: DELETE revoked at the
-- role level (Part VIII, deferred).
-- ----------------------------------------------------------------------------
-- ============================================================================
