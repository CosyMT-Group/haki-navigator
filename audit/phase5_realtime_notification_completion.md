# Phase 5 Notification & Notices Enhancement — Completion Note

## Scope

Phase 5 addressed the missing real-time notification dispatchers for civic receipts, trusted notices, and other user-scoped platform notifications. The implementation is additive: `platform_notifications` remains the durable source of truth, the existing tRPC polling contract remains intact, and the realtime path only accelerates delivery of newly persisted events.

## Implemented dispatch path

The new `server/_core/realtimeNotifications.ts` module provides a per-user in-process listener registry. `publishCivicNotification` now inserts the canonical platform notification and dispatches the returned persisted row only after the database write succeeds. Poll response receipts, Community Pulse receipts, and trusted notice publication already use this shared publisher, so they now fan out through the same dispatcher without creating separate notification pipelines.

The HTTP bootstrap now exposes an authenticated `/api/notifications/stream` Server-Sent Events endpoint. It authenticates through the existing request context, subscribes only the authenticated user ID, emits a ready event and periodic heartbeat, dispatches notification events, and removes the listener when the request or response closes. Unauthenticated requests receive a 401 response.

The client `NotificationContext` opens the stream only for authenticated users. Incoming events are merged into local state, existing notification and unread-count queries are invalidated, and the user receives an in-app toast. The existing eight-second polling remains as a recovery and durable-sync fallback.

## Verification

| Check | Result |
|---|---|
| Type checking | Passed with `pnpm check`. |
| Realtime dispatcher unit/integration suite | Passed: 2 tests. |
| Existing civic participation and notification suite | Passed: 6 tests. |
| Combined Phase 5 focused run | Passed: 2 test files, 8 tests. |
| Production build | Passed for Vite client and esbuild server bundle. |
| Diff whitespace check | Passed with `git diff --check`. |

## Safeguards and limitations

The dispatcher refuses invalid or anonymous recipient IDs, isolates listener failures, and removes listeners on connection closure. The SSE channel does not replace durable retrieval; a reconnect or polling cycle still recovers events. The current implementation is process-local, so multi-instance deployments require a shared pub/sub adapter or sticky delivery layer before claiming cross-instance realtime guarantees. Large client/server bundles remain an existing optimization warning rather than a Phase 5 failure.

## Status

**Phase 5 Notification & Notices System Enhancement: complete for the current single-process deployment model.** Before horizontal scaling, add a shared event broker or equivalent cross-instance fan-out mechanism and retain the same per-user authorization boundary.

## References

[1]: ../server/_core/realtimeNotifications.ts "Realtime notification dispatcher"
[2]: ../server/_core/civicNotifications.ts "Durable civic notification publisher"
[3]: ../server/_core/index.ts "Authenticated SSE notification stream"
[4]: ../client/src/contexts/NotificationContext.tsx "Client realtime notification integration"
[5]: ../server/realtimeNotifications.test.ts "Realtime dispatcher regression suite"
