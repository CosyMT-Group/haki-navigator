# HAKI Browse Restoration Verification

**Status:** Complete for the current application branch, with two documented data-layer follow-ups.

## Executive summary

The Browse restoration is complete at the application and API-compatibility layers. The disappearing hierarchy was traced to an incomplete live taxonomy response: the database returned child rows without a complete set of canonical roots, so the existing Browse tree builder had no reliable root structure to render. The repair preserves the existing HAKI architecture and uses the canonical taxonomy dataset as a controlled fallback when database results are structurally incomplete.

The restored Browse experience now renders the complete canonical hierarchy, preserves expanded categories across drawer remounts and route changes, carries category metadata into the existing Navigate route, exposes clickable taxonomy breadcrumbs, keeps recursive controls keyboard-safe, and searches the same canonical category model. A compatibility layer also reconnects legacy CKM workflow labels such as `commercial`, `immigration`, `property`, `taxation`, and `law_enforcement` to canonical Browse selections without duplicating routes or creating a parallel content system.

No Supabase records, migrations, or production database rows were modified during this restoration.

## Root cause and evidence

The existing API contract was intended to return a flat active taxonomy list for client-side tree construction. The deployed result observed during the audit contained child rows but no complete root hierarchy. The original client correctly attempted to build a tree from the response, but a child-only or otherwise incomplete result cannot produce a stable Browse hierarchy. The router now validates the complete response before returning it to the client and falls back to the canonical dataset when the response lacks roots, contains orphaned parents, or is missing canonical rows.

The canonical source contains **87 categories: 16 roots and 71 children**, with zero canonical orphan references. The audit also found seven legacy CKM taxonomy labels that do not equal canonical Browse slugs. Those labels are now handled through a compatibility query boundary for workflow filtering; the underlying records remain unchanged.

## Implementation coverage

| Area | Reused | Enhanced | Newly created | Archived | Remaining gap |
|---|---|---|---|---|---|
| Taxonomy API | Existing `listTaxonomy`, `list`, `search`, and node fallbacks | Added structural completeness guard and canonical fallback | None | None | Live database still needs a canonical taxonomy backfill |
| Browse drawer | Existing `TaxonomyNav`, recursive `CategoryItem`, search, pins, and recents | Added persisted expanded slugs, `aria-expanded`, recursive toggle state, and category-path navigation | None | None | User pins/recents containing legacy slugs require future normalization |
| Breadcrumbs | Existing `NavigationUtilityBar` and navigation trail helper | Added query-string parsing for `categoryPath` | None | None | None for current Browse-to-Navigate flow |
| Content connection | Existing `/navigate` route and CKM `listWorkflows` procedure | Added canonical-to-legacy workflow filter compatibility | `shared/taxonomyCompatibility.ts` | None | Other CKM consumers may still expose legacy labels in administrative views |
| Regression coverage | Existing Vitest configuration and server test scope | Preserved existing test architecture | `server/taxonomyCompatibility.test.ts` | None | Add direct router integration coverage when a stable taxonomy DB fixture is available |

## Browse behavior verification

| Scenario | Verification | Result |
|---|---|---|
| First-time user | Cleared `haki.browse.expanded-slugs`, opened Browse, and inspected the clean hierarchy | Passed. Four frequently used roots are collapsed and all 16 canonical roots are immediately visible. |
| Returning user | Expanded Identity, navigated to Navigate, returned home, and reopened Browse | Passed. The expanded Identity branch and its children persisted through the route change and drawer remount. |
| Recursive expansion | Expanded Identity & Personal Documents and inspected child rows | Passed. Children render recursively with stable chevron state and nested indentation. |
| Terminal selection | Selected Passport from the nested tree | Passed. Existing `/navigate` route receives `q`, `category`, and `categoryPath` metadata. |
| Breadcrumbs | Inspected the Navigate route after category selection | Passed. Home → Browse → Identity & Personal Documents → Passport is rendered as clickable context. |
| Browse search | Searched for Passport and inspected the settled result list | Passed. The canonical Passport result appears with Identity context and uses the existing Navigate destination. |
| Keyboard semantics | Audited rendered expandable buttons | Passed. Expandable controls expose `aria-expanded`; Browse controls retain accessible labels and keyboard-safe button markup. |
| Mobile Browse sheet | Captured at 390×844 | Passed. Drawer width, search field, root rows, child indentation, and close control are readable without user-visible clipping. |
| Tablet Browse sheet | Captured at 768×900 | Passed. Drawer and hierarchy remain readable over the page backdrop. |
| Desktop Browse sheet | Captured at 1440×900 | Passed. Full hierarchy, nested indentation, and close/search controls render without horizontal overflow. |
| Mobile AppLayout menu | Captured the existing inline Browse mount and scrolled its container | Passed. The inline tree uses the same repaired component and renders the canonical root list in the existing mobile menu. |

