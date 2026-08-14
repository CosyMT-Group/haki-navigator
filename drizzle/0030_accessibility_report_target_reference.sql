ALTER TABLE IF EXISTS accessibility_reports
  ADD COLUMN IF NOT EXISTS "targetReference" TEXT;
