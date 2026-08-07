# End-to-End Journey and Notification Badge Validation

**Date:** 7 August 2026
**Scope:** `JourneyReadinessPanel`, notification counters, mobile/desktop route rendering, automated tests, TypeScript, and production build.

## Executive result

The end-to-end validation passed for the current JourneyReadinessPanel and notification-counter implementation. The Journey Preview route rendered at both 390×844 and 1440×900, and its DOM exposed the readiness panel plus all four guidance levels: Quick, Standard, Detailed, and Professional. Notices and Business Directory rendered at both viewport sizes with the intended red versus amber counter treatments.

## Automated validation

| Gate | Result | Interpretation |
|---|---|---|
| Full automated suite with default command | 296/300 tests passed; 4 existing timeout-sensitive tests failed at the repository’s 5-second default | No assertion failure was reported. The failures were `journey.listTemplates`, intent classification, PEL execution, and PEL integration verification. |
| Timeout-sensitive baseline rerun | 39/39 tests passed across 4 files with `--test-timeout 30000` | Confirms baseline latency rather than a JourneyReadinessPanel or badge regression. |
| TypeScript | Passed with `pnpm check` | No type errors. |
| Production build | Passed with `pnpm build` | Existing large-client-bundle warnings remain: approximately 3.2 MB client JavaScript and 1.6 MB server bundle. |
| Whitespace and credential hygiene | Passed | No whitespace errors or credential patterns in the current diff. |

## Viewport and route matrix

| Route | 390×844 mobile | 1440×900 desktop | Visual result |
|---|---:|---:|---|
| `/` | Passed | Passed | CIPE `10` and public-notice `15` counters red; Directory `3` amber; no clipping in the fresh single-run captures. |
| `/notices` | Passed | Passed | General `2` and Gazette `15` red; Business `3` amber; content and filters fit the viewport. |
| `/directory` | Passed | Passed | Header and announcement `3` counters amber/orange; hero, search, and controls fit cleanly. |
| `/journey/template/2?preview=1` | Passed | Passed | Readiness panel, metrics, and all four guidance controls render without overflow. |

An initial batch screenshot attempt produced 404 visuals even though the server and DOM returned 200/real route content. Fresh single-run Chromium profiles with a 10-second virtual-time budget produced matching valid DOM and screenshots, so the earlier captures were classified as stale headless artifacts rather than application failures.

## JourneyReadinessPanel verification

The panel’s mobile layout uses a two-column guidance-control grid and preserves the bottom navigation. The desktop layout uses four columns with clear active-state styling. DOM checks confirmed all four controls are present, and interactive browser checks confirmed state transitions do not navigate, reload, or lose the selected journey.

The source trail also passed its negative-data check. When the tested workflow has no `officialUrl` or `provenanceSource`, Professional guidance displays an explicit unavailable message rather than a fabricated source label. The null/undefined normalization fix is included in the current working tree.

## Notification-counter verification

The intended semantic color mapping is preserved across shared navigation, homepage, and route-specific views. CIPE/poll counters and general/public/Gazette notice counters are red. Business Directory counters are amber/orange. The counters remain legible at both tested viewports and are not clipped by their cards, tabs, hero, or bottom navigation.

## Remaining caveats

The repository’s default five-second test timeout is too short for four pre-existing backend integration-style tests; the explicit 30-second rerun passed all 39 targeted tests. The build continues to warn about large bundles. The local CKM journey fixture has no source URL, so the Professional state correctly shows an unavailable-source message; CKM source enrichment remains a data follow-up rather than a UI assumption.
