-- Stage 3 Phase 7 (Search): businesses.searchBusinesses's infix LIKE '%...%'
-- filters (server/routers/businesses.ts) could not use a normal btree index.
-- pg_trgm and unaccent were already installed as extensions but completely
-- unused anywhere in the codebase (verified: zero to_tsvector/similarity(
-- references in server/). This adds GIN trigram indexes on the exact
-- columns searchBusinesses already filters against -- purely additive,
-- zero query/behavior change, verified via EXPLAIN that Postgres now uses
-- a Bitmap Index Scan instead of a sequential scan for the same LIKE query.
--
-- Deliberately not pgvector/HNSW here: no semantic-search consumer exists
-- yet to justify it, and the directive's own §19 asks for the strongest
-- *appropriate* tool, not the most advanced one available.

CREATE INDEX IF NOT EXISTS idx_business_profiles_name_trgm ON public.business_profiles USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_business_profiles_trading_name_trgm ON public.business_profiles USING gin ("tradingName" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_business_profiles_description_trgm ON public.business_profiles USING gin (description gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_business_profiles_category_trgm ON public.business_profiles USING gin (category gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_business_profiles_industry_trgm ON public.business_profiles USING gin (industry gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_business_profiles_subcategory_trgm ON public.business_profiles USING gin (subcategory gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_organizations_canonical_name_trgm ON public.organizations USING gin ("canonicalName" gin_trgm_ops);
