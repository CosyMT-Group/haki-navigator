-- Further /pulse schema drift, found while verifying the isDemo fix (0065):
-- drizzle/schema.ts declares consultations.category, .jurisdiction, and
-- .memorandaCount, but no prior migration ever added them to the live
-- database either -- listOpenPulses's full-row select was still failing
-- after 0065 with "column consultations.category does not exist".
ALTER TABLE consultations ADD COLUMN IF NOT EXISTS "category" varchar(128);
ALTER TABLE consultations ADD COLUMN IF NOT EXISTS "jurisdiction" varchar(128);
ALTER TABLE consultations ADD COLUMN IF NOT EXISTS "memorandaCount" integer NOT NULL DEFAULT 0;
