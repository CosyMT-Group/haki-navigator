-- Emergency Architecture: Public Alerts.
-- Same Architecture Decision Gate pattern as 0034-0043. A public alert is
-- a deliberately curated, human-approved DERIVATIVE of an incident, never
-- a live read-through of it -- "operational records are never directly
-- public" is enforced by this table's existence: it has its own title/
-- message/generalArea fields an admin writes by hand, not a view or join
-- over incidents/incident_subjects/incident_dimensions. There is no
-- latitude/longitude column on this table, by design -- "unsafe location
-- information" must never be exposed, so precise location isn't a field
-- this table is even capable of holding.
--
-- Approval is a real gate, not a status label: publishing requires an
-- expiresAt (enforced at the application layer, server/routers/emergency.ts)
-- -- an alert with no expiry can never go out. Revocation is a separate,
-- equally admin-gated action. Both match the checklist's explicit "public
-- alerts require human approval" AI-safety rule.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not. It also has no
-- awareness of quoted strings for comment-stripping -- never put "--"
-- inside an actual SQL string literal either.

CREATE TABLE IF NOT EXISTS "public_alerts" (
  "id" serial PRIMARY KEY,
  "incidentId" integer NOT NULL REFERENCES "incidents"("id") ON DELETE CASCADE,
  "dimensionId" integer REFERENCES "incident_dimensions"("id") ON DELETE SET NULL,
  "dimensionTypeId" integer REFERENCES "emergency_dimension_types"("id") ON DELETE SET NULL,
  "title" text NOT NULL,
  "message" text NOT NULL,
  "generalArea" text,
  "status" text NOT NULL DEFAULT 'draft', -- 'draft' | 'published' | 'revoked'
  "createdByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "approvedByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "approvedAt" timestamp,
  "publishedAt" timestamp,
  "expiresAt" timestamp,
  "revokedByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "revokedAt" timestamp,
  "revocationReason" text,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "public_alerts_incident_idx" ON "public_alerts" ("incidentId");

CREATE INDEX IF NOT EXISTS "public_alerts_published_idx"
  ON "public_alerts" ("publishedAt") WHERE "status" = 'published';

ALTER TABLE "public_alerts" ENABLE ROW LEVEL SECURITY;
