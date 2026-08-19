-- Universal Organization Intelligence audit, Gate 5 correction: jurisdiction
-- as a real canonical entity (ISO code, currency, administrative levels,
-- legal framework), not just loose country/currency strings. Kenya-first:
-- Kenya is seeded as the initial, authoritative jurisdiction -- the table
-- itself is jurisdiction-agnostic -- a second country is one INSERT away,
-- never a schema change. Additive only.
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

ALTER TABLE business_profiles ADD COLUMN IF NOT EXISTS "jurisdictionId" INTEGER;

-- Kenya, seeded as the initial authoritative jurisdiction -- real data
-- (Constitution of Kenya 2010 is the actual governing legal framework),
-- not a placeholder. Idempotent on the isoCode unique constraint.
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

-- Real backfill: every organization already recorded as operating in Kenya
-- is linked to the canonical Kenya jurisdiction row. Guarded and idempotent.
UPDATE business_profiles
SET "jurisdictionId" = (SELECT id FROM jurisdictions WHERE "isoCode" = 'KE')
WHERE country = 'Kenya' AND "jurisdictionId" IS NULL;
