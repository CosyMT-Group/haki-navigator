# Volume I, Chapter 2 — Navigation Principles

## Status

**Partially implemented through additive evolution.** The canonical application already had a strong navigation foundation: persistent global navigation, taxonomy-driven browse, universal search, journey and task routes, emergency access, direct deep links, contextual back navigation, journey progress, resume codes, offline packs, location assistance, and mobile navigation. This chapter adds a route-aware global utility layer without changing existing CKM detail breadcrumbs, journey state, emergency handling, or taxonomy data paths.

## Evidence and implemented improvements

| Navigation principle | Existing canonical evidence | Volume I additive improvement | Validation state |
|---|---|---|---|
| Global navigation | `AppLayout.tsx` primary, mobile, footer, and emergency navigation | Preserved | TypeScript validated |
| Context navigation | `TaxonomyNav.tsx` hierarchy, pinned categories, recents, and search | Preserved | Existing integration surface retained |
| Journey and task navigation | `OrchestratorPage.tsx`, `WorkflowRenderer.tsx`, `/journey/:id`, `/orchestrate/:workflowSlug` | Preserved | Existing deep links retained |
| Emergency navigation | Global emergency button, mobile emergency contacts, `/emergency` | Preserved and kept outside the utility layer | Existing emergency-first path retained |
| Breadcrumbs | `CKMBreadcrumb.tsx` on CKM details | `NavigationUtilityBar.tsx` now provides global route-aware trails for non-CKM routes without duplicating CKM trails; `shared/navigationUtility.ts` suppresses it on all known CKM-trail routes | Focused route-policy tests and `pnpm check` passed |
| Back navigation | `ContextualBackButton.tsx` | Reused in the global utility bar with route-safe fallbacks | `pnpm check` passed |
| Search-first navigation | `GlobalSearchTrigger`, `TaxonomyNav`, `/search` | Added Ctrl/Cmd+K shortcut that avoids editable fields and retains the visible trigger | `pnpm check` passed |
| Deep links and continue later | `/resume`, `/resume/:code`, resume codes, `localStorage` journey state | Preserved | Existing routes retained |
| Offline navigation | `/offline`, offline-pack controls, offline location guidance | Preserved | Requires browser/device validation |
| Accessibility navigation | Skip link, labeled navigation, mobile sheet, focusable controls | Utility bar uses semantic `nav`, `aria-label`, `aria-current`, and visible focus styles | Requires browser and assistive-technology validation |
| Voice navigation | No previously evidenced implementation | `shared/voiceNavigation.ts` resolves a limited local command vocabulary; `useVoiceNavigation.ts` uses progressive browser recognition, announces unsupported/error states, and neither persists nor transmits a transcript | Focused resolver/fallback tests and `pnpm check` passed; browser permission/device validation remains |
| Gesture navigation | No previously evidenced implementation | `AppLayout.tsx` opens the existing mobile navigation sheet only after an intentional right swipe beginning in the left 28px edge; ordinary horizontal interactions are not intercepted | `pnpm check` passed; touch-device validation remains |

## New implementation artifacts

| Artifact | Purpose |
|---|---|
| `client/src/components/NavigationUtilityBar.tsx` | Provides accessible route-aware breadcrumbs and the existing smart back control for global, journey, offline, emergency, and accessibility routes. |
| `client/src/components/AppLayout.tsx` | Renders the utility bar and provides the Ctrl/Cmd+K universal-search shortcut without intercepting keyboard input in editable controls. |

## Explicit limitations and next actions

Voice recognition is progressive rather than a replacement for search, navigation, or assistive technology. A visible fallback is shown for unsupported browsers, microphone denial, and unrecognized commands, while the same message is announced via a live region. Speech content remains local and ephemeral: it is neither stored nor sent to the server. Browser/device validation is still required for keyboard focus order, screen-reader announcements, microphone permissions, mobile overflow, touch gestures, offline route behavior, emergency routing, and the shortcut on supported platforms.

The utility bar does not replace page-specific breadcrumbs. It intentionally suppresses itself on CKM knowledge, organisation-trust, and operational-intelligence paths so `CKMBreadcrumb` remains the authoritative contextual trail there. `server/navigationUtility.test.ts` verifies both the primary global-trail route set and every known page-specific CKM breadcrumb route. It also suppresses itself on the home route to avoid redundant navigational chrome.

## Validation boundary

`pnpm check` passed after the navigation changes. `server/navigationUtility.test.ts` and `server/voiceNavigation.test.ts` pass with five focused assertions, including a visible-fallback state policy. The full database-dependent suite remains subject to the existing database TLS connectivity limitation identified in the Volume I evidence inventory. No migration or database model was required for this Chapter 2 improvement.
