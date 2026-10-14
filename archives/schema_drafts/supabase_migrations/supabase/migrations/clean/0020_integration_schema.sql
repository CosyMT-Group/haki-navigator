-- Migration: 0020_integration_schema.sql
-- Source: DSS Chapter 28 (Integration Schema), DAC Chapter 22
--
-- NOTE: DSS Part III Chapter 55 places Integration at the lowest-dependency
-- position platform-wide (referencing every other schema, referenced by
-- none) -- consistent with this schema being built late in the sequence.
-- integration.integration_log_entries is also one of the four Appendix E
-- tables PIS names as qualifying for native partitioning (Audit
-- classification + append-only growth), alongside audit.audit_events
-- (0002), trust.trust_history (0010), and fees.fee_transactions (0026,
-- below) -- partitioning itself remains deferred as Level 4/Part IX tuning
-- per the same reasoning applied in 0002.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS integration;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('integration', 'Integration Domain', 'UERS Chapter 28', 16)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- integration.integration_endpoints (DSS Ch.28: "The canonical
-- registration of an inbound or outbound external interface (API, queue,
-- webhook, or data exchange) through which the platform communicates with
-- an external system.") Classification: Metadata, Official Data. Created
-- first: everything else in this schema depends on it.
-- ----------------------------------------------------------------------------
CREATE TABLE integration.integration_endpoints (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no name/URI/interface-type column specified beyond "API, queue,
    -- webhook, or data exchange" -- those four are illustrative examples in
    -- the entity description's prose, not an enumerated attribute value
    -- set (same treatment as geospatial.spatial_boundaries' withheld
    -- boundary_level enum, 0011).
    owning_domain               TEXT NOT NULL DEFAULT 'Integration Domain',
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

CREATE OR REPLACE TRIGGER trg_integration_endpoints_updated_at BEFORE UPDATE ON integration.integration_endpoints
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_integration_endpoints_lifecycle BEFORE UPDATE ON integration.integration_endpoints
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_integration_endpoints_audit AFTER INSERT OR UPDATE OR DELETE ON integration.integration_endpoints
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE integration.integration_endpoints ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration.integration_endpoints FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS integration_endpoints_public_select ON integration.integration_endpoints;
CREATE POLICY integration_endpoints_public_select ON integration.integration_endpoints FOR SELECT
    USING (lifecycle_status IN ('published','active')); -- Official Data default (DSS Part VIII)

-- ----------------------------------------------------------------------------
-- integration.api_tokens (DSS Ch.28: "A governed, time-bounded credential
-- granting a specific external system access to a defined Integration
-- Endpoint.") Classification: Sensitive Personal Data (where individually
-- attributed), Metadata. Documented lifecycle subset: issued -> active ->
-- rotated -> revoked (narrower than the universal ten-stage CHECK,
-- retained per the same DSS Chapter E "documented subset" allowance
-- exercised for identity.sessions, 0005, and udre.rules, 0009).
-- ----------------------------------------------------------------------------
CREATE TABLE integration.api_tokens (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    integration_endpoint_id      UUID NOT NULL REFERENCES integration.integration_endpoints(id) ON DELETE RESTRICT,
    -- GAP: no token-hash/expiry column specified beyond "time-bounded
    -- credential" -- credential material itself should never be stored in
    -- plaintext (consistent with security.tokenization_records' governance
    -- intent, 0021), but no column shape is given here to store even a
    -- hash; withheld rather than invented.
    owning_domain               TEXT NOT NULL DEFAULT 'Integration Domain',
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

CREATE INDEX idx_api_tokens_endpoint_id ON integration.api_tokens (integration_endpoint_id);

CREATE OR REPLACE TRIGGER trg_api_tokens_updated_at BEFORE UPDATE ON integration.api_tokens
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_api_tokens_lifecycle BEFORE UPDATE ON integration.api_tokens
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_api_tokens_audit AFTER INSERT OR UPDATE OR DELETE ON integration.api_tokens
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE integration.api_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration.api_tokens FORCE ROW LEVEL SECURITY;
-- Sensitive Personal Data (conditional) + Metadata mix -> Highest
-- Protection Prevails (DSS Chapter D) -> closed default, no owner column
-- available to scope an owner policy (same reasoning as engagement.
-- community_observations, 0013).
DROP POLICY IF EXISTS api_tokens_no_select_yet ON integration.api_tokens;
CREATE POLICY api_tokens_no_select_yet ON integration.api_tokens FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- integration.webhook_targets (DSS Ch.28: "A governed external URI
-- registered to receive platform-generated event payloads upon qualifying
-- state transitions.") Classification: Metadata.
-- ----------------------------------------------------------------------------
CREATE TABLE integration.webhook_targets (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no URI column specified beyond "external URI" itself -- no
    -- shape/type given for how the URI is stored.
    owning_domain               TEXT NOT NULL DEFAULT 'Integration Domain',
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

CREATE OR REPLACE TRIGGER trg_webhook_targets_updated_at BEFORE UPDATE ON integration.webhook_targets
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_webhook_targets_lifecycle BEFORE UPDATE ON integration.webhook_targets
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_webhook_targets_audit AFTER INSERT OR UPDATE OR DELETE ON integration.webhook_targets
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE integration.webhook_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration.webhook_targets FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS webhook_targets_authenticated_select ON integration.webhook_targets;
CREATE POLICY webhook_targets_authenticated_select ON integration.webhook_targets FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- integration.outbound_payloads (DSS Ch.28: "A governed data package
-- dispatched to an external system, retained with its originating
-- transaction reference.") Classification: Operational Data. Created
-- before inbound_payloads only because webhook_targets' FK (below) points
-- to it; no priority claim implied by ordering.
-- ----------------------------------------------------------------------------
CREATE TABLE integration.outbound_payloads (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    integration_endpoint_id      UUID NOT NULL REFERENCES integration.integration_endpoints(id) ON DELETE RESTRICT,
    webhook_target_id            UUID REFERENCES integration.webhook_targets(id) ON DELETE RESTRICT, -- "a single Webhook Target may receive many dispatched payloads" (DSS Ch.28); nullable since not every outbound payload is webhook-delivered
    payload_body                  JSONB, -- "data package" -- INFERRED least-assumption container, same reasoning as prior JSONB payload columns
    originating_transaction_schema TEXT,
    originating_transaction_table  TEXT,
    originating_transaction_id     UUID, -- "retained with its originating transaction reference" -- open-ended target, polymorphic per established precedent
    owning_domain               TEXT NOT NULL DEFAULT 'Integration Domain',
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

CREATE INDEX idx_outbound_payloads_endpoint_id ON integration.outbound_payloads (integration_endpoint_id);
CREATE INDEX idx_outbound_payloads_webhook_target_id ON integration.outbound_payloads (webhook_target_id);
CREATE INDEX idx_outbound_payloads_originating_txn ON integration.outbound_payloads (originating_transaction_schema, originating_transaction_table, originating_transaction_id);

CREATE OR REPLACE TRIGGER trg_outbound_payloads_updated_at BEFORE UPDATE ON integration.outbound_payloads
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_outbound_payloads_lifecycle BEFORE UPDATE ON integration.outbound_payloads
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_outbound_payloads_audit AFTER INSERT OR UPDATE OR DELETE ON integration.outbound_payloads
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

CREATE OR REPLACE FUNCTION enforce_outbound_payload_txn_exists()
RETURNS TRIGGER AS $$
DECLARE
    found_id UUID;
BEGIN
    IF NEW.originating_transaction_schema IS NULL AND NEW.originating_transaction_table IS NULL AND NEW.originating_transaction_id IS NULL THEN
        RETURN NEW;
    END IF;
    EXECUTE format('SELECT id FROM %I.%I WHERE id = $1', NEW.originating_transaction_schema, NEW.originating_transaction_table)
        INTO found_id
        USING NEW.originating_transaction_id;
    IF found_id IS NULL THEN
        RAISE EXCEPTION 'Outbound Payload originating transaction not found: %.%(%) does not exist',
            NEW.originating_transaction_schema, NEW.originating_transaction_table, NEW.originating_transaction_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_outbound_payloads_txn_exists BEFORE INSERT OR UPDATE ON integration.outbound_payloads
    FOR EACH ROW EXECUTE FUNCTION enforce_outbound_payload_txn_exists();

ALTER TABLE integration.outbound_payloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration.outbound_payloads FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS outbound_payloads_authenticated_select ON integration.outbound_payloads;
CREATE POLICY outbound_payloads_authenticated_select ON integration.outbound_payloads FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- integration.inbound_payloads (DSS Ch.28: "A raw, unvalidated data
-- package received from an external system, retained in full prior to
-- transformation, per DAC §22's JSONB payload-logging requirement.")
-- Classification: Operational Data (treated as potentially unclassified
-- until mapped).
-- ----------------------------------------------------------------------------
CREATE TABLE integration.inbound_payloads (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    integration_endpoint_id      UUID NOT NULL REFERENCES integration.integration_endpoints(id) ON DELETE RESTRICT,
    payload_body                  JSONB, -- "JSONB payload-logging requirement" -- direct DAC §22 citation, not inferred
    owning_domain               TEXT NOT NULL DEFAULT 'Integration Domain',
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

CREATE INDEX idx_inbound_payloads_endpoint_id ON integration.inbound_payloads (integration_endpoint_id);
CREATE INDEX idx_inbound_payloads_body ON integration.inbound_payloads USING GIN (payload_body);

CREATE OR REPLACE TRIGGER trg_inbound_payloads_updated_at BEFORE UPDATE ON integration.inbound_payloads
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_inbound_payloads_lifecycle BEFORE UPDATE ON integration.inbound_payloads
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_inbound_payloads_audit AFTER INSERT OR UPDATE OR DELETE ON integration.inbound_payloads
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE integration.inbound_payloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration.inbound_payloads FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS inbound_payloads_authenticated_select ON integration.inbound_payloads;
CREATE POLICY inbound_payloads_authenticated_select ON integration.inbound_payloads FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- integration.integration_log_entries (DSS Ch.28: "An immutable record of
-- a single inbound or outbound transfer event, including idempotency key,
-- outcome, and timing.") Classification: Audit Data. Composition CASCADE
-- from Inbound or Outbound Payload (either/or, no "e.g." qualifier ->
-- closed set -> two-nullable-FK-with-exactly-one-CHECK pattern, same as
-- udre.eligibility_evaluations, 0009).
-- ----------------------------------------------------------------------------
CREATE TABLE integration.integration_log_entries (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inbound_payload_id           UUID REFERENCES integration.inbound_payloads(id) ON DELETE CASCADE,
    outbound_payload_id           UUID REFERENCES integration.outbound_payloads(id) ON DELETE CASCADE,
    idempotency_key                TEXT, -- named directly in DSS Ch.28's entity description; not invented
    outcome                        TEXT, -- named directly; no enumerated value set given, left as plain TEXT
    owning_domain               TEXT NOT NULL DEFAULT 'Integration Domain',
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
    CONSTRAINT chk_integration_log_entries_single_payload_target CHECK (
        (inbound_payload_id IS NOT NULL AND outbound_payload_id IS NULL) OR
        (inbound_payload_id IS NULL AND outbound_payload_id IS NOT NULL)
    )
);

CREATE INDEX idx_integration_log_entries_inbound_id ON integration.integration_log_entries (inbound_payload_id);
CREATE INDEX idx_integration_log_entries_outbound_id ON integration.integration_log_entries (outbound_payload_id);
CREATE INDEX idx_integration_log_entries_idempotency_key ON integration.integration_log_entries (idempotency_key);

CREATE OR REPLACE TRIGGER trg_integration_log_entries_updated_at BEFORE UPDATE ON integration.integration_log_entries
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_integration_log_entries_audit AFTER INSERT OR UPDATE OR DELETE ON integration.integration_log_entries
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: "immutable record" (DSS Ch.28), append-only, same
-- reasoning as udre.decision_traces (0009) and peers throughout.

ALTER TABLE integration.integration_log_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration.integration_log_entries FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS integration_log_entries_no_select_yet ON integration.integration_log_entries;
CREATE POLICY integration_log_entries_no_select_yet ON integration.integration_log_entries FOR SELECT
    USING (false); -- Audit Data default, closed pending Part VIII role provisioning

-- ----------------------------------------------------------------------------
-- integration.external_identity_crossreferences (DSS Ch.28: "The governed
-- mapping between an internal canonical UUID (Chapter 3) and a legacy or
-- external-system identifier for the same entity.") Classification:
-- Metadata. Polymorphic internal_entity_id per DSS Part III Chapter 55
-- (explicit citation: "integration.external_identity_cross_references.
-- internal_entity_id (polymorphic) -> any Canonical Entity, ON DELETE
-- RESTRICT") -- a direct, verified citation, not inferred. Documented
-- lifecycle subset: active -> superseded -> retired.
-- ----------------------------------------------------------------------------
CREATE TABLE integration.external_identity_crossreferences (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    internal_entity_schema        TEXT NOT NULL,
    internal_entity_table         TEXT NOT NULL,
    internal_entity_id             UUID NOT NULL,
    external_identifier            TEXT, -- "legacy or external-system identifier" -- INFERRED structural minimum, the column this entity exists to hold
    owning_domain               TEXT NOT NULL DEFAULT 'Integration Domain',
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

CREATE INDEX idx_external_identity_xref_internal ON integration.external_identity_crossreferences (internal_entity_schema, internal_entity_table, internal_entity_id);
CREATE INDEX idx_external_identity_xref_external_id ON integration.external_identity_crossreferences (external_identifier);

CREATE OR REPLACE TRIGGER trg_external_identity_xref_updated_at BEFORE UPDATE ON integration.external_identity_crossreferences
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_external_identity_xref_audit AFTER INSERT OR UPDATE OR DELETE ON integration.external_identity_crossreferences
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger applying the universal ten-stage sequence: DSS
-- Ch.28 names a narrower, documented subset (active -> superseded ->
-- retired, "never destructively deleted") -- the shared
-- enforce_lifecycle_sequence() function already permits any forward-only
-- subsequence of the universal stage_order array, so it is applied
-- normally rather than withheld; restated here for clarity that "never
-- destructively deleted" is realized by DELETE being revoked at the role
-- level (Part VIII), not by omitting this trigger.
CREATE OR REPLACE TRIGGER trg_external_identity_xref_lifecycle BEFORE UPDATE ON integration.external_identity_crossreferences
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();

CREATE OR REPLACE FUNCTION enforce_external_identity_xref_internal_exists()
RETURNS TRIGGER AS $$
DECLARE
    found_id UUID;
BEGIN
    EXECUTE format('SELECT id FROM %I.%I WHERE id = $1', NEW.internal_entity_schema, NEW.internal_entity_table)
        INTO found_id
        USING NEW.internal_entity_id;
    IF found_id IS NULL THEN
        RAISE EXCEPTION 'External Identity Cross-Reference internal entity not found: %.%(%) does not exist',
            NEW.internal_entity_schema, NEW.internal_entity_table, NEW.internal_entity_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_external_identity_xref_internal_exists BEFORE INSERT OR UPDATE ON integration.external_identity_crossreferences
    FOR EACH ROW EXECUTE FUNCTION enforce_external_identity_xref_internal_exists();

ALTER TABLE integration.external_identity_crossreferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration.external_identity_crossreferences FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS external_identity_xref_authenticated_select ON integration.external_identity_crossreferences;
CREATE POLICY external_identity_xref_authenticated_select ON integration.external_identity_crossreferences FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- integration.circuit_breaker_records (DSS Ch.28: "A governed operational
-- record of an external endpoint's detected failure state and recovery
-- timeline, enabling graceful degradation without data loss.")
-- Classification: Operational Data. SET NULL on endpoint delete: "persists
-- as an operational record even if the endpoint is reconfigured" (DSS
-- Ch.28) -- explicit citation for the unusual SET NULL cascade choice.
-- ----------------------------------------------------------------------------
CREATE TABLE integration.circuit_breaker_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    integration_endpoint_id      UUID REFERENCES integration.integration_endpoints(id) ON DELETE SET NULL,
    -- GAP: no failure-state/recovery-timestamp column specified beyond
    -- "detected failure state and recovery timeline" -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Integration Domain',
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

CREATE INDEX idx_circuit_breaker_records_endpoint_id ON integration.circuit_breaker_records (integration_endpoint_id);

CREATE OR REPLACE TRIGGER trg_circuit_breaker_records_updated_at BEFORE UPDATE ON integration.circuit_breaker_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_circuit_breaker_records_lifecycle BEFORE UPDATE ON integration.circuit_breaker_records
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_circuit_breaker_records_audit AFTER INSERT OR UPDATE OR DELETE ON integration.circuit_breaker_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE integration.circuit_breaker_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration.circuit_breaker_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS circuit_breaker_records_authenticated_select ON integration.circuit_breaker_records;
CREATE POLICY circuit_breaker_records_authenticated_select ON integration.circuit_breaker_records FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- Constraint & Integrity Notes (DSS Ch.28, verified): tables carrying
-- Audit classification (integration_log_entries) are subject to the
-- non-destructive immutability rule (§56.5): DELETE revoked at the role
-- level (Part VIII, deferred as in every prior migration).
-- ----------------------------------------------------------------------------
 -- ============================================================================
