-- Organization Intelligence Center — Decisions & Organizational Memory.
-- A real decision journal per organization (business_profiles.id). Every
-- row is something an authorized OIC user actually typed; HAKI never
-- infers or fabricates a decision. Purely additive, new table only.
CREATE TABLE IF NOT EXISTS oic_decisions (
  id serial PRIMARY KEY,
  "organizationId" integer NOT NULL,
  "createdByUserId" integer NOT NULL,
  title varchar(255) NOT NULL,
  reason text NOT NULL,
  "supportingEvidence" text,
  "actionTaken" text,
  "expectedOutcome" text,
  "actualOutcome" text,
  lessons text,
  status varchar(32) NOT NULL DEFAULT 'open',
  "decidedAt" timestamp NOT NULL DEFAULT now(),
  "outcomeRecordedAt" timestamp,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS oic_decisions_organization_idx ON oic_decisions ("organizationId", "decidedAt" DESC);
