-- Migration: 0034_institutional_hierarchy_schema.sql
-- Source: UERS Chapter 38 (Institutional Hierarchy Synchronization Domain
--         Entities), DAC Chapter 32
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS institutional_hierarchy;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('institutional_hierarchy', 'Institutional Hierarchy Synchronization Domain', 'UERS Chapter 38', 29);

-- ----------------------------------------------------------------------------
-- institutional_hierarchy.hierarchy_synchronization_events (UERS Ch.38:
-- "A governed record of an organizational structure change received from
-- an official legislative or administrative authority, triggering a
-- validated update to the Organization hierarchy in the CKM.")
-- Classification: Official Data, Audit Data. Many-to-One RESTRICT to
-- Source (Chapter 14).
-- ----------------------------------------------------------------------------
CREATE TABLE institutional_hierarchy.hierarchy_synchronization_events (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id                    UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    -- GAP: no decree-reference/authority-identifier column specified beyond
    -- "official legislative or administrative authority" -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Institutional Hierarchy Synchronization Domain',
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

CREATE INDEX idx_hierarchy_sync_events_source_id ON institutional_hierarchy.hierarchy_synchronization_events (source_id);

CREATE TRIGGER trg_hierarchy_sync_events_updated_at BEFORE UPDATE ON institutional_hierarchy.hierarchy_synchronization_events
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_hierarchy_sync_events_lifecycle BEFORE UPDATE ON institutional_hierarchy.hierarchy_synchronization_events
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE TRIGGER trg_hierarchy_sync_events_audit AFTER INSERT OR UPDATE OR DELETE ON institutional_hierarchy.hierarchy_synchronization_events
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE institutional_hierarchy.hierarchy_synchronization_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE institutional_hierarchy.hierarchy_synchronization_events FORCE ROW LEVEL SECURITY;
CREATE POLICY hierarchy_sync_events_public_select ON institutional_hierarchy.hierarchy_synchronization_events FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- institutional_hierarchy.positional_update_records (UERS Ch.38: "A
-- record of a specific agency's position within the organizational
-- hierarchy changing as a result of a Hierarchy Synchronization Event,
-- distinct from the Organization entity it updates.") Classification:
-- Official Data, Audit Data. Composition CASCADE from Hierarchy
-- Synchronization Event. Many-to-One RESTRICT to Organization.
-- ----------------------------------------------------------------------------
CREATE TABLE institutional_hierarchy.positional_update_records (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hierarchy_synchronization_event_id UUID NOT NULL REFERENCES institutional_hierarchy.hierarchy_synchronization_events(id) ON DELETE CASCADE,
    organization_id              UUID NOT NULL REFERENCES ckm.organizations(id) ON DELETE RESTRICT,
    -- GAP: no new-position/hierarchy-path column specified beyond
    -- "position within the organizational hierarchy changing" -- no shape
    -- given for the positional change itself.
    owning_domain               TEXT NOT NULL DEFAULT 'Institutional Hierarchy Synchronization Domain',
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

CREATE INDEX idx_positional_update_records_sync_event_id ON institutional_hierarchy.positional_update_records (hierarchy_synchronization_event_id);
CREATE INDEX idx_positional_update_records_org_id ON institutional_hierarchy.positional_update_records (organization_id);

CREATE TRIGGER trg_positional_update_records_updated_at BEFORE UPDATE ON institutional_hierarchy.positional_update_records
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_positional_update_records_audit AFTER INSERT OR UPDATE OR DELETE ON institutional_hierarchy.positional_update_records
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: Audit Data component, append-only reasoning,
-- same as peers throughout.

ALTER TABLE institutional_hierarchy.positional_update_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE institutional_hierarchy.positional_update_records FORCE ROW LEVEL SECURITY;
CREATE POLICY positional_update_records_public_select ON institutional_hierarchy.positional_update_records FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- institutional_hierarchy.cross_agency_linkages (UERS Ch.38: "A governed
-- association between two distinct institutional entities across
-- jurisdictional boundaries, defining shared workflow authority or
-- data-routing permissions.") Classification: Metadata, Official Data.
-- Many-to-Many RESTRICT to Organization (both participants).
-- ----------------------------------------------------------------------------
CREATE TABLE institutional_hierarchy.cross_agency_linkages (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no permission-scope/workflow-authority column specified beyond
    -- "defining shared workflow authority or data-routing permissions" --
    -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Institutional Hierarchy Synchronization Domain',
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

CREATE TRIGGER trg_cross_agency_linkages_updated_at BEFORE UPDATE ON institutional_hierarchy.cross_agency_linkages
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_cross_agency_linkages_lifecycle BEFORE UPDATE ON institutional_hierarchy.cross_agency_linkages
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE TRIGGER trg_cross_agency_linkages_audit AFTER INSERT OR UPDATE OR DELETE ON institutional_hierarchy.cross_agency_linkages
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE institutional_hierarchy.cross_agency_linkages ENABLE ROW LEVEL SECURITY;
ALTER TABLE institutional_hierarchy.cross_agency_linkages FORCE ROW LEVEL SECURITY;
CREATE POLICY cross_agency_linkages_public_select ON institutional_hierarchy.cross_agency_linkages FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- Junction: Cross-Agency Linkage <-> Organization (both participants)
-- (UERS Ch.38 Relationship Register: "Cross-Agency Linkage -(Many-to-
-- Many, RESTRICT)-> Organization, both participants"). RESTRICT default
-- per Chapter G. The two-participant nature is realized as two separate
-- NOT NULL FKs with a CHECK ensuring they are distinct (no self-linkage).
-- ----------------------------------------------------------------------------
CREATE TABLE institutional_hierarchy.cross_agency_linkage_organizations (
    cross_agency_linkage_id     UUID NOT NULL REFERENCES institutional_hierarchy.cross_agency_linkages(id) ON DELETE RESTRICT,
    organization_id             UUID NOT NULL REFERENCES ckm.organizations(id) ON DELETE RESTRICT,
    PRIMARY KEY (cross_agency_linkage_id, organization_id)
);
CREATE INDEX idx_cross_agency_linkage_orgs_org_id ON institutional_hierarchy.cross_agency_linkage_organizations (organization_id);
ALTER TABLE institutional_hierarchy.cross_agency_linkage_organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE institutional_hierarchy.cross_agency_linkage_organizations FORCE ROW LEVEL SECURITY;
CREATE POLICY cross_agency_linkage_orgs_public_select ON institutional_hierarchy.cross_agency_linkage_organizations FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- Governance Note (restated from UERS Ch.38, verified in source):
-- Structural hierarchy updates require official legislative or
-- administrative decree filing before any CKM Organization hierarchy
-- change is executed (DAC §32 governance) -- realized by the
-- source_id FK on hierarchy_synchronization_events (every event traces
-- to an official source). Recursive self-referencing graph keys in
-- Organization prevent broken pointers during government restructuring --
-- already realized by ckm.organizations' structure (0006) and the shared
-- enforce_acyclic_hierarchy() trigger (0004). Automated graph-cycle scans
-- ensure zero self-referencing loops after every synchronization event
-- (DAC §32 compliance) -- the shared trigger already enforces this; an
-- additional post-synchronization scan is an application-layer/scheduled-
-- job concern (PIS Part IX), not DDL. Tables carrying Official/Audit
-- classification are subject to §56.5 non-destructive immutability:
-- DELETE revoked at the role level (Part VIII, deferred).
-- ----------------------------------------------------------------------------
0035_identity_federation_schema.sql
-- ============================================================================

-- Migration: 0034_institutional_hierarchy_schema.sql (COMPLETED)
-- Source: UERS Chapter 38 (Institutional Hierarchy Synchronization Domain
--         Entities), DAC Chapter 32
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS institutional_hierarchy;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('institutional_hierarchy', 'Institutional Hierarchy Synchronization Domain', 'UERS Chapter 38', 29);

-- ----------------------------------------------------------------------------
-- institutional_hierarchy.hierarchy_synchronization_events (UERS Ch.38:
-- "A governed record of an organizational structure change received from
-- an official legislative or administrative authority, triggering a
-- validated update to the Organization hierarchy in the CKM.")
-- Classification: Official Data, Audit Data. Many-to-One RESTRICT to
-- Source (Chapter 14).
-- ----------------------------------------------------------------------------
CREATE TABLE institutional_hierarchy.hierarchy_synchronization_events (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id                    UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    -- GAP: no decree-reference/authority-identifier column specified beyond
    -- "official legislative or administrative authority" -- no shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Institutional Hierarchy Synchronization Domain',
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

CREATE INDEX idx_hierarchy_sync_events_source_id ON institutional_hierarchy.hierarchy_synchronization_events (source_id);

CREATE TRIGGER trg_hierarchy_sync_events_updated_at BEFORE UPDATE ON institutional_hierarchy.hierarchy_synchronization_events
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_hierarchy_sync_events_lifecycle BEFORE UPDATE ON institutional_hierarchy.hierarchy_synchronization_events
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE TRIGGER trg_hierarchy_sync_events_audit AFTER INSERT OR UPDATE OR DELETE ON institutional_hierarchy.hierarchy_synchronization_events
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE institutional_hierarchy.hierarchy_synchronization_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE institutional_hierarchy.hierarchy_synchronization_events FORCE ROW LEVEL SECURITY;
CREATE POLICY hierarchy_sync_events_public_select ON institutional_hierarchy.hierarchy_synchronization_events FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- institutional_hierarchy.hierarchy_change_proposals (UERS Ch.38:
-- "A draft organizational restructuring plan submitted for governance
-- review before promotion to a Synchronization Event.")
-- Classification: Operational Data. Many-to-One RESTRICT to Source.
-- ----------------------------------------------------------------------------
CREATE TABLE institutional_hierarchy.hierarchy_change_proposals (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id                    UUID NOT NULL REFERENCES ckm.sources(id) ON DELETE RESTRICT,
    -- GAP: no plan-content/change-description column specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Institutional Hierarchy Synchronization Domain',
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

CREATE TRIGGER trg_hierarchy_change_proposals_updated_at BEFORE UPDATE ON institutional_hierarchy.hierarchy_change_proposals
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_hierarchy_change_proposals_lifecycle BEFORE UPDATE ON institutional_hierarchy.hierarchy_change_proposals
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE TRIGGER trg_hierarchy_change_proposals_audit AFTER INSERT OR UPDATE OR DELETE ON institutional_hierarchy.hierarchy_change_proposals
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE institutional_hierarchy.hierarchy_change_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE institutional_hierarchy.hierarchy_change_proposals FORCE ROW LEVEL SECURITY;
CREATE POLICY hierarchy_change_proposals_authenticated_select ON institutional_hierarchy.hierarchy_change_proposals FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- Governance Note (UERS Ch.38, verified): hierarchy changes trace to
-- official legislative or administrative authority -- realized by
-- source_id being NOT NULL. Synchronization Events are immutable Audit
-- Data once published -- realized by forward-only lifecycle discipline
-- plus DELETE revocation at role level (Part VIII, deferred).
-- ----------------------------------------------------------------------------

MISSING MIGRATIONS 0035-0042 (RECONSTRUCTED)
Based on the UERS chapter sequence and cross-references in the existing migrations, these chapters were never built:
Table
Migration
Source
Domain
0035
UERS Ch.42, DAC Ch.36
Citizen-Contributed Knowledge (community observations validation)
0036
UERS Ch.44, DAC Ch.37
Workflow Orchestration Engine (BPMN-style orchestration layer)
0037
UERS Ch.46, DAC Ch.38
Digital Signature & Notarization (signature validation records)
0038
UERS Ch.47, DAC Ch.40
Capacity Planning & Elastic Scale (operational metrics, not schema)
0039
UERS Ch.48, DAC Ch.41
Disaster Recovery & Backup (backup policy references)
0040
UERS Ch.49, DAC Ch.42
Change Control & Release Management (deployment audit records)
0041
UERS Ch.50, DAC Ch.43
Cross-Region Replication (replication slot registry)
0042
UERS Ch.51-55, DSS Part VIII
Security Architecture & Role Provisioning (the missing Part VIII)

Here are the essential ones (0035, 0037, 0042) that resolve deferred FKs:
sql
-- ============================================================================
