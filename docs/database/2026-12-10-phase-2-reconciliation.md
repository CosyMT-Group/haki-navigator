# HAKI Navigator — Phase 2 schema and runtime dependency reconciliation

**Date:** 2026-12-10  
**Branch:** `security/phase-1-hardening-2026-12-10`  
**Production database:** Supabase `lgrcqxsclmxgytifyrew`  
**Scope:** Read-only production catalog and data inspection, plus a branch-only application error-handling fix. No production schema or data was changed.

## 1. Corrected migration inventory

The repository contains **103 SQL files** under `drizzle/migrations/` (not 104).

The three independent migration records are materially inconsistent:

| Source | Observed |
|---|---:|
| SQL files in `drizzle/migrations/` | 103 |
| PostgreSQL Drizzle journal entries | 14 |
| Legacy MySQL Drizzle journal entries | 5 |
| Supabase live migration-history rows | 95 |
| Distinct names in Supabase live history | 92 |
| Repeated names in live history | 3 names, each twice |

The PostgreSQL journal has entries at indices 0–3 and 20–29, but does not describe the 103-file migration directory. The second journal explicitly declares the `mysql` dialect. Supabase live history contains custom names and timestamps that do not map one-to-one to the current SQL filenames or the PostgreSQL journal. Examples include `0000_extensions`, `0000a_all_schemas`, `part_c_source_evidence_governance`, `organization_population_batch1_nse`, and `stage3_phase9_enable_rls_deny_by_default`.

**Conclusion:** There is no single trustworthy migration ledger that can safely be replayed as-is. The old runtime runner is not an acceptable migration authority. It scans both `drizzle/migrations` and the parent `drizzle` directory, attempts MySQL-to-PostgreSQL rewriting, splits SQL on semicolons, and suppresses per-statement errors. Do not run it against production.

## 2. Six Drizzle-declared tables absent from live Supabase

The six table declarations are present in `drizzle/schema.ts`, but no table with those names exists in any inspected live schema:

| Table | Runtime use found in inspected source | Assessment |
|---|---|---|
| `fee_synchronization_logs` | No active reference found in the inspected server modules | Declared but not proven to be a live requirement |
| `notice_translations` | No active reference found in `server/routers/notices.ts` | Migration file `0014_notice_translations.sql` exists, but table is absent; do not assume applied |
| `report_snapshots` | Used by `server/routers/analytics.ts` for list and create snapshot procedures | **Confirmed runtime schema gap** |
| `phase5_analytics_events` | Used by `server/routers/phase5Intelligence.ts` for event writes | **Confirmed runtime schema gap** |
| `phase5_semantic_metrics` | Used by `server/routers/phase5Intelligence.ts` for metric reads | **Confirmed runtime schema gap** |
| `phase5_provenance_records` | Used by `server/routers/phase5Intelligence.ts` for provenance reads | **Confirmed runtime schema gap** |

The Phase 5 router previously caught every event-write error and returned `success: true`, including missing-table, permission and connection errors. It also returned success when no database handle existed. That behavior concealed data loss.

A branch-only code fix has now been committed to PR #6:
- Return a persisted event ID using PostgreSQL `RETURNING`.
- Treat only SQLSTATE `23505` with a supplied idempotency key as an idempotent duplicate.
- Re-throw all other persistence errors.
- Return a service-unavailable error if the database handle is absent for event writes, metric reads or provenance reads.

This intentionally makes the underlying schema gap visible rather than pretending the operation succeeded. Build/test validation is still outstanding.

## 3. Extra public tables not represented in Drizzle

The 28-table difference is not one homogeneous group. The following classifications are supported by live catalog inspection:

### Platform / extension object
- `spatial_ref_sys`: PostGIS-owned by `supabase_admin`; do not alter as an application table.

### Scratch / placeholder objects
- `search_schema`: 0 rows.
- `security_architecture`: 0 rows.
- `dummy_invariant_constraints`: 0 rows.
- `test_table`: 0 rows and no primary key.

