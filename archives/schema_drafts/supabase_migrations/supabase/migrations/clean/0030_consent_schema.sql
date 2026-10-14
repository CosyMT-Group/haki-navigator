-- Migration: 0030_consent_schema.sql
-- Source: UERS Chapter 40 (Consent & Privacy Preference Management Domain
--         Entities), DAC Chapter 34
--
-- Completes the deferred FK flagged in 0021 (security.
-- row_level_security_policies existed but consent.consent_records could
-- not yet reference it).
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS consent;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('consent', 'Consent & Privacy Preference Management Domain', 'UERS Chapter 40', 25)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- consent.processing_purposes (UERS Ch.40: "A governed definition of a
-- specific data-processing activity for which Consent Records may be
-- sought, carrying its legal basis and applicable data categories.")
-- Classification: Metadata, Regulated Data. Created first: Consent Record
-- depends on it.
-- ----------------------------------------------------------------------------
CREATE TABLE consent.processing_purposes (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no legal-basis/data-category column specified beyond "carrying
    -- its legal basis and applicable data categories" -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Consent & Privacy Preference Management Domain',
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

CREATE OR REPLACE TRIGGER trg_processing_purposes_updated_at BEFORE UPDATE ON consent.processing_purposes
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_processing_purposes_lifecycle BEFORE UPDATE ON consent.processing_purposes
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_processing_purposes_audit AFTER INSERT OR UPDATE OR DELETE ON consent.processing_purposes
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE consent.processing_purposes ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent.processing_purposes FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS processing_purposes_public_select ON consent.processing_purposes;
CREATE POLICY processing_purposes_public_select ON consent.processing_purposes FOR SELECT
    USING (lifecycle_status IN ('published','active')); -- Metadata component read as citizen-facing (citizens must be able to see what they're consenting to); Official-Data-style default applied, flagged as inferred rather than a stated RLS rule

-- ----------------------------------------------------------------------------
-- consent.consent_records (UERS Ch.40: "The definitive, time-stamped
-- authorization by a User for a specific processing purpose against
-- specific data categories, satisfying the Opt-In Dependency Architecture
-- of DAC §34." Documented lifecycle: granted -> active -> withdrawn ->
-- expired, narrower than the universal ten-stage CHECK, retained per the
-- established "documented subset" allowance.) Classification: Personal
-- Data, Regulated Data. Many-to-One RESTRICT to User and Processing
-- Purpose; One-to-Many RESTRICT to Row Level Security Policy ("active
-- consent status gates data access through RLS").
--
-- rls_policy_id was the FK originally flagged as forward-referenced from
-- security.row_level_security_policies (0021, built before this schema
-- existed); completed here now that the target exists.
-- ----------------------------------------------------------------------------
CREATE TABLE consent.consent_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                      UUID NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT,
    processing_purpose_id         UUID NOT NULL REFERENCES consent.processing_purposes(id) ON DELETE RESTRICT,
    rls_policy_id                 UUID REFERENCES security.row_level_security_policies(id) ON DELETE RESTRICT, -- "active consent status gates data access through RLS" (UERS Ch.40); nullable since not every consent grant necessarily has a bespoke policy row yet provisioned
    granted_at                    TIMESTAMPTZ, -- "time-stamped authorization" -- named directly
    owning_domain               TEXT NOT NULL DEFAULT 'Consent & Privacy Preference Management Domain',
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

CREATE INDEX idx_consent_records_user_id ON consent.consent_records (user_id);
CREATE INDEX idx_consent_records_purpose_id ON consent.consent_records (processing_purpose_id);
CREATE INDEX idx_consent_records_rls_policy_id ON consent.consent_records (rls_policy_id);

CREATE OR REPLACE TRIGGER trg_consent_records_updated_at BEFORE UPDATE ON consent.consent_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_consent_records_lifecycle BEFORE UPDATE ON consent.consent_records
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_consent_records_audit AFTER INSERT OR UPDATE OR DELETE ON consent.consent_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE consent.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent.consent_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS consent_records_owner_select ON consent.consent_records;
CREATE POLICY consent_records_owner_select ON consent.consent_records FOR SELECT
    USING (user_id = auth.uid()); -- Personal Data default (DSS Part VIII owner-or-delegated family)

-- ----------------------------------------------------------------------------
-- consent.withdrawal_events (UERS Ch.40: "An immutable record of a User's
-- revocation of a specific Consent Record, triggering immediate cascade
-- masking across operational cache environments.") Classification: Audit
-- Data, Personal Data. Many-to-One RESTRICT to Consent Record.
-- ----------------------------------------------------------------------------
CREATE TABLE consent.withdrawal_events (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    consent_record_id            UUID NOT NULL REFERENCES consent.consent_records(id) ON DELETE RESTRICT,
    withdrawn_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    owning_domain               TEXT NOT NULL DEFAULT 'Consent & Privacy Preference Management Domain',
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

CREATE INDEX idx_withdrawal_events_consent_id ON consent.withdrawal_events (consent_record_id);

CREATE OR REPLACE TRIGGER trg_withdrawal_events_audit AFTER INSERT OR UPDATE OR DELETE ON consent.withdrawal_events
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: "immutable record," append-only, same
-- reasoning as peers throughout. "Triggering immediate cascade masking
-- across operational cache environments" (UERS Ch.40) is an
-- application/cache-invalidation concern, not a DDL object -- not built
-- here, flagged as a Part IX/application-layer follow-up.

ALTER TABLE consent.withdrawal_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent.withdrawal_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS withdrawal_events_no_select_yet ON consent.withdrawal_events;
CREATE POLICY withdrawal_events_no_select_yet ON consent.withdrawal_events FOR SELECT
    USING (false); -- Audit component -> closed default, Highest Protection Prevails

-- ----------------------------------------------------------------------------
-- consent.privacy_preferences (UERS Ch.40: "A User's expressed preference
-- for non-mandatory data uses (beyond legally required processing),
-- distinct from Consent Records governing legally required opt-in.")
-- Classification: Personal Data. Many-to-One RESTRICT to User.
-- ----------------------------------------------------------------------------
CREATE TABLE consent.privacy_preferences (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                      UUID NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT,
    -- GAP: no preference-value/category column specified beyond "expressed
    -- preference for non-mandatory data uses" -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Consent & Privacy Preference Management Domain',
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

CREATE INDEX idx_privacy_preferences_user_id ON consent.privacy_preferences (user_id);

CREATE OR REPLACE TRIGGER trg_privacy_preferences_updated_at BEFORE UPDATE ON consent.privacy_preferences
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_privacy_preferences_lifecycle BEFORE UPDATE ON consent.privacy_preferences
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_privacy_preferences_audit AFTER INSERT OR UPDATE OR DELETE ON consent.privacy_preferences
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE consent.privacy_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent.privacy_preferences FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS privacy_preferences_owner_select ON consent.privacy_preferences;
CREATE POLICY privacy_preferences_owner_select ON consent.privacy_preferences FOR SELECT
    USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- consent.erasure_requests (UERS Ch.40: "A formal, governed request by a
-- User for the removal or anonymization of their personal data,
-- initiating the scheduled right-to-be-forgotten workflow." Documented
-- lifecycle: received -> assessed -> executed -> closed.) Classification:
-- Personal Data, Regulated Data. Many-to-One RESTRICT to User.
-- ----------------------------------------------------------------------------
CREATE TABLE consent.erasure_requests (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                      UUID NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT,
    owning_domain               TEXT NOT NULL DEFAULT 'Consent & Privacy Preference Management Domain',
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

CREATE INDEX idx_erasure_requests_user_id ON consent.erasure_requests (user_id);

CREATE OR REPLACE TRIGGER trg_erasure_requests_updated_at BEFORE UPDATE ON consent.erasure_requests
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_erasure_requests_lifecycle BEFORE UPDATE ON consent.erasure_requests
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_erasure_requests_audit AFTER INSERT OR UPDATE OR DELETE ON consent.erasure_requests
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE consent.erasure_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent.erasure_requests FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS erasure_requests_owner_select ON consent.erasure_requests;
CREATE POLICY erasure_requests_owner_select ON consent.erasure_requests FOR SELECT
    USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.40, verified in source): consent
-- withdrawal triggers immediate cascade masking across operational cache
-- environments -- application-layer concern, flagged above, not built
-- here. Citizen profile processing requires an active, unexpired Consent
-- Record for each specific Processing Purpose before any access (DAC §34
-- opt-in dependency) -- this is the exact mechanism rls_policy_id exists
-- to wire into the platform's RLS layer; the specific policy body
-- enforcing "no access without active consent" per governed table is
-- Part VIII/security.row_level_security_policies content-population work,
-- not DDL this migration performs. Right to Erasure Requests follow
-- explicit legal retention schedules, never ad hoc deletion -- realized
-- by erasure_requests itself being subject to the same §56.5
-- non-destructive-immutability DELETE revocation as every Regulated-
-- classified table in this migration set (Part VIII, deferred).
-- ----------------------------------------------------------------------------
-- ============================================================================
