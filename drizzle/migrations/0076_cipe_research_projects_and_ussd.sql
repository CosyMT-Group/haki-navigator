-- CIPE September 20 Launch: real research-project hierarchy, ownership
-- transfer with preserved provenance, and multi-channel (web/USSD)
-- submission support.
--
-- Adds the "Research Project" layer the mandate requires:
--   Organization -> Research Workspace -> Research Project -> Poll/Survey
--   -> Questions -> Answer Options -> Publication -> Responses -> Results
--   -> Audit/Provenance
-- civic_polls already IS the Poll/Survey/Questions/Answer-Options layer
-- (one question + optionsJson per row, unchanged) -- this migration adds
-- the PROJECT layer above it (a project groups several related polls
-- under one national issue, e.g. "Cost of Living" grouping 7 sub-question
-- polls) and the OWNERSHIP TRANSFER mechanism below it, without altering
-- how an individual poll/response/aggregate already works.
--
-- Additive only. No existing table is dropped or altered destructively.

CREATE TABLE IF NOT EXISTS civic_research_projects (
  id serial PRIMARY KEY,
  "organizationId" integer NOT NULL REFERENCES organizations(id),
  title varchar(512) NOT NULL,
  "topicSlug" varchar(64) NOT NULL,
  description text,
  -- Citation/URL for real published research this project's framing draws
  -- on (populated for provenanceType='historical_published_research'
  -- grounding, or left null for a project with no external citation).
  "sourceReference" text,
  methodology text,
  "fieldworkStartDate" timestamp,
  "fieldworkEndDate" timestamp,
  "sampleSize" integer,
  "sampleDescription" text,
  "geographicCoverage" varchar(255),
  "targetPopulation" text,
  -- "historical_published_research" (grounded in/citing prior real
  -- external polling) | "organization_research" (the org's own
  -- independent commissioned research, not part of the Sept 20 launch
  -- batch) | "haki_cipe_launch_research" (the real, votable Sept-20-launch
  -- research this mandate exists to seed).
  "provenanceType" varchar(40) NOT NULL DEFAULT 'haki_cipe_launch_research',
  "publicationStatus" varchar(24) NOT NULL DEFAULT 'draft',
  "createdByUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

ALTER TABLE civic_polls ADD COLUMN IF NOT EXISTS "researchProjectId" integer REFERENCES civic_research_projects(id);
CREATE INDEX IF NOT EXISTS civic_polls_research_project_id_idx ON civic_polls ("researchProjectId");

-- Distinguishes real citizen votes from system-generated pre-launch
-- interface-testing data (mandate requirement #8: never present manufactured
-- votes as real public responses). Both are equally immutable/permanent --
-- this only changes how they are labelled and aggregated, never whether
-- they can be altered.
ALTER TABLE civic_poll_responses ADD COLUMN IF NOT EXISTS "isSeedData" boolean NOT NULL DEFAULT false;

-- Append-only ownership-transfer log: "formal takeover" of a research
-- project moves civic_research_projects.organizationId AND every one of
-- its polls' civic_polls.organizationId to the new owner, in one
-- transaction, while this table (and every existing response/aggregate/
-- correction/audit row) is left completely untouched -- full historical
-- provenance survives the transfer intact.
CREATE TABLE IF NOT EXISTS civic_research_project_transfers (
  id serial PRIMARY KEY,
  "researchProjectId" integer NOT NULL REFERENCES civic_research_projects(id),
  "fromOrganizationId" integer REFERENCES organizations(id),
  "toOrganizationId" integer NOT NULL REFERENCES organizations(id),
  "transferredByUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  reason text,
  "createdAt" timestamp NOT NULL DEFAULT now()
);

-- Same constitutional rule as every other CIPE provenance table: a
-- transfer record, once written, is itself a permanent historical fact.
CREATE TRIGGER trg_civic_research_project_transfers_immutable
  BEFORE UPDATE OR DELETE ON civic_research_project_transfers
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();

-- A research project, like a poll, can never be removed once created --
-- only its own publicationStatus can be set to 'archived'. Uses the
-- generic, table-name-aware message (not civic_polls' own DELETE-block
-- function, whose message hardcodes the wrong table name). UPDATE stays
-- allowed -- a project's metadata is real, editable configuration, exactly
-- like civic_polls itself.
CREATE TRIGGER trg_civic_research_projects_no_delete
  BEFORE DELETE ON civic_research_projects
  FOR EACH ROW EXECUTE FUNCTION prevent_civic_research_record_mutation();
