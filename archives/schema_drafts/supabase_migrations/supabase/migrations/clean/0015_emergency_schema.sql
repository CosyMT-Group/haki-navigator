-- Migration: 0015_emergency_schema.sql
-- Source: UERS Chapter 23 (Emergency Infrastructure Domain Entities)
--         UERS Chapter 57/59 (Inheritance Hierarchy / Relationship Type
--           Catalog -- Level 2 specializations)
--         DSS Chapter 23 (Emergency Infrastructure Schema)
--         DSS Part V (Inheritance & Specialization Schema Strategy)
--         DAC Chapter 17 (Emergency Infrastructure Domain)
--
-- See 0009's header note on citation format (Chapter/Section, not ¶-number).
--
-- *** SCHEMA-REVIEW FLAG -- DSS-INTERNAL CONFLICT, RESOLVED BY FOLLOWING
-- THE MORE SPECIFIC, RULE-DERIVED SOURCE ***
--
-- DSS's own Appendix A (Entity Registry Index) and Appendix B (Relationship
-- Register) both list "emergency.emergency_alerts" and
-- "emergency.critical_response_nodes" as table names under the `emergency`
-- schema. But DSS Part V (Inheritance & Specialization Schema Strategy),
-- which is the section that actually derives physical placement from
-- constitutional rule, states explicitly and in detail:
--
--   "communication.emergency_alerts(id PK/FK ->
--    communication.dispatched_notifications) -- adds priority and
--    dispatch-channel columns."
--   "ckm.critical_response_nodes(id PK/FK -> ckm.organizations) -- adds
--    emergency-designation columns."
--
-- This is not a naming variant -- it places both tables in DIFFERENT
-- schemas than Appendix A/B name. Part V's placement is the one actually
-- derived from a stated rule: DSS Chapter G's Composition/co-location
-- principle ("the child table is physically located in the same schema as
-- its parent... reflecting that the child has no independent meaning"),
-- applied here because UERS Chapter 57/59 registers both relationships as
-- Inheritance (shared primary key), not as ordinary Dependency or
-- Composition FKs: Emergency Alert specializes Dispatched Notification
-- (Chapter 22, `communication` schema) and Critical Response Node
-- specializes Organization (Chapter 14, `ckm` schema). A specialized
-- (inheriting) table shares its identity with, and therefore its schema
-- with, the general table it specializes -- exactly the Chapter F rule
-- already realized for audit.mutation_records (0002).
--
-- Appendix A/B's flat table-name listing appears to have been generated
-- per-chapter without cross-checking the Inheritance Hierarchy of UERS
-- Chapter 57 against the co-location rule of DSS Chapter G/F. This
-- migration follows DSS Part V -- the more specific, rule-derived, and
-- fully justified statement -- and places both tables accordingly. The
-- Appendix A/B naming should be corrected in a future DSS revision rather
-- than treated as authoritative; this conflict is not silently resolved,
-- it is surfaced here for that correction to happen.
--
-- Consequence for this migration: the `emergency` schema itself ends up
-- considerably smaller than Chapter 23's three-entity register might
-- suggest -- it owns only Incident outright; the other two entities are
-- physically realized as additions to schemas built in earlier migrations.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS emergency;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('emergency', 'Emergency Infrastructure Domain', 'UERS Chapter 23', 11)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- emergency.incidents  (UERS Ch.23 Entity Register: Incident)
-- "A canonical representation of an emergency or crisis event requiring
-- coordinated response." Classification: Operational Data. The only entity
-- of the three actually owned by, and physically located in, the
-- `emergency` schema (see header note above).
--
-- Location FK: "Incident -(Many-to-One, RESTRICT)-> Spatial
-- Boundary/Facility Coordinate: every Incident resolves to a governed
-- location for routing." Slash-separated either/or, same ambiguity
-- pattern as udre.eligibility_evaluations' "Decision Tree or Rule Set"
-- (0009) -- unlike the dispatched_notifications originating-event bullet
-- (0014), there is no "e.g." qualifier here, so this reads as a closed,
-- exhaustive either/or exactly like eligibility_evaluations, and is
-- realized the same way: two nullable declarative FKs with an
-- exactly-one CHECK, per DSS Chapter I's stated preference for
-- declarative referential integrity wherever the target set is small and
-- enumerable.
-- ----------------------------------------------------------------------------
CREATE TABLE emergency.incidents (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    spatial_boundary_id          UUID REFERENCES geospatial.spatial_boundaries(id) ON DELETE RESTRICT,
    facility_coordinate_id       UUID REFERENCES geospatial.facility_coordinates(id) ON DELETE RESTRICT,
    -- GAP: no incident-type/severity/description columns specified beyond
    -- "an emergency or crisis event requiring coordinated response" -- no
    -- shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Emergency Infrastructure Domain',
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
    CONSTRAINT chk_incidents_single_location_target CHECK (
        (spatial_boundary_id IS NOT NULL AND facility_coordinate_id IS NULL) OR
        (spatial_boundary_id IS NULL AND facility_coordinate_id IS NOT NULL)
    )
);

CREATE INDEX idx_incidents_spatial_boundary_id ON emergency.incidents (spatial_boundary_id);
CREATE INDEX idx_incidents_facility_coordinate_id ON emergency.incidents (facility_coordinate_id);

CREATE OR REPLACE TRIGGER trg_incidents_updated_at BEFORE UPDATE ON emergency.incidents
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_incidents_lifecycle BEFORE UPDATE ON emergency.incidents
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_incidents_audit AFTER INSERT OR UPDATE OR DELETE ON emergency.incidents
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- DAC Ch.17 Architecture Requirements state explicitly: "no heavy triggers
-- or blocking multi-table locks on the incident ingestion path." The three
-- lightweight triggers above (timestamp maintenance, lifecycle check, audit
-- write) are the same minimal set every entity table carries platform-wide;
-- none of them perform multi-table locking or heavy computation, so they
-- do not violate this principle. No additional trigger is added beyond the
-- shared baseline for that reason.

ALTER TABLE emergency.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergency.incidents FORCE ROW LEVEL SECURITY;
-- Operational Data has no explicit RLS default family (DSS Part VIII /
-- PIS Part XIII name only three families). Nearest documented analogue
-- applied (same as udre.eligibility_evaluations, 0009; geospatial.
-- routing_references, 0011), flagged. DAC Ch.17's Availability Supremacy
-- principle could plausibly argue for open/public visibility of active
-- incidents, but that is a product inference, not a stated RLS rule --
-- left at the same conservative nearest-analogue default as other
-- Operational Data tables rather than assumed open.
DROP POLICY IF EXISTS incidents_authenticated_select ON emergency.incidents;
CREATE POLICY incidents_authenticated_select ON emergency.incidents FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- communication.emergency_alerts  (UERS Ch.23 Entity Register: Emergency
-- Alert). "A dispatched, high-priority communication associated with an
-- Incident, specialized from Dispatched Notification." Classification:
-- Operational Data. Realized in the `communication` schema per the header
-- note above (DSS Part V's explicit Chapter F/G-derived placement).
--
-- Shared-primary-key Inheritance from communication.dispatched_notifications
-- (UERS Ch.57/59), realized identically to communication.delivery_receipts
-- (0014) and audit.mutation_records (0002): no independent universal-column
-- set, since the parent row already carries lifecycle/provenance/ownership
-- for this shared identity.
--
-- incident_id: realizes the SEPARATE Composition relationship "Incident
-- -(One-to-Many, Composition, CASCADE)-> Emergency Alert" -- this is a
-- second, ordinary FK relationship layered on top of the inheritance
-- relationship above; an Emergency Alert is simultaneously a specialization
-- of Dispatched Notification (shared PK) AND owned by an Incident (ordinary
-- FK), which is architecturally consistent since inheritance and
-- composition answer different questions (identity vs. ownership).
--
-- priority, dispatch_channel: DSS Part V explicitly names these two
-- columns ("adds priority and dispatch-channel columns") -- a direct
-- citation, not an inference, though DSS gives no value domain or type for
-- either. Declared as plain TEXT without a CHECK enum since no enumeration
-- is given anywhere in the source documents; flagged as a schema-review
-- item for whichever future UERS/DSS pass defines the actual value sets.
-- ----------------------------------------------------------------------------
CREATE TABLE communication.emergency_alerts (
    id                          UUID PRIMARY KEY REFERENCES communication.dispatched_notifications(id) ON DELETE CASCADE,
    incident_id                 UUID NOT NULL REFERENCES emergency.incidents(id) ON DELETE CASCADE,
    priority                    TEXT,          -- named by DSS Part V; no value domain given, see note above
    dispatch_channel            TEXT           -- named by DSS Part V; no value domain given, see note above
);

CREATE INDEX idx_emergency_alerts_incident_id ON communication.emergency_alerts (incident_id);

COMMENT ON TABLE communication.emergency_alerts IS
    'Shared-primary-key specialization (Inheritance, UERS Ch.57/59) of '
    'communication.dispatched_notifications, per DSS Part V. Physically '
    'located in the communication schema per Chapter F/G co-location rule, '
    'NOT the emergency schema Appendix A/B name -- see this migration''s '
    'header note.';

-- No independent lifecycle/audit triggers, same reasoning as
-- communication.delivery_receipts (0014): the parent row's triggers already
-- govern this shared identity.

ALTER TABLE communication.emergency_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE communication.emergency_alerts FORCE ROW LEVEL SECURITY;
-- Unlike its parent (dispatched_notifications, closed pending the
-- recipient-FK gap flagged in 0014), an Emergency Alert is a mass/agency
-- broadcast, not an individually-addressed message -- DAC Ch.17's
-- Availability Supremacy and Fail-Safe Redundancy principles favor broad
-- reach over restriction for this specific specialization. RLS is
-- evaluated per physical table, so this is a deliberate, cited departure
-- from the parent's default, not an inconsistency with it.
DROP POLICY IF EXISTS emergency_alerts_authenticated_select ON communication.emergency_alerts;
CREATE POLICY emergency_alerts_authenticated_select ON communication.emergency_alerts FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- ckm.critical_response_nodes  (UERS Ch.23 Entity Register: Critical
-- Response Node). "A designated agency or facility (specializing
-- Organization, Chapter 14) participating in emergency coordination."
-- Classification: Official Data. Realized in the `ckm` schema per the
-- header note above.
--
-- Shared-primary-key Inheritance from ckm.organizations (UERS Ch.57/59),
-- same pattern as communication.emergency_alerts above.
--
-- "adds emergency-designation columns" (DSS Part V) -- named but not
-- enumerated; no specific column shape given anywhere. Left as GAP rather
-- than the priority/dispatch_channel treatment above, since DSS Part V's
-- phrasing for the Alert table named the columns individually while its
-- phrasing here stays generic ("emergency-designation columns," plural,
-- unspecified) -- a materially vaguer citation that does not support
-- inventing specific column names.
-- ----------------------------------------------------------------------------
CREATE TABLE ckm.critical_response_nodes (
    id                          UUID PRIMARY KEY REFERENCES ckm.organizations(id) ON DELETE CASCADE
    -- GAP: "emergency-designation columns" (DSS Part V) named generically,
    -- not enumerated; withheld rather than invented.
);

COMMENT ON TABLE ckm.critical_response_nodes IS
    'Shared-primary-key specialization (Inheritance, UERS Ch.57/59) of '
    'ckm.organizations, per DSS Part V. Physically located in the ckm '
    'schema per Chapter F/G co-location rule, NOT the emergency schema '
    'Appendix A/B name -- see this migration''s header note.';

ALTER TABLE ckm.critical_response_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE ckm.critical_response_nodes FORCE ROW LEVEL SECURITY;
-- Official Data default (DSS Part VIII / PIS Part XIII, confirmed family):
-- unrestricted SELECT, role-gated write. Gated on the parent organization's
-- own lifecycle_status via a join, since this table carries no
-- lifecycle_status column of its own (shared identity, see note above).
DROP POLICY IF EXISTS critical_response_nodes_public_select ON ckm.critical_response_nodes;
CREATE POLICY critical_response_nodes_public_select ON ckm.critical_response_nodes FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM ckm.organizations o
        WHERE o.id = ckm.critical_response_nodes.id
        AND o.lifecycle_status IN ('published','active')
    ));

