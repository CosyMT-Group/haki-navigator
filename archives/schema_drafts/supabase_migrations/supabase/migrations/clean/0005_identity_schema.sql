-- Migration: 0005_identity_schema.sql
-- Source: UERS Chapter 13 (Identity Domain Entities) ¶188-206
--         DSS Chapter 13 (Identity Schema) ¶76-94
--         DSS Part VI (universal column contract) ¶755-762
--         DSS Part XIII (Supabase Auth Integration) ¶841-843
--
-- SCOPE: Every table below carries the mandatory universal columns
-- (DSS ¶756-761) plus ONLY the foreign-key columns the Relationship
-- Register (UERS ¶201-205 / DSS ¶87-91) explicitly requires. No other
-- business column is added.
--
-- GAP (flagged per DSS ¶10/¶14, not resolved by invention): UERS Chapter
-- 13's Entity Register (¶192-199) gives classification and a prose
-- description per entity but no attribute-level column list — e.g. it
-- does not state that identity.users needs an email column, or that
-- identity.sessions needs an expires_at column. DSS Part XII ¶835
-- explicitly bars realizing a table in a migration until its Data
-- Dictionary row set is complete. The tables below are therefore schema
-- SKELETONS: structurally correct (PK, FK, lifecycle, RLS, audit wiring)
-- but not production-complete until someone — you, or a UERS amendment —
-- supplies the missing business attributes per entity. Each gap is
-- marked inline.
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS identity;

INSERT INTO master_data.schema_registry_entries (schema_name, owning_domain, uers_source_chapter, dependency_rank)
VALUES ('identity', 'Identity Domain', 'UERS Chapter 13', 1)
ON CONFLICT (schema_name) DO NOTHING;

