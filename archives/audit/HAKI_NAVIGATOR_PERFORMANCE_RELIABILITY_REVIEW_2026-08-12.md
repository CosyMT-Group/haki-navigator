# HAKI Navigator Performance and Reliability Review

## Measured static observations

| ID | Severity | Observation | Evidence | Proposed low-risk next step | Confidence |
|---|---|---|---|---|---|
| PR-01 | Medium | All route pages are statically imported by `App.tsx`; no `React.lazy` or `lazy()` usage was found. | `App.tsx:3-76`; lazy scan produced no results. | Measure production chunks before introducing route-level splitting. | High |
| PR-02 | Medium | Several modules are large and combine UI/state/data behavior, including `JourneyView`, `Navigate`, `KnowledgeBase`, large civic routers, and `server/db.ts`. | Source line-count inventory; page query manifest. | Identify isolated pure subviews and procedure helpers after behavior tests are in place. | High |
| PR-03 | High | Database fallback suppresses individual migration errors and returns proxy methods that resolve to empty arrays while the DB is unavailable. | `server/db.ts:140-151`, `301-310`. | Design explicit unavailable-data signaling and validated fallback behavior in a separate reliability scope. | High |
| PR-04 | High | Successful cloud connection triggers auto-migration and master seed work inside database initialization. | `server/db.ts:44-52`. | Separate startup health checks from migration/seed governance after approval. | High |
| PR-05 | Medium | Broad catch-and-continue patterns occur in PGlite initialization and rule/JSON parsing paths. | `server/db.ts:145-151`, `284-297`; static catch scan. | Classify expected parse failures versus suppressed infrastructure failures. | Medium |
| PR-06 | Medium | Header/navigation density competes with core content in desktop screenshots. | Visual observations on Home and civic screens. | Run responsive layout and keyboard-order measurement before visual refactor. | Medium |

## Reliability and access-control observations

`createContext` treats authentication failure as a public-procedure condition, while protected/admin procedures inject a mock administrator user. This combination means static route availability does not establish genuine access boundaries. The SSE endpoint itself rejects absent users, illustrating inconsistent protection semantics. [1] [2]

## Hypotheses requiring measurement

Bundle byte size, database-query latency, N+1 behavior, long-task timing, memory use, request cancellation, authenticated session expiry, and mobile interaction performance were not measured. Production build was intentionally not run because it writes generated output, and stateful browser tests were excluded under the preservation constraints.

## References

[1]: `server/_core/context.ts:11-28` — request context behavior.

[2]: `server/_core/trpc.ts:10-42`; `server/_core/index.ts:44-78` — procedure guards and SSE authentication.
