# HAKI Navigator Deep Core Platform Audit Ledger

**Audit date:** 2026-08-12  
**Repository:** `/home/ubuntu/haki-navigator`  
**Mode:** Documentation and investigation only

## Preservation controls

This audit does not modify application source, tests, migrations, seeds, schema, database state, Supabase migration history, runtime configuration, environment files, credentials, deployment configuration, lockfiles, package manifests, or generated production artifacts. Migration files `0001_volume_i_human_intent_model.sql`, `0002_volume_i_user_archetypes.sql`, and `0003_open_vance_astro.sql` are evidence-only inputs and remain untouched.

Potentially mutating commands, stateful browser actions, database writes, seed execution, migration execution, and configuration changes are excluded. Any validation that would require one of these actions will be recorded as blocked rather than run.

## Phase ledger

| Phase | Scope | Status | Evidence location |
|---|---|---|---|
| 1 | Establish platform boundary, preservation controls, and audit ledger. | **Complete** | This file; `todo.md`. |
| 2 | Repository structure, file, configuration, and dependency inventory. | **Complete** | File-and-symbol ledger. |
| 3 | Frontend, backend, schema, integration, and symbol tracing. | **Complete** | File-and-symbol ledger; dead/stale register. |
| 4 | Page, route, navigation, visual, and runtime reachability investigation. | **Complete** | Page-route inventory; navigation conflict register. |
| 5 | Stale/dead/unfinished, performance/reliability, and product-gap analysis. | **Complete** | Dedicated registers. |
| 6 | Safe validation log and cross-audit synthesis. | **Complete** | Validation log; executive report. |

## Interim evidence log

| Method | Result | Classification | Limitations |
|---|---|---|---|
| Read-only repository inventory | The repository contains 68 page modules, 65 platform-specific components, 53 generated UI primitives, 44 registered feature routers, 102 `pgTable` declarations, and five top-level SQL migration files. | Fact | Counts are static source inventory, not live feature certification. |
| Route registry review | `client/src/App.tsx` imports all 68 page modules and registers 80 explicit route declarations, including redirects for legacy `/journeys` and `/participation` paths. | Fact | Dynamic/modal/tab routes require separate trace. |
| Static navigation target comparison | `/pulse/create` and `/workspace` occur as literal client targets but have no matching registered path. Prior evidence also records stale `/ask-haki`, `/news`, `/saved`, `/dashboard`, and `/business-directory` targets. | High-confidence finding | Dynamic route construction and role-gated destinations require separate review. |
| Read-only visual inspection | `/`, `/navigate`, `/knowledge`, `/notices`, `/cipe`, `/directory`, `/accessibility`, and `/archetypes` rendered in the development preview at desktop width. | Fact | No state-changing interactions, authentication transitions, submissions, or mutations were executed. |
| TypeScript check | `pnpm check` fails with three missing `civicPoll*` schema exports imported by `server/seeds/polls.ts`. | High-confidence build blocker | The command did not repair or execute seed data. |
| Procedure guard review | `server/_core/trpc.ts` supplies `MOCK_ADMIN_USER` through `bypassAuth` to both protected and administrator procedures. | High-confidence access-control risk | Runtime authorization behavior requires separately approved authenticated verification. |
| Runtime connector review | `server/db.ts` attempts PostgreSQL connection, invokes auto-migration and master seeding after connection, and otherwise initializes a PGlite fallback that suppresses individual migration errors. | High-confidence reliability/configuration risk | No connection, migration, seed, or fallback initialization was executed during this audit. |

## Classification keys

| Dimension | Values |
|---|---|
| Reachability | Active and reachable; active but weakly exposed; conditionally reachable; partially implemented; stale or superseded; dead or orphaned; blocked to verify. |
| Severity | Critical; High; Medium; Low; Informational. |
| Confidence | High; Medium; Low. |
| Evidence | Explicit file path and line range, route, symbol, safe command result, or reproducible read-only observation. |

## Existing evidence retained

The deep audit preserves, and will reference rather than duplicate, the current migration-history trace, functional restoration inventory, runtime configuration review, disposable migration dry-run record, and handover. The final package will link to these records while maintaining a separate repository-wide evidence trail.
