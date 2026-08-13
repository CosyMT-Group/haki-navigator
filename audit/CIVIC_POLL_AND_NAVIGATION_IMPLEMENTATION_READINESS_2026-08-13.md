# Civic-Poll Integration and Navigation Remediation — Implementation Readiness

**Date:** 2026-08-13  
**Purpose:** Consolidate the approved civic-poll integration request, navigation-remediation planning request, and a detailed remaining-functionality list.  
**Current state:** This is a readiness record only. No schema, migration, seed, database state, Supabase history, RLS policy, runtime setting, route, source code, or deployment configuration was changed.

## Decision summary

The civic-poll interface is already routed at `/polls` and `/polls/:slug`, and its main UI has a complete selection/submission/analytics flow. It is **not** an authoritative or durable feature today: the router serves hardcoded, current-affairs-looking data and stores votes in process memory; the seed module cannot type-check because its three imported civic-poll Drizzle exports are absent; and read-only managed Supabase verification confirms that none of the five canonical civic-poll tables exist. [1] [2]

The correct integration is therefore a **single governed, forward-only feature package** rather than a superficial type-export patch. It needs explicit approval for the schema and managed migration portion before implementation begins. Restoring only the TypeScript definitions would suppress the compiler errors while leaving the managed database without the required tables; applying the legacy `0023` SQL or changing migration history would undermine the established governance constraints. [1]

> **Recommended next civic-poll approval:** Authorize a new, forward-only migration and application-integration package that creates the already documented five-table contract in managed Supabase, restores matching Drizzle definitions, moves the router from in-memory state to durable data, preserves the existing UI, and prevents illustrative/unsourced content from being represented as official civic information.

## Civic-poll integration readiness

### Confirmed contract and current gap

| Layer | Confirmed state | Required implementation outcome |
|---|---|---|
| Active routes | `/polls` and `/polls/:slug` are registered and render the existing poll hub/experience. | Preserve URLs and current user journeys. |
| User interface | `IntelligentPollExperience` calls list, detail, submission, analytics, and guidance procedures. | Preserve the field contract or introduce a documented compatibility adapter; do not redesign unnecessarily. |
| Current router | `server/routers/polls.ts` uses `SEED_POLLS`, an in-memory response store, generated analytics, and generic fallback briefing text. | Replace process-local vote state and generated result data with durable, verified database-backed behavior. |
| Type baseline | `server/seeds/polls.ts` imports `civicPolls`, `civicPollResponses`, and `civicPollReceipts`, but these exports are absent from current `drizzle/schema.ts`. | Restore exact Drizzle table definitions only with the governed database package that creates the matching tables. |
| Canonical SQL | `drizzle/0023_civic_polls_and_surveys.sql` defines `civic_polls`, `civic_poll_responses`, `civic_poll_receipts`, `civic_poll_aggregates`, and `civic_poll_notification_subscriptions`. | Use its fields/indexes as the source contract; do not delete, alter, or retroactively mark the legacy artifact. |
| Managed Supabase | Read-only query returned no `civic_poll%` table. | Apply a newly named forward-only migration only after explicit schema/migration approval. |
| Content authority | Current active router includes hardcoded proposals, response counts, and generated analytics. The seed module is clearly labelled demonstration data but is not type-safe. | Do not publish unsourced numbers as official results. Preserve only intentionally labelled demonstrations if product owners explicitly approve them. |

### Required implementation package — not yet approved

