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
