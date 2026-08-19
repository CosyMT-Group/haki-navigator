-- Universal Organization Intelligence audit, Gate 13 fix: a real
-- requirement engine implementing Offering + Jurisdiction + Channel + Date
-- -> Applicable Requirements. Additive only (new table, no existing table
-- altered) -- see the header comment on businessOfferingRequirements in
-- drizzle/schema.ts for the full rationale.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.
CREATE TABLE IF NOT EXISTS business_offering_requirements (
  id SERIAL PRIMARY KEY,
  "businessServiceOfferingId" INTEGER NOT NULL,
  "jurisdictionCode" VARCHAR(20) NOT NULL DEFAULT 'KE',
  channel VARCHAR(32) NOT NULL DEFAULT 'all',
  "requirementType" VARCHAR(32) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  "isOptional" BOOLEAN NOT NULL DEFAULT false,
  "alternativeGroupId" VARCHAR(64),
  "dependsOnRequirementId" INTEGER,
  "sourceUrl" VARCHAR(512),
  "effectiveFrom" TIMESTAMP,
  "effectiveTo" TIMESTAMP,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS business_offering_requirements_offering_idx
  ON business_offering_requirements ("businessServiceOfferingId");
