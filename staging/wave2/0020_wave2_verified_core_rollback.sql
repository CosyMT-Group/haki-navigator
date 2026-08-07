-- HAKI Wave 2 verified core guarded rollback
-- Batch: haki-wave2-2026-08-07
-- Safety: never delete a profile with claims, offerings, feedback, inquiries, responses, or moderation activity.
-- Review carefully and execute only with explicit authorization.

BEGIN;

DO $$
DECLARE
  dependent_count integer;
BEGIN
  SELECT COUNT(*) INTO dependent_count
  FROM public.business_profile_staging_records r
  JOIN public.business_profiles p ON p.id = r.inserted_business_profile_id
  WHERE r.batch_id = 'haki-wave2-2026-08-07'
    AND r.readiness_status = 'inserted'
    AND (
      EXISTS (SELECT 1 FROM public.business_claims c WHERE c.businessProfileId = p.id)
      OR EXISTS (SELECT 1 FROM public.business_service_offerings o WHERE o.businessProfileId = p.id)
      OR EXISTS (SELECT 1 FROM public.business_feedback f WHERE f.businessProfileId = p.id)
      OR EXISTS (SELECT 1 FROM public.business_inquiries i WHERE i.businessProfileId = p.id)
      OR EXISTS (SELECT 1 FROM public.business_moderation_events m WHERE m.businessProfileId = p.id)
    );

  IF dependent_count > 0 THEN
    RAISE EXCEPTION 'Wave 2 rollback blocked: % inserted profile(s) have dependent activity', dependent_count;
  END IF;
END $$;

DELETE FROM public.business_profiles p
USING public.business_profile_staging_records r
WHERE r.batch_id = 'haki-wave2-2026-08-07'
  AND r.readiness_status = 'inserted'
  AND r.inserted_business_profile_id = p.id;

UPDATE public.business_profile_staging_records
SET readiness_status = 'skipped',
    skipped_reason = 'Rolled back by guarded Wave 2 rollback',
    inserted_business_profile_id = NULL,
    inserted_at = NULL
WHERE batch_id = 'haki-wave2-2026-08-07';

UPDATE public.business_profile_staging_batches
SET status = 'rolled_back', rolled_back_at = now()
WHERE batch_id = 'haki-wave2-2026-08-07';

COMMIT;
