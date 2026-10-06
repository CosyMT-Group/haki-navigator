-- Scale directive database audit (HAKI_SCALE_ARCHITECTURE.md §4): the legacy
-- `organizations.search` procedure (server/routers/organizations.ts) runs
-- unanchored ILIKE('%term%') against business_profiles.name,
-- ckm_organisations.name, and institutions.name alike, but only
-- business_profiles.name had a supporting trigram index (migration 0058).
-- The other two would fall back to a sequential scan as those tables grow.
-- Purely additive, same pattern/verification as 0058.

CREATE INDEX IF NOT EXISTS idx_ckm_organisations_name_trgm ON public.ckm_organisations USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_institutions_name_trgm ON public.institutions USING gin (name gin_trgm_ops);
