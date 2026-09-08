# Option A: Server-Mediated Data API Containment and Migration-Governance Preparation Plan

**Plan date:** 2026-08-13  
**Approved scope:** Read-only containment and migration-governance preparation.  
**Implementation status:** **Not approved and not started.** No RLS policy, grant, role, function, view, migration, schema, database row, seed, application code, secret, runtime configuration, deployment configuration, or live Data API setting was changed.

## Decision summary

The recommended target is **Option A: server-mediated data access**. Browser requests continue through Manus OAuth and tRPC; trusted server code continues to access PostgreSQL; and the Supabase Data API is treated as an intentionally disabled or unexposed product surface after explicit consumer validation. Direct client table access is not part of the target architecture. A future public client API, if required, must be designed as a separate Option B dedicated-schema project and not re-open `public` tables. [1]

The refreshed managed baseline confirms that the critical condition is still live: the security advisor continues to flag externally facing `rls_disabled_in_public` errors, while the managed migration history includes duplicate-named entries with distinct versions and no `0003_open_vance_astro` entry. The read-only session could not retrieve the PostgREST schema settings directly—both queried settings were `NULL`—so a future containment change must validate the Dashboard-level Data API state and known consumers in a staging-equivalent environment before it affects live behavior. [2]

```mermaid
flowchart LR
  Browser[Browser] -->|Manus OAuth session| TRPC[tRPC procedures]
  TRPC -->|server authorization guards| AppServer[Trusted application server]
  AppServer -->|trusted PostgreSQL connection| DB[(Supabase PostgreSQL)]
  DataAPI[Supabase Data API] -. Option A: disable or unexpose after consumer validation .-> DB
  DB -. no direct anon/auth table or helper-RPC grants .-> DataAPI
```

## Current exposed objects and access paths

The security review identified 120 RLS-disabled application tables in a PostgREST-exposed schema, while a catalog-level count found 122 public tables without RLS/policy enforcement. The small difference includes extension/system-support objects and must be reconciled in a fresh pre-change manifest. The table classification is retained in `audit/RLS_REMEDIATION_PLANNING_NOTES_2026-08-13.md`; the security review also records broad table privileges for `anon` and `authenticated`, public execution on 1,078 functions, and 15 project-owned `SECURITY DEFINER` trigger helpers reachable through broad execution grants. [2]

| Access path | Current state | Target under Option A | Read-only evidence |
|---|---|---|---|
| Browser → tRPC | Browser tRPC client forwards session credentials; server guards distinguish public, authenticated, and administrator procedure access. | Retained as the only user-facing application-data path. | `client/src/main.tsx`, `server/_core/context.ts`, `server/_core/trpc.ts`. |
| Server → PostgreSQL | Server constructs a trusted pool from `DATABASE_URL` or `CANONICAL_DATABASE_URL`. | Retained, but separately validate role/owner behavior before any force-RLS decision. | `server/db.ts:27-55`. |
| Supabase Data API / PostgREST | Advisor reports public objects externally facing; aggregate recent logs include PostgREST activity. | Disable or remove exposure after consumer validation; no direct table contract. | Managed security advisor and aggregate log review. |
| Direct table grants | `anon` and `authenticated` have broad table grants. | No direct table grants for either role on internal/public operational tables. | Completed RLS security review. |
| Public RPC/function execution | Broad execution includes project `SECURITY DEFINER` trigger helpers. | No direct execution of internal helpers by `anon`, `authenticated`, or `PUBLIC`. | Completed RLS security review. |

## Approval-gated change-set manifest

The following manifest describes the only changes that a future implementation review may consider. It is not executable SQL and must not be treated as permission to alter any live object.

