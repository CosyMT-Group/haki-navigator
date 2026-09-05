-- CIPE September 20 Launch, continued: project-level audit trail and USSD
-- session state. Builds on migration 0076's civic_research_projects/
-- civic_research_project_transfers (already live) -- purely additive.

-- Mirrors civic_poll_audit_events' shape/purpose (migration 0075), scoped
-- to the PROJECT level: created/published/ownership-transfer-initiated
-- events with rich, actor-attributed context. Append-only for the same
-- constitutional reason as every other CIPE provenance table.
CREATE TABLE IF NOT EXISTS civic_research_project_audit_events (
  id serial PRIMARY KEY,
  "researchProjectId" integer NOT NULL REFERENCES civic_research_projects(id),
  "actorUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "actorRole" varchar(32),
  "eventType" varchar(64) NOT NULL,
  metadata json,
  "createdAt" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS civic_research_project_audit_events_project_id_idx ON civic_research_project_audit_events ("researchProjectId");

DROP TRIGGER IF EXISTS trg_civic_research_project_audit_events_immutable ON civic_research_project_audit_events;
CREATE TRIGGER trg_civic_research_project_audit_events_immutable
  BEFORE UPDATE OR DELETE ON civic_research_project_audit_events
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

-- Multi-channel submission (mandate requirement #5): a USSD dial session
-- is ephemeral navigation state (which menu screen a caller is on
-- mid-dial across several stateless HTTP round-trips from the telco
-- gateway), not a research record -- deliberately NOT immutable; only the
-- final civic_poll_responses row a completed session produces is. Web,
-- USSD, and any future channel all write into that exact same table via
-- the exact same polls.submitResponse logic (server/_core/ussdGateway.ts
-- calls it directly) -- no parallel USSD questionnaire or response store.
CREATE TABLE IF NOT EXISTS ussd_sessions (
  id serial PRIMARY KEY,
  "sessionId" varchar(128) NOT NULL UNIQUE,
  "phoneNumber" varchar(32) NOT NULL,
  "currentStep" varchar(32) NOT NULL DEFAULT 'topic_menu', -- topic_menu|poll_menu|answering|done
  "selectedProjectId" integer REFERENCES civic_research_projects(id),
  "selectedPollId" integer REFERENCES civic_polls(id),
  "currentPollIndex" integer NOT NULL DEFAULT 0,
  "stateJson" json,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
