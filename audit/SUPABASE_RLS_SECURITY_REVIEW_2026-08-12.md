# Supabase Row Level Security Security Review and Remediation Plan

**Review date:** 2026-08-12  
**Scope:** Read-only review of managed Supabase tables, RLS state, policies, roles, grants, views, functions/RPCs, default privileges, security-advisor findings, and application runtime data paths.  
**Protected-state statement:** No policy, grant, function, view, schema, migration, database row, seed, secret, runtime configuration, deployment configuration, or application code was modified.

## Executive assessment

The managed project has a **critical database authorization-control failure**. Supabase’s security advisor reports 120 `rls_disabled_in_public` errors for tables in a schema exposed to PostgREST. Catalog evidence shows 122 ordinary or partitioned `public` tables with RLS disabled and no enforcement flag, while `pg_policies` returns zero `public` policies. The roles `anon` and `authenticated` each hold every major table privilege—`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `REFERENCES`, `TRIGGER`, and `TRUNCATE`—across all 122 tables. [1] [2] [3]

This is not merely an advisory hygiene issue. The same default-privilege configuration continues to grant full table access and function execution to those roles for future `public` objects. The result is a persistent regression channel: a newly created table or function can become reachable before its intended access rules exist. [3] [4]

> **Severity: Critical.** The managed advisor identifies these as externally facing RLS-disabled objects in a PostgREST-exposed schema. The scope did not include active endpoint exploitation, and no customer data was queried; however, an actor able to use the project’s standard Data API with an `anon` or authenticated credential has an authorization path consistent with unrestricted table grants and no row filter. [1] [2]

The application’s browser currently uses only the server’s tRPC endpoint rather than a direct Supabase client. Server-side tRPC guards now distinguish public, authenticated, and administrator calls. That is an important application-layer control, but it does not revoke the separate Data API grants or establish RLS as a defense-in-depth boundary. [5] [6] [7]

## Verified access matrix

| Surface | `anon` | `authenticated` | `service_role` / server owner | RLS or policy control | Review conclusion |
|---|---|---|---|---|---|
| 122 `public` tables | Full table grants, including read and write privileges. | Full table grants, including read and write privileges. | Full table grants; `service_role` has `BYPASSRLS`. | RLS disabled and force-RLS disabled on all 122; zero `public` policies. | **Critical exposure condition.** |
| Sensitive citizen and user data | Direct-table grant condition applies to `users`, journeys, messages, household, feedback, case/complaint, ticket, profile, receipt, and operational tables. | Same. | Same. | None at database row level. | **Critical confidentiality and integrity risk.** |
| Platform-control and audit data | Direct-table grant condition applies to feature flags, experiments, announcements, config/history, verification, audit, and governance tables. | Same. | Same. | None at database row level. | **Critical control-plane integrity risk.** |
| `public` functions/RPCs | `EXECUTE` on all 1,078 inventoried functions. | `EXECUTE` on all 1,078 inventoried functions. | Executable and bypass-capable. | Function access is governed by grants, not RLS. | **High-risk broad execution surface.** |
| `SECURITY DEFINER` functions | All 18 are executable. Fifteen project functions run as `postgres`; each is trigger-bound but directly executable. | Same. | Owner execution context bypasses RLS. | No fixed function-level `search_path` on the 15 project functions. | **High-risk privilege-boundary weakness.** |
| Public views | Only `geography_columns` and `geometry_columns` were present; both are metadata views and are selectable by `anon` and `authenticated`. | Same. | Same. | No application-data public view was returned. | **Low direct data risk from current views; retain review gate.** |
| Browser runtime | No direct Supabase client found; browser calls `/api/trpc` with OAuth cookie/Bearer context. | Same route with identity context. | Not applicable. | Server tRPC procedure guards. | **Server mediation helps but does not remediate Data API exposure.** |
| Server runtime | Not applicable. | tRPC guards reject absent users and non-admins in the relevant guards. | Direct PostgreSQL pool from managed connection string. | Database connector is not request-scoped to Supabase `anon`/`authenticated`. | **RLS design must preserve server operations while isolating direct API roles.** |

## Inventory evidence

### Tables, policies, roles, and grants

The `pg_class` inventory returned 122 ordinary/partitioned tables in `public`; every row reported `rls_enabled = false` and `force_rls = false`. The independent Supabase security advisor reports 120 external `rls_disabled_in_public` errors. The two-count difference is not a contradiction: the catalog inventory includes spatial/system-support tables, while the advisor classifies exposed application objects. No `public` policy was returned by `pg_policies`. [1] [2]

The roles `anon` and `authenticated` do not possess PostgreSQL’s `BYPASSRLS` attribute. This does not protect the project because the tables have RLS disabled and their grants permit all material operations. `service_role`, `postgres`, and `supabase_admin` do possess `BYPASSRLS`, which is expected for administrative/server use but requires strict credential isolation. [2] [3]

| Role | `BYPASSRLS` | Login | Effective reviewed reach | Required design treatment |
|---|---:|---:|---|---|
| `anon` | No | No | Full grants across all 122 public tables and all public functions. | Deny by default; grant only intentionally public, read-only capabilities after policy review. |
| `authenticated` | No | No | Same full table and function grant set. | Require a verified identity bridge and ownership/role policy before granting row access. |
| `service_role` | Yes | No | Full server-side/API administrative reach. | Keep out of the browser; scope and rotate separately; use only server-side. |
| `postgres` | Yes | Yes | Owns project helper functions and direct database connection path. | Preserve operational access but restrict direct Data API grants and define change controls. |
| `supabase_admin` | Yes | Yes | Platform administration and extension ownership. | Platform-managed; do not use as an application credential. |

### Sensitive and control-plane surfaces

Column metadata indicates multiple data classes that should never be subject to blanket anonymous or authenticated table grants. The review did not read row contents.

| Data class | Representative tables | Observed sensitive column families | Severity if directly exposed |
|---|---|---|---|
| Identity and citizen-state data | `users`, `active_journeys`, `action_completions`, `household_members`, `delegations`, `inclusion_profiles`, `workspace_members` | Email, phone, user IDs, answers, notes, relationship data. | Critical |
| Conversations, feedback, and support | `conversation_messages`, `feedback`, `support_tickets`, `ticket_messages`, `platform_feedback`, `business_feedback` | Content/message/comment text, user IDs, administrative-message flags. | Critical |
| Participation and tracking | `participation_responses`, `notice_reads`, `notice_saves`, `taxonomy_user_pins`, `taxonomy_user_recents`, `ops_citizen_experiences` | Session token/hash, IP hash, reading/saving behavior, user/session identifiers. | Critical |
| Platform control and governance | `pcp_config`, `pcp_feature_flags`, `pcp_kill_switches`, `pcp_experiments`, `pcp_flag_history`, `workspace_audit_events`, `verification_requests` | Configuration key/secret marker, flag history, experiments, audit notes, administrative status. | Critical |
| Public-reference candidates | Selected knowledge, notice, institution, taxonomy, and publication records. | Descriptions, locations, documents, publication metadata. | Medium; each must be classified rather than assumed public. |

### Views, functions, and RPCs

The only current `public` views are PostGIS metadata views. They should still be reviewed during remediation because views can bypass underlying RLS by default, but the review found no application-data public view. [8]

All 1,078 `public` functions are executable by both `anon` and `authenticated`; 18 are `SECURITY DEFINER`. Fifteen project-owned definer functions are trigger functions for governance/audit tables, including `log_audit_event`, and all are granted to both roles. The direct execution grant is broader than intended for trigger helpers. Supabase’s advisor separately flags 25 functions with a mutable search path, including `public.log_audit_event` and the public enforcement helpers. [1] [9]

## Exploitability and impact analysis

The managed advisor explicitly classifies the affected `public` tables as PostgREST-exposed. The project’s grants and absent RLS policies establish the necessary database-side access condition for direct role access. The review deliberately did **not** send live REST/RPC requests or retrieve data, so it does not claim an observed customer-data extraction. The severity is based on the evidence-backed capability should the normal Supabase Data API be reachable with the project’s public credential, as the advisor describes. [1] [2] [3]

| Finding | Severity | Exploitability | Business impact | Evidence |
|---|---|---|---|---|
| All application tables lack RLS while `anon`/`authenticated` hold full grants | Critical | High if the standard exposed Data API is reachable. | Unauthorized read, insert, update, delete, truncate, or schema-adjacent interference across citizen and control-plane records. | 120 advisor errors; 122 catalog tables; zero policies; 122 table grants per role/operation. |
| Default ACLs perpetuate broad access | Critical | High after any future `public` object creation. | Future tables/functions can repeat the exposure before review. | Default ACLs for `postgres` and `supabase_admin` grant broad table/sequence/function rights. |
| Public execution of project `SECURITY DEFINER` helpers | High | Medium; helpers are trigger-bound, but direct execution is granted and function return/error behavior was not tested. | Privilege-boundary abuse, information disclosure, or unexpected side effects if callable behavior changes. | 15 project-owned definer functions, all anon/auth executable, all without fixed function settings. |
| Mutable function search paths | High | Medium; exact exploitability depends on the functions’ SQL and create privileges. | Object-shadowing risk at a privileged function boundary. | 25 managed security-advisor warnings. |
| RLS design mismatch with Manus OAuth | High remediation risk | Certain if policies blindly depend on `auth.uid()`. | Valid server flows could break, or policies could be written against an identity that callers do not possess. | Browser uses Manus OAuth/tRPC; server uses a direct PostgreSQL pool; no browser Supabase client found. |

## Approval-gated remediation plan — not executed

The first remediation decision is architectural, not syntactic. Haki Navigator currently authenticates through Manus OAuth and mediates browser access through tRPC. It must choose whether Supabase’s Data API is intentionally part of the product surface. A generic `auth.uid() = user_id` rollout must **not** be applied until an identity bridge between the Manus user record and a trustworthy PostgreSQL/Supabase claim is separately designed and tested.

| Stage | Proposed action | Dependency and safeguard | Approval status |
|---|---|---|---|
| 0. Contain and preserve evidence | Capture grants, policies, function ACLs, object ownership, and advisor output; freeze unmanaged privilege changes. | Use a fresh catalog export and named rollback migration before changing any object. | Not executed. |
| 1. Select the exposure model | **Preferred for the observed architecture:** disable or unexpose direct Data API access for application tables, move any necessary public API objects into a deliberately exposed schema, and retain browser-to-server tRPC mediation. | This is a runtime/API configuration decision and requires separate authorization. | Not executed. |
| 2. Establish identity semantics | If direct Data API is required, introduce a reviewed identity bridge from Manus OAuth/app `users.id` to immutable database policy claims. Define user-owned, household/delegated, operator, and public-read rules before policy SQL. | Do not use mutable user metadata for authorization. Do not infer that `auth.uid()` maps to the current integer user IDs. | Not executed. |
| 3. Remove broad grants and enable fail-closed RLS | Revoke unnecessary table, sequence, and function privileges from `anon`/`authenticated`; enable and force RLS by data-class group; add least-privilege grants and policies in the same forward-only migration. | Pilot a small, classified group first; server-side privileged behavior must be explicitly tested. | Not executed. |
| 4. Harden functions and views | Revoke direct execution from trigger helpers; move non-RPC helpers to an unexposed schema; pin `search_path`; expose only reviewed RPCs with explicit `EXECUTE`; set `security_invoker` or revoke access on views as appropriate. | Inventory triggers before moving functions and test every dependent write path. | Not executed. |
| 5. Prevent recurrence | Replace default broad ACLs with least-privilege defaults, add migration linting/advisor gates, and require a data-classification/RLS review for every new public object. | Apply only after validating extension/platform object requirements. | Not executed. |

### Recommended policy classes

The future design should classify every table before policy creation. This prevents a blanket policy from exposing personal data or breaking legitimate public-reference content.

| Class | Examples | Direct API baseline | Policy direction |
|---|---|---|---|
| Public verified reference | Carefully selected, published knowledge or notice rows only. | Read-only only, where the product expressly requires direct API access. | Published-state predicate plus no anonymous mutation grants. |
| User-owned | Profile, journey, action, conversation, save/pin, ticket, and feedback records. | No anonymous access. | Trusted subject claim matches immutable owner key for `SELECT`/`INSERT`/`UPDATE`/`DELETE`. |
| Delegated or household | Household members, delegations, shared journeys. | No blanket member access. | Explicit relationship/expiry/revocation checks in a reviewed helper or policy. |
| Administrative and operational | Flags, config, audits, verification, moderation, analytics, staging, workspaces. | No direct browser Data API access by default. | Server-only, operator-specific RPC, or an admin claim with separately reviewed audit requirements. |
| Internal triggers/helpers | Audit functions, governance enforcement, staging/integration helpers. | No direct RPC execution. | Unexposed schema, fixed search path, trigger-only ownership, and explicit execute revocation. |

## Validation, rollout, and rollback requirements

No implementation should proceed without a separately approved change plan covering every object in the affected group. A successful rollout requires the following evidence.

| Validation area | Required test | Passing result |
|---|---|---|
| Catalog controls | Query RLS flags, policies, grants, default ACLs, views, and function ACLs after each migration group. | Only classified objects retain intended grants; RLS/policy coverage matches the manifest. |
| Anonymous denial | Exercise each protected table, view, and RPC as `anon` in a non-production test environment. | Denied unless explicitly listed as public read-only. |
| Authenticated ownership | Exercise own-row, other-user-row, delegated, expired-delegation, and administrator scenarios. | Each result matches the approved access matrix; no cross-user row read/write. |
| Server continuity | Run tRPC regression tests and selected end-to-end user/admin flows using the actual managed connection path. | Existing authorized flows continue; unauthorized paths fail closed. |
| Function safety | Test trigger writes, direct RPC denial, fixed search path, and extension/view dependencies. | Trigger side effects remain correct and direct helper execution is denied. |
| Platform verification | Re-run Supabase security advisors and review authentication/API logs. | No `rls_disabled_in_public` errors, no unreviewed public `SECURITY DEFINER` execution grants, and no unexpected authorization failures. |

The rollout should be grouped by policy class and promoted from a disposable/staging project to the managed project. Enabling RLS without policies is intentionally fail-closed, but doing so indiscriminately can break server or Data API consumers. A release window must therefore include preflight catalog captures, owner-approved go/no-go checkpoints, error-rate monitoring, and a narrowly defined emergency containment option such as disabling the Data API rather than restoring broad grants.

Rollback must be forward-planned and recorded before any policy/ACL change. It should restore the immediately preceding approved grant/policy manifest for the affected group, not globally re-grant all public objects. If a policy causes an outage, first establish whether server access can continue through the privileged service path or whether the Data API must be temporarily disabled; do not reintroduce blanket `anon`/`authenticated` DML as an emergency default.

## Monitoring and governance

After any future implementation, the platform should monitor Supabase security-advisor output, Data API authorization-denial rates, unexpected table/RPC calls, role-grant drift, RLS policy coverage, and `SECURITY DEFINER` function ACL/search-path state. The application should also maintain a reviewed object manifest that records data class, permitted roles, policy owner, and test coverage for every object in an exposed schema.

## Preservation constraints

This review does not authorize enabling RLS, creating policies, revoking grants, changing function ownership or `search_path`, moving views/functions, disabling the Data API, altering role attributes, changing secrets, modifying connection strings, or editing application code. Options 1 and 2 from the prior migration/civic-poll investigation remain unapproved. The safe rollback position for any future security implementation is the checkpoint immediately before the separately approved change, plus a cataloged grant/policy manifest captured before migration execution.

## Evidence references

[1]: Managed Supabase security-advisor output, 2026-08-12 — 120 `rls_disabled_in_public` external errors and 25 `function_search_path_mutable` warnings.

[2]: Read-only `pg_class`/`pg_namespace` and `pg_policies` queries, 2026-08-12 — 122 public tables with RLS/force-RLS disabled and zero public policy rows.

[3]: Read-only `information_schema.role_table_grants`, `pg_roles`, and `pg_namespace` queries, 2026-08-12 — full role grants, role attributes, and schema usage.

[4]: Read-only `pg_default_acl` query, 2026-08-12 — broad defaults for tables, sequences, and functions created by `postgres` and `supabase_admin` in `public`.

[5]: `client/src/main.tsx:71-100` — browser tRPC client route and credential forwarding, reviewed 2026-08-12.

[6]: `server/_core/context.ts:11-28` and `server/_core/trpc.ts:10-44` — Manus OAuth request context and current procedure guards, reviewed 2026-08-12.

[7]: `server/db.ts:17-81` — direct PostgreSQL pool and runtime initialization behavior, reviewed 2026-08-12.

[8]: Read-only `pg_class` view inventory, 2026-08-12 — only public PostGIS metadata views returned.

[9]: Read-only `pg_proc` and `pg_trigger` inventory, 2026-08-12 — 1,078 executable public functions, 18 definer functions, direct execution grants, and trigger associations.

[10]: [Supabase Row Level Security guide](https://supabase.com/docs/guides/database/postgres/row-level-security) and [Securing your API guide](https://supabase.com/docs/guides/api/securing-your-api), retrieved 2026-08-12.
