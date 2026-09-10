-- Emergency Architecture, phase 5: Handover.
-- Genuinely new -- zero prior references to "handover" anywhere in
-- server/ or drizzle/schema.ts before this migration (confirmed by
-- direct grep during the architecture audit this session ran). Section 9
-- of the directive names this explicitly: transfer of responsibility from
-- one organization to another, or to a hospital/facility, must be its own
-- tracked event, not inferred from a response_action simply reaching
-- "completed".
--
-- Same Architecture Decision Gate pattern as escalations (0042): scoped
-- to an incident DIMENSION, not the whole incident -- a road accident's
-- rescue dimension can hand over to a hospital independently of its
-- criminal dimension handing over to a different police station.
--
-- Receiving party is deliberately dual, same discipline as escalations'
-- targetOrganizationId/targetDescription: toOrganizationId (nullable)
-- when the receiving party is a real canonical organization already in
-- our directory, toDescription (free text) when it isn't (a specific
-- hospital ward, "family member", a facility not yet onboarded). Never
-- fabricates an organization row just to have something to point at --
-- the same principle Section 21 states for institutional reporting.
--
-- fromResponseActionId links a handover to the specific response_action
-- being closed out (nullable -- a handover can also originate from an
-- incident's owner/admin directly, not only a tracked organization's own
-- response).
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character, and strips
-- a literal double-hyphen to end-of-line even inside a quoted string
-- literal. Do not put a semicolon or a literal double-hyphen inside any
-- string value in this file.

CREATE TABLE IF NOT EXISTS "handovers" (
  "id" serial PRIMARY KEY,
  "dimensionId" integer NOT NULL REFERENCES "incident_dimensions"("id") ON DELETE CASCADE,
  "fromOrganizationId" integer REFERENCES "organizations"("id") ON DELETE SET NULL,
  "fromResponseActionId" integer REFERENCES "response_actions"("id") ON DELETE SET NULL,
  "toOrganizationId" integer REFERENCES "organizations"("id") ON DELETE SET NULL,
  "toDescription" text,
  "handoverType" text NOT NULL DEFAULT 'other', -- 'responder_to_responder' | 'responder_to_facility' | 'responder_to_family' | 'other'
  "initiatedByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "initiatedAt" timestamp DEFAULT now() NOT NULL,
  "status" text NOT NULL DEFAULT 'initiated', -- 'initiated' | 'acknowledged' | 'disputed'
  "acknowledgedByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "acknowledgedAt" timestamp,
  "notes" text,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "handovers_dimension_idx" ON "handovers" ("dimensionId");

CREATE INDEX IF NOT EXISTS "handovers_to_org_idx"
  ON "handovers" ("toOrganizationId") WHERE "toOrganizationId" IS NOT NULL;

CREATE INDEX IF NOT EXISTS "handovers_pending_idx"
  ON "handovers" ("status") WHERE "status" = 'initiated';

-- Same RLS discipline as 0040/0043: "anon"/"authenticated" have
-- rolbypassrls = false and would otherwise get full grants by default;
-- "postgres" (table owner) and "service_role" both have rolbypassrls =
-- true, so the application server's own connection is unaffected. No
-- FORCE ROW LEVEL SECURITY, no policies -- default-deny for every
-- non-exempt role.
ALTER TABLE "handovers" ENABLE ROW LEVEL SECURITY;
