-- Emergency Architecture: Communication.
-- Same Architecture Decision Gate pattern as 0034-0046.
--
-- The checklist's own hardest constraint here: "No SMS is reported as
-- delivered without a real provider response... No WhatsApp delivery is
-- fabricated... No voice call is fabricated." This codebase has no real
-- SMS/WhatsApp/voice provider integrated (confirmed by search before
-- writing this file). The honest response is a state machine that
-- structurally CANNOT lie: nothing in this schema or the application
-- layer (server/routers/emergency.ts) auto-advances a communication past
-- 'queued'. Moving to 'sent' or 'delivered' requires an explicit action
-- carrying a non-null providerReference -- standing in for a real
-- provider webhook that doesn't exist yet, not simulating one. Until a
-- real provider is wired in, communications will honestly sit in
-- 'queued' or 'failed', which is the correct, truthful state, not a bug.
--
-- "Communication status is separate from ResponseAction acceptance"
-- (checklist) -- responseActionId is a nullable, non-synced reference --
-- nothing derives one status from the other.
--
-- "Organization dashboard acknowledgement is distinct from message
-- delivery" (checklist) -- acknowledgedByUserId/acknowledgedAt are
-- separate fields from deliveredAt, reachable only via a separate
-- application-layer action (a human actually engaging with the message),
-- never implied by delivery alone.
--
-- fallbackForId is a nullable self-reference: a new communication on a
-- different channel, explicitly recorded as a fallback attempt for an
-- earlier failed one -- not a live-computed relationship.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not. It also has no
-- awareness of quoted strings for comment-stripping -- never put "--"
-- inside an actual SQL string literal either.

CREATE TABLE IF NOT EXISTS "communications" (
  "id" serial PRIMARY KEY,
  "incidentId" integer NOT NULL REFERENCES "incidents"("id") ON DELETE CASCADE,
  "dimensionId" integer REFERENCES "incident_dimensions"("id") ON DELETE SET NULL,
  "responseActionId" integer REFERENCES "response_actions"("id") ON DELETE SET NULL,
  "channel" text NOT NULL, -- 'sms' | 'whatsapp' | 'voice' | 'push' | 'email'
  "recipientType" text NOT NULL, -- 'citizen' | 'organization'
  "recipientUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "recipientOrganizationId" integer REFERENCES "organizations"("id") ON DELETE SET NULL,
  "messageContent" text NOT NULL,
  "status" text NOT NULL DEFAULT 'created', -- 'created' | 'queued' | 'sent' | 'delivered' | 'acknowledged' | 'failed' | 'expired'
  "providerReference" text,
  "queuedAt" timestamp,
  "sentAt" timestamp,
  "deliveredAt" timestamp,
  "acknowledgedByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "acknowledgedAt" timestamp,
  "failedAt" timestamp,
  "failureReason" text,
  "retryCount" integer NOT NULL DEFAULT 0,
  "fallbackForId" integer REFERENCES "communications"("id") ON DELETE SET NULL,
  "createdByUserId" integer REFERENCES "users"("id") ON DELETE SET NULL,
  "schemaVersion" integer NOT NULL DEFAULT 1,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "communications_incident_idx" ON "communications" ("incidentId");
CREATE INDEX IF NOT EXISTS "communications_response_action_idx" ON "communications" ("responseActionId") WHERE "responseActionId" IS NOT NULL;

CREATE INDEX IF NOT EXISTS "communications_active_status_idx"
  ON "communications" ("status")
  WHERE "status" NOT IN ('delivered', 'acknowledged', 'failed', 'expired');

ALTER TABLE "communications" ENABLE ROW LEVEL SECURITY;
