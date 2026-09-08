# Phase 1 Baseline Audit Findings

## Repository state

- Repository: `agrihqafrica-max/haki-navigator`
- Branch: `feature/master-reconstruction-dpi`
- HEAD: `c3339668a32b75b92f98f25525b487e2166ce87b`
- Commit: `docs: complete master reconstruction deliverables for cross-platform DPI`
- Working tree before audit: clean.
- Target commit changes versus `main`: documentation and PDF deliverables only; no executable code changes in the target commit.

## Toolchain baseline

- Dependencies were installed from `pnpm-lock.yaml` with scripts disabled.
- `pnpm check` passed with exit code 0.
- `pnpm test -- --reporter=dot` completed with 17 test files passing and 4 failing; 296 tests passed and 4 tests failed.
- The four failures are timeouts in existing journey, intent-engine, PEL, and PEL verification tests. The failures occurred at the repository baseline and must not be attributed to later changes without rerunning the same tests.

## Existing implementation confirmed

- Client routes exist for `/notices`, `/notices/:slug`, `/cipe`, `/cipe/:slug`, `/polls`, `/polls/:slug`, `/pulse`, `/pulse/:slug`, and legacy `/participation` redirects.
- Drizzle tables exist for notices, notice sources/versions/tags/reads/saves/review events/subscriptions; consultations, consultation questions, participation responses, response answers, receipts, moderation reports, aggregate publications, offline response records, consultation audit events; CIPE discussions, memoranda, identity verifications, and daily analytics.
- tRPC routers are registered for `notices`, `participation`, `cipe`, `polls`, and `notifications`.

## Initial gaps requiring Phase 2 classification

- Polls are implemented as static in-memory seed data and an in-memory response store; no poll/survey tables are present in the canonical Drizzle schema.
- Poll analytics use fixed weighted distributions, fixed regional values, and fixed themes rather than persisted response aggregation.
- CIPE mixes database reads/writes with large in-router seed arrays and fallback responses; its civic and decision intelligence endpoints return hardcoded aggregate values.
- Ask HAKI CIPE answers construct context from in-router seed data and call the LLM directly; there is no verified retrieval service or explicit measured internal-knowledge sufficiency check.
- The notification context aggregates platform notifications and statutory notice unread counts, but it does not ingest poll, survey, consultation, memorandum, or participation lifecycle events.
- `NAV_CONFIG` promotes CIPE and Notices but not Polls; the persistent mobile bottom navigation omits CIPE, Notices, and Polls.
- Existing branch documentation requires no fabricated content and explicit disclaimers, while the current executable code contains numerous demo/seed values that require classification and labeling before production readiness can be claimed.

## Audit rule

No implementation changes should be made until the repository-wide dependency map and capability classification are complete. All subsequent changes must remain additive, reuse existing routers/components/tables where possible, and preserve the existing architecture.

## Security note

The audit must verify that no secret values are introduced into source, migrations, seed files, or reports. Identity verification, OTP handling, access control, and user-scoped notification data require separate validation during the forensic review.

## Read-only runtime probe findings

The read-only probe ran against the local embedded PGlite fallback and completed the audited public queries. The observed results were as follows:

| Endpoint | Observed result | Audit implication |
|---|---|---|
| `polls.listPolls` | 4 records | Poll catalog is live but static/in-memory; no persistence table was found. |
| `polls.getPollAnalytics` | Fixed distribution, fixed county breakdown, fixed drivers/themes | Analytics are synthetic and not calculated from stored answers. |
| `cipe.listConsultations` | 10 database-seeded rows returned | The database seed is live, but the richer router seed set is separately merged/fallback-backed. |
| `cipe.getConsultationBySlug` | Rich router seed record returned for `national-finance-bill-2026-2027` | The UI can be rich even when the canonical database row is absent; this is a duplication and provenance risk. |
| `cipe.getCivicAnalytics` | Hardcoded national aggregate values returned | CIPE analytics are not currently derived from response, answer, daily analytics, or memorandum tables. |
| `participation.listOpenPulses` | Empty array | No open community-pulse records are currently seeded. |
| `notices.listNotices` | 15 published notice rows returned | The notice seed is active and currently presents realistic institutional notices as verified/published. |
| `notices.getUnreadCount` | 15 for the public context | Public unread semantics currently equal the published notice count rather than a user-scoped unread set. |
| `notifications.getUnreadCounts` | General 2, business 3, total 5 | Platform notification fallback is separate from notices and civic activity. |
| `humanIntent.resolveText` | Resolved `participate-in-community` at 0.85 confidence with a search route | The canonical intent resolver is active and knowledge-first for intent matching, but it does not directly route civic queries to CIPE/Polls/Participation surfaces. |

The probe also confirmed that PGlite initialization runs the master seed sequence, including `seedCipe`, but that seed currently creates official consultation rows and questions only; it does not create poll/survey rows, participation answers, memorandum examples, or daily CIPE analytics.
