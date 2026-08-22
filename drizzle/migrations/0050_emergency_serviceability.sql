-- Emergency Architecture: Serviceability / Spatial Ranking structure.
-- Same Architecture Decision Gate pattern as 0034-0049.
--
-- The checklist wants distance, travel time, live capacity, and
-- operational status to all influence ranking. Checked directly before
-- writing this file: business_locations (the one table anywhere
-- reachable from organizations that has latitude/longitude columns at
-- all) has 1 row in production and it has no coordinates set. There is
-- no real geo data, and no live capacity feed, anywhere in this
-- database. Fabricating either would violate the "no fake data" rule
-- this whole Emergency Architecture sequence has followed since 0034.
--
-- What IS honest and buildable: an organization's own self-reported
-- operational/capacity status -- a real, legitimate signal (an
-- organization genuinely knows whether it is open and roughly how full
-- it is), distinct from a live sensor feed. This table holds exactly
-- that, nothing more. Distance/travel-time ranking is implemented in the
-- application layer (server/routers/emergency.ts, rankRespondersForDimension)
-- as real, correct logic that reads real coordinates when they exist and
-- honestly reports "unknown" when they don't -- not simulated numbers.
--
-- One current-status row per organization (UNIQUE), not an append-only
-- history log -- updatedAt is the freshness signal the checklist asks
-- for ("freshness clearly shown"), matching how organization_capabilities
-- (0034) already represents "current verification state," not a log.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not. It also has no
-- awareness of quoted strings for comment-stripping -- never put "--"
-- inside an actual SQL string literal either.

CREATE TABLE IF NOT EXISTS "organization_operational_status" (
  "id" serial PRIMARY KEY,
  "organizationId" integer NOT NULL REFERENCES "organizations"("id") ON DELETE CASCADE,
  "status" text NOT NULL DEFAULT 'unknown', -- 'open' | 'closed' | 'limited' | 'unknown'
  "capacityStatus" text NOT NULL DEFAULT 'unknown', -- 'available' | 'limited' | 'full' | 'unknown'
  "sourceName" text,
  "updatedByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "updatedAt" timestamp NOT NULL DEFAULT now(),
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "organization_operational_status_org_unique"
  ON "organization_operational_status" ("organizationId");

ALTER TABLE "organization_operational_status" ENABLE ROW LEVEL SECURITY;
