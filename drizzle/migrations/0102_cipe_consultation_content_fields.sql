ALTER TABLE "consultations" ADD COLUMN IF NOT EXISTS "currentPosition" text;
ALTER TABLE "consultations" ADD COLUMN IF NOT EXISTS "proposedChanges" text;
ALTER TABLE "consultations" ADD COLUMN IF NOT EXISTS "whoIsAffected" text;
ALTER TABLE "consultations" ADD COLUMN IF NOT EXISTS "benefits" json;
ALTER TABLE "consultations" ADD COLUMN IF NOT EXISTS "potentialConcerns" json;
