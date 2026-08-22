-- Emergency Architecture: enable Row Level Security on the six new tables,
-- scoped narrowly to this sequence's own tables -- not the platform-wide
-- 159-table RLS gap Supabase's advisor separately flags (that remains a
-- distinct, larger, un-actioned decision).
--
-- Why this is safe: verified directly against production before writing
-- this file. "anon" and "authenticated" (the PostgREST-facing roles used
-- by any direct Supabase client SDK call) both have rolbypassrls = false
-- and currently hold FULL grants (SELECT/INSERT/UPDATE/DELETE/TRUNCATE) on
-- all six tables -- meaning anyone holding the public anon key can today
-- read or write incidents/response_actions/organization_capabilities
-- directly via the REST API, completely bypassing the tRPC authorization
-- built in this session (ownership checks, requireOrgAccess, capability
-- verification). "postgres" and "service_role" both have
-- rolbypassrls = true, and "postgres" is additionally the owner of all six
-- tables -- so the application server's own connection is unaffected
-- either way. No FORCE ROW LEVEL SECURITY is added, which would remove
-- even the table-owner exemption -- that is deliberately not wanted here.
--
-- No policies are added. RLS enabled with zero policies is default-deny
-- for every role that isn't exempt (anon, authenticated) -- correct,
-- because nothing legitimate uses direct anon/authenticated access to
-- these tables today (matches the platform's own already-documented
-- server-mediated Data API model: the browser goes through tRPC, never a
-- direct Supabase client, per the historical RLS review in this repo's
-- audit/ directory). If a real future need for direct client access to
-- capability vocabulary ever emerges, that gets a real policy then, not a
-- speculative one now.
--
-- CAUTION FOR FUTURE EDITS TO THIS FILE: the PGlite dev/test migration
-- runner in server/db.ts has no awareness of SQL comments or quoted
-- strings, and splits statements on a bare semicolon character. Do not put
-- a semicolon inside a comment in this file, quoted or not.

ALTER TABLE "capabilities" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "organization_capabilities" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "emergency_dimension_types" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "emergency_scenarios" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "incidents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "response_actions" ENABLE ROW LEVEL SECURITY;
