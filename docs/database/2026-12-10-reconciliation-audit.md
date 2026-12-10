# HAKI Navigator database reconciliation audit

**Audit date:** 2026-12-10  
**Status:** NOT READY FOR PRODUCTION / RENDER SIGN-OFF  
**Production database:** Supabase project `lgrcqxsclmxgytifyrew` (`haki-navigator-application`), PostgreSQL 17.6.1, region `eu-central-1`.

This is a read-only reconciliation record. It does not authorize replaying migrations, dropping objects, changing grants, or altering production data.

## Confirmed architecture

- One active Supabase PostgreSQL project is confirmed.
- The repository application database layer uses Node `pg` and Drizzle.
- The repository also contains PGlite as an embedded development/test fallback. The hardening changes in PR #6 disable this fallback in production; they are not merged to `main`.
- Render's deployed environment variables and actual runtime database role have not been inspected. Therefore the production application cannot yet be certified as connecting exclusively to this Supabase project.

## Schema inventory

Previous live inventory:
- 510 tables across 49 non-system schemas.
- 273 tables in `public`.
- 251 Drizzle `pgTable(...)` declarations in `drizzle/schema.ts`.
- Six Drizzle declarations have no matching live table in any schema:
  - `fee_synchronization_logs`
  - `notice_translations`
  - `report_snapshots`
  - `phase5_analytics_events`
  - `phase5_semantic_metrics`
  - `phase5_provenance_records`
- 28 live public tables are not declared in `drizzle/schema.ts`. This group includes extension/platform objects, test/scratch objects, staging tables, and a UOI/organization-intelligence table family. Each must be classified by ownership, migration provenance and code use before any schema change.
- `public.test_table` has no primary key. It is not to be dropped until code, data and migration provenance are checked.

These differences are drift indicators, not instructions to create or delete tables.

## Referential integrity and indexes

- 207 foreign-key constraints exist in `public`; all were validated.
- Five public foreign keys have no matching leading index:
  - `business_inquiries.respondedByUserId`
  - `handovers.acknowledgedByUserId`
  - `handovers.fromOrganizationId`
  - `handovers.fromResponseActionId`
  - `handovers.initiatedByUserId`
- This is the public-schema subset. Project-wide advisor findings include additional schemas and must be triaged separately.
- The presence of validated foreign keys does not prove every required business relationship is represented. Domain-by-domain checks are still required for organizations/CKM, CIPE, emergency response, notices, services and identity.

## Row-level security and privileges

- 272 public tables currently have RLS enabled; the remaining RLS-disabled public table is extension-managed `public.spatial_ref_sys`.
- There are currently zero RLS policies in the `public` schema. The application therefore cannot depend on direct PostgREST table access to public application tables.
- 219 public tables still have broad table privileges granted to both `anon` and `authenticated`. RLS currently denies row access in the absence of policies, but these grants are unnecessary exposure surface for a backend-only application and could become effective if policies are later added. Do not revoke them blindly until all direct Data API dependencies are confirmed absent.
- The 56 application-owned tables previously found with RLS disabled were secured by enabling RLS and revoking direct `anon`/`authenticated` table privileges. Existing rows, schema and `service_role` grants were preserved.
- The database inspection connection reports `current_user=postgres`, a role with `BYPASSRLS`. This is the inspection connection, not proof of the Render runtime role. Render's `DATABASE_URL` role must be verified separately.
- Supabase security checks currently flag extension-managed `public.spatial_ref_sys` as RLS-disabled and three PostGIS `SECURITY DEFINER` overloads as callable by `anon`/`authenticated`. These are extension-managed objects and should not be modified as application objects without a separate PostGIS-specific review.
- Advisor output also reports 46 functions with mutable search paths and 69 RLS policy init-plan performance warnings in non-public schemas. These need a separate reviewed remediation plan.

## Migration history: release blocker

- Repository migration directory contains 103 SQL files.
- `drizzle/migrations/meta/_journal.json` contains only 14 PostgreSQL journal entries.
- `drizzle/meta/_journal.json` is a separate legacy MySQL journal with five entries.
- Supabase's live migration history previously returned 95 rows, with repeated migration names.
- The repository's `server/db/autoMigrate.ts` is unsafe as a migration authority: it scans both `drizzle/migrations` and `drizzle`, applies raw SQL files in lexical order, attempts MySQL-to-PostgreSQL text conversion, splits statements on semicolons, and suppresses individual statement/file errors. It also contains hard-coded `CREATE TABLE IF NOT EXISTS` definitions and further `ADD COLUMN IF NOT EXISTS` repair lists.
- Do not run this migration runner against production. Do not replay all 103 files. Establish a single authoritative PostgreSQL migration history by reconciling file contents, journal entries, live applied versions and actual catalog state first.

## Backup and recovery

PITR retention, backup status and a tested restore drill have not been verified through the available project inspection. These must be confirmed in the Supabase dashboard/plan before any production schema migration.

## Required gates before Render

1. Inspect Render's actual environment configuration and prove the database host/project and runtime role. Never expose connection strings or passwords in logs or reports.
2. Classify all schema differences and map live objects to migrations and code references.
3. Reconcile migration history into one PostgreSQL-only, deterministic, checksummed migration workflow. Remove runtime schema mutation and swallowed migration errors.
4. Review the full RLS/grant model and all database views/functions exposed through PostgREST.
5. Validate domain relationship completeness and orphan/invariant checks, not only FK validation.
6. Add and verify only justified indexes after checking query workload and migration state.
7. Confirm PITR/backup retention and complete a restore rehearsal.
8. Run typecheck, build, unit/integration tests, and end-to-end critical journeys against a disposable Supabase branch or isolated test database.
9. Merge the security PR only after CI and critical journey tests pass. Do not deploy to Render before all gates pass.

## Existing code-hardening pull request

PR #6: https://github.com/CosyMT-Group/haki-navigator/pull/6

The PR is six commits ahead of `main` and remains open/unmerged. It hardens production database startup, blocks production auto-provisioning, validates session secrets and binds JWTs to the configured app ID. CI/build and end-to-end validation remain outstanding.
