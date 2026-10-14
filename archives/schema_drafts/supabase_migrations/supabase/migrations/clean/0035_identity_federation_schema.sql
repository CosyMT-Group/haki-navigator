-- Migration: 0035_identity_federation_schema.sql
-- Source: UERS Chapter 42 (Identity Federation & Cross-Domain Trust
--         Registry Domain Entities), DAC Chapter 36
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS identity_federation;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('identity_federation', 'Identity Federation & Cross-Domain Trust Registry Domain', 'UERS Chapter 42', 30)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- identity_federation.federated_identity_providers (UERS Ch.42: "The
-- canonical registration of an external identity authority whose identity
-- assertions the platform trusts under a formal agreement.")
-- Classification: Official Data, Metadata. Created first: everything
-- else depends on it.
-- ----------------------------------------------------------------------------
CREATE TABLE identity_federation.federated_identity_providers (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no name/authority-type/endpoint column specified beyond
    -- "external identity authority (e.g., a national eID system, a foreign
    -- government IdP)" -- illustrative examples in prose, not an
    -- enumerated attribute value set, same treatment as
    -- dpi.dpi_standard_references (0022).
    owning_domain               TEXT NOT NULL DEFAULT 'Identity Federation & Cross-Domain Trust Registry Domain',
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

CREATE OR REPLACE TRIGGER trg_federated_idps_updated_at BEFORE UPDATE ON identity_federation.federated_identity_providers
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_federated_idps_lifecycle BEFORE UPDATE ON identity_federation.federated_identity_providers
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_federated_idps_audit AFTER INSERT OR UPDATE OR DELETE ON identity_federation.federated_identity_providers
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE identity_federation.federated_identity_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity_federation.federated_identity_providers FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS federated_idps_public_select ON identity_federation.federated_identity_providers;
CREATE POLICY federated_idps_public_select ON identity_federation.federated_identity_providers FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- identity_federation.federation_agreements (UERS Ch.42: "The governing
-- record of a formal international interoperability agreement authorizing
-- the platform to accept identity assertions from a specific Federated
-- Identity Provider.") Classification: Official Data, Regulated Data.
-- Many-to-One RESTRICT to Federated Identity Provider.
-- ----------------------------------------------------------------------------
CREATE TABLE identity_federation.federation_agreements (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    federated_identity_provider_id UUID NOT NULL REFERENCES identity_federation.federated_identity_providers(id) ON DELETE RESTRICT,
    -- GAP: no agreement-terms/expiry column specified beyond "formal
    -- international interoperability agreement" -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Identity Federation & Cross-Domain Trust Registry Domain',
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

CREATE INDEX idx_federation_agreements_provider_id ON identity_federation.federation_agreements (federated_identity_provider_id);

CREATE OR REPLACE TRIGGER trg_federation_agreements_updated_at BEFORE UPDATE ON identity_federation.federation_agreements
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_federation_agreements_lifecycle BEFORE UPDATE ON identity_federation.federation_agreements
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_federation_agreements_audit AFTER INSERT OR UPDATE OR DELETE ON identity_federation.federation_agreements
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE identity_federation.federation_agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity_federation.federation_agreements FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS federation_agreements_public_select ON identity_federation.federation_agreements;
CREATE POLICY federation_agreements_public_select ON identity_federation.federation_agreements FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- identity_federation.public_key_records (UERS Ch.42: "A governed record
-- of a cryptographic public key (JSON Web Key Set entry) associated with
-- a Federated Identity Provider, used to validate identity tokens.")
-- Classification: Metadata, Sensitive Personal Data (by proximity to
-- identity infrastructure). Composition CASCADE from Federated Identity
-- Provider.
-- ----------------------------------------------------------------------------
CREATE TABLE identity_federation.public_key_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    federated_identity_provider_id UUID NOT NULL REFERENCES identity_federation.federated_identity_providers(id) ON DELETE CASCADE,
    -- GAP: no jwk_key_data/fingerprint column specified beyond
    -- "cryptographic public key (JSON Web Key Set entry)" -- no shape
    -- given for the key material storage (consistent with
    -- security.encryption_key_references' external_key_reference pattern,
    -- 0021: the key itself may be held externally, with only a reference
    -- stored here; but no specific column shape is named in source).
    owning_domain               TEXT NOT NULL DEFAULT 'Identity Federation & Cross-Domain Trust Registry Domain',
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

CREATE INDEX idx_public_key_records_provider_id ON identity_federation.public_key_records (federated_identity_provider_id);

CREATE OR REPLACE TRIGGER trg_public_key_records_updated_at BEFORE UPDATE ON identity_federation.public_key_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_public_key_records_lifecycle BEFORE UPDATE ON identity_federation.public_key_records
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_public_key_records_audit AFTER INSERT OR UPDATE OR DELETE ON identity_federation.public_key_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE identity_federation.public_key_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity_federation.public_key_records FORCE ROW LEVEL SECURITY;
-- Sensitive Personal Data component (conditional) -> closed default,
-- Highest Protection Prevails, same as integration.api_tokens (0020).
DROP POLICY IF EXISTS public_key_records_no_select_yet ON identity_federation.public_key_records;
CREATE POLICY public_key_records_no_select_yet ON identity_federation.public_key_records FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- identity_federation.validation_certificates (UERS Ch.42: "A digital
-- certificate establishing the authenticity of a Federated Identity
-- Provider's cryptographic material.") Classification: Official Data,
-- Regulated Data. Many-to-One RESTRICT to Federated Identity Provider.
-- ----------------------------------------------------------------------------
CREATE TABLE identity_federation.validation_certificates (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    federated_identity_provider_id UUID NOT NULL REFERENCES identity_federation.federated_identity_providers(id) ON DELETE RESTRICT,
    -- GAP: no certificate-pem/expiry column specified beyond "digital
    -- certificate establishing the authenticity" -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Identity Federation & Cross-Domain Trust Registry Domain',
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

CREATE INDEX idx_validation_certificates_provider_id ON identity_federation.validation_certificates (federated_identity_provider_id);

CREATE OR REPLACE TRIGGER trg_validation_certificates_updated_at BEFORE UPDATE ON identity_federation.validation_certificates
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_validation_certificates_lifecycle BEFORE UPDATE ON identity_federation.validation_certificates
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_validation_certificates_audit AFTER INSERT OR UPDATE OR DELETE ON identity_federation.validation_certificates
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE identity_federation.validation_certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity_federation.validation_certificates FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS validation_certificates_public_select ON identity_federation.validation_certificates;
CREATE POLICY validation_certificates_public_select ON identity_federation.validation_certificates FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- identity_federation.cross_domain_token_mappings (UERS Ch.42: "The
-- governed association between an externally-issued identity token and
-- an internal User record, established through cryptographic validation
-- against the relevant Public Key Record.") Classification: Sensitive
-- Personal Data, Regulated Data. Many-to-One RESTRICT to Federated
-- Identity Provider and to User.
-- ----------------------------------------------------------------------------
CREATE TABLE identity_federation.cross_domain_token_mappings (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    federated_identity_provider_id UUID NOT NULL REFERENCES identity_federation.federated_identity_providers(id) ON DELETE RESTRICT,
    user_id                      UUID NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT,
    -- GAP: no external-token-identifier/cryptographic-validation-outcome
    -- column specified beyond "externally-issued identity token" -- no
    -- shape given for the token reference or validation state.
    owning_domain               TEXT NOT NULL DEFAULT 'Identity Federation & Cross-Domain Trust Registry Domain',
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

CREATE INDEX idx_cross_domain_token_mappings_provider_id ON identity_federation.cross_domain_token_mappings (federated_identity_provider_id);
CREATE INDEX idx_cross_domain_token_mappings_user_id ON identity_federation.cross_domain_token_mappings (user_id);

CREATE OR REPLACE TRIGGER trg_cross_domain_token_mappings_updated_at BEFORE UPDATE ON identity_federation.cross_domain_token_mappings
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_cross_domain_token_mappings_lifecycle BEFORE UPDATE ON identity_federation.cross_domain_token_mappings
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_cross_domain_token_mappings_audit AFTER INSERT OR UPDATE OR DELETE ON identity_federation.cross_domain_token_mappings
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE identity_federation.cross_domain_token_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity_federation.cross_domain_token_mappings FORCE ROW LEVEL SECURITY;
-- Sensitive Personal Data default (DSS Part VIII owner-or-delegated family).
DROP POLICY IF EXISTS cross_domain_token_mappings_owner_select ON identity_federation.cross_domain_token_mappings;
CREATE POLICY cross_domain_token_mappings_owner_select ON identity_federation.cross_domain_token_mappings FOR SELECT
    USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.42, verified in source):
-- Federation mapping requires formal international interoperability
-- agreement before activation (DAC §36 governance) -- realized by
-- federation_agreements existing as a separate, governed entity with its
-- own lifecycle; the linkage between agreement and provider is the FK
-- above. Decoupled Trust Linkage -- external identity pointers resolve
-- through distinct cryptographic mapping schemas, leaving internal profile
-- integrity insulated from external provider changes (DAC §36 principle)
-- -- realized by cross_domain_token_mappings being a separate table from
-- identity.users, with no direct mutation path from the external mapping
-- to the internal profile. Token-validation tests against authorized mock
-- assertions are required before production activation -- application-
-- layer concern (PIS Part X validation functions), not DDL. Tables
-- carrying Regulated/Audit classification are subject to §56.5
-- non-destructive immutability: DELETE revoked at the role level (Part
-- VIII, deferred).
-- ----------------------------------------------------------------------------
-- ============================================================================
