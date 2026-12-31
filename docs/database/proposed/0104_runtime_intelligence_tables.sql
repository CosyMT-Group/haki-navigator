-- PROPOSAL ONLY — DO NOT APPLY TO PRODUCTION.
-- This file is intentionally outside drizzle/migrations so the legacy
-- runtime auto-migration scanner cannot execute it.
-- Apply only after the production migration ledger is reconciled and
-- this DDL has been tested against an isolated copy of the live schema.

CREATE TABLE public.report_snapshots (
  id serial PRIMARY KEY,
  "reportType" varchar(64) NOT NULL,
  "periodStart" date NOT NULL,
  "periodEnd" date NOT NULL,
  data json NOT NULL,
  "generatedAt" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE public.phase5_analytics_events (
  id serial PRIMARY KEY,
  "tenantId" varchar(64) DEFAULT 'default' NOT NULL,
  "organizationId" integer,
  "userId" integer,
  "sessionId" varchar(128),
  "eventType" varchar(64) NOT NULL,
  "entityType" varchar(64),
  "entityId" integer,
  channel varchar(64) DEFAULT 'web' NOT NULL,
  metadata json,
  provenance varchar(128) DEFAULT 'official_organization_information' NOT NULL,
  "confidenceScore" integer DEFAULT 100 NOT NULL,
  "consentGiven" boolean DEFAULT true NOT NULL,
  "idempotencyKey" varchar(128) UNIQUE,
  "occurredAt" timestamp DEFAULT now() NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE public.phase5_semantic_metrics (
  id serial PRIMARY KEY,
  "metricId" varchar(128) NOT NULL UNIQUE,
  name varchar(255) NOT NULL,
  "businessQuestion" text NOT NULL,
  definition text NOT NULL,
  formula text NOT NULL,
  "entityGrain" varchar(64) NOT NULL,
  dimensions json NOT NULL,
  "timeWindow" varchar(32) DEFAULT '30d' NOT NULL,
  "currentValue" text NOT NULL,
  "trendPercentage" varchar(32),
  provenance varchar(128) DEFAULT 'haki_generated_aggregated_intelligence' NOT NULL,
  "confidenceScore" integer DEFAULT 95 NOT NULL,
  "sampleSize" integer DEFAULT 0 NOT NULL,
  "minimumAggregationThreshold" integer DEFAULT 10 NOT NULL,
  "dataStatus" varchar(32) DEFAULT 'measured' NOT NULL,
  caveats text,
  "updatedAt" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE public.phase5_provenance_records (
  id serial PRIMARY KEY,
  "targetEntity" varchar(64) NOT NULL,
  "targetEntityId" integer NOT NULL,
  "evidenceClass" varchar(128) NOT NULL,
  "sourceUrl" varchar(512),
  "verifiedBy" varchar(255),
  "verificationMethod" varchar(128) DEFAULT 'direct_registry_sync' NOT NULL,
  "confidenceScore" integer DEFAULT 100 NOT NULL,
  "isFresh" boolean DEFAULT true NOT NULL,
  "verifiedAt" timestamp DEFAULT now() NOT NULL
);

-- Active taxonomy pin query compatibility:
-- drizzle/schema.ts declares this non-null timestamp, and the getPins
-- procedure selects all taxonomy_user_pins columns. The live table is
-- missing it; exact live row count at audit time was zero.
ALTER TABLE public.taxonomy_user_pins
  ADD COLUMN "createdAt" timestamp DEFAULT now() NOT NULL;

-- Match HAKI's backend-only access pattern: keep the Data API roles out of
-- these application tables. The service_role grant is retained for an
-- authorized server-side Supabase connection; postgres remains the owner.
ALTER TABLE public.report_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phase5_analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phase5_semantic_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phase5_provenance_records ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE
  public.report_snapshots,
  public.phase5_analytics_events,
  public.phase5_semantic_metrics,
  public.phase5_provenance_records
FROM anon, authenticated;

GRANT ALL PRIVILEGES ON TABLE
  public.report_snapshots,
  public.phase5_analytics_events,
  public.phase5_semantic_metrics,
  public.phase5_provenance_records
TO service_role;

GRANT USAGE, SELECT ON SEQUENCE
  public.report_snapshots_id_seq,
  public.phase5_analytics_events_id_seq,
  public.phase5_semantic_metrics_id_seq,
  public.phase5_provenance_records_id_seq
TO service_role;
