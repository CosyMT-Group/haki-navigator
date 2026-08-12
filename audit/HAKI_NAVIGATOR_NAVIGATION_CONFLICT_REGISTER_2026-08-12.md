# HAKI Navigator Navigation Conflict Register

| ID | Severity | Competing elements / symptom | Cause and evidence | Recommendation | Confidence |
|---|---|---|---|---|---|
| NAV-01 | High | `/pulse/create` is a literal client target but has no route; users can be sent to Not Found. | Static target scan; `App.tsx:170-171` registers only `/pulse` and `/pulse/:slug`. | Recover the original creation-flow contract before registering, redirecting, or removing the target. | High |
| NAV-02 | High | `/workspace` is a literal client target but has no route. | Static target scan; no matching route in `App.tsx:78-175`. | Identify whether it should reach `/personal-workspace`, a profile tab, or a retired surface before change. | High |
| NAV-03 | Medium | `ParticipationDetail` is imported but unreachable; legacy `/participation/:slug` redirects to CIPE instead. | `App.tsx:42`, `147-149`; `ParticipationDetail.tsx:27-332`. | Preserve the page pending original workflow evidence; decide whether CIPE superseded it or whether a new canonical route is required. | High |
| NAV-04 | Medium | Business/profile navigation retains legacy targets such as `/ask-haki`, `/news`, `/saved`, `/dashboard`, and `/business-directory`. | Prior functional restoration audit; literal/static scans. | Trace each label to a surviving canonical destination or formally retire it in a separately approved UI change. | High |
| NAV-05 | Low | `/journeys` and `/my-journeys` represent one destination. | `App.tsx:102-106` redirects `/journeys` to `/my-journeys`. | Retain as intentional backward-compatible alias; document it. | High |
| NAV-06 | Low | `/participation` and `/participation/:slug` redirect to CIPE. | `App.tsx:144-149`. | Retain as intentional canonicalization unless product ownership requires a separate Pulse flow. | High |
| NAV-07 | Medium | Civic IA exposes CIPE, Polls, Pulse, Official Consultation, notices, and Home ribbons with partly overlapping terminology. | Routes `App.tsx:137-171`; Home/CIPE screenshots. | Define product-level canonical roles and cross-links before consolidating. | Medium |
| NAV-08 | Medium | Some screenshot breadcrumbs render as “Current page,” reducing orientation. | Visual evidence on `/notices`, `/cipe`, and `/archetypes`. | Trace shared breadcrumb configuration and use route metadata in a separately approved accessibility/navigation task. | Medium |
| NAV-09 | Medium | Dense header search, notification, emergency, guide, and primary nav controls compete at desktop width. | Home and civic screenshots show compressed/overlapping visual hierarchy. | Conduct responsive interaction measurement; prioritize responsive overflow and focus-order review. | Medium |

> No route, menu, redirect, breadcrumb, or layout was changed in this audit.
