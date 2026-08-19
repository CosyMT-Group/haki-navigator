-- Foundational Remediation, Phase 5 (Schema Readiness) — canonical
-- organization identity. Global, jurisdiction-agnostic, per ADR-001 (Phase
-- 4 Architecture Decision Gate) and the approved Foundational Remediation
-- Plan. A NEW minimal table, not any existing table promoted. No
-- jurisdiction field here by design -- jurisdiction is exclusively a
-- property of organization_jurisdictional_presences (0027), never of
-- global identity itself.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.
CREATE TABLE IF NOT EXISTS organizations (
  id SERIAL PRIMARY KEY,
  "canonicalName" VARCHAR(255) NOT NULL,
  "orgType" TEXT NOT NULL,
  "globalParentOrganizationId" INTEGER REFERENCES organizations(id) ON DELETE SET NULL,
  "verificationStatus" TEXT NOT NULL DEFAULT 'unverified',
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS organizations_parent_idx ON organizations ("globalParentOrganizationId");
CREATE INDEX IF NOT EXISTS organizations_org_type_idx ON organizations ("orgType");

COMMENT ON TABLE organizations IS
  'Canonical, global, jurisdiction-agnostic organization identity (Foundational Remediation Phase 5, ADR-001). Empty by design -- population is Phase 6, not this migration.';
