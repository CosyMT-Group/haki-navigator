-- Organization Intelligence data-architecture fix, round 2.
--
-- Live audit of the Government route (real, evidence-based -- confirmed via
-- the actual seeded data, not assumption) found the same conflation problem
-- 0060 fixed for "NSE Listed"/"BRS Company" is systemic across 28 distinct
-- prefix families and ~400 organizations spanning every sector: values like
-- "State Corporation — Energy Generation", "Ministry — Health", "Public
-- Hospital — County Referral", "Regulatory Authority — Insurance" concatenate
-- two genuinely different real dimensions -- an institutional/organization
-- TYPE ("State Corporation", "Ministry", "Public Hospital", "Regulatory
-- Authority") and a domain/specialty (the part after the dash) -- into one
-- taxonomy label. That is why Kenya Power, KenGen, KPC, Posta, KAA, KeNHA
-- and every other state corporation each became its own singleton
-- "Government Structure" row instead of a real, meaningful hierarchy: the
-- backfill correctly avoided fabricating structure, but the source data's
-- concatenation had already destroyed it before the backfill ever ran.
--
-- This column captures the TYPE half as its own real, filterable dimension,
-- distinct from subcategory (which a follow-up data pass reduces back down
-- to just the domain/specialty half). No fabrication: the split only ever
-- runs on organizations whose existing subcategory already recorded both
-- halves, joined by the same "Prefix — Suffix" convention the platform's
-- own seed data already used consistently.
ALTER TABLE business_profiles
  ADD COLUMN IF NOT EXISTS "institutionType" varchar(128);

COMMENT ON COLUMN business_profiles."institutionType" IS 'The organization''s institutional/organizational type (e.g. "State Corporation", "Ministry", "Public Hospital", "Regulatory Authority"), as a dimension distinct from subcategory (domain/specialty). Previously concatenated into subcategory as a fake "Type — Domain" label.';
