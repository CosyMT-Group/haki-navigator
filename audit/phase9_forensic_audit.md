# HAKI Navigator — Phase 9 Forensic Audit

## Scope

This audit covers the surviving implementation on `feature/master-reconstruction-dpi` after the additive reconstruction work. It verifies the canonical Polls, Surveys, Community Pulse, Notices, Notifications, CIPE Analytics, Ask HAKI, navigation, migrations, and demonstration-data paths.

## Verification results

| Verification | Result | Evidence |
|---|---|---|
| Type checking | Passed | `pnpm check` completed with exit code 0. |
| Focused civic router suite | Passed | `server/civicParticipation.test.ts`: 6 tests passed. |
| Shared navigation contract | Passed | `server/navigationRegistry.test.ts`: 1 test passed. |
| Full serial test suite | Passed | Vitest serial run: 23 test files and 307 tests passed. Serial execution was used because the parallel run exhausted the sandbox worker channel under memory pressure. |
| Production build | Passed with warning | Vite client build and esbuild server bundle completed. Vite reported existing-style large chunks over 500 kB; this is a performance optimization item, not a build failure. |
| Poll runtime probe | Passed | Four canonical demonstration polls were seeded; response submission created a durable receipt; analytics increased from stored responses. |
| Community Pulse runtime probe | Passed | One open demonstration pulse, three questions, three response records, and an illustrative aggregate were returned. |
| CIPE analytics probe | Passed | National scope was withheld below the threshold; scoped Community Pulse data was measured at the configured threshold without synthetic county rows. |
| Ask HAKI runtime probes | Passed | Primary Ask HAKI retrieved verified CKM articles and reported `searchedOnline: false`; CIPE Ask HAKI reported source provenance and marked the fallback consultation as illustrative. |
| Secret scan | Passed | No path containing a GitHub PAT or OpenAI-style secret pattern was found in the restored worktree scan. |
| Diff whitespace scan | Passed | `git diff --check` returned no errors. |

## Confirmed safeguards

Polls and surveys now use canonical tables for poll definitions, response records, receipts, aggregates, and notification subscriptions. Demonstration rows are marked as illustrative and carry a placeholder source URL rather than an official issuer claim. Analytics are derived from stored responses; the old in-memory fallback is explicitly labelled and no longer presents fixed driver, county, or AI-theme values as measured results.

Community Pulse fixtures are marked `isDemo`, include a non-official privacy notice, and publish an illustrative aggregate note. The canonical response tables now include the identity fields referenced by the router’s duplicate-submission and verification checks. Notice unread counts are user-scoped; public callers receive zero rather than a fabricated personal count. Civic receipts and trusted-notice publication events use the existing `platform_notifications` store.

CIPE analytics now apply a minimum privacy threshold, withhold low-count geographic and theme values, and derive counts from participation, memorandum, and daily-analytics tables. Decision intelligence exposes measured or insufficient-sample status and withholds recommendations when the source data cannot substantiate them. Ask HAKI’s primary route retrieves active, verified CKM articles before the model call and the CIPE assistant reports whether its consultation context is canonical or illustrative.

The desktop header, mobile sheet, and persistent mobile bottom bar now share a single registry. Participation, Polls, and Notices are first-class shell destinations, and Home notice rows deep-link to their canonical detail routes.

## Residual production risks

The system is **not yet a full production-readiness pass**. Several risks remain and are explicitly preserved for Phase 10 delivery assessment.

| Residual risk | Status | Required follow-up |
|---|---|---|
| Realistic fallback notice corpus | Open | Quarantine or replace institution-branded fallback notices before production; require source URL, review evidence, publication date, and verified status. |
| Rich CIPE seed records | Open | Persist verified consultation records into canonical tables or keep them visibly illustrative; do not let the router seed array appear official. |
| Legacy CIPE client contract | Open | The route now returns withheld placeholders for unsupported intelligence sections, but the existing client still contains a policy-simulation UI with illustrative acceptance-impact constants. Label that simulator as scenario-only or remove it before production. |
| External-search execution | Open by design | Ask HAKI reports a fallback transition but does not perform an external search inside the audited route. A trusted external retrieval connector must be added and governed separately before enabling online fallback. |
| Authorization and consent depth | Requires dedicated security review | Run adversarial tests for OTP expiry, identity ownership, rate limiting, anonymous response minimization, and admin notice publication authorization. |
| Bundle size | Optimization item | Split the largest client chunks with dynamic imports before a performance-sensitive production launch. |

## Audit conclusion

The reconstructed civic surfaces now have a coherent canonical persistence, notification, navigation, analytics, and internal-knowledge foundation. The test and build gates pass when executed serially. The remaining issues are primarily trust-governance and production-content controls rather than missing route wiring. Phase 10 must therefore deliver the implementation inventory together with an explicit **conditional production readiness** decision: technically integrated and testable, but not ready for public policy claims until realistic seed content, CIPE provenance, security review, and the legacy scenario simulator are resolved.

## References

[1]: ../audit/architecture_dependency_map.md "Phase 1 architecture dependency map"
[2]: ../audit/gap_classification.md "Phase 2 gap classification and priority register"
[3]: ../server/civicParticipation.test.ts "Civic participation regression suite"
[4]: ../server/navigationRegistry.test.ts "Shared navigation registry test"
[5]: ../audit/phase9_forensic_scan.txt "Phase 9 forensic scan output"