| Change-set ID | Proposed scope | Intended outcome | Required preconditions | Explicitly excluded from this preparation |
|---|---|---|---|---|
| `A0-CONSUMER-BASELINE` | Read-only logs, integration inventory, Dashboard API status, role/grant snapshot. | Identify every PostgREST, GraphQL, RPC, Realtime, Storage, mobile, cron, and external consumer before containment. | Named technical owner and defined observation window. | Any API toggle, secret/key rotation, or consumer migration. |
| `A1-DATA-API-CONTAINMENT` | Dashboard-level Data API disablement or equivalent removal of exposed schemas, first in a staging-equivalent environment. | Remove direct REST/GraphQL/RPC table access from the product surface while retaining trusted server access. | `A0` confirms no unhandled consumer; explicit implementation approval; outage and re-enable plan. | Live containment toggle during this phase. |
| `A2-PUBLIC-GRANT-HARDENING` | The full 120/122 public-object manifest, sequences, and default privileges. | Revoke broad `anon`/`authenticated` DML/table and unneeded sequence access; make future exposure opt-in. | Authoritative managed migration path, object owner map, and staging catalog tests. | Blanket grants to `service_role`; user-facing direct API grants. |
| `A3-RLS-DEFENSE-IN-DEPTH` | Classified internal tables in approved, testable batches. | Enable RLS on all exposed/public tables as defense in depth and confirm no permissive policy is added by default. | Trusted server continuity test; owner/`BYPASSRLS` behavior test; per-table classification. | Blind `FORCE ROW LEVEL SECURITY` on server-owned tables. |
| `A4-FUNCTION-RPC-HARDENING` | The 15 project-owned `SECURITY DEFINER` helpers, 25 mutable-search-path warnings, and all exposed helper ACLs. | Restrict helper execution to trigger/owner paths; pin search paths; keep only explicitly designed public RPCs, if any. | Trigger-dependency inventory, object-owner review, test write flows. | Removal/movement of an extension function without platform review. |
| `A5-DEFAULT-PRIVILEGE-GOVERNANCE` | Default ACLs for object-creating roles and publication checks. | Stop new tables, sequences, and functions becoming direct API surfaces by default. | Verify platform/extension requirements and migration tool ownership. | Changing managed platform defaults without scope review. |
| `A6-ASSURANCE-AND-MONITORING` | Catalog assertions, security-advisor gates, logs, and application regression tests. | Make access-control drift detectable in CI and after deployment. | An approved test environment and observability owner. | Silent automated production rollout. |

## Role and object-control contract

| Principal | Target permissions under Option A | RLS relationship | Verification requirement |
|---|---|---|---|
| `anon` | No internal-table, sequence, or helper-RPC privileges. | RLS is a defense-in-depth barrier if exposure is accidentally restored; it is not the sole control. | Direct REST, GraphQL, and RPC denial in staging. |
| `authenticated` | Same deny-by-default baseline as `anon`; it does not map automatically to a Manus application user. | Do not add ownership policies based on `auth.uid()` without a separately approved identity bridge. | Authenticated direct API denial and server tRPC continuity tests. |
| `service_role` | Server-only and never shipped to the client. | Bypasses RLS; requires separate credential/operational review. | Build/environment scan and server integration tests. |
| `postgres` / trusted server owner | Retain only the minimum trusted operational access needed by the server and migration runner. | Verify owner bypass and the implications of any future `FORCE ROW LEVEL SECURITY`. | Staging connection/transaction tests. |
| `PUBLIC` | No direct execute privilege on internal helper functions. | RLS does not control function execution. | Function ACL catalog test and direct RPC denial. |

## Migration-governance preparation

The Option A hardening implementation must not use, alter, or re-run `0003_open_vance_astro.sql`. That generated duplicate is absent from managed history and remains incompatible with the authoritative Volume I migration contract. The managed history itself has duplicate names with distinct versions, so an RLS change must not be smuggled into legacy files or a regenerated journal. [3]

| Governance rule | Required future implementation behavior |
|---|---|
| Source of truth | Use a newly approved, uniquely named, forward-only managed migration after the authoritative migration process is selected. |
| Ordering | Apply containment validation before grant/RLS changes; apply default privileges and function hardening only after object/trigger ownership checks. |
| Scope separation | Keep Data API configuration, database migration, runtime initialization, and any client/API contract change as independently reviewable work items. |
| Change records | Capture before/after policy, grant, default-ACL, function-ACL, owner, and advisor exports for each object group. |
| Forbidden shortcut | Do not mark historical migrations as applied, change migration-history rows, add `IF NOT EXISTS` to the duplicate baseline, or hide differences through manual database edits. |

## Dependency order and deployment sequence

