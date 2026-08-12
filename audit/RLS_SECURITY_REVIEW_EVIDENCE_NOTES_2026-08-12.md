# RLS Security Review — Evidence Notes

**Status:** Working evidence record for the separately approved, read-only RLS security review. No database, policy, grant, schema, application, migration, seed, configuration, or deployment change was made.

## Official security baseline

Supabase states that RLS must be enabled for tables in an exposed schema such as `public`; a granted table without RLS can be reached by a matching Data API role. It also distinguishes table grants from RLS policies, warns that views may bypass RLS by default, and requires careful review of `SECURITY DEFINER` functions. [1]

## Managed project catalog evidence

| Evidence area | Read-only result | Source |
|---|---|---|
| Managed project | `lgrcqxsclmxgytifyrew` / `haki-navigator-application` | Supabase connector project listing, 2026-08-12. |
| Public tables | 122 ordinary/partitioned `public` tables were returned. Every returned table has `rls_enabled = false` and `force_rls = false`. | `pg_class`/`pg_namespace` RLS inventory, 2026-08-12. |
| Policies | `pg_policies` returned no `public`-schema policy row. | Public-policy inventory, 2026-08-12. |
| Table grants | `anon`, `authenticated`, and `service_role` each have `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `REFERENCES`, `TRIGGER`, and `TRUNCATE` recorded across all 122 public tables. | `information_schema.role_table_grants` aggregate, 2026-08-12. |
| Roles | `anon` and `authenticated` do not hold `BYPASSRLS`; `service_role`, `postgres`, and `supabase_admin` do. | `pg_roles` inspection, 2026-08-12. |
| Views | Only PostGIS metadata views `geography_columns` and `geometry_columns` were returned; both are owned by `supabase_admin` and selectable by `anon` and `authenticated`. | Public-view catalog inspection, 2026-08-12. |
| Functions/RPCs | All 1,078 `public` functions are executable by both `anon` and `authenticated`. Eighteen are `SECURITY DEFINER`; all 18 are executable by those roles. Fifteen project-owned `SECURITY DEFINER` functions have no pinned function settings, including a `search_path` setting. | `pg_proc` public-function inspection and summary, 2026-08-12. |
| Default privileges | Both `postgres` and `supabase_admin` default ACLs in `public` grant table DML, sequence usage, and function execution to `anon`, `authenticated`, and `service_role`. | `pg_default_acl` inspection, 2026-08-12. |
| Schema usage | `anon`, `authenticated`, and `service_role` all have `USAGE` on `public`, `auth`, `storage`, `extensions`, and `graphql_public`. | `pg_namespace` privilege inspection, 2026-08-12. |

## Sources

[1]: [Supabase Row Level Security guide](https://supabase.com/docs/guides/database/postgres/row-level-security) and [Securing your API guide](https://supabase.com/docs/guides/api/securing-your-api), retrieved through the Supabase documentation service on 2026-08-12.

## Runtime access-path evidence

The browser configures a tRPC client to call only `/api/trpc` with its OAuth cookie or forwarded Bearer token; the source search did not identify a browser-side Supabase client. Server routing receives the authenticated user in `createContext`, and the current procedure layer rejects absent users for `protectedProcedure` and administrator-role mismatches for `adminProcedure`. [2] [3] [4]

The server database connector constructs a direct PostgreSQL `Pool` from `DATABASE_URL` or `CANONICAL_DATABASE_URL`, which is distinct from a request-scoped Supabase Data API role. It runs all application queries through that shared connector and invokes auto-migration and master-seed logic after connecting. The RLS review must therefore treat database-side RLS as defense in depth against direct Data API/RPC exposure, while tRPC guards remain the primary observed application path. [5]

The current router inventory contains 241 public, 102 protected, and 71 administrator procedures by declaration search. Public handlers still require individual endpoint review because the server connector is privileged relative to `anon` and `authenticated` Data API roles. [6]

Of the 18 public `SECURITY DEFINER` functions, 15 project-owned functions are trigger-bound and execute under owner `postgres`; the remaining three are PostGIS functions. Each remains granted to `anon` and `authenticated`, and none of the project-owned functions declares a fixed function-level `search_path`. The trigger binding reduces the likelihood that the project functions are intended as ordinary RPCs but does not remove the need to revoke direct `EXECUTE` and move helpers into an unexposed schema in a separately approved remediation. [7]

`current_setting` did not reveal PostgREST exposed-schema, anonymous-role, or pre-request configuration from the inspected SQL session. This review therefore does not claim to have proved that the Data API is currently enabled; it documents the **database-side exposure condition** that would make every granted object accessible if the standard Data API surface is enabled. [8]

The managed Supabase security advisor independently reports 120 `rls_disabled_in_public` errors, explicitly describing the affected objects as tables in a schema exposed to PostgREST. It also reports 25 mutable-function-search-path warnings, including project-owned `public` enforcement and audit functions. This supersedes the limited `current_setting` observability and confirms the platform treats `public` as exposed for the purpose of its security assessment. [9]

[2]: `client/src/main.tsx:71-100`, reviewed 2026-08-12.

[3]: `server/_core/context.ts:11-28`, reviewed 2026-08-12.

[4]: `server/_core/trpc.ts:10-44`, reviewed 2026-08-12.

[5]: `server/db.ts:17-81`, reviewed 2026-08-12.

[6]: Static declaration count across `server/routers/` and `server/_core/systemRouter.ts`, 2026-08-12.

[7]: Public `SECURITY DEFINER` function and trigger inspection, 2026-08-12.

[8]: Read-only `current_setting('pgrst.*', true)` query, 2026-08-12.

[9]: Managed Supabase security-advisor output, 2026-08-12 — 120 `rls_disabled_in_public` errors and 25 `function_search_path_mutable` warnings.
