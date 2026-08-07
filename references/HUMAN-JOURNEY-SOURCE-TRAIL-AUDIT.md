# Human Journey Source Trail & Guidance-State Audit

**Date:** 7 August 2026
**Route tested:** `/journey/template/2?preview=1`
**Component:** `client/src/components/JourneyReadinessPanel.tsx`

## Delivery-gate review

The delivery-gate report accurately described the existing journey integrations, the reusable readiness panel, the staged scope, the validation baseline, and the remaining CKM/data gaps. The Professional source-trail claim required one additional edge-case check: source fields can be absent in valid workflow fixtures and must not be converted into a fabricated source label.

## Source-trail audit

The panel aggregates workflow-level `sourceReferences` and step-level `officialUrl` or `provenanceSource` values. Professional guidance displays up to eight source entries as external links when the value is an HTTP URL. If no source URL is available, it now displays an explicit unavailable message instructing the person to verify with the responsible institution. No source entry is created from a null or undefined field.

The audit found and corrected one anomaly. The shared label-normalization helper previously converted missing source values into the fallback text `Required document`, which was misleading in the Professional source trail. Null and undefined values are now filtered before normalization. The corrected UI shows the honest message `No source URL is available for this journey yet` for the tested fixture.

## Guidance-state test matrix

| Level | Expected state | Observed result |
|---|---|---|
| Quick | First action and essential requirements remain visible; deeper detail is reduced. | Passed. The control became active and the journey remained selected. |
| Standard | Normal citizen path is shown. | Passed. The control returned to the standard state without reload or state loss. |
| Detailed | Support points, contacts, and risk/recovery guidance appear when data exists. | Passed. The Kenya Police Station support point appeared; no risk panel appeared because the fixture has no risk data. |
| Professional | Source trail and institutional context are shown; missing sources remain explicit. | Passed after fix. The source trail remained active and correctly showed the honest unavailable state. |

All four controls use `aria-pressed`, remain visible at the tested desktop viewport, and transition in place without navigation or data refetch. The selected journey and readiness metrics persisted across every transition.

## Validation

`pnpm check` passed, `git diff --check` passed, and the reusable skill validator passed. The earlier delivery-gate build and test results remain valid: the production build passed, and the timeout-sensitive backend tests passed when run with an explicit 30-second Vitest timeout.

## Remaining source gap

The tested seeded journey does not currently expose a source URL in its workflow or step data. This is now represented honestly in the Professional state. The appropriate follow-up is CKM source enrichment and freshness review; the UI does not manufacture a URL or imply official verification where none exists.
