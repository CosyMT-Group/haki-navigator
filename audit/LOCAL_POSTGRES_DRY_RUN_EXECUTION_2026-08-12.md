# Isolated Local PostgreSQL Rollback Dry-Run Execution

**Date:** 2026-08-12  
**Target:** Disposable local PostgreSQL 16 instance only  
**Production impact:** None. No Supabase connection, application schema, migration file, seed, or production configuration was changed.

## Isolation and pre-test state

PostgreSQL 16 and its client tools were installed in the sandbox after explicit approval. A dedicated local role and database were created solely for this run. Before execution, the database reported the following state:

| Check | Result |
|---|---:|
| Database | `haki_navigator_dry_run` |
| `public` tables | `0` |
| Non-system schemas | `1` |

## Exact prepared command

```bash
DRY_RUN_DATABASE_URL='<redacted local-only URL>' pnpm db:dry-run:local
```

## Complete execution output

```text
[WARN] The "pnpm" field in package.json is no longer read by pnpm. The following keys were ignored: "pnpm.patchedDependencies", "pnpm.overrides".
$ node scripts/dry-run-postgres-migrations.mjs
Dry-running 0000_last_clea.sql
Dry-running 0001_volume_i_human_intent_model.sql
Dry-running 0002_volume_i_user_archetypes.sql
Dry-running 0003_open_vance_astro.sql
[local-postgres-dry-run] relation "human_intent_mappings" already exists
[ELIFECYCLE] Command failed with exit code 1.
```

## Result and affected component

The rollback-only migration dry run **failed** in `0003_open_vance_astro.sql`. PostgreSQL reported that relation `human_intent_mappings` already existed after the earlier migration files had run inside the same transaction. This identifies a migration-sequence/idempotency conflict between the pre-`0003` schema state and `0003_open_vance_astro.sql`.

Per instruction, **no migration, schema, seed, or production configuration was changed** to address this failure.

## Rollback verification

The prepared script’s `finally` block issued `ROLLBACK`. Before disposal, the test database was rechecked:

| Check | Result |
|---|---:|
| Database | `haki_navigator_dry_run` |
| `public` tables | `0` |
| `public.human_intent_mappings` exists | `false` |
| Non-system schemas | `1` |

These results match the pre-test state, confirming that the failed run did not persist migration effects.

## Disposal outcome

The disposable database and role were removed successfully (`DROP ROLE` returned successfully after `dropdb`). The local PostgreSQL cluster was then stopped. A final server-side presence query was not possible because the verification command intentionally ran after the cluster had stopped; this did not affect the already completed rollback-state verification above.

## Next action

Treat `0003_open_vance_astro.sql` as a documented migration blocker. Resolve its duplicate `human_intent_mappings` definition only after locating and approving the intended historical migration contract; do not retry the full sequence against a production or canonical database until then.
