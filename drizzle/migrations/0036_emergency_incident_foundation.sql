-- Emergency Architecture Phase 4: Incident foundation.
-- Additive only. Same Architecture Decision Gate pattern as 0026-0028
-- (ADR-001/ADR-002) and 0034/0035: a NEW minimal table, not a promotion of
-- any existing table.
--
-- An "incident" is a real, live occurrence of an emergency_scenario (0035)
-- -- who reported it, what kind it is, where, and its lifecycle status.
-- Deliberately excluded from this migration, by design:
--   * WHO is responding and with what capability -- that is the
--     Incident<->Organization/Capability linking concept, gated to the
--     ResponseAction phase (0037) that consumes this table, not decided
--     here (mirrors the same discipline 0034/0035 already applied: gating
--     capacity/response concerns to a later, separately-approved phase
--     rather than conflating them into the foundation record).
--   * Severity/triage classification -- not fabricated here without a real
--     triage model behind it -- deferred to whichever phase actually
--     defines one.
--   * Structured geolocation (lat/long) -- included as nullable columns so
--     the column exists for a future real capture path, but genuinely
--     empty by design: no synthetic coordinates are seeded or backfilled
--     (same "no fake data" discipline as accessibility_reports' historical
--     targetId fix -- prefer an honest free-text field over a fake
--     placeholder in a structured one).
--
-- This table starts and stays EMPTY after this migration: an incident
-- represents a real event, so no rows are seeded (unlike 0034/0035, which
-- seed static vocabulary, not events).
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.

CREATE TABLE IF NOT EXISTS "incidents" (
  "id" serial PRIMARY KEY,
  "scenarioId" integer NOT NULL REFERENCES "emergency_scenarios"("id") ON DELETE RESTRICT,
  "reportedByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "status" text NOT NULL DEFAULT 'reported', -- 'reported' | 'acknowledged' | 'in_progress' | 'resolved' | 'closed' | 'false_report'
  "jurisdictionCode" varchar(16) NOT NULL DEFAULT 'KE',
  "locationDescription" text,
  "latitude" real,
  "longitude" real,
  "description" text,
  "occurredAt" timestamp NOT NULL DEFAULT now(),
  "acknowledgedAt" timestamp,
  "resolvedAt" timestamp,
  "closedAt" timestamp,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "incidents_scenario_idx" ON "incidents" ("scenarioId");

CREATE INDEX IF NOT EXISTS "incidents_reporter_idx"
  ON "incidents" ("reportedByUserId") WHERE "reportedByUserId" IS NOT NULL;

CREATE INDEX IF NOT EXISTS "incidents_jurisdiction_idx" ON "incidents" ("jurisdictionCode");

-- Fast lookup for "active" incidents -- the lifecycle states that still
-- need attention -- without scanning resolved/closed/false_report history.
CREATE INDEX IF NOT EXISTS "incidents_active_status_idx"
  ON "incidents" ("status")
  WHERE "status" NOT IN ('resolved', 'closed', 'false_report');

COMMENT ON TABLE "incidents" IS
  'Real, live occurrences of an emergency_scenario (Emergency Architecture Phase 4, migration 0036). Empty by design -- incidents are events, not vocabulary, so none are seeded. Response assignment (who/what capability) is deliberately deferred to ResponseAction (0037).';
