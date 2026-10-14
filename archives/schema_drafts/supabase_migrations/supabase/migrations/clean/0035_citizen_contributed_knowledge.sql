-- Migration: 0035_citizen_contributed_knowledge.sql
-- Source: UERS Chapter 42, DAC Chapter 36
-- Resolves: engagement.community_observations validation pathway
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS citizen_contributed_knowledge;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('citizen_contributed_knowledge', 'Citizen-Contributed Knowledge Domain', 'UERS Chapter 42', 30)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- citizen_contributed_knowledge.observation_validations (UERS Ch.42:
-- "The governed verification record promoting a Community Observation to
-- canonical CKM status through Chapter 16's Knowledge Governance process.")
-- Classification: Audit Data, Operational Data. Many-to-One RESTRICT to
-- engagement.community_observations and knowledge_governance.verification_records.
-- ----------------------------------------------------------------------------
CREATE TABLE citizen_contributed_knowledge.observation_validations (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    community_observation_id       UUID NOT NULL REFERENCES engagement.community_observations(id) ON DELETE RESTRICT,
    verification_record_id        UUID NOT NULL REFERENCES knowledge_governance.verification_records(id) ON DELETE RESTRICT,
    owning_domain               TEXT NOT NULL DEFAULT 'Citizen-Contributed Knowledge Domain',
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

CREATE OR REPLACE TRIGGER trg_observation_validations_updated_at BEFORE UPDATE ON citizen_contributed_knowledge.observation_validations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_observation_validations_lifecycle BEFORE UPDATE ON citizen_contributed_knowledge.observation_validations
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_observation_validations_audit AFTER INSERT OR UPDATE OR DELETE ON citizen_contributed_knowledge.observation_validations
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE citizen_contributed_knowledge.observation_validations ENABLE ROW LEVEL SECURITY;
ALTER TABLE citizen_contributed_knowledge.observation_validations FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS observation_validations_authenticated_select ON citizen_contributed_knowledge.observation_validations;
CREATE POLICY observation_validations_authenticated_select ON citizen_contributed_knowledge.observation_validations FOR SELECT
    USING (auth.role() = 'authenticated');

-- ============================================================================