| Workstream | Exact scope | Validation | Explicit exclusions |
|---|---|---|---|
| `CP-1 Governance preflight` | Capture fresh managed migration/table/advisor state; confirm approved forward-only migration name and owner. | Reconcile migration name without changing history; verify the target five tables are absent before apply. | No history rewrite, journal regeneration, `0003_open_vance_astro.sql` execution, or destructive schema operation. |
| `CP-2 Managed schema` | Apply one new forward-only migration containing the canonical five tables and indexes. | Fresh table/column/index query; rollback migration reviewed before production apply. | No deletion of existing schema; no `IF NOT EXISTS` replacement contract; no RLS implementation in this package. |
| `CP-3 Drizzle contract` | Restore `pgTable` definitions/types aligned exactly to the approved managed schema. | `pnpm check` clears the three civic-poll export errors without introducing a new error. | No unrelated schema refactor or migration metadata rewrite. |
| `CP-4 Durable router` | Replace in-memory list/detail/response/receipt/analytics paths with database queries and writes; preserve existing tRPC names where possible. | Tests prove persistence contract, ownership/session behavior, receipt uniqueness, publication threshold, and no generated result fallback. | No new UI route, no unbounded AI briefing, no direct browser Supabase client. |
| `CP-5 Truthful content` | Remove or clearly label current illustrative items; establish source URL, issuer verification, verification status, and `isDemo` rendering behavior. | UI test proves a demo badge/source status; no unsourced result is called official. | No invented official poll, result, reviewer, or testimonial. |
| `CP-6 Existing UI integration` | Adapt `PollsHub`, `HomeCipePanel`, and `IntelligentPollExperience` only where the durable response changes require it. | Existing list/filter/detail/submit/receipt/analytics paths work against the new router contract. | No visual redesign or unrelated Home/CIPE change. |

### Civic-poll acceptance criteria

| Area | Required acceptance criterion |
|---|---|
| Type safety | `pnpm check` no longer reports the three missing civic-poll exports; no new TypeScript failure appears. |
| Contract integrity | Managed Supabase has exactly the approved five civic-poll tables and four documented indexes from a newly recorded forward-only migration. |
| Persistence | A submitted response creates one durable response plus one unique receipt through the existing tables; a server restart cannot erase it. |
| Truthfulness | Only curated, source-linked, verification-status-aware records are shown; every `isDemo` record is visibly labelled and no illustrative aggregate is presented as official. |
| Privacy and policy | Response fields follow the approved consent/anonymity/session design; aggregate results remain unpublished or below threshold until their approved release conditions are met. |
| Compatibility | `/polls`, `/polls/:slug`, Home participation links, and current filter/search behavior retain a valid, non-404 destination. |
| Security boundary | The implementation preserves the existing server-mediated tRPC path; it does not reopen or depend on unapproved direct Data API/RLS behavior. |

## Navigation remediation plan

### Confirmed unmatched and ambiguous destinations

| Source control | Current destination | Route registry state | User impact | Recommended decision before implementation |
|---|---|---|---|---|
| Business profile user menu | `/workspace` | Not registered. | The workspace action reaches `NotFound`. | Decide whether it represents the existing `/personal-workspace` contract page, a future real workspace, or should be removed/relabelled. Do not silently redirect without product ownership. |
| Business profile sidebar | `/news` | Not registered. | News & Insights reaches `NotFound`. | Decide whether official notices at `/notices` satisfy the intent; otherwise preserve as deferred rather than invent a news feature. |
| Business profile sidebar | `/saved` | Not registered. | Saved reaches `NotFound`. | Either create a clearly local-only saved view using existing `UserPlatformContext`, or defer durable saves until a persistence contract is approved. |
| Business profile sidebar | `/dashboard` | Not registered as a generic destination; only business/institution/trust dashboards exist. | Dashboard reaches `NotFound` or lacks an intended target. | Select the intended role-specific dashboard, or replace the link with the verified business dashboard only when ownership is confirmed. |
| Business profile sidebar | `/ask-haki` | Not registered. | Ask HAKI reaches `NotFound`; the existing profile header already has an in-page assistant action. | Route to the proven in-page interaction only if the page can safely receive a focus/intent state; otherwise remove/relabel the sidebar item. |
| Pulse inbox CTAs | `/pulse/create` | Not registered; `participation.createPulse` exists. | Both prominent creation CTAs dead-end. | Recover the existing mutation input/permission contract, then add only the smallest verified creation route/form. |
| Global header Saved Searches button | No callback/destination. | Not a route issue; action is inert. | The button gives no visible result. | Connect it to an existing honest local-search history view or hide it until a selected product contract exists. |

