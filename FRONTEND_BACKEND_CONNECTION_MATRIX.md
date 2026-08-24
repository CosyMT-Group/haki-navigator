# HAKI Navigator — Frontend ↔ Backend Connection Matrix

**Stage 3, Phase 4 deliverable (§10).** Traces each capability on the platform's highest-traffic pages from component → tRPC procedure → canonical database source, verified by reading the actual current code (not inferred from names). Full-platform (~90 pages) coverage is a larger, ongoing effort; this pass covers the 4 pages named in `STAGE3_MASTER_PLAN.md` as the priority set.

| Page | Capability | tRPC procedure | Canonical source | Real data? | Status |
|---|---|---|---|---|---|
| `BusinessDirectory.tsx` | List organizations | `businesses.searchBusinesses` | `organizations` FULL JOIN `business_profiles` | Yes (3,358 orgs live) | ✅ Connected |
| `BusinessDirectory.tsx` | Result count | `businesses.countBusinesses` | Same join, same filter conditions (Stage 2 proved strict parity) | Yes | ✅ Connected |
| `BusinessDirectory.tsx` | Ecosystem breakdown | `businesses.getEcosystemAnalytics` | `organizations`/`business_profiles` aggregation | Yes | ✅ Connected |
| `Emergency.tsx` | Live public alerts | `emergency.listPublicAlerts` | `public_alerts` | Table real, 0 rows (no alert issued yet — correct EVENT-type empty state, not broken) | ✅ Connected, honestly empty |
| `Emergency.tsx` | Scenario list | `emergency.listScenarios` | `emergency_scenarios` (32 rows) | Yes | ✅ Connected |
| `Emergency.tsx` | Report incident/missing/found person | `emergency.reportIncident` / `reportMissingPerson` / `reportFoundPerson` | `incidents`/`incident_subjects`/`incident_dimensions`/`missing_person_cases`/`found_person_cases` | Yes (write path, extensively tested this session) | ✅ Connected |
| `Emergency.tsx` | Hotline directory | `emergency.listCategories` / `listContacts` | `emergency_dimension_types` (18) / `emergency_contacts` (8, real Kenyan numbers) | Yes | ✅ Connected |
| `Emergency.tsx` | Pathway/protocol preview | `emergency.previewPathwaysForScenario` | `pathways`/`pathway_stages`/`protocols`/`checklists` (this session's own build) | Yes for 6 configured dimension types; honestly empty `[]` for the rest (proven by test) | ✅ Connected, honest partial coverage |
| `NoticeInbox.tsx` | Notice list | `notices.listNotices` | `notices` (20 rows) | Yes | ✅ Connected |
| `NoticeInbox.tsx` | Source filter | `notices.getSourceList` | `notice_sources` (17 rows) | Yes | ✅ Connected |
| `NoticeInbox.tsx` | Save/archive | `notices.toggleSave` / `notifications.archive` | `notice_saves` / `platform_notifications` | Yes (write path) | ✅ Connected |
| OIC `OicShell.tsx` | Authorization check | `businesses.getMyOicAuthorization` | `organization_memberships` (Stage 1 spine) with `claimedByUserId` fallback | Yes | ✅ Connected |
| OIC `OicShell.tsx` | Directory search (shell chrome) | `businesses.searchBusinesses` | Same as Directory above | Yes | ✅ Connected |
| OIC `OverviewPanel.tsx` | Organization operations | `ops.getMyOrganizationOperations` | Resolves via `resolveOicViewTarget` (the single identity resolver, Stage 1 §F) into `ops_*` tables | Real code path; `ops_*` tables mostly 0 rows (correct — operational data accumulates with usage, per `DATABASE_DOMAIN_MAP.md`) | ✅ Connected, honestly thin |
| OIC `OverviewPanel.tsx` | Trust profile | `ops.getOrganisationTrustProfile` | Same resolver → OPS trust tables | Real code path, thin data (matches `notes.md` §1's own documented trust-scoring gap for business orgs) | ✅ Connected, known scope gap |

## Finding (first pass)

**Zero dead controls found across these 4 pages.** Every traced capability resolves to a real tRPC procedure backed by a real canonical table — no button silently returns `[]` from a stub, no hardcoded array stands in for a query. Where data is genuinely thin (OPS tables, public alerts), the code path is real and the emptiness is honest (correctly reflects "no incident has occurred yet" / "no operational event logged yet"), not concealed.

## Second pass — CipeHub.tsx (found and fixed a real issue)

Continuing the matrix into more pages surfaced a genuine, serious civic-integrity bug in `cipe.ts`/`CipeHub.tsx`: real consultation results were being unconditionally blended with 8 fabricated demo consultations (each carrying a real-sounding government-body name and a fake official `.go.ke` URL, shareable to social media, with zero disclosure), and the page's stat cards showed literal fabricated numbers ("14,250+", "342", "28,900") instead of the real query the page was already fetching but not using. Fixed and tested — see `STAGE3_FINAL_REPORT.md`'s update and commit `82f91dc`. Notably, this is the same anti-pattern already fixed once in Business Directory search (Stage 1) and once elsewhere in `cipe.ts` itself, confirming it's a real, recurring class of bug worth checking for specifically on every remaining page, not an isolated incident.

This matches Stage 1/2's own conclusion that most of the live application code is coherent, while showing the matrix exercise itself has real teeth — Phase 4's job across the remaining ~85 pages is to keep proving that page by page, watching specifically for this "hardcoded stat/demo content blended with real data, undisclosed" pattern.

## Third pass — systematic sweep for the same pattern

Given the pattern recurred twice more after Stage 1's first fix, ran two systematic sweeps rather than continuing page-by-page at random:

1. **All 49 routers**, grepped for `SEED_`/`MOCK_`/`FALLBACK_`/`DEMO_`-style hardcoded arrays and for the literal `[...real, ...fake]` unconditional-merge structural signature. Found 4 routers total: `cipe.ts` (already fixed), `polls.ts` (already correct — real `isDemo`/`dataStatus` disclosure), `journey.ts` and `notices.ts` (both genuine "seed only when DB is truly empty/unreachable" fallbacks, not unconditional blends — legitimate offline-resilience, not fabrication; `notices.ts`'s fallback notices do stamp `verificationStatus: "verified"` with no way to distinguish them from a live-verified notice during an actual outage, noted as a minor low-priority gap since it only triggers on total DB unavailability, not normal operation).

2. **All frontend pages/components**, grepped for suspicious hardcoded percentage/large-number fallback literals (`?? <number>`, `|| <number>`, `"XX.X%"`). Found and fixed:
   - `BusinessDirectory.tsx` / `SectorAnalyticsDashboard.tsx`: `avgResolutionRate`/`digitalMaturityBenchmark` fell back to "94.8%"/"Level 4.2 High" even though the backend already honestly returns `null` for both (no tracking infrastructure exists) — frontend was overriding an honest signal with a fabricated one. `SectorAnalyticsDashboard.tsx` (a publicly-routed page, `/directory/analytics`) additionally fell back to **2,480,000** total organizations and **650,000** verified — against a real total of 3,358 — under a "Live Data Feed" badge, plus an unsupported "+14.2% quarterly indexing growth" claim with no backing computation anywhere. All fixed to show the real value or an honest "Not yet tracked"/"Unavailable" state.
   - `BusinessDirectory.tsx`'s "Spotlight Organization" card fell back to an entirely fabricated "AAR Hospital" identity (fake address, fake description, a fake `/directory/aar-hospital` link) whenever no real organization loaded, and unconditionally showed a hardcoded "88%" Intelligence Score and "Verified Hospital" badge for *any* real org regardless of its actual type/verification status — even though a real `intelligenceScore` field already exists on every search result. Fixed: the section is now hidden entirely rather than inventing an organization, and the score/badge use the real fields.
   - `Home.tsx`'s public "Building HAKI Navigator" founder-roadmap widget (visible to every visitor) fell back to a specific "60% Complete / 12 completed / 3 in progress" whenever the query hadn't loaded — fixed to an honest "—"/"Loading…" state.
   - Two more hits (`CipeConsultationDetail.tsx`, `AnnouncementDetailsModal.tsx`) were investigated and found to be **false positives** — both fallback IDs are structurally unreachable because the query itself is `enabled`-gated on the same value being truthy, so the fake ID is never actually sent to the server.

All fixes verified: `pnpm check` and the production build both clean after every change in this document.

## Fourth pass — the most severe instance found this session

Continuing the sweep into `citizen.ts` (consumed by `CitizenChoiceMatrix`/`JourneyFrictionAlert`, both rendered on `OrganisationProfile.tsx` and `JourneyView.tsx` — real, high-traffic citizen-facing pages) found the worst instance of the pattern yet: `getEntityRankings` fell through to a hardcoded list of **real, named Kenyan institutions** (Kenyatta National Hospital, University of Nairobi, KCB Bank Kenya, etc.) attributed with entirely invented processing times, satisfaction rates, and "match percentages" whenever the real ranking table had no data — which is always, since it's currently empty. `getServiceFriction` returned one hardcoded "insider tip"/rejection-rate object for every service queried, with zero database involvement at all. Both fixed to return honest empty/null states; both consuming components already had the correct empty-state UI built and simply unused. 3 new tests in `server/citizenDecisionSupportHonesty.test.ts`. Full detail in commit `bd0036a`.

This is now four real, distinct instances of the same recurring bug class found across four separate sweep passes (`cipe.ts`, `BusinessDirectory.tsx`/`SectorAnalyticsDashboard.tsx`/`Home.tsx`, and now `citizen.ts` plus several smaller component-level instances). The pattern is clearly systemic enough that any *new* page/component touching real data should be checked for it as a matter of course, not just the ones audited so far.

## Fifth pass — dead links, and one fully disconnected backend router

New detection methods this pass (not fabricated-data hunting): (1) empty/no-op `onClick` handlers — none found, clean; (2) cross-checking every dynamic `Link`/`navigate()` target against `App.tsx`'s registered routes — found and fixed `/knowledge/articles/${slug}` (never registered; commit `881aa9c`); (3) checking the routers `notes.md` had flagged as "not systematically audited" for the governance.ts/udre.ts class of bug (silently non-functional despite looking wired) — `pcp.ts` and `phase5Intelligence.ts`/`polls.ts` (already covered) confirmed genuinely functional, real Drizzle queries throughout.

**Real finding: `server/routers/pel.ts` (990 lines, a complete citizen-journey execution pipeline — `execute`/`simulate`/`resume`/`offline`/`validateExecution`) has zero frontend consumers anywhere in the codebase.** It's registered in `server/routers.ts` (so technically network-reachable) but no page calls `trpc.pel.*`. `OrchestratorPage.tsx` — the natural-sounding consumer — instead uses `ckm.getWorkflow` + `udre.execute`, both confirmed real and already fixed (`notes.md` Section 1). This looks like an earlier/parallel implementation of the same "execute a citizen journey" concept, superseded by the CKM+UDRE combination that's actually wired in. Not removed here — per this session's established discipline, a disconnected-but-real component gets documented and flagged, not deleted unilaterally. `AdminArchitectureAudit.tsx`'s own audit tool (`psa.getAuditReport`) does not currently track this disconnection.
