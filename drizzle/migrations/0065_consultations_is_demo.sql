-- Fixes /pulse: drizzle/schema.ts declares consultations.isDemo but no prior
-- migration ever added it to the live database, so listOpenPulses's full-row
-- select threw a real SQL error in production, silently surfacing as an
-- empty state.
ALTER TABLE consultations ADD COLUMN IF NOT EXISTS "isDemo" boolean NOT NULL DEFAULT false;
