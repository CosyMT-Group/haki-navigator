# HAKI Navigator Dead, Stale, and Unfinished Functionality Register

| Item | Status | Evidence | User impact | Least-risk recommendation | Confidence |
|---|---|---|---|---|---|
| `ParticipationDetail.tsx` | Dead or orphaned | Imported in `App.tsx:42`; no route reference; defines complete read/submit flow at `ParticipationDetail.tsx:27-332`. | A legacy consultation workflow cannot be reached. | Verify historical intent before expose, consolidate, or retire. | High |
| `CivicSearchBar.tsx`, `EmptyStateCard.tsx`, `FilterTransition.tsx` | Active but weakly exposed / unmounted candidates | Static component-reference scan found no external JSX/import reference; prior civic audit records intended use. | Civic filtering lacks intended progressive-search/empty-state affordances. | Reconcile against preserved historical UI before remounting. | High |
| `AIChatBox.tsx`, `Business360IntelligencePanel.tsx`, `EmergencyEngine.tsx`, `JourneyOrchestrator.tsx`, `TrustGovernanceDashboard.tsx`, unified card renderers | Conditionally reachable or stale candidates | No static external component reference found. Dynamic, admin, or future integration routes not excluded. | Advanced capability may be hidden or redundant. | Trace dynamic imports/feature ownership before classifying as dead. | Medium |
| ACP, CLCF, PEL, UPR feature routers | Conditionally reachable | Registered in `server/routers.ts:95-100` but no direct static frontend tRPC caller found. | Backend capability may lack a user surface. | Review admin/server/external consumers; do not remove based on this scan alone. | Medium |
| Civic poll seed | Partially implemented / blocked | Missing schema exports in `server/seeds/polls.ts:2`; `pnpm check` fails. | Compiler validation fails; poll persistence contract cannot be certified. | Historical schema/migration trace and separately approved repair. | High |
| PGlite fallback initialization | Conditionally reachable, high-risk | `server/db.ts:61-297` scans SQL, ignores individual errors, alters structures, and calls master seed. | Runtime may appear functional with silently divergent state. | Treat as infrastructure/reliability work; no audit-time execution. | High |

## Classification caution

Static non-reference is not proof of dead code. Dynamic imports, tRPC server use, role-restricted pages, string-based routing, and future integration points were considered. Items above remain candidates until a separate runtime/ownership review is approved.
