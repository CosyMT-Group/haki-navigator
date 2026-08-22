-- Emergency Architecture: Escalation.
-- Same Architecture Decision Gate pattern as 0034-0041. An escalation is a
-- first-class event scoped to an incident DIMENSION (0041), not the whole
-- incident -- "capability is insufficient" or "responder is unavailable"
-- are dimension-specific facts, and different dimensions of one incident
-- can escalate independently, matching the checklist's own requirement.
--
-- Target is deliberately dual: targetOrganizationId (nullable) when
-- escalating to a real canonical organization, targetDescription (free
-- text) when escalating to an authority that doesn't have a canonical
-- organizations row yet (e.g. a named disaster-operations centre). Never
-- fabricates an organization row just to have something to point at.
--
-- requiresAuthorization + authorizedByUserId/authorizedAt is the checklist's
-- explicit "cross-border escalation requires human authorization" rule,
-- generalized to any escalation the caller declares as requiring it (not
-- auto-detected from jurisdiction data, which isn't reliably populated
-- yet) -- an honest, enforced manual gate rather than a guessed automatic
-- one. resolveEscalation (application layer) refuses to move status past
-- 'acknowledged' while requiresAuthorization is true and authorizedAt is
-- still null.
--
-- Escalation "branching" (checklist) and "multiple responders in
-- parallel" need no extra structure here: multiple escalation rows can
-- already point from the same dimension to different targets, and
-- response_actions (0037/0041) already supports multiple organizations
-- responding to one dimension in parallel.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not. It also has no
-- awareness of quoted strings for comment-stripping -- never put "--"
-- inside an actual SQL string literal either.

CREATE TABLE IF NOT EXISTS "escalations" (
  "id" serial PRIMARY KEY,
  "dimensionId" integer NOT NULL REFERENCES "incident_dimensions"("id") ON DELETE CASCADE,
  "triggeredByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "trigger" text NOT NULL, -- 'severity_increase' | 'responder_unavailable' | 'capability_insufficient' | 'response_timeout' | 'jurisdiction_change' | 'manual'
  "reason" text,
  "targetOrganizationId" integer REFERENCES "organizations"("id") ON DELETE SET NULL,
  "targetDescription" text,
  "requiresAuthorization" boolean NOT NULL DEFAULT false,
  "authorizedByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "authorizedAt" timestamp,
  "status" text NOT NULL DEFAULT 'pending', -- 'pending' | 'acknowledged' | 'actioned' | 'declined' | 'expired'
  "acknowledgedAt" timestamp,
  "outcome" text,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "escalations_dimension_idx" ON "escalations" ("dimensionId");

CREATE INDEX IF NOT EXISTS "escalations_target_org_idx"
  ON "escalations" ("targetOrganizationId") WHERE "targetOrganizationId" IS NOT NULL;

CREATE INDEX IF NOT EXISTS "escalations_active_status_idx"
  ON "escalations" ("status")
  WHERE "status" NOT IN ('actioned', 'declined', 'expired');
