-- CIPE Six-Domain Architecture: shared cross-domain discovery index.
--
-- HAKI Navigator's civic-engagement surface will grow to six genuinely
-- distinct domains (POLL, SURVEY, CONSULTATION, HEARING, PETITION,
-- RESEARCH), each with its own tables, workflow, participation shape, and
-- outcome (see PROJECT_STATE.md "CIPE Six-Domain Architecture" for the
-- full design rationale). This table is the ONE deliberately shared "row"
-- across all six -- a thin, denormalized READ-SIDE pointer for discovery/
-- search/homepage ribbons, never a source of truth. It replaces
-- client/src/components/HomeCipePanel.tsx's classifyConsultation(), which
-- today fakes domain classification by string-matching a category/title
-- for "hearing"/"petition"/etc. over the same undifferentiated
-- consultations rows -- exactly the "looks different, secretly the same
-- process" pattern this architecture exists to eliminate.
--
-- Each domain's own publish/open/schedule mutation upserts one row here;
-- close/archive updates status. The domain's own table remains the only
-- place its actual participation data (votes, answers, memoranda,
-- signatures, registrations) lives -- this index carries no participation
-- data at all, only enough to list/filter/route to the real thing.

CREATE TABLE IF NOT EXISTS civic_engagement_index (
  id serial PRIMARY KEY,
  "domainType" varchar(24) NOT NULL, -- 'poll' | 'survey' | 'consultation' | 'hearing' | 'petition' | 'research'
  "domainEntityId" integer NOT NULL, -- FK-by-convention into that domain's own primary table (not a DB FK, since the referenced table varies by domainType)
  "organizationId" integer REFERENCES organizations(id) ON DELETE SET NULL,
  title varchar(512) NOT NULL,
  slug varchar(512) NOT NULL UNIQUE,
  status varchar(32) NOT NULL, -- mirrors the domain's own lifecycle status string
  county varchar(128),
  jurisdiction varchar(64),
  category varchar(128),
  "participationClosesAt" timestamp,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS civic_engagement_index_domain_type_idx ON civic_engagement_index ("domainType");
CREATE INDEX IF NOT EXISTS civic_engagement_index_status_idx ON civic_engagement_index (status);
-- UNIQUE, not just an index: each domain's publish mutation upserts on
-- (domainType, domainEntityId) via ON CONFLICT, so one poll/survey/etc.
-- can never produce two index rows.
CREATE UNIQUE INDEX IF NOT EXISTS civic_engagement_index_domain_entity_uq ON civic_engagement_index ("domainType", "domainEntityId");

-- A read-side index row is not itself a constitutional research record --
-- it is derived, republishable metadata (a poll's title can be corrected,
-- which must be reflected here). No immutability trigger is applied.
