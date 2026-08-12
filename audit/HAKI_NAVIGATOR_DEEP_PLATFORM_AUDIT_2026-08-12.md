# HAKI Navigator Deep Core Platform Audit

**Date:** 2026-08-12  
**Repository:** `/home/ubuntu/haki-navigator`  
**Audit mode:** Read-only source, configuration, repository-history, safe TypeScript-check, and visual preview investigation.

## Executive conclusion

HAKI Navigator contains a substantial civic-navigation platform: **68 page modules**, **65 platform-specific frontend components**, **44 registered feature routers**, **102 Drizzle PostgreSQL table declarations**, five SQL migration files, and a broad test suite. Eight representative public surfaces rendered in the development preview. The platform is therefore neither empty nor structurally inactive.

However, the audit does **not** certify the platform as healthy or production-ready. Core correctness is blocked by a TypeScript failure in the civic poll seed, a managed-database connection mismatch, a duplicate migration baseline, and access-control middleware that injects an administrator identity for protected procedures. Navigation has several confirmed unmatched targets, while a number of advanced components and routers have no static frontend entry point. These findings require separately approved remediation; none was fixed during this audit.

## Scope and method

The investigation used repository inventory, imports/exports, route registration, static navigation-target comparison, router-to-client caller analysis, configuration review, migration history review, a non-mutating TypeScript check, and read-only desktop screenshots. Mutating database operations, seed runs, migrations, changes to runtime configuration, user submissions, authentication changes, full production builds, and stateful browser interactions were excluded.

## Severity model

| Severity | Audit meaning |
|---|---|
| Critical | Prevents core use, risks data integrity/security, or blocks a primary workflow. |
| High | Materially impairs an important workflow or creates major reliability/confusion risk. |
| Medium | Creates a visible defect, duplication, incomplete behavior, or maintainability concern with a workaround. |
| Low | Minor inconsistency or low-impact cleanup opportunity. |
| Informational | Governance observation requiring no immediate implementation. |

## Canonical inventory: available and reachable

| Capability area | Evidence of availability | Reachability assessment |
|---|---|---|
| Core civic navigation | `/`, `/navigate`, `/journey/*`, `/my-journeys`, `/knowledge`, `/search`, and related router contracts. | Active; visual verification completed for `/`, `/navigate`, and `/knowledge`. |
| Civic participation and notices | `/cipe`, `/polls`, `/participation` redirect, `/notices`, pulse routes, CIPE/polls/notices routers. | Active; `/cipe` and `/notices` visually rendered. Some detail and creation paths remain incomplete. |
| Business and institutions | `/directory`, explore/search/profile routes, business/institution routers and intelligence components. | Active; directory landing rendered. Some high-value controls require authenticated/runtime verification. |
| Accessibility and archetypes | `/accessibility`, `/archetypes`, accessibility and user-archetype routers. | Active; both surfaces rendered. Canonical database verification remains blocked. |
| Governance/admin infrastructure | Admin, analytics, operations, governance, architecture, notices, accessibility, and founder routes. | Conditionally reachable in route registry; access-control implementation creates material assurance risk. |
| Offline, support, resources, partner and emergency surfaces | Registered routes and dedicated routers/pages. | Statically reachable; not all were visually exercised because the audit did not submit state-changing actions. |

## Highest-priority findings

