-- HAKI Wave 1 guarded rollback
-- Batch: haki-wave1-2026-08-07
-- Safety: aborts if any inserted profile has downstream activity or a claim.
-- This file is not executed automatically.

BEGIN;

DO $$
DECLARE
  batch text := 'haki-wave1-2026-08-07';
  active_dependencies integer;
BEGIN
  SELECT COUNT(*) INTO active_dependencies
  FROM public.business_profile_staging_records s
  JOIN public.business_profiles b
    ON b.id = s.inserted_business_profile_id
  WHERE s.batch_id = batch
    AND s.readiness_status = 'inserted'
    AND (
      b."claimStatus" <> 'unclaimed'
      OR EXISTS (SELECT 1 FROM public.business_claims c WHERE c."businessProfileId" = b.id)
      OR EXISTS (SELECT 1 FROM public.business_feedback f WHERE f."businessProfileId" = b.id)
      OR EXISTS (SELECT 1 FROM public.business_service_offerings o WHERE o."businessProfileId" = b.id)
      OR EXISTS (SELECT 1 FROM public.business_inquiries i WHERE i."businessProfileId" = b.id)
      OR EXISTS (SELECT 1 FROM public.business_moderation_events m WHERE m."businessProfileId" = b.id)
    );

  IF active_dependencies > 0 THEN
    RAISE EXCEPTION 'Wave 1 rollback refused: % inserted profile(s) have downstream activity or a claim.', active_dependencies;
  END IF;
END $$;

DELETE FROM public.business_profiles b
USING public.business_profile_staging_records s
WHERE s.batch_id = 'haki-wave1-2026-08-07'
  AND s.readiness_status = 'inserted'
  AND s.inserted_business_profile_id = b.id;

UPDATE public.business_profile_staging_records
SET readiness_status = 'skipped',
    skipped_reason = 'rolled_back',
    inserted_business_profile_id = NULL,
    inserted_at = NULL
WHERE batch_id = 'haki-wave1-2026-08-07'
  AND readiness_status = 'inserted';

UPDATE public.business_profile_staging_batches
SET status = 'rolled_back', rolled_back_at = now()
WHERE batch_id = 'haki-wave1-2026-08-07';

COMMIT;
