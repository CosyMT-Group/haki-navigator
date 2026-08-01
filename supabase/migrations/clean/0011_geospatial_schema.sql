-- Migration: 0011_geospatial_schema.sql
-- Source: UERS Chapter 19 (Maps & Geospatial Intelligence Domain Entities)
--         DSS Chapter 19 (Maps & Geospatial Intelligence Schema)
--         DSS Chapter J (Temporal Implementation)
--         DAC Chapter 13 (Maps & Geospatial Intelligence Domain)
--
-- See 0009's header note on citation format (Chapter/Section, not ¶-number).
--
-- EXTENSION: DAC Chapter 13's Architecture Requirements state plainly:
-- "PostGIS-enabled spatial storage with standard 2D/3D coordinate
-- capability; hierarchical spatial indexing (GiST/SP-GiST)." UERS Chapter
-- 19's own Governance Note independently confirms "All spatial attributes
-- use the WGS 84 datum (DAC §13)" -- a direct citation UERS itself makes,
-- not a borrowing invented for this migration. PostGIS is therefore enabled
-- here with the same confidence as pgcrypto in 0000.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS postgis;
-- btree_gist is required for the non-overlapping EXCLUDE constraint on
-- geospatial.spatial_versions below, per DSS Chapter J's stated pattern.
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE SCHEMA IF NOT EXISTS geospatial;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('geospatial', 'Maps & Geospatial Intelligence Domain', 'UERS Chapter 19', 7)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- geospatial.spatial_boundaries  (UERS Ch.19 Entity Register: Spatial Boundary)
-- "The versioned geometric representation of an administrative division
-- (country, state, county, sub-county, ward, or municipal parcel)."
-- Recursive, RESTRICT, self-referencing ("hierarchical containment"),
-- acyclicity enforced by the shared enforce_acyclic_hierarchy() trigger
-- (0004) -- this table is explicitly named in DSS Chapter G's recursive
-- catalog alongside Category. Classification: Official Data.
--
-- The geometry column type/SRID is drawn directly from the entity
-- description ("geometric representation") plus the governance note's
-- explicit WGS 84 (SRID 4326) requirement -- not invented. Its GIST index
-- is likewise explicit DSS Part VII instruction ("Geospatial entities
-- (Chapter 19) carry GIST indexes on their geometry columns").
-- ----------------------------------------------------------------------------
CREATE TABLE geospatial.spatial_boundaries (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id                   UUID REFERENCES geospatial.spatial_boundaries(id) ON DELETE RESTRICT,
    boundary_geometry           GEOMETRY(MultiPolygon, 4326), -- WGS 84 per UERS Ch.19 Governance Note / DAC §13
    -- GAP: no name/administrative-level-discriminator column specified.
    -- UERS Ch.19 names the division types ("country, state, county,
    -- sub-county, ward, or municipal parcel") only as illustrative examples
    -- inside the entity description's prose, not as an enumerated attribute
    -- -- contrast trust.trust_benchmarks.benchmark_scope, where the source
    -- text frames its list as the attribute's actual value set. Adding a
    -- boundary_level CHECK enum here would be over-reading the same kind of
    -- prose as a formal enumeration; withheld.
    owning_domain               TEXT NOT NULL DEFAULT 'Maps & Geospatial Intelligence Domain',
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

CREATE INDEX idx_spatial_boundaries_parent_id ON geospatial.spatial_boundaries (parent_id); -- DSS Part VII: recursive-hierarchy tables index parent_id
CREATE INDEX idx_spatial_boundaries_geometry ON geospatial.spatial_boundaries USING GIST (boundary_geometry); -- DSS Part VII explicit GIST instruction

CREATE OR REPLACE TRIGGER trg_spatial_boundaries_updated_at BEFORE UPDATE ON geospatial.spatial_boundaries
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_spatial_boundaries_lifecycle BEFORE UPDATE ON geospatial.spatial_boundaries
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_spatial_boundaries_acyclic BEFORE INSERT OR UPDATE ON geospatial.spatial_boundaries
    FOR EACH ROW EXECUTE FUNCTION enforce_acyclic_hierarchy(); -- UERS Ch.19: topological closure requires no cyclic containment
CREATE OR REPLACE TRIGGER trg_spatial_boundaries_audit AFTER INSERT OR UPDATE OR DELETE ON geospatial.spatial_boundaries
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE geospatial.spatial_boundaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE geospatial.spatial_boundaries FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS spatial_boundaries_public_select ON geospatial.spatial_boundaries;
CREATE POLICY spatial_boundaries_public_select ON geospatial.spatial_boundaries FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- ----------------------------------------------------------------------------
-- geospatial.facility_coordinates  (UERS Ch.19 Entity Register: Facility
-- Coordinate). "A precise point geometry attached to an Organization's
-- Location (Chapter 14)." Classification: Official Data.
-- ----------------------------------------------------------------------------
CREATE TABLE geospatial.facility_coordinates (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    coordinate_geometry         GEOMETRY(Point, 4326) NOT NULL, -- WGS 84 per UERS Ch.19 Governance Note / DAC §13
    owning_domain               TEXT NOT NULL DEFAULT 'Maps & Geospatial Intelligence Domain',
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

CREATE INDEX idx_facility_coordinates_geometry ON geospatial.facility_coordinates USING GIST (coordinate_geometry);

CREATE OR REPLACE TRIGGER trg_facility_coordinates_updated_at BEFORE UPDATE ON geospatial.facility_coordinates
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_facility_coordinates_lifecycle BEFORE UPDATE ON geospatial.facility_coordinates
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_facility_coordinates_audit AFTER INSERT OR UPDATE OR DELETE ON geospatial.facility_coordinates
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE geospatial.facility_coordinates ENABLE ROW LEVEL SECURITY;
ALTER TABLE geospatial.facility_coordinates FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS facility_coordinates_public_select ON geospatial.facility_coordinates;
CREATE POLICY facility_coordinates_public_select ON geospatial.facility_coordinates FOR SELECT
    USING (lifecycle_status IN ('published','active'));

-- DEFERRED FK COMPLETION: DSS Ch.19 Relationship & Foreign Key Architecture
-- states the FK direction explicitly as "ckm.locations -> geospatial.
-- facility_coordinates -- One-to-One FK (UNIQUE), ON DELETE SET NULL,"
-- i.e. ckm.locations (built in 0006, higher-dependency per UERS §50.1)
-- carries the column pointing down to this lower-dependency schema, exactly
-- mirroring how identity.memberships.organization_id was deferred until
-- ckm existed (0005 -> completed in 0006). Completed now that
-- geospatial.facility_coordinates exists:
ALTER TABLE ckm.locations
    ADD COLUMN IF NOT EXISTS facility_coordinate_id UUID UNIQUE REFERENCES geospatial.facility_coordinates(id) ON DELETE SET NULL;

-- ----------------------------------------------------------------------------
-- geospatial.spatial_versions  (UERS Ch.19 Entity Register: Spatial Version)
-- "A temporally-bounded state of a Spatial Boundary's geometry, per the
-- temporal semantics of Chapter 12 of Part I" -- UERS Ch.19 makes this
-- citation to Chapter 12 itself, so the DSS Chapter J temporal pattern
-- (effective_start/effective_end/recorded_at plus a non-overlap EXCLUDE
-- constraint) is applied here directly, not inferred independently.
-- Composition CASCADE from Spatial Boundary. Classification: Archived Data.
-- ----------------------------------------------------------------------------
CREATE TABLE geospatial.spatial_versions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    spatial_boundary_id         UUID NOT NULL REFERENCES geospatial.spatial_boundaries(id) ON DELETE CASCADE,
    boundary_geometry_snapshot  GEOMETRY(MultiPolygon, 4326), -- "state of a Spatial Boundary's geometry" (UERS Ch.19) -- the versioned snapshot itself
    effective_start             TIMESTAMPTZ NOT NULL, -- DSS Chapter J bi-temporal split
    effective_end               TIMESTAMPTZ,
    recorded_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
    owning_domain               TEXT NOT NULL DEFAULT 'Maps & Geospatial Intelligence Domain',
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
    -- Non-overlap of Effective Periods for the same boundary (UERS §56.6,
    -- DSS Chapter J): enforced structurally, not by CHECK, per the DSS's
    -- own instruction.
    EXCLUDE USING gist (
        spatial_boundary_id WITH =,
        tstzrange(effective_start, effective_end) WITH &&
    )
);

CREATE INDEX idx_spatial_versions_boundary_id ON geospatial.spatial_versions (spatial_boundary_id);
CREATE INDEX idx_spatial_versions_geometry ON geospatial.spatial_versions USING GIST (boundary_geometry_snapshot);

CREATE OR REPLACE TRIGGER trg_spatial_versions_updated_at BEFORE UPDATE ON geospatial.spatial_versions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_spatial_versions_audit AFTER INSERT OR UPDATE OR DELETE ON geospatial.spatial_versions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();
-- No lifecycle trigger: "each boundary revision is versioned, never
-- overwritten" (UERS Ch.19) reads as append-only, same reasoning as
-- udre.decision_traces (0009) and trust.trust_histories (0010).

ALTER TABLE geospatial.spatial_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE geospatial.spatial_versions FORCE ROW LEVEL SECURITY;
-- Archived Data has no explicit RLS default stated in DSS Part VIII.
-- Nearest documented analogue applied: Official Data's open-SELECT default,
-- since the governance note frames these as "historically queryable, never
-- destructive" (i.e. meant to remain visible, not restricted). Flagged as
-- inferred.
DROP POLICY IF EXISTS spatial_versions_public_select ON geospatial.spatial_versions;
CREATE POLICY spatial_versions_public_select ON geospatial.spatial_versions FOR SELECT
    USING (true);

-- ----------------------------------------------------------------------------
-- geospatial.routing_references  (UERS Ch.19 Entity Register: Routing
-- Reference). "A governed spatial network element supporting route
-- calculation (e.g., for Emergency Infrastructure, Chapter 23)."
-- Classification: Operational Data. No relationship-register bullet names
-- an FK for this table -- Chapter 23 (Emergency Infrastructure) is not yet
-- built in this migration set, so no forward reference is possible yet.
-- Flagged, same treatment as udre.decision_trees (0009).
-- ----------------------------------------------------------------------------
CREATE TABLE geospatial.routing_references (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no geometry/network-topology columns specified beyond "spatial
    -- network element" -- no shape given for the routing graph structure itself.
    owning_domain               TEXT NOT NULL DEFAULT 'Maps & Geospatial Intelligence Domain',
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

CREATE OR REPLACE TRIGGER trg_routing_references_updated_at BEFORE UPDATE ON geospatial.routing_references
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_routing_references_lifecycle BEFORE UPDATE ON geospatial.routing_references
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_routing_references_audit AFTER INSERT OR UPDATE OR DELETE ON geospatial.routing_references
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE geospatial.routing_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE geospatial.routing_references FORCE ROW LEVEL SECURITY;
-- Operational Data has no explicit stated default (same situation as
-- udre.eligibility_evaluations, 0009); nearest analogue applied.
DROP POLICY IF EXISTS routing_references_authenticated_select ON geospatial.routing_references;
CREATE POLICY routing_references_authenticated_select ON geospatial.routing_references FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- DEFERRED FK COMPLETION: DSS Ch.19 also states "ckm.organizations ->
-- geospatial.spatial_boundaries -- Many-to-One FK, ON DELETE RESTRICT. an
-- Organization's jurisdiction resolves to a governed boundary." Same
-- higher-dependency-schema-holds-the-column pattern as facility_coordinates
-- above; completed now that geospatial.spatial_boundaries exists.
-- ----------------------------------------------------------------------------
ALTER TABLE ckm.organizations
    ADD COLUMN IF NOT EXISTS spatial_boundary_id UUID REFERENCES geospatial.spatial_boundaries(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_organizations_spatial_boundary_id ON ckm.organizations (spatial_boundary_id);
-- ============================================================================
