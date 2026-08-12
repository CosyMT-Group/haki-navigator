# Runtime Configuration, UI Routing, and Local Migration Dry Run

**Audit date:** 2026-08-12  
**Scope:** Repository configuration and source-code inventory only. No secret values, managed environment values, or production database records were read or changed.

## Environment-variable references

The repository references the following variable names. This is a **name-only** inventory; it intentionally excludes all values.

| Variable | Observed purpose | Source evidence |
|---|---|---|
| `DATABASE_URL` | Primary PostgreSQL runtime connection and Drizzle CLI connection. | `server/db.ts`, `server/_core/env.ts`, `drizzle.config.ts` |
| `CANONICAL_DATABASE_URL` | Explicit, securely gated canonical-database integration-test connection. | `server/db.ts`, `server/userArchetypes.db.integration.ts` |
| `DRY_RUN_DATABASE_URL` | Local-only PostgreSQL transaction dry-run target. | `scripts/dry-run-postgres-migrations.mjs` |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL` | Legacy or alternate connection configuration references. | Repository environment reference scan |
| `VITE_APP_ID`, `OAUTH_SERVER_URL`, `VITE_OAUTH_PORTAL_URL`, `JWT_SECRET`, `SESSION_SECRET`, `OWNER_OPEN_ID` | Manus OAuth and session configuration. | `server/_core/env.ts` and OAuth/session modules |
| `BUILT_IN_FORGE_API_URL`, `BUILT_IN_FORGE_API_KEY` | Platform-provided server integration credentials. | `server/_core/env.ts` |
| `NODE_ENV` | Runtime mode. | Server and package scripts |

> The managed `DATABASE_URL` is not stored in a repository `.env` file and must not be committed. The current application connector reads it at runtime and treats Supabase/pooler URLs as cloud PostgreSQL connections with certificate verification disabled for the client transport. [1]

## Database configuration inventory

| File | Role | Current contract |
|---|---|---|
| `drizzle.config.ts` | Drizzle CLI configuration | PostgreSQL dialect; requires `DATABASE_URL`; migrations output to `drizzle/migrations`. [2] |
| `server/_core/env.ts` | Server environment boundary | Exposes `databaseUrl` from `DATABASE_URL`, without embedding a value. [3] |
| `server/db.ts` | Runtime database connector | Connects through `pg`, detects Supabase/pooler URLs, tests the connection, then uses PGlite only as a fallback. [1] |
| `server/db/autoMigrate.ts` | Runtime migration coordinator | Invoked after a successful PostgreSQL connection. |
| `drizzle/schema.ts` | Canonical Drizzle schema | PostgreSQL schema including the user-archetype register. |
| `drizzle/migrations/*.sql` | Migration set | Five current SQL migration files, including `0002_volume_i_user_archetypes.sql`. |

## Schema-driven UI and routing verification

`client/src/App.tsx` registers **80 explicit application routes**, including the taxonomy/journey surfaces, civic participation, notices, business directory, accessibility hub, pulse inbox, offline packs, and the public archetype directory. The restoration audit’s known intentional redirects and blocked targets remain documented separately in `FUNCTIONAL_RESTORATION_INVENTORY_2026-08-12.md`.

| UI surface | Schema or router contract consumed | Current verification |
|---|---|---|
| `TaxonomyNav` | Taxonomy list/search, pin, recent, and access-record procedures. | Direct tRPC caller verified in source. |
| `Home` | Taxonomy, journey templates, active journeys, and founder summary. | Direct tRPC caller verified in source. |
| `JourneyTemplatePreview`, `JourneyView`, `MyJourneys`, `ResumeJourney` | Journey template, start, active journey, action completion, archive, and resume procedures. | Direct tRPC callers verified in source. |
| `Navigate` | Human intent catalog, taxonomy list, situation matching, and journey start procedures. | Direct tRPC callers verified in source. |
| `UserArchetypeDirectory` | Public archetype list, detail, and group procedures. | Direct tRPC callers verified in source; the route is available from the accessibility hub. |

Representative preview checks for `/navigate`, `/accessibility`, `/archetypes`, and `/directory` rendered successfully at desktop width. The observed screens preserved their expected navigation chrome and exposed their intended schema-driven or directory content; no new routing errors were observed during this pass.

## Guarded local PostgreSQL migration dry run

The repository now includes `scripts/dry-run-postgres-migrations.mjs` and the package command below:

```bash
pnpm db:dry-run:local
```

The utility refuses remote hosts and requires the dedicated local database name `haki_navigator_dry_run`. When a valid `DRY_RUN_DATABASE_URL` is supplied, it opens a transaction, applies every `drizzle/migrations/*.sql` file in deterministic filename order, and **always rolls back**. It rejects `CREATE INDEX CONCURRENTLY` before connecting because that PostgreSQL operation cannot be verified within a rollback transaction.

```bash
createdb haki_navigator_dry_run
DRY_RUN_DATABASE_URL='postgresql://postgres:postgres@127.0.0.1:5432/haki_navigator_dry_run' \
  pnpm db:dry-run:local
```

The safety path was verified with no URL set: it contacted no database and printed the required local configuration. The accompanying `server/dryRunPostgresMigrations.test.ts` suite passed two tests covering local-host enforcement and deterministic discovery of the canonical archetype migration. A subsequently approved disposable PostgreSQL 16 execution reached `0003_open_vance_astro.sql` and failed because `human_intent_mappings` already existed. The script rolled back successfully; the database returned to zero public tables and no `human_intent_mappings` relation. The full execution and rollback record is in `LOCAL_POSTGRES_DRY_RUN_EXECUTION_2026-08-12.md`.

## Current constraints

The managed runtime `DATABASE_URL` remains platform-controlled. The project-wide TypeScript check also continues to report the pre-existing `civicPolls`, `civicPollResponses`, and `civicPollReceipts` schema-export mismatch in `server/seeds/polls.ts`. These conditions were observed but not changed in this configuration audit.

## References

[1]: ../server/db.ts "Runtime PostgreSQL connector"
[2]: ../drizzle.config.ts "Drizzle configuration"
[3]: ../server/_core/env.ts "Server environment boundary"
