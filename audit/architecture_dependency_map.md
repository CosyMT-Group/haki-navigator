# HAKI Navigator — Phase 1 Architecture Dependency Map

## Scope and evidence

This map covers the audited public-participation surfaces on branch `feature/master-reconstruction-dpi` at commit `c3339668a32b75b92f98f25525b487e2166ce87b`. It is based on the canonical route registry, tRPC router composition, Drizzle schema, seed entrypoint, runtime PGlite probe, client shell, and baseline test suite. The target commit itself adds documentation and PDF deliverables only; the executable implementation predates it.

## Capability map

| Capability | Client entry points | Server entry points | Canonical persistence | Runtime source observed | Current state |
|---|---|---|---|---|---|
| Trusted Notices | `/notices`, `/notices/:slug`, `/admin/notices`; `HomeNoticePanel` | `noticesRouter` | `notice_sources`, `notices`, `notice_versions`, `notice_tags`, `notice_reads`, `notice_saves`, `notice_subscriptions`, `notice_review_events` | PostgreSQL/PGlite tables plus active seed; 15 published rows in probe | **Live, but provenance and user-scope semantics require review.** |
| Official CIPE consultations | `/cipe`, `/cipe/:slug`; `HomeCipePanel`, `CipeHub`, `CipeConsultationDetail` | `cipeRouter` | `consultations`, `consultation_questions`, `cipe_discussions`, `cipe_memoranda`, `cipe_identity_verifications`, `cipe_daily_analytics` | Database seed for 10 consultation rows plus router seed/fallback for richer records; hardcoded analytics | **Deeply surfaced, but duplicate source-of-truth and synthetic analytics.** |
| Community Pulse / informal participation | `/pulse`, `/pulse/:slug`; legacy `/participation` redirects to `/cipe` | `participationRouter` | `consultations`, `consultation_questions`, `participation_responses`, `response_answers`, `response_receipts`, `moderation_reports`, `aggregate_publications` | No open pulse rows in probe; router and tables exist | **Partially implemented; demonstration data and home integration are missing.** |
| Polls / surveys | `/polls`, `/polls/:slug`; `PollsHub`, `IntelligentPollExperience`; CIPE polls tab | `pollsRouter` | **No poll or survey table found in Drizzle schema, migrations, or auto-migration** | Static in-memory poll catalog, in-memory responses, fixed analytics | **UI-live but non-persistent and non-production.** |
| Platform notifications | Notice inbox tabs; `NotificationContext`; global shell | `notificationsRouter` | `platform_notifications` | Database rows when available, otherwise fallback notification corpus; counts 2 general / 3 business in probe | **Live as a separate subsystem; no civic event fan-in.** |
| Ask HAKI general navigation | Home input, `/navigate`, desktop dock | `situation.matchSituation`, `humanIntent`, `pel`, `ckm` routers | `conversation_messages`, journey/taxonomy/CKM tables | `situation.matchSituation` loads journey templates, taxonomy, emergency guides, and limited institutions before LLM; CKM and CIPE are not included in this primary context | **Knowledge-first intent is present, but the primary conversational path is not fully unified with CKM/CIPE/Notices/Polls.** |
| Ask HAKI inside CIPE | CIPE detail assistant | `cipe.askHakiCipeAssistant` | CIPE records plus CKM/seed context depending on router path | In-router consultation seed context and direct LLM call observed | **Feature exists, but verified retrieval sufficiency and source attribution are incomplete.** |
| CIPE analytics | `CipeDecisionIntelligence`, CIPE analytics tab | `cipe.getCivicAnalytics`, related decision-intelligence procedures | `cipe_daily_analytics`, consultation/response/memorandum tables | Hardcoded national aggregate and theme arrays in runtime probe | **Presentation live; measurement pipeline incomplete.** |

## Cross-cutting wiring

The tRPC router composition registers `notices`, `participation`, `cipe`, `polls`, and `notifications` in `server/routers.ts`. The React application mounts `NotificationProvider` globally, but the provider combines only platform notifications and statutory notice unread counts. It does not subscribe to poll, consultation, memorandum, discussion, receipt, or aggregate-publication lifecycle events.

The shell’s `NAV_CONFIG` promotes Participation through `/cipe` and Notices through `/notices`, but does not include `/polls`. The persistent mobile bottom navigation exposes Home, Navigate, Journeys, Grants, and Emergency, so civic participation, polls, pulse, and notices are not first-class mobile destinations. The Home page promotes only `HomeCipePanel` and `HomeNoticePanel`; Polls is reachable through a footer link from the CIPE panel, and Community Pulse has no dedicated home module.

The notice home panel is badge-backed but sends item clicks to `/notices`, not `/notices/:slug`. The notice inbox displays platform/business notifications and statutory notices in separate data pipelines and tabs. This is a blended visual surface, not a unified civic-event model.

## Data-source risk map

| Risk | Evidence | Consequence |
|---|---|---|
| Multiple CIPE sources of truth | `seedCipe` writes database rows, while `cipeRouter` contains large fallback/seed arrays and richer records | A consultation may appear in one surface but not another; updates can diverge. |
| Polls lack persistence | No poll/survey schema or migration; router stores response state in memory | Responses and analytics are process-local, lost on restart, and not auditable. |
| Synthetic analytics | Poll analytics and CIPE civic analytics return fixed values | Decision-makers may mistake illustrative numbers for measured evidence. |
| Realistic demo notices | Notice seed marks numerous institution-branded records as published and verified without explicit demo labeling | The product can present fabricated or unverified policy information as official. |
| Fallback-heavy runtime | `getDb` falls back to PGlite; several routers have in-memory fallback arrays | Production readiness depends on making data provenance and failure states visible. |
| Incomplete Ask HAKI context | `situation.matchSituation` includes workflows, taxonomy, emergency guides, and limited institutions, but not direct CKM/notice/CIPE/poll retrieval | Internal knowledge may be available elsewhere yet absent from the primary answer context. |
| Public unread semantics | Public `notices.getUnreadCount` returned the full published count in the probe | Unauthenticated badges can misrepresent personal unread state. |
| Sparse test coverage | Existing suite has no direct tests for audited poll, notices, participation, notification, or CIPE procedures; baseline has four timeouts | Regressions in the target capabilities can pass unnoticed. |

## Required reuse-before-create order

1. Preserve the canonical `noticesRouter`, `participationRouter`, `cipeRouter`, `pollsRouter`, and `notificationsRouter` names and their registered tRPC paths.
2. Prefer extending existing Drizzle tables and components over introducing parallel event, inbox, or participation abstractions.
3. Replace or explicitly quarantine in-memory and hardcoded fallback paths before calling a capability production-ready.
4. Use one shared civic-event contract for notification fan-in, while preserving notice-specific read/save semantics and participation-specific receipts/consent.
5. Route Ask HAKI through a measured internal retrieval layer that can report source records, freshness, verification state, and an honest gap before any external augmentation.
6. Add targeted tests for both successful flows and critical failure modes before final delivery.

## Phase 1 conclusion

All requested capability areas have executable routes and server registration, but they do not share a consistent source-of-truth, event, analytics, or mobile-navigation model. The highest-risk gaps are poll persistence, synthetic analytics, realistic unlabelled seed content, CIPE fallback duplication, and the incomplete civic integration of notifications and Ask HAKI. These findings are sufficient to enter Phase 2 classification; no application code should be changed until the ranked gap register is approved by the implementation plan.