### Overlap and matching verification matrix

The router contains intentional route families that must be regression-tested together. This is a routing-quality plan, not a proposal to rewrite the route framework.

| Route family | Intended behavior to preserve | Required navigation test |
|---|---|---|
| `/polls` and `/polls/:slug` | Hub opens without slug; selected poll opens within the compatible hub/detail experience. | Navigate to both paths and confirm the selected slug is consumed rather than falling to `NotFound`. |
| `/cipe`, `/cipe/:slug`, `/participation`, `/participation/:slug` | Participation aliases redirect to the canonical CIPE destination. | Assert redirect path and target screen for root and slugged aliases. |
| `/directory`, `/directory/explore`, `/directory/search`, `/directory/:slug` | Explicit explore/search routes win over generic profile slug route. | Verify `/directory/explore` and `/directory/search` do not render a business profile. |
| `/knowledge`, `/knowledge/:section`, workflow/organisation detail routes | Detail routes must not be consumed by a generic knowledge section. | Test each detail path plus `/knowledge/identity`. |
| `/journeys`, `/my-journeys`, `/journey/:id`, `/journey/template/:id` | Legacy journey route redirects correctly; active/template identities remain distinct. | Test redirect and both detail variants. |
| `/support`, `/support/tickets/:id` | Support home and ticket detail remain available. | Confirm a ticket detail path is not consumed by support-home route. |

### Navigation implementation package — requires a selected target set

| Stage | Scope | Tests and acceptance | Exclusions |
|---|---|---|---|
| `NAV-1 Route contract tests` | Create a table-driven route map for all active path families and the seven confirmed dead-end links. | Every supported path reaches a registered screen/redirect; unsupported product concepts are explicitly labelled rather than silently redirected. | No new dashboard/news/workspace feature. |
| `NAV-2 Business-profile repair` | Replace only approved sidebar/menu dead ends with verified destinations or truthful unavailable states. | No profile nav link reaches `NotFound`; action names match their destination. | No persistent Save/Follow feature or new business data model. |
| `NAV-3 Pulse create recovery` | Complete a separate, verified route/form using the existing participation contract. | Both Pulse CTAs reach a usable, authorized creation flow. | No invented pulse inputs or moderation policy. |
| `NAV-4 Saved-search decision` | Select local-only view or a separate durable feature plan. | Header action has visible outcome and accurate persistence language. | No database/table change unless separately approved. |

## Detailed remaining platform functionality

The support-ticket reply flow is complete. The following items remain, grouped by dependency and approval type so that the next feature can be selected without reopening unrelated work.

