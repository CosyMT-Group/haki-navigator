-- Canonical Organization Architecture -- Stage 6 (search), full-text support.
-- Additive tsvector column on organization_names, GIN-indexed, feeding the
-- unified organizations.searchOrganizations procedure's full-text mode.
-- pgvector/semantic search is deliberately NOT added here (not installed,
-- no consumer yet, per migration 0058's own precedent and this
-- architecture's explicit deferral).

ALTER TABLE organization_names ADD COLUMN IF NOT EXISTS "searchVector" tsvector
  GENERATED ALWAYS AS (to_tsvector('english', immutable_unaccent("nameText"))) STORED;
CREATE INDEX IF NOT EXISTS organization_names_search_vector_idx ON organization_names USING gin ("searchVector");
