# HAKI Navigator — Phase 2 Gap Classification and Priority Register

## Classification method

Gaps are classified by **production risk**, **user impact**, **data integrity**, **dependency centrality**, and **implementation effort**. The register distinguishes a missing capability from a disconnected existing capability and from a misleading or unsafe existing implementation. Priority is ordered by the ability of a gap to invalidate downstream analytics, notifications, Ask HAKI answers, or production-readiness claims.

## Ranked gap register

| Rank | Gap | Type | Severity | Evidence | Required completion criterion | Depends on |
|---:|---|---|---|---|---|---|
| 1 | Polls and surveys have no canonical persistence model | Missing foundation / data-integrity gap | Critical | No poll/survey tables, migrations, seed module, or auto-migration path; router uses static catalog and process-local response state | Additive poll/survey schema, migration, typed tRPC persistence, user/anonymous consent and deduplication rules, receipts, and deterministic aggregate queries | None |
| 2 | Poll analytics are synthetic rather than response-derived | Measurement integrity gap | Critical | Fixed weighted distribution, county breakdown, drivers, themes, and `lastUpdated` values returned by `getPollAnalytics` | Calculate aggregates only from persisted response and answer records; label minimum thresholds, freshness, methodology, and data-quality state | 1 |
| 3 | CIPE analytics are hardcoded and disconnected from CIPE tables | Measurement integrity / analytics gap | Critical | `getCivicAnalytics` returns fixed consultation, participant, support, geography, drop-off, and theme values | Build query/aggregation layer over consultation, response, answer, memorandum, discussion, and daily analytics records with privacy thresholds | Existing CIPE tables; 1 if polls feed CIPE |
| 4 | CIPE has duplicate source-of-truth paths | Architecture / provenance gap | Critical | `seedCipe` persists a small set of rows while `cipeRouter` returns richer in-memory seed/fallback records | Make database records canonical; retain only explicitly labelled development fixtures and return source metadata | None |
| 5 | Realistic institutional notice seed is marked published/verified without demo labeling | Trust / content-safety gap | Critical | `server/seeds/notices.ts` inserts institution-branded notices as `isPublished: true`, `verificationStatus: verified`, often without original URLs or dates | Quarantine or clearly label all illustrative data; require source URL, review evidence, and explicit demo state before publication | None |
| 6 | Public notice unread count is not user-scoped | Privacy / UX gap | High | Public runtime probe returned 15, matching all published notices | Public users must see no personal unread badge or a clearly defined public count; authenticated counts must be scoped to `ctx.user.id` | None |
| 7 | Civic events do not enter the canonical notifications pipeline | Reconnection / integration gap | High | Notification context and router only handle general/business rows plus statutory notice count | Add typed civic-event publication through existing `platform_notifications`; support consultation, poll, memorandum, response receipt, notice, and aggregate events without leaking private content | 1, CIPE canonicalization |
| 8 | Polls are not first-class in global or mobile navigation | UX/navigation gap | High | `NAV_CONFIG` excludes `/polls`; mobile bottom nav excludes `/cipe`, `/notices`, `/polls`, `/pulse`; Home has no Polls or Pulse module | Use one navigation configuration across desktop/mobile; ensure deep links, active states, and accessible labels | 7 for notification affordances |
| 9 | Community Pulse has no demonstration records and no home gateway | Completion / discoverability gap | High | `participation.listOpenPulses` returned zero; Home has no pulse section | Seed clearly labelled non-official demonstration pulses and add creation/list/detail integration without presenting them as official consultations | 1 only if shared response model is reused |
| 10 | Poll submission notification preference is not visibly persisted as a civic event subscription | Reconnection gap | High | Poll UI sends `enableNotifications`, but no durable poll subscription/event path is present in the audited schema | Persist preference and generate only scoped, actionable publication/response notifications | 1, 7 |
| 11 | Ask HAKI primary route does not retrieve CKM, notices, CIPE, polls, or participation records directly | Knowledge integration gap | High | `situation.matchSituation` loads journeys, taxonomy, emergency guides, and 10 institutions before LLM; primary client does not call PEL/CKM | Introduce internal retrieval adapter with source IDs, verification/freshness, confidence, and explicit sufficiency threshold before LLM response | Canonical source contracts; 3 and 5 for civic sources |
| 12 | Ask HAKI CIPE assistant builds context from in-router seed data and lacks retrieval sufficiency telemetry | AI governance / provenance gap | High | CIPE assistant path uses router-held consultation context and direct LLM invocation | Use canonical consultation/CKM retrieval, cite source records, record retrieval outcome, and use external fallback only after a measured internal gap | 4, 11 |
| 13 | Official consultation verification is not enforced consistently | Authorization/governance gap | High | Runtime CIPE seed rows have `verifiedIssuerId: null` in database while richer fallback records present verified-looking issuers | Separate official mode from community pulse; require verified issuer, mandate, governance, accessibility, deadline timezone, and audit event before opening | 4 |
| 14 | Consent, identity, OTP, and anonymous-response flows need forensic validation | Security/privacy gap | Critical pending verification | Relevant tables and UI exist, but there is no direct test coverage in baseline suite for the audited flows | Add tests for ownership, rate limits, consent, identity token expiry, answer scoping, receipt secrecy, and anonymous-data minimization | 1, 4 |
| 15 | Baseline automated suite lacks direct coverage for audited features | Testing gap | High | No direct tests found for `polls.*`, `notices.*`, `participation.*`, `cipe.*`, or `notifications.*`; four unrelated baseline timeout failures | Add router, integration, and client smoke tests; track existing timeout failures separately | All implementation phases |
| 16 | Runtime migration repair is asymmetric | Deployment/readiness gap | Medium-high | `autoMigrate.ts` explicitly repairs notices/business/intents/taxonomy but not consultations, participation, CIPE, or poll/survey tables | Ensure every new/extended table has a numbered migration and safe startup validation; do not hide errors | 1, 4 |
| 17 | Home notice teaser is not deep-linked | UX continuity gap | Medium | Notice row clicks navigate to `/notices`, not the specific slug | Link directly to `/notices/:slug`, preserving filters/back navigation | None |
| 18 | Existing inventory files contain stale duplicate route entries | Audit maintainability gap | Medium | `ours_routes.txt` lists duplicate `/participation`, `/intents`, and `/navigate` entries not present in the canonical `App.tsx` registry | Regenerate audit inventories from canonical source and mark generated artifacts with timestamps/commit | None |