| Priority | Remaining functionality | Current gap | Minimum sensible scope | Dependency / approval needed |
|---|---|---|---|---|
| P0 | Civic-poll durable integration | Compiler baseline, in-memory vote storage, no managed tables, and truthfulness risk. | The governed `CP-1` through `CP-6` package above. | Explicit schema/migration, managed Supabase, router, and seed/content-policy approval. |
| P0 | Managed database runtime reliability | PostgreSQL SSL connection fails and preview falls back to PGlite/seed state. | Diagnose and repair the canonical managed connection and initialization behavior. | Separate runtime/configuration approval. |
| P1 | Pulse creation | Two CTAs point to absent `/pulse/create`. | Verify existing mutation contract and restore minimal creation form/route. | Code/UI and product-input/moderation approval. |
| P1 | Business navigation | Five business-profile links are unmatched or ambiguous. | `NAV-1`/`NAV-2` route-contract and destination repair. | Navigation/product decision for each destination. |
| P1 | Saved-search experience | Header action is inert; local state helpers exist but no view/action. | Small local-only route/view or defer to durable saved-search contract. | Code/UI approval; persistence separately if desired. |
| P1 | Accessibility barrier report | Visible report CTA lacks capture form; server mutation needs target context. | Define accessible target/context form and wire existing mutation. | Product/UX contract approval. |
| P2 | Business Save/Follow | User-facing controls are local state/toasts, not durable records. | Decide local-only wording versus a persistent preference contract. | Data model and code approval if persistence is needed. |
| P2 | Notice follow/reminder/helpfulness | Only notice save is server-backed; other controls are local. | Define subscription/reminder/feedback behavior and integrate it. | Notification/data contract approval. |
| P2 | User archetype directory authority | Current router serves in-memory catalogue despite database tables/data. | Reconnect to managed data only after runtime reliability is restored. | Database/runtime and code approval. |
| P2 | Poll analytics/governance | Current analytics and AI briefings are generated from in-memory/illustrative data. | Include only in full civic-poll durable package. | Same as civic-poll integration; publication policy required. |
| P3 | Advanced components and router surfaces | Several advanced components/routers lack confirmed active user journeys. | Trace owner, consumer, and historical mount before exposure. | Product ownership approval; no speculative feature launch. |
| P3 | RLS Option A hardening | Critical Data API/RLS advisory is documented with a plan. | Implement only a separately approved containment/hardening package. | Separate security and migration approval. |

## Explicit approval gates

The user has approved **civic-poll feature integration in principle** and **navigation remediation planning**. The following choices still require explicit confirmation before any write operation because they affect managed state or establish new product semantics.

| Decision | Why it must be explicit | Requested approval wording |
|---|---|---|
| Civic-poll managed migration | The current managed database has no civic-poll tables; durable integration requires creating schema objects. | “Approve one forward-only managed civic-poll migration using the preserved five-table contract, with no migration-history rewrite or schema deletion.” |
| Civic-poll source/content policy | Existing router data looks current/official but is in-memory; live data must be source-linked or visibly demo. | “Approve removal or mandatory demo labelling of unsourced poll records and prohibition of synthetic official results.” |
| Civic-poll response model | The contract supports anonymous/session and authenticated responses, consent, and notifications; policy affects privacy and abuse controls. | “Approve the defined response identity, consent, duplicate-submission, and notification policy before durable response collection.” |
| Navigation destinations | `/workspace`, `/news`, `/saved`, `/dashboard`, and `/ask-haki` have no unambiguous product target. | “Approve the route-destination map for the named business-profile links and the separate Pulse creation flow.” |

## Preservation constraints

No implementation in this readiness record authorizes deletion of any schema object, migration-history rewrite, `0003_open_vance_astro.sql` execution, RLS implementation, Data API configuration change, runtime/connection configuration change, seed auto-execution, or unrelated tracker work. The historical civic-poll SQL remains evidence of the contract, not an instruction to apply it directly. The support-ticket reply checkpoint remains the current stable code baseline until a new approved implementation package is complete.

## Evidence references

[1]: `audit/MANAGED_SUPABASE_MIGRATION_HISTORY_AND_CIVIC_POLL_CONTRACT_2026-08-12.md` and read-only managed query result `2026-08-13_17-21-01.451664663_supabase_execute_sql_85a32ea3.json` — preserved five-table contract and confirmation that managed civic-poll tables are absent.

[2]: `drizzle/0023_civic_polls_and_surveys.sql:1-90`, `server/seeds/polls.ts:1-179`, `server/routers/polls.ts:6-406`, and `client/src/App.tsx:137-171` — current schema artifact, type baseline, in-memory router, and active poll routes.

[3]: `client/src/pages/BusinessProfile.tsx:346-354, 387-408`, `client/src/pages/PulseInbox.tsx:33-87`, and `client/src/components/AppLayout.tsx:431-440` — unmatched and inert user-facing navigation evidence.

[4]: `audit/PLATFORM_FUNCTIONALITY_RESTORATION_BACKLOG_2026-08-13.md` — prior restoration prioritization, updated here to mark support-ticket replies complete.