The CDP DOM metric reported a wider CSS viewport and horizontal overflow under Chrome mobile emulation, while the actual 390px and 768px screenshots showed the expected drawer boundary and no user-visible horizontal overflow. This is recorded as a test-harness metric caveat rather than an application layout failure.

## Regression validation

The final validation run completed successfully after the CKM compatibility change.

| Check | Result |
|---|---|
| Full Vitest suite | **22 test files passed; 303 tests passed** |
| New taxonomy compatibility test | **1 test file; 3 tests passed** |
| Timeout-sensitive baseline rerun | **4 files; 39 tests passed** with `--testTimeout 30000` |
| TypeScript | `pnpm check` passed |
| Production build | Passed; existing large-client-bundle warning remains |
| Whitespace | `git diff --check` passed |
| Database mutation | None |

The production bundle remains above the existing 500 kB warning threshold. This is not a Browse regression and is outside the scope of the restoration.

## First-time-user and architecture audit

The first-time-user path now has a deterministic starting state. The user sees a small frequently-used group and the complete root list; no previous session expansion is required to discover the full taxonomy. Search is available before expansion, and terminal selections use the existing Ask Haki/Navigate flow rather than introducing separate category-detail routes.

The repair is architecture-preserving. It did not create a parallel taxonomy, a second route system, a new content store, or a second breadcrumb implementation. It enhanced the existing API fallback contract, existing recursive navigation component, existing shared breadcrumb bar, existing Navigate route, and existing CKM workflow query. The compatibility layer is deliberately limited to the CKM workflow filtering boundary so canonical Browse labels remain the public identifiers.

## Remaining gaps and next actions

The live database taxonomy should still receive a controlled additive backfill of the canonical 87-category hierarchy. The runtime fallback prevents the user-facing Browse tree from disappearing, but it does not repair the underlying database state. That backfill should be performed separately with a staging ledger, duplicate checks, parent validation, and rollback protection.

The existing CKM workflow records still contain legacy taxonomy values. The new compatibility layer restores workflow retrieval for Browse selections, but a future data migration should normalize stored values to canonical slugs after checking all reporting, administration, search, and analytics consumers. User pins and recents should be included in that future normalization plan so historical legacy keys do not become orphaned.

## Changed application files

- `client/src/components/TaxonomyNav.tsx`
- `client/src/components/NavigationUtilityBar.tsx`
- `server/routers/taxonomy.ts`
- `server/routers/ckm.ts`
- `shared/taxonomyCompatibility.ts`
- `server/taxonomyCompatibility.test.ts`

## Evidence artifacts

- [Browse audit findings](../haki-browse-audit-findings.md)
- [Canonical taxonomy data](../shared/taxonomyData.ts)
- [Taxonomy router](../server/routers/taxonomy.ts)
- [Browse navigation](../client/src/components/TaxonomyNav.tsx)
- [Navigation utility bar](../client/src/components/NavigationUtilityBar.tsx)
- [CKM router](../server/routers/ckm.ts)
- [Viewport results](../../haki-browse-viewport-results.json)
- [Mobile menu result](../../haki-mobile-navigation-menu-result.json)

## References

[1]: ../shared/taxonomyData.ts "HAKI canonical taxonomy data"

[2]: ../server/routers/taxonomy.ts "HAKI taxonomy API router"

[3]: ../client/src/components/TaxonomyNav.tsx "HAKI Browse navigation component"

[4]: ../client/src/components/NavigationUtilityBar.tsx "HAKI shared navigation utility bar"

[5]: ../server/routers/ckm.ts "HAKI Canonical Knowledge Model router"

[6]: ../shared/taxonomyCompatibility.ts "HAKI taxonomy compatibility layer"
