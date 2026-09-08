# Phase 6 Unified UX and Phase 5 Dispatcher Audit

## Executive conclusion

The current navigation structure is broadly functional and already has a single `NAV_CONFIG` driving the desktop header, mobile sheet, and persistent mobile bottom bar. The civic destinations are reachable, and the route aliases preserve backward compatibility. However, the unified experience is only partial: `/cipe` is the canonical Participation destination while `/participation` is an alias, `/pulse` is routable but not present in the primary navigation registry, and `/notices` combines three separate data surfaces rather than one unified notification stream.

The Phase 5 dispatcher audit is positive for authenticated, database-backed civic events. Polls, Survey/Community Pulse submissions, and subscribed Notice publication all reach the canonical `publishCivicNotification` helper, persist to `platform_notifications`, and dispatch to user-scoped realtime listeners. Anonymous submissions correctly receive durable receipts without a user-scoped realtime event because there is no authenticated recipient. The audit also found a critical unresolved security issue: the notification list, unread-count, read/unread, archive, and delete procedures are still public and do not filter or mutate by `ctx.user.id`.

## Phase 6 navigation audit

| Area | Verified state | Assessment |
|---|---|---|
| Desktop header | Driven by `NAV_CONFIG`; includes Participation (`/cipe`), Polls & Surveys (`/polls`), and Notices (`/notices`). | Functional and centralized. |
| Mobile sheet | Iterates over the same `NAV_CONFIG`. | Parity is good. |
| Persistent mobile bar | Uses `MOBILE_BOTTOM_NAV_HREFS` and resolves entries through `NAV_CONFIG`; contains Home, Services, Participation, Polls, plus Emergency. | Functional, but Notices is not a persistent bottom-bar destination. |
| Participation route | `/cipe` renders the canonical CIPE hub; `/participation` redirects to `/cipe`; `/participation/:slug` redirects to `/cipe/:slug`. | Backward-compatible alias; no separate Survey page. |
| Poll route | `/polls` and `/polls/:slug` both render `PollsHub`. | Reachable, but detail ownership remains inside the hub rather than a dedicated route component. |
| Notices route | `/notices` renders `NoticeInbox`; `/notices/:slug` renders `NoticeDetail`. | Functional, but the inbox contains split platform, statutory, and organization-analytics data paths. |
| Pulse route | `/pulse` and `/pulse/:slug` are routable. | Not in `NAV_CONFIG`; discoverability depends on CIPE/Pulse links. |
| Automated coverage | Navigation test checks only `/cipe`, `/polls`, `/notices`, and the exact four-entry mobile list. | Coverage is thin for redirects, route ownership, deep links, accessibility, and full desktop/mobile parity. |

The principal Phase 6 UX decision is whether `/pulse` should become a first-class navigation destination or remain a detail surface under Participation. The current implementation implicitly chooses the latter but does not encode that relationship in the shared registry or breadcrumbs.

## Phase 5 cross-module dispatcher verification

| Civic module | Trigger audited | Durable write | Realtime dispatch | Result |
|---|---|---|---|---|
| Polls | Authenticated canonical poll response | `civicPollResponses`, receipt, and `platform_notifications` | User-scoped `poll_response_receipt` event via SSE dispatcher | Passed |
| Surveys / Community Pulse | Authenticated `participation.submitResponse` response | `participationResponses`, answer rows, receipt, and `platform_notifications` | User-scoped `participation_response_receipt` event via SSE dispatcher | Passed |
| Notices | Admin publishes a notice with matching subscription | Notice publication, review event, and `platform_notifications` per subscribed recipient | User-scoped `notice_published` event via SSE dispatcher | Passed |
| Anonymous civic submission | Poll or Community Pulse response without authenticated user | Durable response and receipt | No realtime user event, correctly because no authenticated recipient exists | Expected limitation |
| Organization announcement telemetry | View/read/click/time-spent tracking | `organization_announcement_events` | Not a civic notification dispatcher; correctly remains analytics telemetry | Separate path |

