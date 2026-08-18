-- ============================================================
-- Migration 0004: Operational Intelligence (OPS) & Platform
-- Control Plane (PCP) — canonical table definitions.
--
-- These 20 tables already exist in the live production database
-- (haki-navigator-application). They were, until now, created only
-- as an uncontrolled side effect of application traffic via raw,
-- unguarded `CREATE TABLE IF NOT EXISTS` calls in
-- server/routers/ops.ts (`ensureOpsTables`) and
-- server/routers/pcp.ts (`ensurePcpTables`) — never tracked by any
-- migration, and never represented in drizzle/schema.ts.
--
-- Column shapes below are transcribed directly from a live
-- production schema snapshot (see
-- haki-transfer-package/ARCHIVE/CANONICAL-TABLE-MATRIX.md,
-- collected 2026-08-17), NOT from either of the two prior,
-- mutually-inconsistent raw-SQL definitions (the pre-conversion
-- MySQL migration files drizzle/0008_operational_intelligence.sql /
-- drizzle/0010_platform_control_plane.sql, and
-- ensureOpsTables/ensurePcpTables themselves) — both of which
-- disagree with production and with each other. See MASTER/03
-- §2.1.1 and MASTER/10 Track 2 for the full investigation.
--
-- This file is placed in drizzle/migrations/ (applied first, per
-- server/db.ts's boot-time scan order) specifically so that once it
-- runs, the old drizzle/0008_operational_intelligence.sql and
-- drizzle/0010_platform_control_plane.sql loose files' own
-- `CREATE TABLE IF NOT EXISTS` statements become safe no-ops against
-- dev/test (PGlite) — they are left in place, unmodified, as
-- historical record, not deleted.
--
-- NOT auto-applied to production by this commit. drizzle-kit
-- generate/migrate is currently blocked by a pre-existing migration
-- journal snapshot-parent collision (see MASTER/03 §3.2, MASTER/10
-- Track 2.1) unrelated to this change. Apply to the live Supabase
-- project using the same manual/managed-endpoint process already
-- used for the most recent prior migrations, after explicit review.
-- ============================================================

CREATE TABLE IF NOT EXISTS "ops_entity_status" (
  "id" SERIAL PRIMARY KEY,
  "jurisdictionCode" VARCHAR(10) DEFAULT 'KE',
  "entityType" VARCHAR(80),
  "entityId" INTEGER,
  "entitySlug" VARCHAR(200),
  "operationalStatus" VARCHAR(64) DEFAULT 'operational',
  "availabilityPct" REAL DEFAULT 100,
  "avgResponseHours" REAL DEFAULT 24,
  "backlogCount" INTEGER DEFAULT 0,
  "lastVerifiedAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "ops_status_history" (
  "id" SERIAL PRIMARY KEY,
  "jurisdictionCode" VARCHAR(10) DEFAULT 'KE',
  "entityType" VARCHAR(80),
  "entityId" INTEGER,
  "entitySlug" VARCHAR(200),
  "previousStatus" VARCHAR(64),
  "newStatus" VARCHAR(64),
  "reason" TEXT,
  "changedBy" VARCHAR(255),
  "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "ops_signals" (
  "id" SERIAL PRIMARY KEY,
  "jurisdictionCode" VARCHAR(10) DEFAULT 'KE',
  "signalType" VARCHAR(80),
  "entityType" VARCHAR(80),
  "entityId" INTEGER,
  "severity" VARCHAR(32) DEFAULT 'info',
  "title" TEXT,
  "description" TEXT,
  "source" VARCHAR(255),
  "status" VARCHAR(32) DEFAULT 'active',
  "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "ops_service_performance" (
  "id" SERIAL PRIMARY KEY,
  "jurisdictionCode" VARCHAR(10) DEFAULT 'KE',
  "serviceSlug" VARCHAR(200),
  "successRatePct" REAL DEFAULT 95.0,
  "avgProcessingDays" REAL DEFAULT 3.0,
  "userRating" REAL DEFAULT 4.2,
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "ops_quality_scores" (
  "id" SERIAL PRIMARY KEY,
  "jurisdictionCode" VARCHAR(10) DEFAULT 'KE',
  "entityType" VARCHAR(80),
  "entityId" INTEGER,
  "score" REAL DEFAULT 85.0,
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "ops_citizen_experiences" (
  "id" SERIAL PRIMARY KEY,
  "jurisdictionCode" VARCHAR(10) NOT NULL DEFAULT 'KE',
  "entityType" VARCHAR(80) NOT NULL,
  "entityId" INTEGER NOT NULL,
  "entitySlug" VARCHAR(200),
  "workflowSlug" VARCHAR(200),
  "outcomeType" VARCHAR(64) NOT NULL,
  "sessionHash" VARCHAR(255),
  "countyCode" VARCHAR(50),
  "deviceType" VARCHAR(50) DEFAULT 'mobile',
  "networkType" VARCHAR(50) DEFAULT 'online',
  "satisfactionScore" INTEGER,
  "effortScore" INTEGER,
  "completionTimeMinutes" INTEGER,
  "stepsCompleted" INTEGER,
  "totalSteps" INTEGER,
  "feedbackText" TEXT,
  "feedbackLanguage" VARCHAR(10) DEFAULT 'en',
  "isAnonymised" BOOLEAN DEFAULT TRUE,
  "consentGiven" BOOLEAN DEFAULT FALSE,
  "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "ops_change_intelligence" (
  "id" SERIAL PRIMARY KEY,
  "jurisdictionCode" VARCHAR(10) DEFAULT 'KE',
  "changeType" VARCHAR(80),
  "title" TEXT,
  "description" TEXT,
  "impact" VARCHAR(32) DEFAULT 'medium',
  "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "ops_recommendations" (
  "id" SERIAL PRIMARY KEY,
  "jurisdictionCode" VARCHAR(10) DEFAULT 'KE',
  "category" VARCHAR(128),
  "title" TEXT,
  "description" TEXT,
  "priority" VARCHAR(32) DEFAULT 'medium',
  "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "ops_analytics_snapshots" (
  "id" SERIAL PRIMARY KEY,
  "jurisdictionCode" VARCHAR(10) DEFAULT 'KE',
  "metric" VARCHAR(128),
  "value" REAL,
  "snapshotDate" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "ops_ai_learning_events" (
  "id" SERIAL PRIMARY KEY,
  "jurisdictionCode" VARCHAR(10) DEFAULT 'KE',
  "eventType" VARCHAR(80),
  "details" TEXT,
  "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "ops_ai_model_performance" (
  "id" SERIAL PRIMARY KEY,
  "jurisdictionCode" VARCHAR(10) DEFAULT 'KE',
  "model" VARCHAR(128),
  "accuracy" REAL,
  "latencyms" REAL,
  "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "pcp_config" (
  "id" SERIAL PRIMARY KEY,
  "key" VARCHAR(255) NOT NULL,
  "scope" VARCHAR(64) NOT NULL DEFAULT 'global',
  "jurisdictionCode" VARCHAR(10),
  "county" VARCHAR(128),
  "valueType" VARCHAR(32) NOT NULL DEFAULT 'string',
  "value" TEXT,
  "description" TEXT,
  "isSecret" BOOLEAN DEFAULT FALSE,
  "version" INTEGER DEFAULT 1,
  "updatedBy" VARCHAR(255),
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

-- NOTE: production's live pcp_config_history table has genuinely
-- lowercase (not camelCase) column names and a text-typed createdat
-- column — a real historical creation defect via unquoted SQL
-- identifiers, distinct from every other table in this migration.
-- Preserved here to match ground truth, not "corrected."
CREATE TABLE IF NOT EXISTS "pcp_config_history" (
  "id" SERIAL PRIMARY KEY,
  "configkey" VARCHAR(255) NOT NULL,
  "scope" VARCHAR(64) NOT NULL,
  "previousval" TEXT,
  "newval" TEXT,
  "changedby" TEXT,
  "reason" TEXT,
  "createdat" TEXT
);

CREATE TABLE IF NOT EXISTS "pcp_feature_flags" (
  "id" SERIAL PRIMARY KEY,
  "key" VARCHAR(255) NOT NULL,
  "displayName" TEXT NOT NULL,
  "description" TEXT,
  "enabled" BOOLEAN NOT NULL DEFAULT FALSE,
  "rolloutMode" VARCHAR(32) NOT NULL DEFAULT 'global',
  "rolloutPct" INTEGER NOT NULL DEFAULT 100,
  "targetAudience" TEXT,
  "jurisdictionCode" VARCHAR(10),
  "county" VARCHAR(128),
  "platform" VARCHAR(32),
  "minAppVersion" VARCHAR(32),
  "maxAppVersion" VARCHAR(32),
  "environment" VARCHAR(32) NOT NULL DEFAULT 'production',
  "effectiveDate" TEXT,
  "expiryDate" TEXT,
  "dependencies" TEXT,
  "owner" VARCHAR(255),
  "tags" TEXT,
  "metadata" TEXT,
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "pcp_flag_history" (
  "id" SERIAL PRIMARY KEY,
  "flagKey" VARCHAR(255) NOT NULL,
  "action" VARCHAR(64) NOT NULL,
  "previousVal" TEXT,
  "newVal" TEXT,
  "changedBy" VARCHAR(255),
  "reason" TEXT,
  "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "pcp_kill_switches" (
  "id" SERIAL PRIMARY KEY,
  "capability" VARCHAR(128) NOT NULL UNIQUE,
  "isKilled" BOOLEAN NOT NULL DEFAULT FALSE,
  "killedBy" VARCHAR(255),
  "reason" TEXT,
  "killedAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "pcp_announcements" (
  "id" SERIAL PRIMARY KEY,
  "key" VARCHAR(255) NOT NULL UNIQUE,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "announcementType" VARCHAR(32) DEFAULT 'info',
  "severity" VARCHAR(32) DEFAULT 'info',
  "jurisdictionCode" VARCHAR(10),
  "county" VARCHAR(128),
  "targetAudience" VARCHAR(32) DEFAULT 'all',
  "isActive" BOOLEAN DEFAULT TRUE,
  "startDate" TIMESTAMP,
  "endDate" TIMESTAMP,
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "pcp_experiments" (
  "id" SERIAL PRIMARY KEY,
  "key" VARCHAR(255) NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "status" VARCHAR(32) DEFAULT 'draft',
  "createdAt" TIMESTAMP DEFAULT NOW(),
  "updatedAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "pcp_experiment_variants" (
  "id" SERIAL PRIMARY KEY,
  "experimentKey" VARCHAR(255) NOT NULL,
  "variantKey" VARCHAR(255) NOT NULL,
  "weight" INTEGER DEFAULT 50,
  "config" TEXT,
  "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "pcp_experiment_events" (
  "id" SERIAL PRIMARY KEY,
  "experimentKey" VARCHAR(255) NOT NULL,
  "variantKey" VARCHAR(255) NOT NULL,
  "eventType" VARCHAR(80) NOT NULL,
  "sessionHash" VARCHAR(255),
  "createdAt" TIMESTAMP DEFAULT NOW()
);
