-- Public Participation Engine redesign: the first real theme-extraction
-- capability for CIPE. Previously, `civic_poll_aggregates.aiThemesJson`
-- and `getCivicAnalytics`'s `topSupportThemes`/`topConcernThemes` existed
-- as fields/UI copy promising "AI automatically categorizes free-text
-- comments into recurring key themes" -- but no code anywhere ever
-- computed them; they were always empty or hand-authored illustrative
-- JSON. This table caches the output of a REAL invokeLLM call (see
-- server/_core/participationThemes.ts) over real stored free-text
-- responses, computed on demand and cached rather than recomputed on
-- every page view. It is a read-side cache, not a participation record --
-- deliberately not immutable (a stale analysis can be recomputed when new
-- responses arrive).

CREATE TABLE IF NOT EXISTS civic_theme_analyses (
  id serial PRIMARY KEY,
  "domainType" varchar(24) NOT NULL, -- 'poll' | 'survey' | 'consultation' | 'petition' | 'hearing'
  "domainEntityId" integer NOT NULL,
  -- For SURVEY/CONSULTATION, which field/question this analysis covers.
  -- Defaults to 0 (not NULL) for domains with one free-text field (e.g.
  -- petition sign-comments), so the unique constraint below stays a plain
  -- column tuple rather than needing a NULL-handling expression index.
  "questionId" integer NOT NULL DEFAULT 0,
  "themesJson" json NOT NULL, -- [{label, mentionCount, representativeExcerpt, stance}]
  "inputCount" integer NOT NULL, -- how many real free-text responses were analyzed -- always shown alongside the themes so nobody mistakes a 3-response analysis for a robust sample
  "computedAt" timestamp NOT NULL DEFAULT now(),
  "computedByModel" varchar(128) -- which LLM model produced this, for auditability
);
CREATE UNIQUE INDEX IF NOT EXISTS civic_theme_analyses_domain_question_uq ON civic_theme_analyses ("domainType", "domainEntityId", "questionId");
