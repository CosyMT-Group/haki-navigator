# Archived: Supabase-coupled schema draft

Moved here during the platform-independence pass (2026-10) because it was
dead weight that looked live: `supabase/migrations/0004_shared_functions.sql`
defines a `log_audit_event()` trigger function that calls `auth.uid()` —
Supabase Auth's built-in function, part of a schema vanilla Postgres doesn't
have. None of this was ever part of the live schema: `drizzle/migrations/`
(the real, currently-applied lineage — see `pnpm db:push`) contains zero
references to `auth.uid()` or this function, and nothing in `package.json`
or `server/` ever pointed at this directory. It was an earlier, much larger
("DSS") schema draft that got superseded, alongside the `clean_*.py` /
`deploy_*.py` / `*.sh` one-off scripts that were written to reshape and push
it — also dead, also moved here for the same reason.

Kept for history rather than deleted outright, same as the other drafts in
this folder (`schema_v2_universal.sql`, `schema_v3_enterprise.sql`, ...).
If you ever do want Supabase Auth-style RLS again, don't resurrect this as
-is — the app's real auth is now its own JWT/cookie session system
(`server/_core/sdk.ts`), not Supabase Auth, so `auth.uid()` would need a
different implementation entirely.
