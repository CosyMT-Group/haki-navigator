# HAKI Navigator — single canonical database and migration status

**Date:** 2026-12-10  
**Branch:** `security/phase-1-hardening-2026-12-10`  
**Canonical production project:** Supabase PostgreSQL `haki-navigator-application`  
**Project ref:** `lgrcqxsclmxgytifyrew`

## Canonical database decision

HAKI Navigator has one authoritative application database: the Supabase PostgreSQL project above. Every running application process, including development and production, must use `CANONICAL_DATABASE_URL` and must refuse to start if that connection is unavailable or invalid.

The application must not use:
- Host-injected `DATABASE_URL` as a fallback or alternate target.
- `DATABASE_LISTEN_URL` as a separately configurable event-bus target.
- An embedded/local database as an application runtime fallback.
- Automatic schema migration or seeding during application startup.

The event bus uses the same canonical connection string. If that URL is a Supabase transaction-pooler endpoint on port 6543, the event bus derives the session-mode endpoint on port 5432 using the same host and credentials for LISTEN. This changes connection mode, not the target Supabase project/database.

PGlite remains an isolated Vitest fixture only. It is not a supported application runtime or data store. The Drizzle CLI requires `DRIZZLE_DATABASE_URL` and restricts it to localhost for isolated migration generation/testing; it cannot inherit application database variables or target remote production.

## Migration reconciliation — not yet certified

Read-only comparison against the live `supabase_migrations.schema_migrations` ledger:

| Measure | Result |
|---|---:|
| SQL files in `drizzle/migrations/` | 103 |
| Live migration-history rows | 95 |
| Distinct live history names | 92 |
| Exact filename-to-history-name matches | 34 |
| Repository filenames without an exact live history name | 69 |
| Live history names without an exact repository filename | 58 |
| Live history names recorded more than once | 3 |

The PostgreSQL Drizzle journal contains 14 entries, with indices 0–3 and 20–29. The separate `drizzle/meta/_journal.json` declares a MySQL dialect and contains five entries. The repository also contains historical SQL files directly under `drizzle/`, outside the canonical `drizzle/migrations/` directory.

Exact filename/history mismatches do not prove that a migration was not applied: some live changes may have been recorded under different names, applied manually, or represented by a separate data-population script. Conversely, a history row does not prove that every intended schema effect exists.

**Conclusion:** it is not currently possible to certify that all repository migrations have been applied correctly. Do not replay, delete, reorder, mark, or bulk-apply migrations to force the ledgers to match.

## Confirmed live schema gaps

Earlier read-only reconciliation found four missing tables used by active application routes:
- `report_snapshots`
- `phase5_analytics_events`
- `phase5_semantic_metrics`
- `phase5_provenance_records`

It also found that `taxonomy_user_pins.createdAt` is declared in Drizzle but absent from the live table, while a route selects all columns.

A proposed SQL file exists at `docs/database/proposed/0104_runtime_intelligence_tables.sql`. It is documentation/proposal only and has **not** been applied to Supabase.

## Runtime code changes on this branch

- Application DB resolution now uses only `CANONICAL_DATABASE_URL`.
- Production project-ref validation remains tied to `SUPABASE_PROJECT_REF=lgrcqxsclmxgytifyrew`.
- `DATABASE_URL` is no longer used as a runtime fallback or cross-target.
- The event bus uses the same canonical URL and no longer accepts `DATABASE_LISTEN_URL`.
- PGlite fallback is disabled for all running app processes and remains test-only.
- Runtime startup no longer invokes automatic migration or seeding.
- Drizzle CLI accepts only `DRIZZLE_DATABASE_URL` and only local PostgreSQL hosts.

## Release gates

1. Verify Render has the correct `CANONICAL_DATABASE_URL` and `SUPABASE_PROJECT_REF`; do not disclose secrets in logs or chat.
2. Verify the live application connects to the expected project and runtime role.
3. Create an encrypted off-site PostgreSQL backup and separately protect object storage.
4. Restore the backup into an isolated environment and verify critical HAKI journeys.
5. Map all 103 SQL files and all 95 live ledger rows to actual schema effects using a restored copy.
6. Build one authoritative PostgreSQL migration history and a reviewed forward-only migration plan.
7. Test the proposed missing-table/column repair on the restored copy before applying it to production.
8. Re-run typecheck, production build, focused database tests and the full test suite.

No production schema/data migration was executed as part of this work.
