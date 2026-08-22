-- Emergency Architecture: enable Row Level Security on "escalations".
-- Follow-up to 0040, which enabled RLS on the six original Emergency
-- tables but predates this table's existence. Same reasoning applies
-- unchanged: "anon"/"authenticated" have rolbypassrls = false and would
-- otherwise get full grants by default -- "postgres" (this table's owner,
-- confirmed) and "service_role" both have rolbypassrls = true, so the
-- application server's own connection is unaffected. No FORCE ROW LEVEL
-- SECURITY, no policies -- default-deny for every non-exempt role, same
-- as 0040.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.

ALTER TABLE "escalations" ENABLE ROW LEVEL SECURITY;
