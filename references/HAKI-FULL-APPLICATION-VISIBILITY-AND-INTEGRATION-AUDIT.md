# HAKI Full Application Visibility and Integration Audit

## Executive summary

The full application audit found a large, mostly connected HAKI surface with 85 declared routes after the repair, 43 registered backend domains, a single persistent application shell, and extensive existing connections across navigation, taxonomy, CKM, journeys, notices, CIPE, directory, trust, governance, offline, and administrative intelligence.

The audit also found that several capabilities were technically present but difficult to discover, while a small number of legacy links pointed to paths that had no route. The repair therefore focused on **visibility and connection**, not new parallel architecture. Citizen-facing discovery now reuses the existing AppLayout shell and route registry. Admin-only control-plane capabilities now have a secured discovery surface from the existing AdminDashboard. Legacy profile links now resolve through canonical redirects.

No changes were merged into `main`, no Supabase records were modified, and no new database schema was introduced.

## Findings before repair

| Finding | Evidence | Risk |
|---|---|---|
| Citizen routes were dispersed across primary navigation, contextual cards, footer links, and direct URLs | `NAV_CONFIG` contained only a curated subset while Emergency, AI Guidance, Household, Preventive Guidance, Polls, Partners, Resources, Support, Accessibility, Offline, and Search were not all discoverable from one secondary surface | First-time users could miss existing functionality |
| Admin/architecture routes were reachable by URL but not linked from the admin landing page | AdminDashboard had no centralized links to Architecture Audit, Governance, CKM, UDRE, Ops, or Control Plane | Operators could not reliably discover connected system controls |
| Five legacy profile targets had no declared route | `/ask-haki`, `/workspace`, `/saved`, `/dashboard`, and `/news` were referenced from BusinessProfile but absent from App.tsx | Profile navigation could land users on the generic not-found page |
| Platform baselines were registered but not visible in the architecture audit | ACP, CLCF, UPR, and PEL routers exposed read-only verification procedures, but AdminArchitectureAudit consumed only PSA data | The architecture audit understated the connected platform surface |
| One page file was not directly mounted | `ParticipationDetail.tsx` was not a direct route because participation routes redirect to CIPE detail | Legacy page risk; retained as a compatibility finding rather than duplicated |
| Static router scan initially showed ACP, CLCF, PEL, and UPR as unused by the client | The domains were backend-registered and used by platform infrastructure, but had no direct UI consumer | Hidden operational/architecture visibility |

## Implemented repairs

### Citizen-facing visibility

The existing `EXPLORE_CONFIG` registry in `AppLayout.tsx` now exposes the following existing routes from the mobile navigation sheet and desktop footer: AI Guidance, Household, Emergency & Safety, Preventive Guidance, Polls & Participation, Service Partners, Resources, Support Centre, Accessibility & Inclusion, Offline Packs, and Search HAKI. The repair uses the existing router and does not duplicate the primary navigation.

### Admin visibility

The existing `AdminDashboard` now includes a secured **Connected Admin Surfaces** section linking to Architecture Audit, Governance & Sources, Knowledge Manager, Decision Rules, Operations Intelligence, and Control Plane. These links remain behind the existing administrator guard and are not added to the citizen shell.

The existing `AdminArchitectureAudit` now includes `PlatformVisibilityPanel`, a read-only panel connected to the existing ACP, UPR, CLCF, and PEL verification procedures. It reports constitution, registry, life-coverage, and execution-baseline state without exposing mutations or adding a second dashboard.

### Legacy route recovery

The following aliases now resolve through existing canonical routes:

| Legacy path | Canonical destination |
|---|---|
| `/ask-haki` | `/navigate` |
| `/workspace` | `/personal-workspace` |
| `/saved` | `/personal-workspace` |
| `/dashboard` | `/personal-workspace` |
| `/news` | `/knowledge/articles` |

All five alias paths returned HTTP 200 from the running application after the repair.

## Connectivity after repair

The static connectivity analyzer now reports 85 routes, one intentionally indirect page file (`ParticipationDetail`), and only `system` as a non-client router domain. `acp`, `clcf`, `pel`, and `upr` are now consumed by `PlatformVisibilityPanel`. The remaining `system` domain is shared infrastructure rather than a user-facing feature.

The existing Browse repair remains the canonical example for data-to-UI integration: incomplete database results fall back to the canonical tree, canonical taxonomy slugs are mapped to legacy CKM values at the query boundary, and route metadata preserves breadcrumbs and content context.

## Validation

| Check | Result |
|---|---|
| TypeScript | Passed after all repairs |
| Production build | Passed; existing large-client-bundle warning remains |
| Route reachability | All 85 declared routes returned HTTP 200 at shell level |
| Legacy aliases | 5/5 returned HTTP 200 |
| Full default test run | 299/303 tests passed; 4 known latency-sensitive backend tests exceeded the configured 10-second test timeout |
| Targeted timeout baseline | 16/16 tests passed across the selected slow backend suites under the extended budget |
| Diff hygiene | Passed |
| Database mutation | None |
| Main branch merge | None |

The four default-suite timeout cases are `server/haki.test.ts`, `server/intentEngine.test.ts`, `server/pel.test.ts`, and `server/pelVerification.test.ts`. They are baseline performance-sensitive tests; the targeted rerun passed their relevant suites under the extended budget. The production bundle continues to emit the existing warning for a client asset above 500 kB.

## Remaining gaps and next gates

The underlying Supabase taxonomy still needs a controlled canonical backfill because UI fallback cannot permanently repair incomplete live data. Legacy CKM taxonomy values should eventually be normalized after all consumers are audited. The organization directory and trust layers still contain some page-specific presentation differences that should be consolidated only after data contracts are confirmed. Finally, any future exposure of admin or platform controls must preserve the existing role guard and must not move mutation procedures into citizen navigation.

## Files changed in this audit pass

- `client/src/App.tsx`
- `client/src/components/AppLayout.tsx`
- `client/src/components/PlatformVisibilityPanel.tsx`
- `client/src/pages/AdminArchitectureAudit.tsx`
- `client/src/pages/AdminDashboard.tsx`

The changes are currently uncommitted on the feature branch and have not been merged into `main`.
