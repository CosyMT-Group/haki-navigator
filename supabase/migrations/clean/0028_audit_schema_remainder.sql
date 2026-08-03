-- Migration: 0028_audit_schema_remainder.sql
-- Source: UERS Chapter 36 (Audit Trail & Forensic Lineage Domain Entities),
--         DAC Chapter 30
--
-- The `audit` schema and its Audit Event / Mutation Record tables already
-- exist (0002, built early since every entity table's log_audit_event()
-- trigger depends on them). This migration adds the remaining Chapter 36
-- entities: Access Event Record (a second Inheritance specialization of
-- Audit Event, same Chapter F shared-key pattern as Mutation Record),
-- Forensic Chain Link, and Retention Policy Reference.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- audit.access_event_records (UERS Ch.36: "An Audit Event specialization
-- capturing authentication, authorization, and data-read events for
-- attribution and forensic analysis.") Classification: Audit Data,
-- Sensitive Personal Data (where it reveals individual behavior patterns).
-- Inheritance, shared primary key -> audit.audit_events, same Chapter F
-- pattern as audit.mutation_records (0002).
-- ----------------------------------------------------------------------------
CREATE TABLE audit.access_event_records (
    id            UUID PRIMARY KEY REFERENCES audit.audit_events(id) ON DELETE CASCADE
    -- GAP: no specific auth/access-outcome column specified beyond
    -- "authentication, authorization, and data-read events" -- no shape
    -- given; the parent audit_events row already carries operation/
    -- subject/actor/timestamp (0002), so this table's distinguishing
    -- content (what specifically was authenticated/authorized/read) is
    -- withheld rather than invented.
);

COMMENT ON TABLE audit.access_event_records IS
    'Shared-primary-key specialization (Inheritance) of audit.audit_events, '
    'per DSS Chapter F pattern (UERS Ch.36). No independent triggers: the '
    'parent row already governs this shared identity, same as '
    'audit.mutation_records (0002).';

ALTER TABLE audit.access_event_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit.access_event_records FORCE ROW LEVEL SECURITY;
-- Sensitive Personal Data component (conditional) -> closed default,
-- Highest Protection Prevails, same as its Audit Data parent.
DROP POLICY IF EXISTS access_event_records_no_select_yet ON audit.access_event_records;
CREATE POLICY access_event_records_no_select_yet ON audit.access_event_records FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- audit.forensic_chain_links (UERS Ch.36: "A cryptographic linking record
-- connecting sequential Audit Events into a tamper-detectable chain, as
-- required by DAC §30's continuous tamper-detection architecture.")
-- Classification: Audit Data. One-to-One Composition CASCADE -> Audit
-- Event ("each event carries exactly one chain link connecting it to its
-- predecessor") -- shared-primary-key pattern, same as access_event_records
-- above, but this is Composition (a link belongs to its event), not
-- Inheritance (a link is not a specialization/kind-of Audit Event) --
-- Chapter F's pattern text notes both realize identically as a shared PK,
-- so the physical DDL is the same shape despite the different UERS
-- relationship type; the COMMENT below records which one this is.
-- ----------------------------------------------------------------------------
CREATE TABLE audit.forensic_chain_links (
    id                UUID PRIMARY KEY REFERENCES audit.audit_events(id) ON DELETE CASCADE,
    previous_link_id   UUID REFERENCES audit.forensic_chain_links(id) ON DELETE RESTRICT, -- "connecting sequential Audit Events into a...chain" -- INFERRED structural minimum: a chain needs a predecessor pointer to be a chain at all, self-referencing on this table's own PK since each link's identity IS its event's identity
    chain_hash          TEXT -- "cryptographic linking record" -- INFERRED structural minimum: the hash value that makes the link cryptographic, no specific algorithm/encoding named in source
);

COMMENT ON TABLE audit.forensic_chain_links IS
    'Shared-primary-key specialization (One-to-One Composition, not '
    'Inheritance) of audit.audit_events, per DSS Chapter F pattern (UERS '
    'Ch.36). previous_link_id and chain_hash are INFERRED structural '
    'minimums -- see column comments in migration source -- not business '
    'content invented beyond what "cryptographic linking...chain" requires '
    'to function as a chain at all.';

CREATE INDEX idx_forensic_chain_links_previous_id ON audit.forensic_chain_links (previous_link_id);

ALTER TABLE audit.forensic_chain_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit.forensic_chain_links FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS forensic_chain_links_no_select_yet ON audit.forensic_chain_links;
CREATE POLICY forensic_chain_links_no_select_yet ON audit.forensic_chain_links FOR SELECT
    USING (false);

-- ----------------------------------------------------------------------------
-- audit.retention_policy_references (UERS Ch.36: "The governed record
-- specifying how long a category of Audit Event must be retained under
-- the applicable legal or regulatory obligation.") Classification:
-- Metadata, Regulated Data. Created before audit_events' FK completion
-- below, since Audit Event -(Many-to-One, RESTRICT)-> Retention Policy
-- Reference requires this table to exist first.
--
-- Documented lifecycle: this table carries the full universal lifecycle
-- set (no narrower documented subset given in source), unlike several
-- peer tables elsewhere in this migration set.
-- ----------------------------------------------------------------------------
CREATE TABLE audit.retention_policy_references (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    retention_duration            INTERVAL, -- "how long a category...must be retained" -- INFERRED structural minimum, PIS Appendix C Duration category, no specific value named
    -- GAP: no audit-event-category/legal-basis column specified beyond
    -- "under the applicable legal or regulatory obligation" -- no shape
    -- given for how the category or the citing obligation is stored.
    owning_domain               TEXT NOT NULL DEFAULT 'Audit Trail & Forensic Lineage Domain',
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

CREATE OR REPLACE TRIGGER trg_retention_policy_refs_updated_at BEFORE UPDATE ON audit.retention_policy_references
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_retention_policy_refs_lifecycle BEFORE UPDATE ON audit.retention_policy_references
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_retention_policy_refs_audit AFTER INSERT OR UPDATE OR DELETE ON audit.retention_policy_references
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE audit.retention_policy_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit.retention_policy_references FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS retention_policy_refs_authenticated_select ON audit.retention_policy_references;
CREATE POLICY retention_policy_refs_authenticated_select ON audit.retention_policy_references FOR SELECT
    USING (auth.role() = 'authenticated'); -- Metadata component, no explicit RLS family; nearest documented analogue applied, same treatment as peers throughout

-- ----------------------------------------------------------------------------
-- DEFERRED FK COMPLETION: audit.audit_events (0002) predates
-- retention_policy_references; the Many-to-One RESTRICT relationship named
-- in UERS Ch.36 is completed now.
-- ----------------------------------------------------------------------------
ALTER TABLE audit.audit_events
    ADD COLUMN IF NOT EXISTS retention_policy_reference_id UUID REFERENCES audit.retention_policy_references(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_audit_events_retention_policy_id ON audit.audit_events (retention_policy_reference_id);

-- ----------------------------------------------------------------------------
-- DEFERRED FK COMPLETION: "Audit Event -(Many-to-One, RESTRICT)-> Canonical
-- Entity (subject of the event)" is already realized by audit_events'
-- subject_schema/subject_table/subject_id discriminator (0002) -- this is
-- the same polymorphic pattern used throughout, not a gap; recorded here
-- for completeness against Chapter 36's Relationship Register, not as a
-- new column.
-- ----------------------------------------------------------------------------

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.36, verified in source):
-- autonomous database triggers copy table history to dedicated archival
-- audit logs, never the same table (DAC §30 Audit Layer separation) --
-- realized by log_audit_event() (0004) writing to the dedicated audit
-- schema rather than any in-place history column on the source table.
-- Forensic Chain Link cryptographic block linkage enables continuous
-- tamper-detection -- the linkage structure is realized above
-- (previous_link_id + chain_hash); the actual hash-computation and
-- chain-verification logic is application/Edge-Function work, not DDL,
-- and is not built here. Audit Events are retained across multi-decade
-- intervals per DAC Chapter 4 classification rules -- realized via the
-- retention_policy_reference_id FK completed above, plus DELETE being
-- revoked at the role level for Audit-classified tables (Part VIII,
-- deferred as throughout this migration set).
-- ----------------------------------------------------------------------------
-- ============================================================================
