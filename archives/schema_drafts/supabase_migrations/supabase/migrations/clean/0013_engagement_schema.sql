-- Migration: 0013_engagement_schema.sql
-- Source: UERS Chapter 21 (Citizen Engagement Domain Entities)
--         DSS Chapter 21 (Citizen Engagement Schema)
--         DAC Chapter 15 (Citizen Engagement Domain)
--
-- See 0009's header note on citation format (Chapter/Section, not ¶-number).
--
-- SCOPE: Same discipline as 0009-0012 -- universal columns + only the FK
-- columns the Relationship Register explicitly requires. GAPs flagged
-- inline, not resolved by invention.
--
-- DEPENDENCY-ORDER NOTE: DSS Part III Chapter 50 fixes the cross-schema
-- dependency chain as "identity -> ckm -> knowledge_governance -> udre ->
-- trust -> (operational schemas: engagement, communication, emergency,
-- workflow_queue, fees, forms, documents) -> analytics -> ai -> integration
-- -> admin." engagement is therefore first among the operational-tier
-- schemas, consistent with continuing the build in UERS chapter order
-- (21 next after 20, per the prior session's stated plan).
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS engagement;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('engagement', 'Citizen Engagement Domain', 'UERS Chapter 21', 9)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- engagement.engagement_cases  (UERS Ch.21 Entity Register: Engagement Case)
-- "A citizen-originated grievance, inquiry, or feedback record, supporting
-- full decoupling of participant identity from content." Classification:
-- Personal Data, Operational Data.
--
-- Two Many-to-One RESTRICT FKs registered under one bullet: "Engagement
-- Case -(Many-to-One, RESTRICT)-> Service, Organization: every case
-- references the Service or Organization it concerns." The source text
-- uses a comma ("Service, Organization") rather than presenting an
-- exclusive either/or the way udre.eligibility_evaluations' "Decision Tree
-- or Rule Set" (0009) did -- that phrasing there was read as mutually
-- exclusive and enforced with an exactly-one CHECK. Here the prose "the
-- Service OR Organization it concerns" is ambiguous as to exclusivity, so
-- rather than assume exactly-one (which could reject a legitimate case
-- naming both), this migration enforces only the weaker, textually
-- supported floor: at least one of the two must be present. FLAGGED as a
-- schema-review item for confirmation, not resolved by assuming the
-- stricter reading.
-- ----------------------------------------------------------------------------
CREATE TABLE engagement.engagement_cases (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                     UUID REFERENCES identity.users(id) ON DELETE SET NULL, -- "identity may be decoupled from content on request" (UERS Ch.21)
    service_id                  UUID REFERENCES ckm.services(id) ON DELETE RESTRICT,
    organization_id             UUID REFERENCES ckm.organizations(id) ON DELETE RESTRICT,
    -- GAP: no complaint/inquiry content column specified. UERS Ch.21
    -- describes the entity's function ("grievance, inquiry, or feedback
    -- record") but gives no attribute shape for the content itself --
    -- unlike search_index_entries' search_vector (0012), a case's content
    -- is genuinely open business content (what the citizen actually wrote),
    -- not a structural mechanism the table needs to function as a
    -- relationship or constraint target. Left as a GAP, not invented.
    owning_domain               TEXT NOT NULL DEFAULT 'Citizen Engagement Domain',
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
    CONSTRAINT chk_engagement_cases_concerns_something CHECK (
        service_id IS NOT NULL OR organization_id IS NOT NULL
    ) -- weaker, textually-supported floor; see note above re: exclusivity ambiguity
);

CREATE INDEX idx_engagement_cases_user_id ON engagement.engagement_cases (user_id);
CREATE INDEX idx_engagement_cases_service_id ON engagement.engagement_cases (service_id);
CREATE INDEX idx_engagement_cases_organization_id ON engagement.engagement_cases (organization_id);

CREATE OR REPLACE TRIGGER trg_engagement_cases_updated_at BEFORE UPDATE ON engagement.engagement_cases
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_engagement_cases_lifecycle BEFORE UPDATE ON engagement.engagement_cases
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_engagement_cases_audit AFTER INSERT OR UPDATE OR DELETE ON engagement.engagement_cases
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE engagement.engagement_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE engagement.engagement_cases FORCE ROW LEVEL SECURITY;
-- Personal Data + Operational Data mix -> Highest Protection Prevails (DSS
-- Chapter D) -> Personal Data's owner-or-delegated-membership default
-- applies (DSS Part VIII, confirmed verbatim in the newly-reviewed PIS Part
-- XIII policy-family table). Because user_id is nullable ("decoupled on
-- request"), a decoupled case has no owner to scope by; such rows are
-- constitutionally intended to be anonymized, not merely access-restricted
-- to nobody, so this policy intentionally denies owner-based SELECT once
-- user_id is NULL -- consistent with "full decoupling," not a gap.
DROP POLICY IF EXISTS engagement_cases_owner_select ON engagement.engagement_cases;
CREATE POLICY engagement_cases_owner_select ON engagement.engagement_cases FOR SELECT
    USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- engagement.engagement_events  (UERS Ch.21 Entity Register: Engagement
-- Event). "A discrete, ordered state transition or action within an
-- Engagement Case's lifecycle." Composition CASCADE from Engagement Case.
-- Classification: Audit Data.
--
-- "Ordered" (same word used for ckm.workflow_steps in 0006) again implies a
-- sequence column as the minimum structural necessity for orderability --
-- INFERRED per the same reasoning applied to workflow_steps.step_order,
-- flagged identically.
-- ----------------------------------------------------------------------------
CREATE TABLE engagement.engagement_events (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    engagement_case_id          UUID NOT NULL REFERENCES engagement.engagement_cases(id) ON DELETE CASCADE,
    event_order                 INTEGER NOT NULL, -- INFERRED: "ordered" (UERS Ch.21) requires a sequence; same reasoning as ckm.workflow_steps.step_order (0006)
    owning_domain               TEXT NOT NULL DEFAULT 'Citizen Engagement Domain',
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
    UNIQUE (engagement_case_id, event_order)
);

CREATE INDEX idx_engagement_events_case_id ON engagement.engagement_events (engagement_case_id);

CREATE OR REPLACE TRIGGER trg_engagement_events_updated_at BEFORE UPDATE ON engagement.engagement_events
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_engagement_events_audit AFTER INSERT OR UPDATE OR DELETE ON engagement.engagement_events
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: this table IS itself an audit/history record of
-- its parent case's state transitions (Audit Data classification); applying
-- forward-only lifecycle progression to a row that already only records a
-- transition would be a category error, same reasoning as udre.decision_traces
-- (0009) and trust.trust_histories (0010).

ALTER TABLE engagement.engagement_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE engagement.engagement_events FORCE ROW LEVEL SECURITY;
-- Audit Data default (DSS Part VIII / PIS Part XIII): append-only, SELECT
-- gated to role_audit_reader. That role is now formally named (PIS Part
-- XIII) but no migration in this set has yet issued the CREATE ROLE /
-- GRANT statements provisioning it -- same placeholder pattern as
-- knowledge_governance.verification_records (0008), closed pending that
-- future role-provisioning migration.
DROP POLICY IF EXISTS engagement_events_no_select_yet ON engagement.engagement_events;
CREATE POLICY engagement_events_no_select_yet ON engagement.engagement_events FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- engagement.community_observations  (UERS Ch.21 Entity Register: Community
-- Observation). "A field-sourced observation attached to a Service or
-- Location, distinct from official CKM fact until validated (Chapter 43,
-- Citizen-Contributed Knowledge Entities)." Classification: Personal Data,
-- Operational Data.
--
-- FLAGGED, NOT INVENTED: the entity description names an attachment to
-- "a Service or Location," but the Chapter 21 Relationship Register lists
-- only the three Engagement Case bullets above -- no FK for Community
-- Observation appears anywhere in the register. Adding a Service/Location
-- FK here would be exactly the kind of invented relationship this
-- project's discipline exists to avoid (same treatment as ckm.contacts'
-- withheld Service association in 0006, and udre.decision_trees' withheld
-- Rule FK in 0009). Left as universal-columns-only.
--
-- No reporter/user FK is registered either, despite "field-sourced"
-- implying a human source and the Personal Data classification implying
-- someone's personal data is at stake. Without a scoping column, an
-- owner-or-delegated policy cannot be constructed; per Highest Protection
-- Prevails (DSS Chapter D), the safer posture is a closed default rather
-- than an open one, pending a UERS amendment that actually registers the
-- missing relationship.
-- ----------------------------------------------------------------------------
CREATE TABLE engagement.community_observations (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no Service/Location FK (unregistered relationship, see note above).
    -- GAP: no reporter/user FK (unregistered relationship, see note above).
    -- GAP: no observation-content column specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Citizen Engagement Domain',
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

CREATE OR REPLACE TRIGGER trg_community_observations_updated_at BEFORE UPDATE ON engagement.community_observations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_community_observations_lifecycle BEFORE UPDATE ON engagement.community_observations
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_community_observations_audit AFTER INSERT OR UPDATE OR DELETE ON engagement.community_observations
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE engagement.community_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE engagement.community_observations FORCE ROW LEVEL SECURITY;
-- Closed default per the reasoning in the note above (no scoping column
-- available for an owner-or-delegated policy); flagged rather than opened
-- to "authenticated" the way genuinely ownerless Metadata tables were
-- (e.g. udre.rule_relationships, 0009), because this table's classification
-- includes Personal Data, which carries the more protective default.
DROP POLICY IF EXISTS community_observations_no_select_yet ON engagement.community_observations;
CREATE POLICY community_observations_no_select_yet ON engagement.community_observations FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- DEFERRED FK COMPLETION: migration 0010 (Trust Infrastructure) deferred
-- trust.trust_events.engagement_case_id because engagement.engagement_cases
-- did not yet exist. UERS Chapter 53 (Trust Infrastructure Cross-Domain
-- Relationships) registers "Trust Event -(Many-to-One, RESTRICT)->
-- Engagement Case: citizen-reported incidents trigger trust events," and
-- DSS Part III Chapter 53 confirms the exact column and cascade verbatim:
-- "trust.trust_events.engagement_case_id -> engagement.engagement_cases(id)
-- ON DELETE RESTRICT." Completed now that the target table exists, same
-- pattern as identity.memberships.organization_id (0005 -> 0006) and
-- ckm.locations.facility_coordinate_id (0006 -> 0011).
-- ----------------------------------------------------------------------------
ALTER TABLE trust.trust_events
    ADD COLUMN IF NOT EXISTS engagement_case_id UUID REFERENCES engagement.engagement_cases(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_trust_events_engagement_case_id ON trust.trust_events (engagement_case_id);

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.21, verified in source): community
-- feedback never overwrites official CKM fields; it is evidence considered
-- through Chapter 16's (Knowledge Governance) verification process. No
-- structural mechanism enforces this here beyond the absence of any write
-- path from this schema into ckm.* -- there simply is no FK or trigger
-- granting engagement.* write access to ckm tables, which is itself the
-- enforcement (the constraint is what does NOT exist, not what does).
-- ----------------------------------------------------------------------------
-- ============================================================================
