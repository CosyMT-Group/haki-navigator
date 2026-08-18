-- MASTER/10 ops/pcp reconciliation — approved Class-B schema expansion.
-- These columns represent genuine capability gaps behind CONFIRMED LIVE UI
-- consumers (OrganisationTrustProfile.tsx, TrustIntelligenceDashboard.tsx,
-- AdminOps.tsx, AdminControlPlane.tsx) that were previously reading/writing
-- columns which never existed anywhere — not runtime-DDL artifacts, not
-- speculative additions. See the consolidated reconciliation report
-- (approved 2026-08-17) for the full per-column justification and the
-- Class-A/B/C classification of every other mismatch, most of which are
-- resolved as code-only fixes in server/routers/ops.ts and pcp.ts, not here.
--
-- All statements are additive (ADD COLUMN IF NOT EXISTS) — no existing data
-- is altered or dropped, matching the migration-safe/reversible requirement.

-- ops_entity_status: 5 fields consumed by the Trust Profile/Dashboard views.
ALTER TABLE ops_entity_status ADD COLUMN IF NOT EXISTS "statusMessage" TEXT;
ALTER TABLE ops_entity_status ADD COLUMN IF NOT EXISTS "alternativeLocations" TEXT;
ALTER TABLE ops_entity_status ADD COLUMN IF NOT EXISTS "recommendedActions" TEXT;
ALTER TABLE ops_entity_status ADD COLUMN IF NOT EXISTS "citizenSatisfaction" REAL;
ALTER TABLE ops_entity_status ADD COLUMN IF NOT EXISTS "operationalConfidence" INTEGER DEFAULT 50;

-- ops_signals: signal intake + admin review workflow (AdminOps.tsx).
ALTER TABLE ops_signals ADD COLUMN IF NOT EXISTS "originatorType" VARCHAR(32) DEFAULT 'citizen';
ALTER TABLE ops_signals ADD COLUMN IF NOT EXISTS "confidenceScore" INTEGER DEFAULT 50;
ALTER TABLE ops_signals ADD COLUMN IF NOT EXISTS "locationJson" TEXT;
ALTER TABLE ops_signals ADD COLUMN IF NOT EXISTS "affectedEntities" TEXT;
ALTER TABLE ops_signals ADD COLUMN IF NOT EXISTS "estimatedDuration" INTEGER;
ALTER TABLE ops_signals ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP;
ALTER TABLE ops_signals ADD COLUMN IF NOT EXISTS "evidenceJson" TEXT;
ALTER TABLE ops_signals ADD COLUMN IF NOT EXISTS "reviewStatus" VARCHAR(32) DEFAULT 'pending';
ALTER TABLE ops_signals ADD COLUMN IF NOT EXISTS "reviewedById" INTEGER;
ALTER TABLE ops_signals ADD COLUMN IF NOT EXISTS "reviewedAt" TIMESTAMP;
ALTER TABLE ops_signals ADD COLUMN IF NOT EXISTS "reviewNotes" TEXT;
ALTER TABLE ops_signals ADD COLUMN IF NOT EXISTS "resolutionStatus" VARCHAR(32);

-- ops_service_performance: period-based SLA model behind Trust Profile/Dashboard
-- trend + momentum sections. Existing flat columns (serviceSlug, successRatePct,
-- avgProcessingDays, userRating) are untouched.
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "entityType" VARCHAR(80);
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "entityId" INTEGER;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "entitySlug" VARCHAR(200);
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "periodType" VARCHAR(32) DEFAULT 'monthly';
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "periodStart" TIMESTAMP;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "periodEnd" TIMESTAMP;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "officialTimelineDays" INTEGER;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "actualMedianDays" REAL;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "actualP90Days" REAL;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "totalRequests" INTEGER DEFAULT 0;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "completedRequests" INTEGER DEFAULT 0;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "failedRequests" INTEGER DEFAULT 0;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "abandonedRequests" INTEGER DEFAULT 0;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "totalDelayed" INTEGER DEFAULT 0;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "repeatVisits" INTEGER DEFAULT 0;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "completionRatePct" REAL;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "failureRatePct" REAL;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "abandonmentRatePct" REAL;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "slaCompliancePct" REAL;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "avgOfficeVisits" REAL;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "avgWaitTimeMinutes" REAL;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "citizenEffortScore" REAL;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "resolutionQualityScore" REAL;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "operationalStabilityPct" REAL;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "uptimePct" REAL;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "sampleSize" INTEGER DEFAULT 0;
ALTER TABLE ops_service_performance ADD COLUMN IF NOT EXISTS "confidenceScore" INTEGER DEFAULT 50;

-- Upsert key for upsertServicePerformance's ON CONFLICT (replaces the old
-- MySQL-only upsert syntax the procedure used to run). A unique index is
-- used instead of an ADD CONSTRAINT with an IF-NOT-EXISTS guard (Postgres
-- has no such form for constraints) so this statement stays idempotent.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts (convertMysqlToPostgres + a naive split on bare
-- semicolons) has no awareness of SQL comments or quoted strings. A comment
-- anywhere in this file that names the legacy MySQL upsert clause this
-- migration replaces, or that contains a semicolon character (quoted or
-- not), will corrupt statement boundaries for everything that follows it —
-- confirmed the hard way while authoring this migration. Describe that
-- clause obliquely (as above) rather than spelling it out.
CREATE UNIQUE INDEX IF NOT EXISTS ops_service_performance_period_unique
  ON ops_service_performance ("entityType", "entityId", "periodType", "periodStart");

-- pcp_announcements: bilingual (en/sw) + CTA fields (AdminControlPlane.tsx).
ALTER TABLE pcp_announcements ADD COLUMN IF NOT EXISTS "titleEn" TEXT;
ALTER TABLE pcp_announcements ADD COLUMN IF NOT EXISTS "titleSw" TEXT;
ALTER TABLE pcp_announcements ADD COLUMN IF NOT EXISTS "bodyEn" TEXT;
ALTER TABLE pcp_announcements ADD COLUMN IF NOT EXISTS "bodySw" TEXT;
ALTER TABLE pcp_announcements ADD COLUMN IF NOT EXISTS "ctaLabel" TEXT;
ALTER TABLE pcp_announcements ADD COLUMN IF NOT EXISTS "ctaUrl" TEXT;

-- pcp_experiments: experiment-scoping fields (AdminControlPlane.tsx).
ALTER TABLE pcp_experiments ADD COLUMN IF NOT EXISTS "hypothesis" TEXT;
ALTER TABLE pcp_experiments ADD COLUMN IF NOT EXISTS "type" VARCHAR(32) DEFAULT 'ab';
ALTER TABLE pcp_experiments ADD COLUMN IF NOT EXISTS "rolloutPct" INTEGER DEFAULT 100;
ALTER TABLE pcp_experiments ADD COLUMN IF NOT EXISTS "jurisdictionCode" VARCHAR(10);
ALTER TABLE pcp_experiments ADD COLUMN IF NOT EXISTS "startsAt" TIMESTAMP;
ALTER TABLE pcp_experiments ADD COLUMN IF NOT EXISTS "endsAt" TIMESTAMP;
