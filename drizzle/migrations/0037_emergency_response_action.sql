-- Emergency Architecture Phase 5: ResponseAction.
-- Additive only. Same Architecture Decision Gate pattern as 0026-0028
-- (ADR-001/ADR-002) and 0034-0036: a NEW minimal table, not a promotion of
-- any existing table.
--
-- A response_action is the concrete link this whole sequence has been
-- building toward: which organization, providing which capability (0034),
-- is responding to which real incident (0036) of which scenario (0035) --
-- and the status of that specific response, distinct from the incident's
-- own overall status (an incident can be "in_progress" while one response
-- action is "completed" and another is still "dispatched").
--
-- Deliberately excluded from this migration, by design:
--   * Whether the assigned organization actually HAS the claimed
--     capability -- that is an application-layer check against
--     organization_capabilities (0034) at write time, not a database
--     constraint added here. Enforcing it here would require a trigger,
--     which is a heavier mechanism than this foundation phase calls for.
--   * organizationId uses ON DELETE RESTRICT, not CASCADE: unlike
--     organization_capabilities (a claim ABOUT an org, reasonable to
--     cascade-delete with it), a response_action is a record of what
--     already happened during a real incident -- it must not silently
--     vanish because the organization row was later deleted.
--
-- This table starts and stays EMPTY after this migration: a response
-- action is a real event, so no rows are seeded (same discipline as
-- incidents, 0036).
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.

CREATE TABLE IF NOT EXISTS "response_actions" (
  "id" serial PRIMARY KEY,
  "incidentId" integer NOT NULL REFERENCES "incidents"("id") ON DELETE CASCADE,
  "organizationId" integer NOT NULL REFERENCES "organizations"("id") ON DELETE RESTRICT,
  "capabilityId" integer NOT NULL REFERENCES "capabilities"("id") ON DELETE RESTRICT,
  "status" text NOT NULL DEFAULT 'assigned', -- 'assigned' | 'dispatched' | 'on_scene' | 'completed' | 'cancelled' | 'declined'
  "assignedByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "assignedAt" timestamp NOT NULL DEFAULT now(),
  "dispatchedAt" timestamp,
  "onSceneAt" timestamp,
  "completedAt" timestamp,
  "notes" text,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "response_actions_incident_idx" ON "response_actions" ("incidentId");
CREATE INDEX IF NOT EXISTS "response_actions_organization_idx" ON "response_actions" ("organizationId");
CREATE INDEX IF NOT EXISTS "response_actions_capability_idx" ON "response_actions" ("capabilityId");

-- Prevent double-assigning the same org+capability to the same incident
-- while an assignment is still active -- same active-uniqueness pattern as
-- organization_capabilities (0034). A prior assignment that completed,
-- was cancelled, or was declined does not block a fresh one (e.g.
-- re-dispatch after an earlier unit was recalled).
CREATE UNIQUE INDEX IF NOT EXISTS "response_actions_incident_org_capability_active_unique"
  ON "response_actions" ("incidentId", "organizationId", "capabilityId")
  WHERE "status" NOT IN ('completed', 'cancelled', 'declined');

CREATE INDEX IF NOT EXISTS "response_actions_active_status_idx"
  ON "response_actions" ("status")
  WHERE "status" NOT IN ('completed', 'cancelled', 'declined');

COMMENT ON TABLE "response_actions" IS
  'Which organization, providing which capability, is responding to which incident (Emergency Architecture Phase 5, migration 0037). Empty by design -- response actions are events, not vocabulary, so none are seeded.';
