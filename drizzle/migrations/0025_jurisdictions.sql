-- Foundational Remediation, Phase 5 (Schema Readiness) — jurisdiction
-- foundation. Supersedes 0019_jurisdictions.sql's table design (preserved
-- here, field-for-field identical, including matching the pre-existing
-- Drizzle model already in drizzle/schema.ts) while deliberately excluding
-- 0019's business_profiles.jurisdictionId addition, which conflicts with
-- the approved architecture: jurisdiction -> organization_jurisdictional_
-- presence -> organization, NOT jurisdiction -> business_profiles directly.
-- 0018/0019 remain on disk, unmodified, unapplied, formally superseded --
-- not deleted, not rewritten, per migration-history preservation rules.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.
CREATE TABLE IF NOT EXISTS jurisdictions (
  id SERIAL PRIMARY KEY,
  "isoCode" VARCHAR(8) NOT NULL UNIQUE,
  name VARCHAR(128) NOT NULL,
  currency VARCHAR(8) NOT NULL,
  "legalFrameworkNote" TEXT,
  "legalFrameworkUrl" VARCHAR(512),
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS jurisdiction_administrative_levels (
  id SERIAL PRIMARY KEY,
  "jurisdictionId" INTEGER NOT NULL,
  code VARCHAR(20) NOT NULL,
  name VARCHAR(128) NOT NULL,
  level VARCHAR(32) NOT NULL,
  "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS jurisdiction_admin_levels_code_unique
  ON jurisdiction_administrative_levels ("jurisdictionId", code);

-- Real reference data, matching 0019's original content exactly (Kenya,
-- real ISO code/currency/constitutional citation) -- not fabricated, and
-- not an organization-data migration (business_profiles/ckm_organisations/
-- institutions are untouched by this file). Idempotent on the isoCode
-- unique constraint.
INSERT INTO jurisdictions ("isoCode", name, currency, "legalFrameworkNote", "legalFrameworkUrl")
VALUES ('KE', 'Kenya', 'KES', 'Constitution of Kenya (2010)', 'http://kenyalaw.org/kl/index.php?id=398')
ON CONFLICT ("isoCode") DO NOTHING;

INSERT INTO jurisdiction_administrative_levels ("jurisdictionId", code, name, level)
SELECT id, 'KE-047', 'Nairobi County', 'county' FROM jurisdictions WHERE "isoCode" = 'KE'
ON CONFLICT ("jurisdictionId", code) DO NOTHING;

INSERT INTO jurisdiction_administrative_levels ("jurisdictionId", code, name, level)
SELECT id, 'KE-001', 'Mombasa County', 'county' FROM jurisdictions WHERE "isoCode" = 'KE'
ON CONFLICT ("jurisdictionId", code) DO NOTHING;

INSERT INTO jurisdiction_administrative_levels ("jurisdictionId", code, name, level)
SELECT id, 'KE-042', 'Kisumu County', 'county' FROM jurisdictions WHERE "isoCode" = 'KE'
ON CONFLICT ("jurisdictionId", code) DO NOTHING;
