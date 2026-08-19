-- Foundational Remediation, Phase 5 (Schema Readiness) — jurisdictional
-- presence layer. Where/how a canonical organization exists within a
-- jurisdiction -- headquarters, subsidiary, branch, franchise, etc. An
-- organization must never need a new organizations row merely to gain a
-- new presence (entering Uganda, opening a branch, incorporating a
-- subsidiary all become new rows here, under the same organizationId).
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.
CREATE TABLE IF NOT EXISTS organization_jurisdictional_presences (
  id SERIAL PRIMARY KEY,
  "organizationId" INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  "jurisdictionId" INTEGER NOT NULL REFERENCES jurisdictions(id) ON DELETE RESTRICT,
  "presenceType" TEXT NOT NULL,
  "legalRegistrationNumber" VARCHAR(128),
  "legalName" VARCHAR(255),
  "registrationStatus" TEXT NOT NULL DEFAULT 'active',
  "registeredAt" TIMESTAMP,
  "parentPresenceId" INTEGER REFERENCES organization_jurisdictional_presences(id) ON DELETE SET NULL,
  "isPrimary" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS org_presences_organization_idx ON organization_jurisdictional_presences ("organizationId");
CREATE INDEX IF NOT EXISTS org_presences_jurisdiction_idx ON organization_jurisdictional_presences ("jurisdictionId");
CREATE INDEX IF NOT EXISTS org_presences_parent_idx ON organization_jurisdictional_presences ("parentPresenceId");

-- At most one primary presence per organization.
CREATE UNIQUE INDEX IF NOT EXISTS org_presences_one_primary_per_org
  ON organization_jurisdictional_presences ("organizationId") WHERE "isPrimary" = TRUE;

-- A legal registration number is unique within a jurisdiction -- two
-- different organizations cannot claim the same registration in the same
-- jurisdiction. NULLs (unregistered/unknown) are never compared.
CREATE UNIQUE INDEX IF NOT EXISTS org_presences_registration_unique
  ON organization_jurisdictional_presences ("jurisdictionId", "legalRegistrationNumber")
  WHERE "legalRegistrationNumber" IS NOT NULL;

COMMENT ON TABLE organization_jurisdictional_presences IS
  'Where/how a canonical organization exists within a jurisdiction (Foundational Remediation Phase 5, ADR-001). Empty by design -- population is Phase 6, not this migration.';