These names and shapes look like scratch/placeholder artifacts, but ownership and creation provenance have not been established. Do not drop them until a migration/dependency audit proves they are disposable.

### Business-profile staging and saves
- `business_profile_staging_batches`: 1 row.
- `business_profile_staging_records`: 9 rows.
- The one batch is `haki-wave1-2026-08-07`, status `applied`.
- All nine staging records have status `inserted`; all nine referenced `business_profiles.id` values exist.
- The batch-to-record relationship is intact. The staging records contain provenance and source-confidence metadata. Preserve this staging history.
- `business_profile_saves`: 0 rows. It has a uniqueness constraint but is absent from Drizzle declarations. Its runtime use still needs a code-reference check.

### Universal Organization Intelligence (UOI) table family
There are 20 public tables prefixed `uoi_`. None is declared in `drizzle/schema.ts`. They have RLS enabled but **zero foreign-key constraints** in the family.

They are not empty:
- `uoi_organization_subjects`: 2 rows.
- `uoi_evidence_items`: 4 rows.
- `uoi_source_authorities`: 4 rows.
- `uoi_source_authority_events`: 4 rows.
- `uoi_governance_events`: 6 rows.
- The other inspected UOI tables currently contain 0 rows.

The two subjects are draft organization records for Co-operative Bank of Kenya and LifeFirst Concepts & Technologies Pvt. Ltd. Their evidence is still marked pending review; the LifeFirst evidence includes a conflicting source item. Both records have no canonical `organizationId` mapping. The inspected logical links have no current orphan rows, but PostgreSQL does not enforce those links because the family has no FKs.

**Conclusion:** UOI is a live, partially populated organization-evidence model, not disposable test data. It must be formally reconciled with HAKI's canonical organization model and trust/evidence architecture before it is adopted, migrated or retired. Preserve the records and source evidence.

## 4. Public API grants and RLS

Current public-schema counts:
- 273 public tables.
- 272 have RLS enabled.
- 0 policies exist in `public`.
- 219 tables still have table privileges granted to both `anon` and `authenticated`.
- The remaining RLS-disabled table is extension-managed `public.spatial_ref_sys`.

RLS with no policies denies direct PostgREST row access, but the broad table grants remain unnecessary exposure surface for a backend-only application. Do not revoke them until all browser/PostgREST usage is inventoried. The inspection connection is `postgres` and bypasses RLS; it is not proof of the Render runtime role.

## 5. Immediate runtime and release implications

1. Analytics snapshot procedures depend on `public.report_snapshots`, which is absent.
2. Phase 5 event, metric and provenance procedures depend on three absent tables. The prior event write path masked all failures as success; PR #6 now surfaces them.
3. Notice translations and fee synchronization are not confirmed active dependencies; do not create those tables merely because they appear in the Drizzle schema.
4. UOI contains real draft/evidence records and has no Drizzle representation or enforced relational links. Do not drop or merge it without a deliberate canonical-organization reconciliation.
5. The staging batch contains nine successfully inserted organization profile records and must be preserved.
6. No production DDL has been executed as part of this phase.

## 6. Safe next migration work

A proposed DDL file is stored separately under `docs/database/proposed/`. It is documentation only, deliberately outside the migration runner's scanned directories. It defines the four confirmed active runtime dependencies: `report_snapshots` and the three Phase 5 tables.

It must not be applied until:
- the current production catalog is snapshotted and recoverability/PITR verified;
- the migration history is reconciled against every live object and applied migration;
- a single PostgreSQL migration authority is established;
- the proposed DDL is reviewed and tested against an isolated copy of the live schema;
- the release plan includes a rollback/forward-repair procedure.

## 7. Current release decision

**Do not deploy to Render yet.** The live database is a single Supabase PostgreSQL project, but application-schema completeness, migration authority, Render credentials/role, backup/restore readiness, and end-to-end critical journeys remain unverified.
