-- Migration: 0036_citizen_knowledge_schema.sql
-- Source: UERS Chapter 43 (Citizen-Contributed Knowledge & Verification
--         Pipeline Domain Entities), DAC Chapter 37
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS citizen_knowledge;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('citizen_knowledge', 'Citizen-Contributed Knowledge & Verification Pipeline Domain', 'UERS Chapter 43', 31)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- citizen_knowledge.citizen_submissions (UERS Ch.43: "A community-sourced
-- contribution of factual information about a Service, Organization, or
-- Location, held in a staging structure wholly separate from CKM
-- canonical tables until it passes verification.") Classification:
-- Personal Data, Operational Data. Many-to-One SET NULL to User.
-- ----------------------------------------------------------------------------
CREATE TABLE citizen_knowledge.citizen_submissions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                      UUID REFERENCES identity.users(id) ON DELETE SET NULL, -- "may be anonymized on request without losing the submission itself"
    -- GAP: no submission-content/category column specified beyond
    -- "community-sourced contribution of factual information" -- no shape
    -- given for the content itself (contrast engagement.engagement_cases,
    -- 0013, where the same gap was flagged).
    owning_domain               TEXT NOT NULL DEFAULT 'Citizen-Contributed Knowledge & Verification Pipeline Domain',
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

CREATE INDEX idx_citizen_submissions_user_id ON citizen_knowledge.citizen_submissions (user_id);

CREATE OR REPLACE TRIGGER trg_citizen_submissions_updated_at BEFORE UPDATE ON citizen_knowledge.citizen_submissions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_citizen_submissions_lifecycle BEFORE UPDATE ON citizen_knowledge.citizen_submissions
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_citizen_submissions_audit AFTER INSERT OR UPDATE OR DELETE ON citizen_knowledge.citizen_submissions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE citizen_knowledge.citizen_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE citizen_knowledge.citizen_submissions FORCE ROW LEVEL SECURITY;
-- Personal Data + Operational Data mix -> Highest Protection Prevails
-- -> Personal Data's owner-or-delegated default. user_id is nullable
-- (anonymization), so decoupled rows have no owner to scope by --
-- consistent with "full decoupling," same reasoning as
-- engagement.engagement_cases (0013).
DROP POLICY IF EXISTS citizen_submissions_owner_select ON citizen_knowledge.citizen_submissions;
CREATE POLICY citizen_submissions_owner_select ON citizen_knowledge.citizen_submissions FOR SELECT
    USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- citizen_knowledge.staging_linkages (UERS Ch.43: "The foreign-key
-- association between a Citizen Submission and the specific CKM entity
-- it purports to supplement or correct, establishing the correction
-- target without touching the canonical record.") Classification:
-- Metadata. One-to-One RESTRICT to Citizen Submission. Polymorphic
-- target to CKM Entity (Chapter 14).
-- ----------------------------------------------------------------------------
CREATE TABLE citizen_knowledge.staging_linkages (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    citizen_submission_id        UUID NOT NULL UNIQUE REFERENCES citizen_knowledge.citizen_submissions(id) ON DELETE RESTRICT, -- One-to-One via UNIQUE
    target_schema                TEXT NOT NULL,
    target_table                 TEXT NOT NULL,
    target_entity_id             UUID NOT NULL,
    owning_domain               TEXT NOT NULL DEFAULT 'Citizen-Contributed Knowledge & Verification Pipeline Domain',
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

CREATE INDEX idx_staging_linkages_target ON citizen_knowledge.staging_linkages (target_schema, target_table, target_entity_id);

CREATE OR REPLACE TRIGGER trg_staging_linkages_updated_at BEFORE UPDATE ON citizen_knowledge.staging_linkages
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_staging_linkages_lifecycle BEFORE UPDATE ON citizen_knowledge.staging_linkages
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_staging_linkages_audit AFTER INSERT OR UPDATE OR DELETE ON citizen_knowledge.staging_linkages
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

CREATE OR REPLACE FUNCTION enforce_staging_linkage_target_exists()
RETURNS TRIGGER AS $$
DECLARE
    found_id UUID;
BEGIN
    EXECUTE format('SELECT id FROM %I.%I WHERE id = $1', NEW.target_schema, NEW.target_table)
        INTO found_id
        USING NEW.target_entity_id;
    IF found_id IS NULL THEN
        RAISE EXCEPTION 'Staging Linkage target not found: %.%(%) does not exist (UERS Ch.43)',
            NEW.target_schema, NEW.target_table, NEW.target_entity_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_staging_linkages_target_exists BEFORE INSERT OR UPDATE ON citizen_knowledge.staging_linkages
    FOR EACH ROW EXECUTE FUNCTION enforce_staging_linkage_target_exists();

ALTER TABLE citizen_knowledge.staging_linkages ENABLE ROW LEVEL SECURITY;
ALTER TABLE citizen_knowledge.staging_linkages FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS staging_linkages_owner_select ON citizen_knowledge.staging_linkages;
CREATE POLICY staging_linkages_owner_select ON citizen_knowledge.staging_linkages FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM citizen_knowledge.citizen_submissions s
        WHERE s.id = citizen_knowledge.staging_linkages.citizen_submission_id
        AND s.user_id = auth.uid()
    ));

-- ----------------------------------------------------------------------------
-- citizen_knowledge.submission_review_records (UERS Ch.43: "A governance
-- record of the assessment of a Citizen Submission, carrying the
-- reviewer's identity, assessment outcome, and the consensus weight
-- accumulated.") Classification: Audit Data. Composition CASCADE from
-- Citizen Submission.
-- ----------------------------------------------------------------------------
CREATE TABLE citizen_knowledge.submission_review_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    citizen_submission_id        UUID NOT NULL REFERENCES citizen_knowledge.citizen_submissions(id) ON DELETE CASCADE,
    reviewer_user_id             UUID REFERENCES identity.users(id) ON DELETE RESTRICT, -- "reviewer's identity"
    -- GAP: no assessment-outcome/consensus-weight column specified beyond
    -- "assessment outcome, and the consensus weight accumulated" -- no
    -- shape given for either.
    owning_domain               TEXT NOT NULL DEFAULT 'Citizen-Contributed Knowledge & Verification Pipeline Domain',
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

CREATE INDEX idx_submission_review_records_submission_id ON citizen_knowledge.submission_review_records (citizen_submission_id);
CREATE INDEX idx_submission_review_records_reviewer_id ON citizen_knowledge.submission_review_records (reviewer_user_id);

CREATE OR REPLACE TRIGGER trg_submission_review_records_audit AFTER INSERT OR UPDATE OR DELETE ON citizen_knowledge.submission_review_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: Audit Data, append-only reasoning.

ALTER TABLE citizen_knowledge.submission_review_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE citizen_knowledge.submission_review_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS submission_review_records_no_select_yet ON citizen_knowledge.submission_review_records;
CREATE POLICY submission_review_records_no_select_yet ON citizen_knowledge.submission_review_records FOR SELECT
    USING (false); -- Audit Data default, closed pending Part VIII role provisioning

-- ----------------------------------------------------------------------------
-- citizen_knowledge.promotion_records (UERS Ch.43: "An immutable record
-- of a Citizen Submission that has cleared the defined consensus
-- threshold and been formally promoted to the Knowledge Governance
-- pipeline as a Verification Record candidate.") Classification: Audit
-- Data, Official Data. One-to-One RESTRICT to Citizen Submission.
-- Many-to-One RESTRICT to Knowledge Governance Verification Record
-- (Chapter 16).
-- ----------------------------------------------------------------------------
CREATE TABLE citizen_knowledge.promotion_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    citizen_submission_id        UUID NOT NULL UNIQUE REFERENCES citizen_knowledge.citizen_submissions(id) ON DELETE RESTRICT, -- One-to-One
    verification_record_id       UUID REFERENCES knowledge_governance.verification_records(id) ON DELETE RESTRICT, -- "enters Knowledge Governance as a governed Verification Record candidate"
    -- GAP: no consensus-threshold-clearance-timestamp column specified
    -- beyond "cleared the defined consensus threshold" -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Citizen-Contributed Knowledge & Verification Pipeline Domain',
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

CREATE INDEX idx_promotion_records_submission_id ON citizen_knowledge.promotion_records (citizen_submission_id);
CREATE INDEX idx_promotion_records_verification_id ON citizen_knowledge.promotion_records (verification_record_id);

CREATE OR REPLACE TRIGGER trg_promotion_records_audit AFTER INSERT OR UPDATE OR DELETE ON citizen_knowledge.promotion_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: "immutable record," append-only.

ALTER TABLE citizen_knowledge.promotion_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE citizen_knowledge.promotion_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS promotion_records_no_select_yet ON citizen_knowledge.promotion_records;
CREATE POLICY promotion_records_no_select_yet ON citizen_knowledge.promotion_records FOR SELECT
    USING (false); -- Audit + Official mix, Highest Protection Prevails -> closed default

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.43, verified in source): Citizen
-- input resides in distinct staging tables until official validation
-- passes (DAC §37 evidence segregation) -- realized by the separate
-- citizen_knowledge schema and the staging_linkages table that references
-- but does not mutate CKM entities. Community-sourced adjustments require
-- defined consensus weight before promotion to canonical knowledge --
-- realized by submission_review_records accumulating assessment outcomes
-- and promotion_records linking to knowledge_governance.verification_records
-- (the entry point to Chapter 16's governance pipeline). Tables carrying
-- Audit classification are subject to §56.5 non-destructive immutability:
-- DELETE revoked at the role level (Part VIII, deferred).
-- ----------------------------------------------------------------------------
-- [REMOVED PROSE]: 0037_invariant_constraints_schema.sql
-- ============================================================================
