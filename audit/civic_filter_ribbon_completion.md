# Additive Civic Category Ribbon Enhancement

## Scope

This enhancement adds horizontal category ribbons with count badges to the existing Public Participation and Public Notice Board panels. The existing panel dimensions, list structure, footer links, routing, and visual hierarchy remain intact. The rendered list continues to show at most three rows; the ribbon changes only the category selection and visibility of those rows.

## Public Participation

The panel now combines the existing CIPE consultation feed with the canonical poll catalog. It exposes additive categories for All, Polls, Surveys, Consultations, Hearings, Petitions, and Research. Counts are derived from the returned consultation and poll records, not hardcoded display values. Selecting a category filters the existing list in place. Past or closed records receive an `Inactive` label and muted marker; future records receive an amber marker and an `Opens` label.

## Public Notice Board

The home-notices procedure now accepts the backward-compatible optional input `{ includeHistory: true }`. The existing no-input call remains supported. History mode returns up to 100 published records and annotates each record with `boardCategory` and `boardStatus`. Categories include Notices, Gazette, Ministries, Counties, Agencies, and State Corps. Status values are `active`, `inactive`, or `upcoming`; inactive records remain visible and are explicitly labelled. The panel uses history mode for total-count badges while retaining the existing three-row display.

## Verification

| Check | Result |
|---|---|
| Type checking | Passed with `pnpm check`. |
| Civic ribbon regression suite | Passed: 2 tests. |
| Notice backward-compatibility check | Passed: default call remains valid and history mode exposes board metadata. |
| Poll and consultation source check | Passed: both feeds return records for additive count derivation. |
| Production build | Passed for Vite client and esbuild server bundle. |
| Diff validation | Passed with `git diff --check`. |

## Remaining tasks

The category classifier currently uses source names, authority labels, counties, and notice categories. For production-grade reporting, administrators should maintain explicit authority-type taxonomy values on every notice source. The home panels intentionally remain limited to three visible rows; a future enhancement may add an expanded category view on the full `/cipe` and `/notices` pages.
