-- Migration: 0027_workflow_queue_schema.sql
-- Source: UERS Chapter 35 (Workflow Ingress & Queue Management Domain
--         Entities), DAC Chapter 29 (Workflow Ingress & Queue Management
--         Domain)
--
-- Transcribed directly from the uploaded UERS .docx text (via pandoc), same
-- discipline as 0026. dependency_rank continues the sequence from 0026
-- (fees = 22).
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS workflow_queue;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('workflow_queue', 'Workflow Ingress & Queue Management Domain', 'UERS Chapter 35', 23)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- workflow_queue.service_level_agreements (UERS Ch.35: "The canonical
-- definition of the processing-time commitment for a specific Queue
-- Definition, traceable to institutional policy or regulation.")
-- Classification: Official Data, Regulated Data. Created first: Queue
-- Definition depends on it.
-- ----------------------------------------------------------------------------
CREATE TABLE workflow_queue.service_level_agreements (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no processing-time/commitment-value column specified beyond
    -- "processing-time commitment" -- no shape given (a duration/INTERVAL
    -- is plausible per PIS Appendix C's Duration category, but no name is
    -- given for the column itself, so it is withheld rather than guessed).
    owning_domain               TEXT NOT NULL DEFAULT 'Workflow Ingress & Queue Management Domain',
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

CREATE OR REPLACE TRIGGER trg_slas_updated_at BEFORE UPDATE ON workflow_queue.service_level_agreements
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_slas_lifecycle BEFORE UPDATE ON workflow_queue.service_level_agreements
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_slas_audit AFTER INSERT OR UPDATE OR DELETE ON workflow_queue.service_level_agreements
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE workflow_queue.service_level_agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_queue.service_level_agreements FORCE ROW LEVEL SECURITY;
-- Official Data default (DSS Part VIII): unrestricted SELECT, role-gated write.
DROP POLICY IF EXISTS slas_public_select ON workflow_queue.service_level_agreements;
CREATE POLICY slas_public_select ON workflow_queue.service_level_agreements FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- workflow_queue.queue_definitions (UERS Ch.35: "The canonical
-- configuration of a work queue, specifying its tier, priority rules,
-- assignment logic, and escalation policy.") Classification: Metadata.
-- Many-to-One RESTRICT to Service Level Agreement.
-- ----------------------------------------------------------------------------
CREATE TABLE workflow_queue.queue_definitions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_level_agreement_id   UUID NOT NULL REFERENCES workflow_queue.service_level_agreements(id) ON DELETE RESTRICT,
    -- GAP: no tier/priority-rule/assignment-logic/escalation-policy column
    -- specified -- all four are named directly in the entity description
    -- ("specifying its tier, priority rules, assignment logic, and
    -- escalation policy") but none is given a concrete shape (numeric
    -- tier? enum? JSONB rule set?) -- withheld rather than guessed at,
    -- unlike the JSONB-container INFERRED treatment used elsewhere (e.g.
    -- search.relevance_configurations.parameters, 0012) where the entity's
    -- entire function depended on some container existing; here the table
    -- is still meaningfully creatable and FK-able without these columns,
    -- so the weaker "structural necessity" justification does not apply.
    owning_domain               TEXT NOT NULL DEFAULT 'Workflow Ingress & Queue Management Domain',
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

CREATE INDEX idx_queue_definitions_sla_id ON workflow_queue.queue_definitions (service_level_agreement_id);

CREATE OR REPLACE TRIGGER trg_queue_definitions_updated_at BEFORE UPDATE ON workflow_queue.queue_definitions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_queue_definitions_lifecycle BEFORE UPDATE ON workflow_queue.queue_definitions
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_queue_definitions_audit AFTER INSERT OR UPDATE OR DELETE ON workflow_queue.queue_definitions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE workflow_queue.queue_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_queue.queue_definitions FORCE ROW LEVEL SECURITY;
-- Metadata: no explicit RLS default family; nearest documented analogue
-- applied, same treatment as identity.roles (0005) and peers throughout.
DROP POLICY IF EXISTS queue_definitions_authenticated_select ON workflow_queue.queue_definitions;
CREATE POLICY queue_definitions_authenticated_select ON workflow_queue.queue_definitions FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- workflow_queue.work_items (UERS Ch.35: "A discrete, queued unit of
-- institutional case-processing work, assigned to a processing agent
-- (human or automated) for action within a declared service-level
-- agreement." Documented lifecycle subset: queued -> assigned ->
-- in-progress -> completed -> escalated -> closed, narrower than the
-- universal ten-stage CHECK, retained per the established "documented
-- subset" allowance.) Classification: Operational Data. Many-to-One
-- RESTRICT to Queue Definition and to ckm.workflow_definitions (Chapter
-- 14 -- "every Work Item is an execution instance of a Workflow
-- Definition").
--
-- "assigned to a processing agent (human or automated)" is an either/or
-- with no "e.g." qualifier reading as closed, but "human or automated" is
-- not itself a target-table enumeration the way "Decision Tree or Rule
-- Set" (0009) or "Spatial Boundary or Facility Coordinate" (0015) were --
-- an automated agent has no obvious table to reference anywhere in this
-- migration set. The Relationship Register itself does not separately
-- bullet an agent FK at all (only Queue Definition and Workflow
-- Definition are registered); agent assignment is instead realized
-- entirely through workflow_queue.assignment_records below, which DOES
-- carry an explicit "agent identity" column per its own entity
-- description. No agent FK is added directly to work_items for that
-- reason -- flagged, not silently worked around.
-- ----------------------------------------------------------------------------
CREATE TABLE workflow_queue.work_items (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    queue_definition_id           UUID NOT NULL REFERENCES workflow_queue.queue_definitions(id) ON DELETE RESTRICT,
    workflow_definition_id        UUID NOT NULL REFERENCES ckm.workflow_definitions(id) ON DELETE RESTRICT,
    owning_domain               TEXT NOT NULL DEFAULT 'Workflow Ingress & Queue Management Domain',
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

CREATE INDEX idx_work_items_queue_id ON workflow_queue.work_items (queue_definition_id);
CREATE INDEX idx_work_items_workflow_definition_id ON workflow_queue.work_items (workflow_definition_id);
-- Partial index: "Non-blocking SKIP LOCKED selection drives multi-agent
-- Work Item assignment" (UERS Ch.35 Governance Note, DAC §29 architecture
-- requirement) -- a direct, explicit citation for this index, not an
-- inferred addition. A queue-processor's SELECT ... FOR UPDATE SKIP LOCKED
-- query filters to queued/assigned rows within a specific queue; this
-- partial composite index supports exactly that access pattern.
CREATE INDEX idx_work_items_queue_status_pending ON workflow_queue.work_items (queue_definition_id, lifecycle_status)
    WHERE lifecycle_status IN ('proposed','under_review'); -- "queued/assigned" in UERS Ch.35's own subset language maps to this table's early universal-lifecycle stages; see documented-subset note above

CREATE OR REPLACE TRIGGER trg_work_items_updated_at BEFORE UPDATE ON workflow_queue.work_items
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_work_items_lifecycle BEFORE UPDATE ON workflow_queue.work_items
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_work_items_audit AFTER INSERT OR UPDATE OR DELETE ON workflow_queue.work_items
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE workflow_queue.work_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_queue.work_items FORCE ROW LEVEL SECURITY;
-- Operational Data has no explicit RLS default family; nearest documented
-- analogue applied (same as udre.eligibility_evaluations, 0009, and peers).
DROP POLICY IF EXISTS work_items_authenticated_select ON workflow_queue.work_items;
CREATE POLICY work_items_authenticated_select ON workflow_queue.work_items FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- workflow_queue.assignment_records (UERS Ch.35: "The immutable record of
-- a Work Item's assignment to a specific agent, carrying assignment time,
-- agent identity, and outcome.") Classification: Operational Data, Audit
-- Data. Composition CASCADE from Work Item.
--
-- "agent identity" -- human agents are identity.users; the entity
-- description's "human or automated" qualifier (also present on Work Item
-- above) means an automated agent has no corresponding table anywhere in
-- this migration set. agent_user_id is therefore nullable (an automated
-- assignment has no identity.users row) rather than NOT NULL, and no
-- separate automated-agent reference column is added, since no such table
-- or entity is registered anywhere in UERS Chapter 35 or elsewhere
-- reviewed -- flagged as a genuine functional gap (an automated-agent
-- record is nameable in prose but not yet realizable as a foreign key),
-- not resolved by inventing an ai.automated_agents table the UERS has not
-- established.
-- ----------------------------------------------------------------------------
CREATE TABLE workflow_queue.assignment_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    work_item_id                 UUID NOT NULL REFERENCES workflow_queue.work_items(id) ON DELETE CASCADE,
    agent_user_id                 UUID REFERENCES identity.users(id) ON DELETE RESTRICT, -- nullable: "human or automated" agent, see note above; NULL means an automated agent, not resolvable to a table in this migration set
    assigned_at                    TIMESTAMPTZ NOT NULL DEFAULT now(), -- "assignment time" -- named directly
    -- GAP: no outcome column specified beyond "outcome" itself -- no shape
    -- given.
    owning_domain               TEXT NOT NULL DEFAULT 'Workflow Ingress & Queue Management Domain',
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

CREATE INDEX idx_assignment_records_work_item_id ON workflow_queue.assignment_records (work_item_id);
CREATE INDEX idx_assignment_records_agent_user_id ON workflow_queue.assignment_records (agent_user_id);

CREATE OR REPLACE TRIGGER trg_assignment_records_audit AFTER INSERT OR UPDATE OR DELETE ON workflow_queue.assignment_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: "immutable record" (UERS Ch.35),
-- append-only, same reasoning as udre.decision_traces (0009) and peers.

ALTER TABLE workflow_queue.assignment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_queue.assignment_records FORCE ROW LEVEL SECURITY;
-- Audit Data component -> closed default pending Part VIII role
-- provisioning, same placeholder pattern used throughout.
DROP POLICY IF EXISTS assignment_records_no_select_yet ON workflow_queue.assignment_records;
CREATE POLICY assignment_records_no_select_yet ON workflow_queue.assignment_records FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- workflow_queue.escalation_events (UERS Ch.35: "A governed record of a
-- Work Item being elevated to a higher tier, with the reason, escalating
-- agent, and elapsed time recorded as evidence against the service-level
-- agreement.") Classification: Operational Data, Audit Data. Composition
-- CASCADE from Work Item; Many-to-One RESTRICT to Service Level Agreement
-- ("escalations are always recorded against the SLA they breach").
-- ----------------------------------------------------------------------------
CREATE TABLE workflow_queue.escalation_events (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    work_item_id                 UUID NOT NULL REFERENCES workflow_queue.work_items(id) ON DELETE CASCADE,
    service_level_agreement_id   UUID NOT NULL REFERENCES workflow_queue.service_level_agreements(id) ON DELETE RESTRICT,
    escalating_agent_user_id      UUID REFERENCES identity.users(id) ON DELETE RESTRICT, -- "escalating agent" -- same human/automated nullability reasoning as assignment_records.agent_user_id above
    elapsed_time                   INTERVAL, -- "elapsed time" -- named directly, PIS Appendix C Duration category
    -- GAP: no reason column specified beyond "the reason" itself -- no
    -- shape given (plain TEXT is plausible but no column name is given in
    -- the source).
    owning_domain               TEXT NOT NULL DEFAULT 'Workflow Ingress & Queue Management Domain',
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

CREATE INDEX idx_escalation_events_work_item_id ON workflow_queue.escalation_events (work_item_id);
CREATE INDEX idx_escalation_events_sla_id ON workflow_queue.escalation_events (service_level_agreement_id);
CREATE INDEX idx_escalation_events_agent_id ON workflow_queue.escalation_events (escalating_agent_user_id);

CREATE OR REPLACE TRIGGER trg_escalation_events_audit AFTER INSERT OR UPDATE OR DELETE ON workflow_queue.escalation_events
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No updated_at/lifecycle trigger: governed evidentiary record, append-only
-- reasoning, same treatment as assignment_records above.

ALTER TABLE workflow_queue.escalation_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_queue.escalation_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS escalation_events_no_select_yet ON workflow_queue.escalation_events;
CREATE POLICY escalation_events_no_select_yet ON workflow_queue.escalation_events FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.35, verified in source):
-- non-blocking SKIP LOCKED selection drives multi-agent Work Item
-- assignment (DAC §29 architecture requirement) -- realized above via
-- idx_work_items_queue_status_pending; the actual `FOR UPDATE SKIP LOCKED`
-- clause is a query-time concern (RPC/application layer, PIS Part XIII),
-- not a DDL object this migration creates. Escalation Events feed
-- performance signals into Chapter 18 (the Governance Note's own text
-- says "Chapter 18," but Chapter 18 in this corpus is Trust Infrastructure,
-- not Analytics -- Chapter 24 is Analytics & Intelligence. This is flagged
-- as a likely chapter-number error in the UERS source text itself, not
-- silently corrected: no FK is added from escalation_events to either
-- trust.* or analytics.* on the basis of this sentence, since which
-- domain it actually means is now ambiguous given the apparent typo)
-- via Chapter 36 (Audit Trail) -- realized structurally by every
-- escalation event already being captured through the standard
-- log_audit_event() trigger, no additional mechanism needed. Work Items
-- are never destructively deleted -- closed and archived per Chapter 6 --
-- realized by DELETE being revoked at the role level (Part VIII, deferred)
-- and by "closed" being one of the documented lifecycle subset's terminal
-- values.
-- ----------------------------------------------------------------------------
-- ============================================================================
