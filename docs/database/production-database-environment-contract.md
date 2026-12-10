# HAKI Navigator production database environment contract

**Target Supabase project:** `lgrcqxsclmxgytifyrew` (`haki-navigator-application`).

The production server now fails closed unless it can verify that the canonical PostgreSQL connection belongs to the configured HAKI Supabase project.

## Required Render environment variables

Set these in the Render service's environment configuration:

- `CANONICAL_DATABASE_URL`: the PostgreSQL connection string copied from the HAKI Supabase project. Use the direct connection or the Supabase session/transaction pooler connection as appropriate for the app's long-lived `pg` pool.
- `SUPABASE_PROJECT_REF`: exactly `lgrcqxsclmxgytifyrew`.

Do not put passwords or complete connection strings in source control, issue comments, logs, or chat messages.

## Handling Render's `DATABASE_URL`

Some hosts inject `DATABASE_URL` for a separately managed database. HAKI application code now ignores that variable in every environment:
- Uses only `CANONICAL_DATABASE_URL` for the application database in development and production.
- Ignores host-injected `DATABASE_URL` completely; it is not a fallback, alias, or secondary database target.
- Refuses application startup if the canonical URL is missing, is not PostgreSQL, or does not resolve to `SUPABASE_PROJECT_REF`.

Accepted Supabase URL forms supported by the resolver:
- Direct: host `db.lgrcqxsclmxgytifyrew.supabase.co`.
- Pooler: host ending in `.pooler.supabase.com` with database username `postgres.lgrcqxsclmxgytifyrew`.

## Local development and migration CLI

- Local development keeps the existing `DATABASE_URL` then `CANONICAL_DATABASE_URL` PostgreSQL selection behavior.
- `drizzle.config.ts` now prefers `CANONICAL_DATABASE_URL` when both are present.
- Application startup in every environment never auto-runs migrations or seeds.
- PGlite is restricted to explicit Vitest test mode; application servers have no embedded/local database fallback.
- The event bus uses the same canonical URL. `DATABASE_LISTEN_URL` is not supported. Apply reviewed migrations only through the approved migration workflow after schema-ledger reconciliation and backup/restore verification.

## Verification still required

This is a code-side guard. The actual Render environment has not yet been inspected, so do not assume the variables are configured. Verify the host and project reference from Render's environment UI without copying secrets into logs or chat. Confirm the runtime DB role and run critical journeys after the database migration gates are satisfied.
