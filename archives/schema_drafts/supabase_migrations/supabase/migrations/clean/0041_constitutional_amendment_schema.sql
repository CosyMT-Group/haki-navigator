-- Migration: 0041_constitutional_amendment_schema.sql
-- Source: UERS Chapter 49 (Constitutional Amendment & Schema Evolution
--         Domain Entities), DAC Chapter 49
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS constitutional_amendment;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('constitutional_amendment', 'Constitutional Amendment & Schema Evolution Domain', 'UERS Chapter 49', 36)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- constitutional_amendment.amendment_proposals (UERS Ch.49: "The formal
-- submission initiating a constitutional amendment, documenting the
-- complete architectural rationale, affected layers, schema attributes,
-- and validation metrics, per DAC Appendix H Stage 1.")
-- Classification: Official Data, Metadata.
-- ----------------------------------------------------------------------------
CREATE TABLE constitutional_amendment.amendment_proposals (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no architectural-rationale/affected-layers/schema-attributes/
    -- validation-metrics column specified beyond the entity description's
    -- prose -- no shape given for any of the four named components.
    owning_domain               TEXT NOT NULL DEFAULT 'Constitutional Amendment & Schema Evolution Domain',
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

CREATE OR REPLACE TRIGGER trg_amendment_proposals_updated_at BEFORE UPDATE ON constitutional_amendment.amendment_proposals
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_amendment_proposals_lifecycle BEFORE UPDATE ON constitutional_amendment.amendment_proposals
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_amendment_proposals_audit AFTER INSERT OR UPDATE OR DELETE ON constitutional_amendment.amendment_proposals
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE constitutional_amendment.amendment_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE constitutional_amendment.amendment_proposals FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS amendment_proposals_public_select ON constitutional_amendment.amendment_proposals;
CREATE POLICY amendment_proposals_public_select ON constitutional_amendment.amendment_proposals FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- constitutional_amendment.amendment_review_records (UERS Ch.49: "The
-- immutable record of a technical or legal review of an Amendment
-- Proposal, carrying the reviewer's identity, outcome, and rationale.")
-- Classification: Audit Data. Composition CASCADE from Amendment
-- Proposal.
-- ----------------------------------------------------------------------------
CREATE TABLE constitutional_amendment.amendment_review_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    amendment_proposal_id        UUID NOT NULL REFERENCES constitutional_amendment.amendment_proposals(id) ON DELETE CASCADE,
    reviewer_user_id             UUID REFERENCES identity.users(id) ON DELETE RESTRICT, -- "reviewer's identity"
    -- GAP: no review-outcome/review-rationale column specified beyond
    -- "outcome, and rationale" -- no shape given for either.
    owning_domain               TEXT NOT NULL DEFAULT 'Constitutional Amendment & Schema Evolution Domain',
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

CREATE INDEX idx_amendment_review_records_proposal_id ON constitutional_amendment.amendment_review_records (amendment_proposal_id);
CREATE INDEX idx_amendment_review_records_reviewer_id ON constitutional_amendment.amendment_review_records (reviewer_user_id);

CREATE OR REPLACE TRIGGER trg_amendment_review_records_audit AFTER INSERT OR UPDATE OR DELETE ON constitutional_amendment.amendment_review_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: immutable Audit Data, append-only.

ALTER TABLE constitutional_amendment.amendment_review_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE constitutional_amendment.amendment_review_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS amendment_review_records_no_select_yet ON constitutional_amendment.amendment_review_records;
CREATE POLICY amendment_review_records_no_select_yet ON constitutional_amendment.amendment_review_records FOR SELECT
    USING (false); -- Audit Data default, closed pending Part VIII role provisioning

-- ----------------------------------------------------------------------------
-- constitutional_amendment.amendment_tokens (UERS Ch.49: "The
-- cryptographically signed execution authority generated upon unanimous
-- Architecture Review Board approval (DAC Appendix H Stage 4–5),
-- authorizing physical execution of the corresponding migration.")
-- Classification: Regulated Data, Audit Data. One-to-One RESTRICT to
-- Amendment Proposal.
-- ----------------------------------------------------------------------------
CREATE TABLE constitutional_amendment.amendment_tokens (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    amendment_proposal_id        UUID NOT NULL UNIQUE REFERENCES constitutional_amendment.amendment_proposals(id) ON DELETE RESTRICT, -- One-to-One via UNIQUE
    -- GAP: no cryptographic-signature/token-value column specified beyond
    -- "cryptographically signed execution authority" -- no shape given
    -- for the signature payload itself.
    owning_domain               TEXT NOT NULL DEFAULT 'Constitutional Amendment & Schema Evolution Domain',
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

CREATE INDEX idx_amendment_tokens_proposal_id ON constitutional_amendment.amendment_tokens (amendment_proposal_id);

CREATE OR REPLACE TRIGGER trg_amendment_tokens_updated_at BEFORE UPDATE ON constitutional_amendment.amendment_tokens
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_amendment_tokens_lifecycle BEFORE UPDATE ON constitutional_amendment.amendment_tokens
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_amendment_tokens_audit AFTER INSERT OR UPDATE OR DELETE ON constitutional_amendment.amendment_tokens
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE constitutional_amendment.amendment_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE constitutional_amendment.amendment_tokens FORCE ROW LEVEL SECURITY;
-- Regulated + Audit Data mix, Highest Protection Prevails -> closed default.
DROP POLICY IF EXISTS amendment_tokens_no_select_yet ON constitutional_amendment.amendment_tokens;
CREATE POLICY amendment_tokens_no_select_yet ON constitutional_amendment.amendment_tokens FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- constitutional_amendment.schema_migration_records (UERS Ch.49: "The
-- immutable record of a physical DDL migration execution, linked to its
-- Amendment Token, carrying the structural hash signatures of the affected
-- schema objects before and after the migration (DAC Chapter 44).")
-- Classification: Audit Data, Metadata. Many-to-One RESTRICT to
-- Amendment Token. Many-to-One RESTRICT to Schema Manifest (Chapter 41)
-- for both before and after signatures.
-- ----------------------------------------------------------------------------
CREATE TABLE constitutional_amendment.schema_migration_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    amendment_token_id           UUID NOT NULL REFERENCES constitutional_amendment.amendment_tokens(id) ON DELETE RESTRICT,
    before_schema_manifest_id    UUID NOT NULL REFERENCES master_data.schema_manifests(id) ON DELETE RESTRICT, -- "carrying the structural hash signatures...before and after"
    after_schema_manifest_id     UUID NOT NULL REFERENCES master_data.schema_manifests(id) ON DELETE RESTRICT,
    -- GAP: no migration-script-name/execution-timestamp column specified
    -- beyond "physical DDL migration execution" -- no shape given for the
    -- execution metadata itself.
    owning_domain               TEXT NOT NULL DEFAULT 'Constitutional Amendment & Schema Evolution Domain',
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

CREATE INDEX idx_schema_migration_records_token_id ON constitutional_amendment.schema_migration_records (amendment_token_id);
CREATE INDEX idx_schema_migration_records_before_manifest ON constitutional_amendment.schema_migration_records (before_schema_manifest_id);
CREATE INDEX idx_schema_migration_records_after_manifest ON constitutional_amendment.schema_migration_records (after_schema_manifest_id);

CREATE OR REPLACE TRIGGER trg_schema_migration_records_audit AFTER INSERT OR UPDATE OR DELETE ON constitutional_amendment.schema_migration_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: immutable Audit Data, append-only.

ALTER TABLE constitutional_amendment.schema_migration_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE constitutional_amendment.schema_migration_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS schema_migration_records_no_select_yet ON constitutional_amendment.schema_migration_records;
CREATE POLICY schema_migration_records_no_select_yet ON constitutional_amendment.schema_migration_records FOR SELECT
    USING (false); -- Audit Data default, closed pending Part VIII role provisioning

-- ----------------------------------------------------------------------------
-- constitutional_amendment.constitutional_amendment_log_entries (UERS
-- Ch.49: "An immutable, append-only record of every completed
-- constitutional amendment, forming the definitive historical record of
-- the UERS's and DAC's structural evolution.") Classification: Audit
-- Data, Official Data. One-to-One RESTRICT to Amendment Token.
-- ----------------------------------------------------------------------------
CREATE TABLE constitutional_amendment.constitutional_amendment_log_entries (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    amendment_token_id           UUID NOT NULL UNIQUE REFERENCES constitutional_amendment.amendment_tokens(id) ON DELETE RESTRICT, -- One-to-One via UNIQUE
    -- GAP: no amendment-summary/completion-timestamp column specified
    -- beyond "every completed constitutional amendment" -- no shape given
    -- for the log entry's content itself.
    owning_domain               TEXT NOT NULL DEFAULT 'Constitutional Amendment & Schema Evolution Domain',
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

CREATE INDEX idx_constitutional_amendment_log_entries_token_id ON constitutional_amendment.constitutional_amendment_log_entries (amendment_token_id);

CREATE OR REPLACE TRIGGER trg_constitutional_amendment_log_entries_audit AFTER INSERT OR UPDATE OR DELETE ON constitutional_amendment.constitutional_amendment_log_entries
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: "immutable, append-only," same
-- reasoning as fees.fee_transactions (0026) and peers.

ALTER TABLE constitutional_amendment.constitutional_amendment_log_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE constitutional_amendment.constitutional_amendment_log_entries FORCE ROW LEVEL SECURITY;
-- Audit + Official Data mix, Highest Protection Prevails -> closed default.
DROP POLICY IF EXISTS constitutional_amendment_log_entries_no_select_yet ON constitutional_amendment.constitutional_amendment_log_entries;
CREATE POLICY constitutional_amendment_log_entries_no_select_yet ON constitutional_amendment.constitutional_amendment_log_entries FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.49, verified in source):
-- Constitutional amendments require unanimous (100%) Architecture Review
-- Board consensus (DAC Appendix H) -- application-layer governance process,
-- not a declarative DDL constraint; the amendment_review_records table
-- captures the review trail, and the amendment_tokens table carries the
-- cryptographic proof of unanimous approval. No amendment bypasses any
-- of the seven stages defined in DAC Appendix H -- an Amendment Token
-- that does not trace to a completed, seven-stage record is
-- constitutionally void and triggers automated rollback (DAC §71.3) --
-- realized structurally by the One-to-One RESTRICT from amendment_tokens
-- to amendment_proposals (no token without a proposal) and the Composition
-- CASCADE from amendment_proposals to amendment_review_records (every
-- proposal carries its complete review trail); the "seven-stage"
-- validation logic is an application-layer concern (PIS Part X
-- validation function). The Constitutional Amendment Log is append-only
-- and permanently retained -- realized by the absence of updated_at/
-- lifecycle triggers on constitutional_amendment_log_entries (append-only)
-- and the §56.5 DELETE revocation at the role level (Part VIII,
-- deferred). Tables carrying Regulated/Audit classification are subject
-- to §56.5 non-destructive immutability: DELETE revoked at the role
-- level (Part VIII, deferred).
-- ----------------------------------------------------------------------------
-- ============================================================================
