-- Phase 13: Analytics & Reporting Dashboard
-- Migration: 0022_analytics_reporting.sql

CREATE TABLE IF NOT EXISTS analytics_events (
  id SERIAL PRIMARY KEY,
  "userId" INTEGER,
  "sessionId" VARCHAR(128),
  "eventType" VARCHAR(64) NOT NULL,
  "entityType" VARCHAR(64),
  "entityId" INTEGER,
  metadata JSON,
  "createdAt" TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_event_type ON analytics_events ("eventType");
CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at ON analytics_events ("createdAt");
CREATE INDEX IF NOT EXISTS idx_analytics_events_user_id ON analytics_events ("userId");
CREATE INDEX IF NOT EXISTS idx_analytics_events_entity ON analytics_events ("entityType", "entityId");

CREATE TABLE IF NOT EXISTS report_snapshots (
  id SERIAL PRIMARY KEY,
  "reportType" VARCHAR(64) NOT NULL,
  "periodStart" DATE NOT NULL,
  "periodEnd" DATE NOT NULL,
  data JSON NOT NULL,
  "generatedAt" TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_report_snapshots_type ON report_snapshots ("reportType");
CREATE INDEX IF NOT EXISTS idx_report_snapshots_generated_at ON report_snapshots ("generatedAt");
