# HAKI Navigator Deep Audit Validation Log

| Date | Method | Result | Mutates protected state? | Limitation |
|---|---|---|---|---|
| 2026-08-12 | Repository `find`, `grep`, and `git log/status` inventory | Completed; identified project structure, page/module counts, router registrations, migration files, and navigation leads. | No. | Static reachability does not prove runtime behavior. |
| 2026-08-12 | `pnpm check` | Failed with three errors: missing `civicPollReceipts`, `civicPollResponses`, and `civicPolls` schema exports in `server/seeds/polls.ts`. | No; `tsc --noEmit`. | Does not validate browser or database behavior. |
| 2026-08-12 | Route registry and literal-target comparison | Confirmed 80 route/redirect expressions; unmatched `/pulse/create` and `/workspace` candidates. | No. | Dynamic route construction may be missed. |
| 2026-08-12 | Router/client caller scan | Confirmed 44 registered router modules and identified zero-direct-caller candidates. | No. | Indirect/server/role-driven use may exist. |
| 2026-08-12 | Read-only desktop screenshots | `/`, `/navigate`, `/knowledge`, `/notices`, `/cipe`, `/directory`, `/accessibility`, and `/archetypes` rendered. | No application mutation. | No clicks, submissions, auth transitions, or mobile viewport testing. |
| 2026-08-12 | Migration history and disposable rollback record review | Confirmed authoritative Phase 2 contract and documented duplicate `0003` blocker. | No new migration run in this deep audit. | Managed Supabase migration history remains unavailable. |

## Not run — preservation or access required

| Check | Reason |
|---|---|
| Production build | The configured build emits generated `dist` artifacts, which are protected during this documentation-only audit. |
| Full test suite | Individual tests may initialize fallback storage, touch stateful services, or depend on database setup; no blanket state-safety proof was available. |
| Database migration/seed execution | Explicitly prohibited. |
| Supabase query/migration-history inspection | Managed runtime connection/configuration is unavailable to this task. |
| Stateful forms, saves, votes, submissions, notification actions, profile changes | Could write application state. |
| Authenticated role and session-expiry flows | Require controlled credentials and/or stateful session operations. |
| Mobile/responsive interaction matrix | Requires a separately approved non-mutating test protocol and wider route sampling. |