-- ----------------------------------------------------------------------------
-- emergency.incident_critical_response_nodes  (junction table realizing
-- "emergency.incidents -> emergency.critical_response_nodes -- Many-to-Many
-- (junction table), ON DELETE RESTRICT. multiple agencies may respond to
-- one Incident" -- DSS Chapter 23). The junction's second leg now points
-- to ckm.critical_response_nodes per the header note's resolved placement,
-- not to a table actually named emergency.critical_response_nodes (which
-- this migration does not create, for the reasons stated above). The
-- junction table itself is physically named/located in `emergency` since
-- neither Chapter G nor Part V registers it as its own Canonical Entity,
-- and RESTRICT (not the child schema's usual CASCADE) is the cascade this
-- specific relationship bullet names.
-- ----------------------------------------------------------------------------
CREATE TABLE emergency.incident_critical_response_nodes (
    incident_id                UUID NOT NULL REFERENCES emergency.incidents(id) ON DELETE RESTRICT,
    critical_response_node_id  UUID NOT NULL REFERENCES ckm.critical_response_nodes(id) ON DELETE RESTRICT,
    PRIMARY KEY (incident_id, critical_response_node_id)
);
CREATE INDEX idx_incident_crn_node_id ON emergency.incident_critical_response_nodes (critical_response_node_id);
ALTER TABLE emergency.incident_critical_response_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergency.incident_critical_response_nodes FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS incident_crn_authenticated_select ON emergency.incident_critical_response_nodes;
CREATE POLICY incident_crn_authenticated_select ON emergency.incident_critical_response_nodes FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.23 / DAC Ch.17, verified in
-- source): emergency entities favor availability and strict chronology
-- over normalization elegance; engineering realization is governed by DAC
-- Chapter 47 (Capacity Planning) for elastic scale. No partitioning is
-- applied to emergency.incidents here -- PIS Part IX's Appendix E
-- qualification test (Audit/Financial classification AND append-only
-- growth) restricts native partitioning to exactly four named tables
-- (audit.audit_events, integration.integration_log_entries, trust.
-- trust_history, fees.fee_transactions), none of which is this table;
-- Incident is Operational Data and is neither append-only nor
-- Audit/Financial classified, so it does not qualify. Elastic scale for
-- this table is therefore a Part IX/Capacity Planning operational concern
-- deferred beyond this migration set, not an oversight.
-- ----------------------------------------------------------------------------
-- ============================================================================