-- ----------------------------------------------------------------------------
-- identity.users  (UERS ¶192, DSS ¶78)
-- Bound to Supabase auth.users by shared PK, ON DELETE CASCADE (DSS ¶842).
-- ----------------------------------------------------------------------------
CREATE TABLE identity.users (
    id                          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    -- GAP: no email/display-name/verification-attribute columns specified
    -- anywhere in source docs (UERS ¶192 gives classification only:
    -- Personal Data, Sensitive Personal Data for verification attributes).
    owning_domain               TEXT NOT NULL DEFAULT 'Identity Domain',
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

CREATE OR REPLACE TRIGGER trg_users_updated_at BEFORE UPDATE ON identity.users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_users_lifecycle BEFORE UPDATE ON identity.users
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_users_audit AFTER INSERT OR UPDATE OR DELETE ON identity.users
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE identity.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.users FORCE ROW LEVEL SECURITY;
-- Personal/Sensitive Personal Data default per DSS ¶784: owner-or-delegated.
DROP POLICY IF EXISTS users_owner_select ON identity.users;
CREATE POLICY users_owner_select ON identity.users FOR SELECT
    USING (id = auth.uid());

-- ----------------------------------------------------------------------------
-- identity.profiles  (UERS ¶193, DSS ¶79)
-- One-to-One CASCADE composition on users (UERS ¶202, DSS ¶88).
-- ----------------------------------------------------------------------------
CREATE TABLE identity.profiles (
    id                          UUID PRIMARY KEY REFERENCES identity.users(id) ON DELETE CASCADE,
    -- GAP: no descriptive attribute columns specified (UERS ¶193: "mutable
    -- descriptive attributes," no enumeration given).
    owning_domain               TEXT NOT NULL DEFAULT 'Identity Domain',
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

CREATE OR REPLACE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON identity.profiles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_profiles_lifecycle BEFORE UPDATE ON identity.profiles
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_profiles_audit AFTER INSERT OR UPDATE OR DELETE ON identity.profiles
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE identity.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.profiles FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS profiles_owner_select ON identity.profiles;
CREATE POLICY profiles_owner_select ON identity.profiles FOR SELECT
    USING (id = auth.uid());

-- ----------------------------------------------------------------------------
-- identity.authentication_identities  (UERS ¶194, DSS ¶80)
-- One-to-Many RESTRICT on users (UERS ¶201, DSS ¶87). Per DSS ¶843, this
-- table cites Supabase Auth provider metadata; it never restates credential
-- material.
-- ----------------------------------------------------------------------------
CREATE TABLE identity.authentication_identities (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                     UUID NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT,
    -- GAP: no provider/credential-reference columns specified beyond DSS
    -- ¶843's instruction that this is "a citation of Supabase Auth's
    -- provider metadata" — the exact citation column shape isn't given.
    owning_domain               TEXT NOT NULL DEFAULT 'Identity Domain',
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

CREATE INDEX idx_auth_identities_user_id ON identity.authentication_identities (user_id); -- Part VII default FK index

CREATE OR REPLACE TRIGGER trg_auth_identities_updated_at BEFORE UPDATE ON identity.authentication_identities
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_auth_identities_lifecycle BEFORE UPDATE ON identity.authentication_identities
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_auth_identities_audit AFTER INSERT OR UPDATE OR DELETE ON identity.authentication_identities
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE identity.authentication_identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.authentication_identities FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS auth_identities_owner_select ON identity.authentication_identities;
CREATE POLICY auth_identities_owner_select ON identity.authentication_identities FOR SELECT
    USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- identity.sessions  (UERS ¶195, DSS ¶81)
-- One-to-Many CASCADE on users (UERS ¶203, DSS ¶89).
-- ----------------------------------------------------------------------------
CREATE TABLE identity.sessions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
    -- GAP: UERS ¶195 names the lifecycle (creation → active → expiry/
    -- revocation) but no expires_at/revoked_at columns are specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Identity Domain',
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

CREATE INDEX idx_sessions_user_id ON identity.sessions (user_id);

CREATE OR REPLACE TRIGGER trg_sessions_updated_at BEFORE UPDATE ON identity.sessions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_sessions_lifecycle BEFORE UPDATE ON identity.sessions
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_sessions_audit AFTER INSERT OR UPDATE OR DELETE ON identity.sessions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE identity.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.sessions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS sessions_owner_select ON identity.sessions;
CREATE POLICY sessions_owner_select ON identity.sessions FOR SELECT
    USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- identity.devices  (UERS ¶196, DSS ¶82)
-- Classification: Operational Data. No relationship register entry names
-- a Device FK explicitly in UERS ¶201-205, but ¶196's description ("access
-- endpoint associated with a User") implies a user_id FK by the same
-- pattern as Session/Authentication Identity. FLAGGED: this FK is inferred
-- from entity description, not lifted verbatim from an explicit
-- Relationship Register line — treat as a schema-review item per DSS ¶10.
-- ----------------------------------------------------------------------------
CREATE TABLE identity.devices (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                     UUID NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT, -- INFERRED, see note above
    owning_domain               TEXT NOT NULL DEFAULT 'Identity Domain',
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

CREATE INDEX idx_devices_user_id ON identity.devices (user_id);

CREATE OR REPLACE TRIGGER trg_devices_updated_at BEFORE UPDATE ON identity.devices
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_devices_lifecycle BEFORE UPDATE ON identity.devices
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_devices_audit AFTER INSERT OR UPDATE OR DELETE ON identity.devices
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE identity.devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.devices FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS devices_owner_select ON identity.devices;
CREATE POLICY devices_owner_select ON identity.devices FOR SELECT
    USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- identity.roles  (UERS ¶197, DSS ¶83)  &  identity.permissions (UERS ¶198, DSS ¶84)
-- Many-to-Many via junction (UERS ¶205, DSS ¶91).
-- Classification: Metadata for both.
-- ----------------------------------------------------------------------------
CREATE TABLE identity.roles (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: no name/description columns specified (UERS ¶197 gives purpose,
    -- not attributes). A role almost certainly needs a unique name to be
    -- usable — deferred rather than invented.
    owning_domain               TEXT NOT NULL DEFAULT 'Identity Domain',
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

CREATE TABLE identity.permissions (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- GAP: same as roles above — no name/action columns specified.
    owning_domain               TEXT NOT NULL DEFAULT 'Identity Domain',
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

CREATE TABLE identity.role_permissions (
    role_id       UUID NOT NULL REFERENCES identity.roles(id) ON DELETE RESTRICT,
    permission_id UUID NOT NULL REFERENCES identity.permissions(id) ON DELETE RESTRICT,
    PRIMARY KEY (role_id, permission_id)
);
CREATE INDEX idx_role_permissions_permission_id ON identity.role_permissions (permission_id);

CREATE OR REPLACE TRIGGER trg_roles_updated_at BEFORE UPDATE ON identity.roles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_roles_lifecycle BEFORE UPDATE ON identity.roles
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_roles_audit AFTER INSERT OR UPDATE OR DELETE ON identity.roles
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

CREATE OR REPLACE TRIGGER trg_permissions_updated_at BEFORE UPDATE ON identity.permissions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_permissions_lifecycle BEFORE UPDATE ON identity.permissions
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_permissions_audit AFTER INSERT OR UPDATE OR DELETE ON identity.permissions
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

-- Metadata classification: Official/Public-style default per DSS ¶785
-- (unrestricted SELECT, role-gated write) — closest documented default
-- for Metadata, since ¶785-786 only enumerate Official/Public and
-- Audit/Financial explicitly. FLAGGED: Metadata's own RLS default isn't
-- stated verbatim; this is the nearest documented analogue, not an
-- invented rule.
ALTER TABLE identity.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.roles FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS roles_authenticated_select ON identity.roles;
CREATE POLICY roles_authenticated_select ON identity.roles FOR SELECT
    USING (auth.role() = 'authenticated');

ALTER TABLE identity.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.permissions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS permissions_authenticated_select ON identity.permissions;
CREATE POLICY permissions_authenticated_select ON identity.permissions FOR SELECT
    USING (auth.role() = 'authenticated');

ALTER TABLE identity.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.role_permissions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS role_permissions_authenticated_select ON identity.role_permissions;
CREATE POLICY role_permissions_authenticated_select ON identity.role_permissions FOR SELECT
    USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- identity.memberships  (UERS ¶199, DSS ¶85)
-- Many-to-Many association User <-> Organization (UERS ¶204, DSS ¶90).
-- NOTE: ckm.organizations does not exist yet (CKM schema not yet built in
-- this migration set), so organization_id is declared UUID NOT NULL without
-- a FK constraint for now; the FK is added once 000X_ckm_schema.sql exists.
-- This is a sequencing gap, not a scope decision to omit the constraint.
-- ----------------------------------------------------------------------------
CREATE TABLE identity.memberships (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                     UUID NOT NULL REFERENCES identity.users(id) ON DELETE RESTRICT,
    organization_id             UUID NOT NULL, -- FK to ckm.organizations pending CKM schema migration
    role_id                     UUID REFERENCES identity.roles(id) ON DELETE RESTRICT, -- "carrying role and delegation scope" (UERS ¶199)
    -- GAP: "delegation scope" named in UERS ¶199 but no column shape given.
    owning_domain               TEXT NOT NULL DEFAULT 'Identity Domain',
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

CREATE INDEX idx_memberships_user_id ON identity.memberships (user_id);
CREATE INDEX idx_memberships_organization_id ON identity.memberships (organization_id);
CREATE INDEX idx_memberships_role_id ON identity.memberships (role_id);

CREATE OR REPLACE TRIGGER trg_memberships_updated_at BEFORE UPDATE ON identity.memberships
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE OR REPLACE TRIGGER trg_memberships_lifecycle BEFORE UPDATE ON identity.memberships
    FOR EACH ROW EXECUTE FUNCTION enforce_lifecycle_sequence();
CREATE OR REPLACE TRIGGER trg_memberships_audit AFTER INSERT OR UPDATE OR DELETE ON identity.memberships
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

ALTER TABLE identity.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.memberships FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS memberships_owner_select ON identity.memberships;
CREATE POLICY memberships_owner_select ON identity.memberships FOR SELECT
    USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- Deferred FKs: identity.users now exists, so the actor/steward references
-- stubbed in earlier migrations can be wired up.
-- ----------------------------------------------------------------------------
ALTER TABLE audit.audit_events
    ADD CONSTRAINT fk_audit_events_actor_user
    FOREIGN KEY (actor_user_id) REFERENCES identity.users(id);

ALTER TABLE knowledge_governance.provenance_records
    ADD CONSTRAINT fk_provenance_steward_user
    FOREIGN KEY (steward_user_id) REFERENCES identity.users(id);
-- ============================================================================
