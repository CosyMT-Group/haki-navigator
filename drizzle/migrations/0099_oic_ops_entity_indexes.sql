-- HAKI Command Center (OIC) backend hardening: ops.getMyOrganizationOperations
-- is the query every organization's Executive Command Center fires on every
-- single page load (server/routers/ops.ts, ~line 1389) -- it reads
-- ops_entity_status, ops_signals, and ops_citizen_experiences, each filtered
-- by ("entityType", "entityId"). None of the three had any index beyond the
-- primary key, verified directly against the schema and every existing
-- migration (grep across drizzle/migrations for CREATE INDEX on these three
-- tables returns nothing before this file) -- every Command Center load was a
-- full sequential scan of all three tables. At the "accessed millions of
-- times" scale this surface is being built for, that's the single biggest
-- backend risk in the redesigned pipeline, so it's fixed before anything else.
--
-- ops_service_performance is NOT included here: it already has
-- ops_service_performance_period_unique on ("entityType","entityId","periodType","periodStart")
-- from migration 0005, which already covers that table's
-- WHERE entityType/entityId/periodType ORDER BY periodStart DESC query shape
-- (Postgres can scan a btree index backwards).
--
-- All three indexes are additive and IF NOT EXISTS. No data is modified.

-- ops_entity_status: WHERE "entityType" = $1 AND "entityId" = $2 LIMIT 1
-- (ops.getMyOrganizationOperations, ops.getEntityStatus, ops.upsertEntityStatus).
CREATE INDEX IF NOT EXISTS idx_ops_entity_status_entity
  ON public.ops_entity_status ("entityType", "entityId");

-- ops_signals: WHERE "entityType" = $1 AND "entityId" = $2 [AND severity IN (...)]
-- ORDER BY "createdAt" DESC (ops.getMyOrganizationOperations' bottleneck feed,
-- ops.listSignals). The severity filter is a small IN-list over an already
-- tiny per-entity row count once this index narrows the scan, so it isn't
-- worth a separate partial index.
CREATE INDEX IF NOT EXISTS idx_ops_signals_entity_created
  ON public.ops_signals ("entityType", "entityId", "createdAt" DESC);

-- ops_citizen_experiences: WHERE "entityType" = $1 AND "entityId" = $2
-- ORDER BY "createdAt" DESC LIMIT 50 (ops.getMyOrganizationOperations'
-- operational-telemetry read, ops.getExperienceSummary).
CREATE INDEX IF NOT EXISTS idx_ops_citizen_experiences_entity_created
  ON public.ops_citizen_experiences ("entityType", "entityId", "createdAt" DESC);
