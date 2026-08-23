-- Schema drift fix: drizzle/schema.ts has always declared businessFeedback.authorName
-- and .rating, and businesses.ts's submitFeedback (real, citizen-facing, publicProcedure)
-- has always tried to write them, but the live table never had these columns --
-- meaning every citizen feedback submission silently failed at the DB layer while
-- submitFeedback's own catch block told the citizen "success" anyway. Discovered via
-- a real-database test of ops.getMyOrganizationOperations, which also selects these
-- columns and surfaced the drift as a query error instead of a swallowed one.
-- Purely additive -- no existing column, row, or constraint touched.
ALTER TABLE business_feedback
  ADD COLUMN IF NOT EXISTS "authorName" varchar(255),
  ADD COLUMN IF NOT EXISTS "rating" integer DEFAULT 5;
