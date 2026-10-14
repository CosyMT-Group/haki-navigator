-- Migration: 0018_platform_config_schema.sql
-- Source: DSS Chapter 26 (Platform Configuration Schema), DAC Chapter 20
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS platform_config;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('platform_config', 'Platform Configuration Domain', 'UERS Chapter 26', 14)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- platform_config.environment_profiles (DSS Ch.26: "A named grouping of
-- Configuration Parameters and Feature Flags applicable to a deployment
-- context.") Classification: Metadata. Created first: Configuration
-- Parameter and Feature Flag both compose into it (CASCADE).
--
-- Recursive self-reference: "regional profiles inherit from a global
-- default with explicit override rules (DAC §20), never silent collision"
-- -- RESTRICT per DSS Ch.26, acyclicity enforced by the shared
-- enforce_acyclic_hierarchy() trigger (0004).
-- ----------------------------------------------------------------------------
CREATE TABLE platform_config.environment_profiles (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id                   UUID REFERENCES platform_config.environment_profiles(id) ON DELETE RESTRICT,
    -- GAP: no name/deployment-context-label column specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Platform Configuration Domain',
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

CREATE INDEX idx_environment_profiles_parent_id ON platform_config.environment_profiles (parent_id);

CREATE OR REPLACE TRIGGER trg_environment_profiles_updated_at BEFORE UPDATE ON platform_config.environment_profiles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_environment_profiles_lifecycle BEFORE UPDATE ON platform_config.environment_profiles
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_environment_profiles_acyclic BEFORE INSERT OR UPDATE ON platform_config.environment_profiles
    FOR EACH ROW EXECUTE FUNCTION enforce_acyclic_hierarchy();
CREATE OR REPLACE TRIGGER trg_environment_profiles_audit AFTER INSERT OR UPDATE OR DELETE ON platform_config.environment_profiles
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE platform_config.environment_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_config.environment_profiles FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS environment_profiles_authenticated_select ON platform_config.environment_profiles;
CREATE POLICY environment_profiles_authenticated_select ON platform_config.environment_profiles FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- platform_config.configuration_parameters (DSS Ch.26: "A governed, named
-- runtime setting with a validated schema and secure default.")
-- Classification: Metadata. Composition CASCADE from Environment Profile.
-- ----------------------------------------------------------------------------
CREATE TABLE platform_config.configuration_parameters (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    environment_profile_id       UUID NOT NULL REFERENCES platform_config.environment_profiles(id) ON DELETE CASCADE,
    parameter_value               JSONB, -- INFERRED least-assumption container for "a validated schema and secure default"; no shape given for the setting itself, same reasoning as search.relevance_configurations.parameters (0012)
    -- GAP: no name/key column specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Platform Configuration Domain',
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

CREATE INDEX idx_configuration_parameters_env_id ON platform_config.configuration_parameters (environment_profile_id);
CREATE INDEX idx_configuration_parameters_value ON platform_config.configuration_parameters USING GIN (parameter_value);

CREATE OR REPLACE TRIGGER trg_configuration_parameters_updated_at BEFORE UPDATE ON platform_config.configuration_parameters
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_configuration_parameters_lifecycle BEFORE UPDATE ON platform_config.configuration_parameters
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_configuration_parameters_audit AFTER INSERT OR UPDATE OR DELETE ON platform_config.configuration_parameters
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE platform_config.configuration_parameters ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_config.configuration_parameters FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS configuration_parameters_authenticated_select ON platform_config.configuration_parameters;
CREATE POLICY configuration_parameters_authenticated_select ON platform_config.configuration_parameters FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- platform_config.feature_flags (DSS Ch.26: "A governed toggle controlling
-- availability of platform capability.") Classification: Metadata.
-- Composition CASCADE from Environment Profile.
-- ----------------------------------------------------------------------------
CREATE TABLE platform_config.feature_flags (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    environment_profile_id       UUID NOT NULL REFERENCES platform_config.environment_profiles(id) ON DELETE CASCADE,
    is_enabled                    BOOLEAN NOT NULL DEFAULT false, -- INFERRED structural minimum: a "toggle" requires a boolean state to be a toggle at all
    -- GAP: no name/capability-label column specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Platform Configuration Domain',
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

CREATE INDEX idx_feature_flags_env_id ON platform_config.feature_flags (environment_profile_id);

CREATE OR REPLACE TRIGGER trg_feature_flags_updated_at BEFORE UPDATE ON platform_config.feature_flags
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_feature_flags_lifecycle BEFORE UPDATE ON platform_config.feature_flags
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_feature_flags_audit AFTER INSERT OR UPDATE OR DELETE ON platform_config.feature_flags
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE platform_config.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_config.feature_flags FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS feature_flags_authenticated_select ON platform_config.feature_flags;
CREATE POLICY feature_flags_authenticated_select ON platform_config.feature_flags FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- Constraint & Integrity Notes (DSS Ch.26, verified): every table carries
-- the mandatory universal columns of Part VI; RLS enabled/forced per Part
-- VIII. No Official/Regulated/Audit/Financial classification in this
-- schema, so the Part IV §56.5 non-destructive immutability rule does not
-- apply here (contrast ai.agent_audit_entries, 0017).
-- ----------------------------------------------------------------------------
-- ============================================================================