| Gate | Activity | Entry criteria | Exit criteria | Live behavior change? |
|---|---|---|---|---|
| 0 | Refresh read-only baseline. | Separate implementation review begins. | Signed table/function/grant/advisor manifest; named consumer inventory. | No. |
| 1 | Validate Data API consumers in staging-equivalent environment. | Known Data API configuration and representative flows. | Browser, tRPC, direct server, Storage, Realtime, jobs, and external integration impact assessed. | No production change. |
| 2 | Approve implementation package. | Gates 0–1 complete; migration authority named; rollback manifest prepared. | Explicit approval to make controlled configuration/database changes. | No until approval. |
| 3 | Pilot Data API containment in staging-equivalent environment. | Approved containment mechanism and re-enable test. | No unexpected tRPC/server/storage/realtime consumer failure; direct API behavior matches expected containment. | Staging only. |
| 4 | Prepare and test a class-bounded forward-only database migration. | Object group selected; function/trigger/owner review complete. | Grants, RLS, default ACLs, function ACLs, and server operations meet the validation matrix. | Staging only. |
| 5 | Production containment and hardening by approved group. | Change window, monitoring owner, rollback decision, and fresh checkpoint. | Security advisor improvement, planned denial signals, and application continuity. | Yes—separate approval required. |
| 6 | Post-change observation and next group decision. | Defined observation window. | No unexpected access failures or privilege drift. | No additional change. |

## Validation and monitoring matrix

| Control area | Staging validation | Production acceptance signal | Rollback trigger |
|---|---|---|---|
| Data API containment | Verify direct REST, GraphQL, and RPC protected-object calls fail as designed; verify trusted server calls continue. | No unexpected consumer errors; expected direct denial rate. | Confirmed business-critical external consumer outage. |
| Grants and defaults | Query grants, default ACLs, sequence rights, and public function execution for every approved object. | No unclassified `anon`/`authenticated` DML or internal-helper execute grants. | Any required trusted server operation loses access. |
| RLS | Verify enabled state, absence of unintended permissive policies, and table owner behavior. | Advisor RLS-disabled findings decrease for the approved group. | Legitimate server transaction failure attributable to RLS. |
| Functions and triggers | Execute representative writes that fire each hardened trigger; confirm direct RPC is denied. | No trigger error spike; no broad helper-RPC execution. | Trigger-side-effect or audit failure. |
| Application boundary | Run existing authorization tests plus public/user/admin representative tRPC flows. | No unexpected `UNAUTHORIZED`, `FORBIDDEN`, 5xx, or database errors. | Material failure in a critical civic journey or admin operation. |
| Drift detection | Re-run advisor and catalog manifest checks after migration/deployment. | No new unclassified public object. | Any change outside approved manifest. |

Operational monitoring must include advisor outputs, PostgREST request/error summaries, unexpected RPC names, grant/default-ACL drift, RLS policy coverage, server database error rates, and tRPC authorization outcomes. The project must not rely on a successful deployment alone as proof of access-control correctness.

## Rollback procedure

Rollback is deliberately **per object group**, never a return to the historic blanket-grant state. Before any future implementation, retain a machine-readable pre-change manifest of RLS flags, policies, table/sequence/function grants, default ACLs, function configurations, views, owners, and the relevant Data API setting. If an outage occurs, first determine whether trusted tRPC/server access can continue while the exposed Data API remains disabled. If containment itself breaks a confirmed essential external consumer, only the approved staging-tested configuration rollback may be used; it must be logged and immediately followed by a new scope decision. Database rollback migrations must be separately reviewed, tested, and limited to the deployed object group.

## Explicit non-actions and next approval

This plan does not enable RLS, issue or revoke any privilege, disable the Data API, change a live schema exposure setting, run a migration, modify application initialization, remediate the migration journal, or alter any secret or runtime/deployment configuration. Option B, further consumer analysis, and the four older unchecked tracker items remain unapproved and untouched.

The next step requires a new explicit approval for a staged Option A implementation package. That approval should identify the first object group, the staging-equivalent environment, the containment mechanism, the migration governance authority, the expected consumer-impact window, and the rollback authority.

## References

[1]: [Supabase — Securing your API](https://supabase.com/docs/guides/api/securing-your-api)

[2]: `audit/OPTION_A_CONTAINMENT_PREPARATION_NOTES_2026-08-13.md` — refreshed read-only advisor, PostgREST-setting, and migration-history baseline.

[3]: `audit/HUMAN_INTENT_MIGRATION_HISTORY_TRACE_2026-08-12.md` — authoritative duplicate-migration trace and preservation constraints.

[4]: `audit/SUPABASE_RLS_REMEDIATION_EXPOSURE_MODEL_PLAN_2026-08-13.md` — completed RLS exposure-model recommendation and affected-table classification.
