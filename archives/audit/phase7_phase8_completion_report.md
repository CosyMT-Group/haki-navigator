# Phase 7 CIPE Intelligence and Phase 8 Ask HAKI Completion Report

## Executive conclusion

The Phase 7 CIPE metrics audit confirms that the current aggregation pipeline is database-backed and applies a configurable minimum privacy threshold before publishing participant, geographic, and theme aggregates. It derives counts from stored participation responses, memoranda, and CIPE daily telemetry; national or low-count results are withheld rather than replaced with synthetic estimates. The principal remaining CIPE enhancement is richer response-answer aggregation: the current builder counts responses and consumes pre-aggregated daily themes/counties, but it does not yet derive option distributions, raw-answer themes, or journey drop-off directly from `response_answers`.

The critical notification-store vulnerability is fixed. Listing, unread counts, mark-read, mark-unread, delete, archive, and add-notification now use protected procedures and filter durable and memory-backed records by the authenticated user ID. Cross-user mutation attempts become no-ops against the foreign record, and regression coverage confirms that one user cannot list or count another user’s notifications.

Phase 8 Ask HAKI verification passed. The primary `situation.matchSituation` route retrieves only active, verified CKM articles and enforces the internal-knowledge sufficiency gate before reporting online fallback. The CIPE-specific assistant retrieves canonical consultation rows and verified CKM articles when available, never reports online search, and clearly labels illustrative fallback consultations as non-official context.

## CIPE aggregation audit

| Metric area | Current source | Privacy behavior | Status |
|---|---|---|---|
| Participant count | `participation_responses` grouped by consultation | Withheld below configured threshold | Measured and thresholded |
| Memoranda count | `cipe_memoranda` grouped by consultation | Withheld with insufficient sample | Measured and thresholded |
| Reading and Ask HAKI telemetry | `cipe_analytics_daily` | Exposed only for eligible aggregates | Measured and thresholded |
| County distribution | Daily `countyDistributionJson` | Empty when below threshold | Suppressed safely |
| Support and concern themes | Daily theme JSON | Empty when below threshold | Suppressed safely |
| Response-answer distributions | `response_answers` | Not yet derived | Remaining Phase 7 enhancement |
| Journey drop-off | No direct current aggregation | Empty | Remaining Phase 7 enhancement |
| Support ratio and confidence interval | Support ratio withheld; interval “Withheld” | No unsupported claims | Correctly conservative |

## Notification security remediation

The previous store exposed all platform notifications to public callers and calculated unread counts globally. It also allowed read, unread, delete, and archive operations to target records by ID without ownership predicates. The remediation changes these operations to protected procedures and adds `userId = ctx.user.id` predicates to all durable reads and mutations. Memory fallback records are filtered and mutated with the same ownership rule. Notification creation now assigns the authenticated user as owner and dispatches the persisted row through the realtime path.

The regression test inserts records for two users, verifies that the first user can see and count only their own record, attempts read/archive/delete operations against the second user’s record, and verifies that the foreign record remains unchanged.

## Ask HAKI retrieval verification

The primary Ask HAKI path searches local workflows, services, emergency guidance, institutions, and active verified CKM articles before invoking the model. When the local result set is empty and the situation is not an emergency, the route forces `searchedOnline = true` and supplies an explicit fallback notice. When verified local context exists, the route forces `searchedOnline = false` and clears the fallback notice, preventing a model response from incorrectly claiming an online search.

The CIPE-specific assistant is intentionally more conservative. Canonical database consultations are treated as recorded internal sources. Seed-array consultations are treated as illustrative fallback context, even when the content resembles an official consultation. The assistant supplies source metadata and never claims online search. The runtime probe observed the expected illustrative classification for the seeded Finance Bill scenario, which is the correct provenance behavior until a verified canonical row is available.

## Verification evidence

| Check | Result |
|---|---|
| Type checking | Passed with `pnpm check`. |
| Notification ownership regression | Passed: 1 test. |
| Ask HAKI retrieval regression | Passed: 2 tests. |
| Integrated CIPE, navigation, realtime, civic, and security suites | Passed: 5 test files, 12 tests. |
| Primary Ask HAKI runtime probe | 8 verified internal CKM articles, internal sufficient, online fallback false. |
| CIPE Ask HAKI runtime probe | Illustrative provenance explicit, online search false, sources present. |
| Production build | Passed for Vite client and esbuild server bundle. |
| Diff check | Passed with `git diff --check`. |

## Remaining tasks

### Priority 1 — Complete the CIPE analytics enhancement

Join `response_answers` to consultation questions and derive privacy-safe option distributions and text-theme counts from raw stored responses. Add a governed publication table or explicit aggregate-publication workflow for support ratios, confidence intervals, and approved public releases. Populate journey step telemetry so `knowledgeJourneyDropOff` becomes measured rather than empty.

### Priority 2 — Harden authentication beyond the current bypass mode

The repository currently supplies a mock admin user through the authentication middleware in development/bypass mode. Production deployment must disable the bypass, validate session identity, and ensure the protected notification procedures receive the real authenticated user ID.

### Priority 3 — Improve Ask HAKI provenance semantics

The primary route can return a model `turnType` of `honest_gap` while verified internal articles are available if the model response is semantically conservative. This does not violate the fallback gate because `searchedOnline` remains false, but the response contract should distinguish “internal context available but answer incomplete” from “no internal context.” The CIPE assistant should likewise promote canonical consultation rows to `dataStatus = recorded` only when governance and source-verification fields are complete.

### Priority 4 — Add operational telemetry and rate limits

Record retrieval-source decisions, model failures, fallback transitions, and notification authorization failures using privacy-preserving operational logs. Add rate limits for Ask HAKI, notification creation, and realtime connection establishment before public launch.

### Priority 5 — Preserve realtime guarantees across instances

The notification SSE dispatcher remains process-local. A shared pub/sub adapter is required before horizontal scaling. Durable polling remains the recovery path for reconnects and single-process failures.

## References

[1]: ../server/routers/cipe.ts "CIPE measured analytics and decision-intelligence procedures"
[2]: ../drizzle/schema.ts "CIPE consultations, participation responses, and notification schema"
[3]: ../server/routers/notifications.ts "User-scoped notification procedures and organization analytics"
[4]: ../server/routers/situation.ts "Primary Ask HAKI internal CKM retrieval and fallback gate"
[5]: ../server/routers/notifications.ts "CIPE-specific Ask HAKI provenance implementation"
[6]: ../server/notificationSecurity.test.ts "Notification ownership regression test"
[7]: ../server/askHakiRetrieval.test.ts "Ask HAKI retrieval regression suite"
[8]: ../audit/phase7_cipe_metrics_audit.txt "Phase 7 CIPE aggregation audit evidence"
[9]: ../audit/phase7_notification_postfix_scan.txt "Post-remediation notification security scan"
