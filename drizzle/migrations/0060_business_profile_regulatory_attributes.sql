-- Organization Intelligence data-architecture fix, chunk 2 (taxonomy vs.
-- attribute separation).
--
-- Live audit found the taxonomy mixing two different things under one
-- "subcategory" label across at least 8 sectors (Finance, Healthcare,
-- Manufacturing & Industry, Technology, Transport & Logistics, Consumer &
-- Retail, Government-owned businesses, and more): a real TYPE
-- classification (e.g. "Insurance", "Private Hospital", "Ride-hailing") and
-- a regulatory/listing ATTRIBUTE ("NSE Listed", "BRS Company") baked into
-- the same string as a fake prefix (e.g. "NSE Listed — Insurance"). That
-- produced duplicate sibling taxonomy nodes for what is really the same
-- type of organization, just also NSE-listed or BRS-registered.
--
-- These are real, cross-sector, filterable facts about an organization, not
-- decoration -- they get their own columns rather than staying encoded in
-- free text no query can reliably filter on.
ALTER TABLE business_profiles
  ADD COLUMN IF NOT EXISTS "nseListed" boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "brsRegistered" boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN business_profiles."nseListed" IS 'True if the organization is listed on the Nairobi Securities Exchange. Previously encoded as a fake "NSE Listed — X" sibling taxonomy label instead of a real, filterable attribute.';
COMMENT ON COLUMN business_profiles."brsRegistered" IS 'True if the organization was sourced/cross-referenced against the Business Registration Service company registry. Previously encoded as a fake "BRS Company — X" sibling taxonomy label instead of a real, filterable attribute.';
