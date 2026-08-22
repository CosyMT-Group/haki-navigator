-- Emergency Architecture: IncidentSubject / IncidentDimension.
-- Same Architecture Decision Gate pattern as 0034-0040. Adds the two
-- entities the production-fit audit's Final Fit Test failed four criteria
-- over: an incident (0036) was a single flat record, unable to represent
-- multiple subjects or independently-closable dimensions of care/response.
--
-- Cardinality: incidents (1) -> incident_subjects (many) ->
-- incident_dimensions (many) -> response_actions (many). incidents.scenarioId
-- (0036) is untouched -- still "what the citizen reported." A scenario's own
-- dimensionTypeId (0035) seeds a new incident's first dimension, so the
-- simple single-dimension case stays a one-call flow -- multi-subject/
-- multi-dimension incidents are built by adding more afterward.
--
-- The one non-additive part of this migration -- restructuring
-- response_actions to attach to a dimension instead of the whole incident
-- -- is deliberate and justified: "different dimensions, different
-- responders" and "sensitive information is dimension-scoped" (both named
-- Final Fit Test criteria) are impossible with response_actions attached
-- to the whole incident. This is safe ONLY because response_actions and
-- incidents both still have 0 rows in production, reconfirmed
-- immediately before writing this file -- there is no data to migrate and
-- nothing external depends on response_actions' current shape yet. This is
-- the last point at which this fix is free.
--
-- Deliberately NOT done here:
--   * No explicit "required capabilities per dimension" join table -- a
--     dimension's needed capability is inferred from dimensionTypeId's own
--     key matching capabilities.domainGroup, not a second capability-
--     declaration mechanism.
--   * No DB trigger deriving incidents.status from its dimensions' statuses
--     -- stays an application-layer read, consistent with 0037's own
--     reasoning for keeping capability-claim validation out of the database.
--   * No true per-responder-per-dimension visibility ACL -- privacyClassification
--     is stored honestly, but enforcing differential visibility across
--     multiple simultaneous responders on one incident is a distinct,
--     larger authorization problem than the existing owner-or-admin gate.
--     Explicit follow-up, not silently skipped.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not. It also has no
-- awareness of quoted strings for comment-stripping -- never put "--"
-- inside an actual SQL string literal either (confirmed root cause of a
-- silent migration-0039 failure earlier this session).

CREATE TABLE IF NOT EXISTS "incident_subjects" (
  "id" serial PRIMARY KEY,
  "incidentId" integer NOT NULL REFERENCES "incidents"("id") ON DELETE CASCADE,
  "subjectType" text NOT NULL, -- 'individual' | 'population' | 'infrastructure'
  "identificationStatus" text NOT NULL DEFAULT 'unidentified', -- 'unidentified' | 'partial' | 'identified'
  "displayLabel" text,
  "estimatedCount" integer,
  "linkedUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "notes" text,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "incident_subjects_incident_idx" ON "incident_subjects" ("incidentId");

CREATE TABLE IF NOT EXISTS "incident_dimensions" (
  "id" serial PRIMARY KEY,
  "subjectId" integer NOT NULL REFERENCES "incident_subjects"("id") ON DELETE CASCADE,
  "dimensionTypeId" integer NOT NULL REFERENCES "emergency_dimension_types"("id") ON DELETE RESTRICT,
  "status" text NOT NULL DEFAULT 'open', -- 'open' | 'in_progress' | 'resolved' | 'closed'
  "severity" text, -- 'critical' | 'high' | 'moderate' | 'low', nullable: unknown by default
  "privacyClassification" text NOT NULL DEFAULT 'standard', -- 'standard' | 'sensitive' | 'restricted'
  "openedAt" timestamp NOT NULL DEFAULT now(),
  "closedAt" timestamp,
  "notes" text,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "incident_dimensions_subject_idx" ON "incident_dimensions" ("subjectId");
CREATE INDEX IF NOT EXISTS "incident_dimensions_type_idx" ON "incident_dimensions" ("dimensionTypeId");

-- One active dimension of a given type per subject at a time -- reopenable
-- after closure, same active-uniqueness pattern as 0034/0037.
CREATE UNIQUE INDEX IF NOT EXISTS "incident_dimensions_subject_type_active_unique"
  ON "incident_dimensions" ("subjectId", "dimensionTypeId")
  WHERE "status" NOT IN ('resolved', 'closed');

-- response_actions restructure: attach to a dimension, not the whole
-- incident. 0 rows in production, reconfirmed immediately before this
-- migration was written.
ALTER TABLE "response_actions" DROP COLUMN "incidentId";
ALTER TABLE "response_actions" ADD COLUMN "dimensionId" integer NOT NULL REFERENCES "incident_dimensions"("id") ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS "response_actions_dimension_idx" ON "response_actions" ("dimensionId");

CREATE UNIQUE INDEX IF NOT EXISTS "response_actions_dimension_org_capability_active_unique"
  ON "response_actions" ("dimensionId", "organizationId", "capabilityId")
  WHERE "status" NOT IN ('completed', 'cancelled', 'declined');