| ID | Severity | Finding | Evidence | Confidence |
|---|---|---|---|---|
| CORE-01 | Critical | `pnpm check` fails because `server/seeds/polls.ts` imports three schema exports that do not exist. | `server/seeds/polls.ts:2`; validation log. | High |
| CORE-02 | Critical | `protectedProcedure` and `adminProcedure` both inject `MOCK_ADMIN_USER` if authentication is absent. | `server/_core/trpc.ts:10-42`. | High |
| CORE-03 | High | Runtime connection failure is followed by a PGlite fallback that scans migrations, suppresses individual migration failures, executes additive alterations, and invokes master seed logic. | `server/db.ts:27-75`, `116-297`. | High |
| CORE-04 | High | `0003_open_vance_astro.sql` duplicates the authoritative `0001`/`0002` tables and fails in the disposable rollback dry run. | Migration-history trace; local dry-run record. | High |
| NAV-01 | High | `/pulse/create` and `/workspace` occur as literal client targets but have no registered route. | Static navigation comparison; `App.tsx:78-175`. | High |
| NAV-02 | Medium | `ParticipationDetail` is imported centrally but is not registered by any route. | `App.tsx:42`, `78-175`; `ParticipationDetail.tsx:27-332`. | High |
| REL-01 | Medium | Page-level code splitting was not found; all pages are statically imported by the central router. | `App.tsx:3-76`; no `React.lazy`/`lazy()` result. | High |
| UX-01 | Medium | Desktop screenshots show dense header controls and generic “Current page” breadcrumbs on some key civic/detail surfaces. | Read-only screenshots for `/`, `/notices`, `/cipe`, `/archetypes`. | Medium |

## What exists but is hidden, stale, dead, or conditionally reachable

The audit confirms an unregistered `ParticipationDetail` page and static-orphan candidates including `CivicSearchBar`, `EmptyStateCard`, `FilterTransition`, `AIChatBox`, `Business360IntelligencePanel`, `JourneyOrchestrator`, `TrustGovernanceDashboard`, and several unified-card renderers. A zero static-client-caller result for ACP, CLCF, PEL, and UPR routers is a **lead**, not proof of dead code; such routers may be reached through indirect, role-restricted, server-side, or future integration paths.

The detailed classifications, confidence, and retention recommendations are in the dead/stale register.

## Navigation overlap and conflict summary

The route registry intentionally redirects `/journeys` to `/my-journeys` and `/participation/*` to CIPE routes. These are documented canonicalizations rather than defects. Confirmed defects are unmatched literal targets, an imported but unregistered participation detail implementation, legacy target names retained in business/profile navigation, and information architecture that simultaneously exposes Civic Participation, Polls, Pulse, and notices with incomplete cross-surface contracts.

## Performance and reliability summary

Measured evidence shows static central imports for all route pages, several large modules (including `JourneyView.tsx`, `Navigate.tsx`, `KnowledgeBase.tsx`, and major civic router modules), no detected React route lazy loading, broad catch-and-continue patterns in data and rule paths, and a runtime fallback that can mask migration errors. The audit distinguishes these facts from performance hypotheses: browser timing, bundle bytes, authenticated database latency, and production error rates could not be measured without prohibited stateful or infrastructure-dependent validation.

## Dependency-aware remediation roadmap

| Workstream | Safe next action | Requires separate approval? |
|---|---|---|
| Documentation-only | Reconcile audit findings with product ownership and designate canonical navigation owners. | No, if no executable artifact changes. |
| Code-only | Fix TypeScript civic-poll contract, remove mock-admin bypass, register or retire the unregistered participation detail page, and reconcile dead navigation links. | Yes: changes source and behavior. |
| Infrastructure/runtime | Restore managed Supabase connection and establish an authenticated non-production verification environment. | Yes: changes managed configuration/access. |
| Database/migration | Verify canonical Supabase migration history before deciding how to retire or replace duplicate `0003`. | Yes: migration-governance scope. |

## Required approval gates

The following must not proceed without a separately scoped approval: any migration/history change; database schema/seed action; managed Supabase connection change; access-control behavior change; adding/replacing navigation routes; and any stateful end-user flow validation.

## Final statement

The audit verified a large, partially reachable civic platform with meaningful public surfaces and comprehensive backend capability. It also verified unresolved compiler, migration, runtime, access-control, navigation, and exposure risks. The absence of a state-changing test run is intentional: protected project state was preserved. The safe next step is review of this package, followed by narrowly approved remediation workstreams rather than a broad ungoverned repair.

## References

[1]: `client/src/App.tsx:1-196` — central application routes and providers.

[2]: `server/routers.ts:1-103` — router registration.

[3]: `server/_core/trpc.ts:10-42` — procedure guard behavior.

[4]: `server/db.ts:17-310` — connection/fallback behavior.

[5]: `HANDOVER.md:5-17` — existing migration and restoration constraints.
