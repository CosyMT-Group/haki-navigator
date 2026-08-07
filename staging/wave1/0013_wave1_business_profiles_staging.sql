-- HAKI Wave 1 staging migration
-- Batch: haki-wave1-2026-08-07
-- Purpose: create a reversible staging ledger for the 9 ready Wave 1 organizations.
-- Safety: this migration does NOT insert into public.business_profiles.
-- Apply only through the companion insertion script after review.

BEGIN;

CREATE TABLE IF NOT EXISTS public.business_profile_staging_batches (
  batch_id varchar(128) PRIMARY KEY,
  description text NOT NULL,
  source_matrix text NOT NULL,
  status varchar(32) NOT NULL DEFAULT 'prepared',
  created_at timestamp NOT NULL DEFAULT now(),
  applied_at timestamp,
  rolled_back_at timestamp,
  CHECK (status IN ('prepared', 'applied', 'partially_applied', 'rolled_back', 'blocked'))
);

CREATE TABLE IF NOT EXISTS public.business_profile_staging_records (
  batch_id varchar(128) NOT NULL REFERENCES public.business_profile_staging_batches(batch_id) ON DELETE CASCADE,
  record_key varchar(255) NOT NULL,
  candidate_name varchar(255) NOT NULL,
  candidate_slug varchar(255) NOT NULL,
  candidate_payload json NOT NULL,
  source_urls json NOT NULL,
  source_verified_at timestamp NOT NULL,
  source_confidence varchar(32) NOT NULL,
  readiness_status varchar(32) NOT NULL DEFAULT 'ready',
  inserted_business_profile_id integer,
  inserted_at timestamp,
  skipped_reason text,
  PRIMARY KEY (batch_id, record_key),
  UNIQUE (batch_id, candidate_slug),
  CHECK (source_confidence IN ('high', 'medium_high', 'medium', 'low')),
  CHECK (readiness_status IN ('ready', 'holdout', 'inserted', 'skipped', 'blocked'))
);

CREATE INDEX IF NOT EXISTS idx_business_profile_staging_records_inserted_id
  ON public.business_profile_staging_records (inserted_business_profile_id);

CREATE INDEX IF NOT EXISTS idx_business_profile_staging_records_status
  ON public.business_profile_staging_records (batch_id, readiness_status);

INSERT INTO public.business_profile_staging_batches (batch_id, description, source_matrix, status)
VALUES (
  'haki-wave1-2026-08-07',
  'Nine ready, source-verified Wave 1 Kenyan organization candidates; KNH remains a legal-source holdout.',
  '/home/ubuntu/wave1_verified_matrix.json',
  'prepared'
)
ON CONFLICT (batch_id) DO UPDATE
SET description = EXCLUDED.description,
    source_matrix = EXCLUDED.source_matrix;

COMMIT;

-- The companion insertion script loads the nine validated records into the staging
-- ledger and only applies them to public.business_profiles when explicitly invoked
-- with --apply-live. Default mode is dry-run and read-only.