The focused verification added for this audit passed two tests: one test covered authenticated Polls and Survey/Community Pulse receipts, and one covered subscribed Notice publication. The combined navigation and realtime suite passed **3 test files and 5 tests**, alongside passing type checking and `git diff --check`.

## Critical remaining tasks

### 1. Repair notification authorization before production

The highest-priority task is to make notification reads and mutations user-scoped. `getUnreadCounts` and `listNotifications` currently operate over all `platform_notifications` rows, while `markRead`, `markUnread`, `delete`, and `archive` mutate by notification ID or category without checking ownership. These procedures must become authenticated, add `userId = ctx.user.id` predicates, and define an explicit policy for public/demo fallback data. This is both a privacy and data-integrity requirement.

### 2. Complete unified navigation semantics

Decide whether `/pulse` is a first-class destination or a child surface of `/cipe`. If it remains a child, add explicit route metadata, breadcrumbs, and consistent links from the Participation hub. If it becomes first-class, add it to `NAV_CONFIG`, mobile navigation policy, and the navigation contract tests. Notices should also be considered for the mobile bottom bar or a persistent unread affordance because it is currently available in the mobile sheet but not the persistent five-slot bar.

### 3. Strengthen route contract testing

Add tests for `/participation` and `/participation/:slug` redirects, `/polls/:slug`, `/notices/:slug`, `/pulse/:slug`, query-tab preservation such as `/notices?tab=business`, and desktop/mobile registry parity. Add accessibility checks for keyboard focus, visible active states, and the emergency modal exception.

### 4. Decide how realtime behaves in multi-instance deployments

The SSE dispatcher is process-local. Before horizontal scaling, introduce a shared pub/sub or equivalent cross-instance event broker. Until then, retain the durable query polling fallback and document the single-process guarantee.

### 5. Resolve anonymous delivery expectations

If anonymous poll or survey participants need realtime receipt delivery, add a signed, expiring session-channel mechanism with strict possession proof. Do not use raw session tokens as unrestricted notification recipient identifiers. If anonymous realtime is not required, document the durable receipt-only behavior explicitly in the UI.

### 6. Unify the `/notices` data model at the UX boundary

The current Notice Inbox is a unified shell over three data sources: platform notifications, statutory notices, and organization analytics. This is acceptable as an interim design, but the product should clearly distinguish “notifications,” “trusted notices,” and “analytics” in route metadata and unread semantics. In particular, statutory unread state is not delivered through the realtime SSE channel and continues to rely on query polling.

### 7. Remove or govern demo and fallback claims

The Polls and Community Pulse fallback paths are labelled illustrative, which is correct. Remaining sample notices, CIPE scenarios, and organization announcement claims need source verification or stronger demo labels before production publication.

## References

[1]: ../client/src/components/AppLayout.tsx "Shared navigation registry and mobile navigation"
[2]: ../client/src/App.tsx "Client route composition and civic aliases"
[3]: ../server/routers/polls.ts "Canonical Polls response and receipt flow"
[4]: ../server/routers/participation.ts "Survey/Community Pulse response and receipt flow"
[5]: ../server/routers/notices.ts "Notice publication and subscription fan-out"
[6]: ../server/_core/civicNotifications.ts "Durable civic notification publisher"
[7]: ../server/_core/realtimeNotifications.ts "User-scoped realtime dispatcher"
[8]: ../server/_core/index.ts "Authenticated SSE notification stream"
[9]: ../client/src/contexts/NotificationContext.tsx "Client notification polling and realtime integration"
[10]: ../server/routers/notifications.ts "Notification list, unread, and mutation procedures"
[11]: ../server/phase5CivicDispatchAudit.test.ts "Cross-module Phase 5 dispatcher audit test"
[12]: ../server/navigationRegistry.test.ts "Existing navigation registry contract test"