## Dependency graph

```mermaid
graph TD
  A[Canonical data contracts] --> B[Poll and survey persistence]
  A --> C[CIPE source-of-truth consolidation]
  B --> D[Deterministic poll analytics]
  C --> E[Deterministic CIPE analytics]
  B --> F[Civic event publisher]
  C --> F
  G[Notice provenance quarantine] --> H[Internal knowledge retrieval]
  C --> H
  D --> H
  E --> H
  F --> I[Unified notifications and navigation]
  H --> J[Ask HAKI internal knowledge first]
  B --> K[Demonstration data]
  C --> K
  K --> L[End-to-end tests]
  D --> L
  E --> L
  F --> L
  I --> L
  J --> L
```

## Phase sequencing decision

The implementation should not start with visual navigation changes. The safe sequence is to establish canonical data contracts, then persist polls/surveys and consolidate CIPE records, then derive analytics, then publish civic events through the existing notification model, then unify shell/mobile navigation, and only after those foundations integrate Ask HAKI retrieval. Demonstration data must be explicitly labelled and must exercise the same canonical paths as user-generated data. Testing and the forensic audit come last but must be added alongside each implementation phase, not deferred entirely.

## Non-negotiable safeguards

No realistic institution-branded notice, survey result, poll response, support ratio, regional count, deadline, fee, or AI-generated policy claim may be presented as verified production evidence without a source record and review state. No private response, memorandum, identity artifact, receipt, or notification may cross the authenticated user boundary. No migration may silently discard existing data. No new notification subsystem should be introduced while `platform_notifications` remains the canonical event store.
