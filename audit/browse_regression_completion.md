# Browse Navigation Regression Completion Report

## Root cause

The Browse button and drawer wiring were intact. The regression occurred in the canonical taxonomy data path. `TaxonomyNav` requests `taxonomy.list({ jurisdiction: "KE", includeChildren: true })` and then builds its visible hierarchy by separating rows with `parentSlug === null` into `topLevel` and all other rows into `childrenMap`.

The database-backed `taxonomy.list` procedure returned a non-empty but incomplete result. In the local seeded runtime it returned only eight emergency child categories. Because the procedure returned any non-empty database result directly, it skipped the existing `CANONICAL_TAXONOMY_CATEGORIES` fallback. The client therefore received zero top-level categories, and the Browse drawer rendered an empty All Categories section. This was not caused by permissions, authentication, feature flags, route registration, or a missing Browse click handler.

## Fix

`server/routers/taxonomy.ts` now merges the partial database result with the existing canonical taxonomy fallback. Database rows remain authoritative for matching slugs, while canonical rows missing from the database are appended. The merged result is sorted by the existing `sortOrder` and label contract. Both `taxonomy.list` and the older `taxonomy.listTaxonomy` procedure use the merge path. Taxonomy search remains filtered and returns only matching rows.

No parallel navigation system was introduced. `AppLayout` continues to open the existing `TaxonomyNav`, `TaxonomyNav` continues to use the existing taxonomy router, and category selection continues to use the existing `/navigate?q=...` contract. The existing `KnowledgeBase`, CKM queries, navigation utility bar, child-menu accordion, authenticated pins/recents, and route registry were preserved.

## Affected subsystems audited

| Subsystem | Result |
|---|---|
| Browse click handlers | Intact in desktop and mobile `AppLayout` paths |
| Drawer and inline rendering | Intact; empty state was caused by zero top-level taxonomy rows |
| Taxonomy API and router composition | Registered and reachable; partial-row merge was missing |
| Database and fallback data | Database contained only a partial taxonomy subset; canonical fallback already existed |
| Child navigation | Existing recursive `CategoryItem` was preserved and receives restored parents/children |
| Search | Existing `taxonomy.search` preserved and regression-tested |
| Breadcrumbs | Existing global utility and CKM breadcrumb components preserved; no Browse route change required |
| Permissions | Browse remains public; pins and recents remain authenticated-only |
| Journeys, CKM, organizations, and shared UI | No overwrite or duplicate implementation introduced |

## Verification

The read-only runtime probe returned 91 categories: 16 top-level categories and 75 children. It returned the existing Identity and Passport categories and produced two matching results for a Passport search. Before the fix, the same runtime returned eight child rows and zero top-level rows.

The focused Browse regression suite passed 2 tests. The navigation and human-navigation regression suites passed 6 tests together. Type checking, production build, and `git diff --check` also passed. The local application returned HTTP 200 for `/` and loaded the existing HAKI Navigator document shell.

A live connected-browser inspection could not be completed because the connected browser session returned a receiving-end connection error. Server-side runtime, route, build, and regression checks completed successfully.

## Files modified

| File | Change |
|---|---|
| `server/routers/taxonomy.ts` | Added partial-database plus canonical-taxonomy merging for list procedures; preserved filtered search |
| `server/taxonomyBrowseRegression.test.ts` | Added regression coverage for complete hierarchy, top-level filtering, search, and child lookup |
| `audit/browse_runtime_probe.ts` | Added read-only runtime verification probe |
| `audit/browse_runtime_probe_output.json` | Captured pre-fix runtime behavior |
| `audit/browse_runtime_probe_output_after_fix.json` | Captured post-fix runtime behavior |

Additional audit artifacts are stored under `audit/` for the click-flow, router, Git-history, route-metadata, and final-evidence traces.

## Remaining recommendations

The Browse selection contract still intentionally routes category selections into the existing conversational `/navigate?q=...` surface because that is the historical implementation in the repository. If product requirements later call for category selections to open the CKM `KnowledgeBase` directly, that should be a separate, explicitly scoped navigation decision rather than silently changing the recovered Browse behavior.

For production consistency, taxonomy seed/bootstrap ownership should eventually be made explicit so canonical categories are persisted in the database rather than relying on merge-time fallback. The merge remains necessary as a backward-compatible safeguard for partial or older database installations.
