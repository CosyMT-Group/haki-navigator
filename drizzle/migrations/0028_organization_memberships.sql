-- Foundational Remediation, Phase 5 (Schema Readiness) — organization
-- membership & authorization primitive. Reusable platform-wide, per
-- ADR-002 -- not OIC-specific. Structure only in this migration: no
-- requireOrgAccess logic, no rows, no wiring into any router. That is a
-- later, separately-gated phase, not this one.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.
CREATE TABLE IF NOT EXISTS organization_memberships (
  id SERIAL PRIMARY KEY,
  "organizationId" INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "userId" INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  "scopeType" TEXT NOT NULL DEFAULT 'organization',
  "scopePresenceId" INTEGER REFERENCES organization_jurisdictional_presences(id) ON DELETE SET NULL,
  "invitedBy" INTEGER REFERENCES users(id) ON DELETE SET NULL,
  "invitedAt" TIMESTAMP,
  "revokedBy" INTEGER REFERENCES users(id) ON DELETE SET NULL,
  "revokedAt" TIMESTAMP,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS org_memberships_org_user_unique
  ON organization_memberships ("organizationId", "userId");
CREATE INDEX IF NOT EXISTS org_memberships_user_idx ON organization_memberships ("userId");
CREATE INDEX IF NOT EXISTS org_memberships_org_idx ON organization_memberships ("organizationId");
CREATE INDEX IF NOT EXISTS org_memberships_status_idx ON organization_memberships (status);

COMMENT ON TABLE organization_memberships IS
  'Reusable, platform-wide organization membership/authorization primitive (Foundational Remediation Phase 5, ADR-002). Roles: owner|admin|editor|contributor|verifier|viewer|delegated. Statuses: active|pending|revoked|suspended. Scope: organization|presence. Empty by design -- population and enforcement wiring are later, separately-gated phases.';
