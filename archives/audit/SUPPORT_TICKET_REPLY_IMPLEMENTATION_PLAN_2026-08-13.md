# Support-Ticket Conversation Completion — Single Implementation Plan

**Plan status:** Ready for final implementation approval; no implementation has started.  
**Target:** Repair the existing authenticated user-reply flow in support-ticket threads.  
**Scope boundary:** This plan is limited to the ticket reply composer already rendered at `/support/tickets/:id` and the existing `support_tickets` / `ticket_messages` data model.

## Why this is the selected live-platform function

The support centre can create and list tickets, and the ticket-detail page displays the thread. However, the visible reply composer is nonfunctional: it declares a placeholder mutation, prevents Enter from sending, and renders a Send button without a click handler. The server router has an administrator-reply procedure but no corresponding owner-checked user-reply procedure. This is a contained, user-visible break in an otherwise existing support journey. [1]

The existing schema already provides the required durable structure: a ticket belongs to a user, and every message carries a ticket ID, sender ID, message text, administrator flag, and timestamp. Therefore, **no schema, migration, seed, database-state, RLS, runtime-configuration, secret, or deployment-configuration change is proposed**. [2]

> **Proposed user-facing contract:** An authenticated ticket owner may append a non-empty reply to an `open` or `in_progress` ticket. Replies to `resolved` or `closed` tickets are rejected with a clear state error; the interface disables the composer and explains that the ticket is no longer open for replies. A caller never receives another user’s ticket or adds a message to it.

## Exact implementation surface

| File | Proposed change | Deliberate non-change |
|---|---|---|
| `server/routers/support.ts` | Add a protected `replyToTicket` mutation. Validate a positive ticket ID and trimmed non-empty message. Fetch the ticket with both `id` and `ctx.user.id`; reject a non-owner/nonexistent ticket without inserting a message. Permit replies only for `open` / `in_progress`; insert an existing `ticketMessages` row with `senderId = ctx.user.id` and `isAdminMessage = false`; return success. | Do not edit table definitions, change ticket ownership, create a message table, add notifications, alter admin procedures, or change ticket status automatically. |
| `client/src/pages/TicketDetail.tsx` | Replace the placeholder `createTicket` mutation with `support.replyToTicket`. Add one `handleSend` function that trims input, calls the reply mutation, clears on success, and refetches/invalidate the ticket query. Wire Send click and unmodified Enter to this handler; keep Shift+Enter for a newline. Disable the composer while pending and for resolved/closed tickets; show concise success/error feedback and an explanatory closed-thread message. | Do not add a new page, redesign the support UI, replace the message layout, or add client-side persistence. |
| `server/support.reply.test.ts` | Add focused Vitest coverage using a mocked database and a caller context patterned after `server/auth.logout.test.ts`. | Do not alter global test configuration or unrelated tests. |
| `HANDOVER.md` and `todo.md` | Record actual implementation result, exact test outcomes, and checkpoint only after approval and completion. | Do not modify unrelated backlog items. |

No change is required to `drizzle/schema.ts`, migration folders, Supabase resources, or `server/routers.ts`; the support router and relevant tables are already present and registered.

## Server-side behavior and authorization contract

| Scenario | Expected server behavior | Security/property requirement |
|---|---|---|
| No authenticated user | Reject before database work with `UNAUTHORIZED`. | Matches the shared `protectedProcedure` guard. |
| Owner replies to an open/in-progress ticket | Insert exactly one existing `ticket_messages` row with the correct ticket ID, authenticated sender ID, trimmed text, and `isAdminMessage = false`. | No new data model; no status mutation. |
| Caller targets another user’s ticket | Reject as `NOT_FOUND` without returning ticket details or inserting a message. | Prevents cross-user ticket enumeration and modification. |
| Ticket is resolved or closed | Reject with `CONFLICT` (or the project’s existing equivalent state error) and do not insert. | Prevents silent re-opening or inconsistent support workflow semantics. |
| Message is empty after trimming | Reject at input validation and do not insert. | Prevents blank thread entries. |
| Administrator replies | Existing `adminReply` behavior remains unchanged. | Keeps roles and audit semantics intact. |

The planned implementation must use the current authenticated context user rather than a client-supplied user identifier. It must fetch ownership before the insert rather than relying on a ticket ID alone.

## Required automated tests

`server/support.reply.test.ts` will mock `getDb()` and use `appRouter.createCaller()` with explicit contexts. The test file must cover the following cases.

| Test | Assertion |
|---|---|
| Owner reply succeeds | One message insert occurs with `ticketId`, context `user.id`, trimmed message text, and `isAdminMessage: false`; success response is returned. |
| Anonymous reply fails | Caller with `ctx.user = null` receives `UNAUTHORIZED`; database insert is not called. |
| Foreign ticket is not writable | Ticket lookup returns no owner-matching ticket; caller receives `NOT_FOUND`; insert is not called. |
| Resolved/closed reply is rejected | A matching non-replyable ticket produces the selected state error; insert is not called. |
| Whitespace-only message is rejected | Input validation fails; insert is not called. |
| Existing admin reply remains intact | Either retain an existing targeted test or add one assertion that the user-reply work does not change `adminReply`’s `isAdminMessage: true` path. |

The implementation validation commands will be:

```bash
pnpm vitest run server/support.reply.test.ts
pnpm check
```

`pnpm check` is expected to continue reporting the known three out-of-scope civic-poll export errors in `server/seeds/polls.ts`. The support-reply change must introduce **no additional** TypeScript error. Existing TypeScript failures are not authorization to modify the civic-poll contract in this scope.

## Acceptance criteria

| Criterion | Acceptance condition |
|---|---|
| Visible flow works | On `/support/tickets/:id`, an authenticated owner of an open/in-progress ticket can send a reply using Send or Enter; the message appears after the request completes. |
| Safe composer behavior | Shift+Enter creates a newline; blank text, pending state, and resolved/closed tickets cannot submit. |
| Clear state | A resolved/closed ticket shows why the composer is unavailable; mutation errors are visible without clearing the user’s unsent text. |
| Ownership is enforced | A user cannot append to another user’s ticket, and the server does not disclose that ticket’s contents through the reply path. |
| Data model remains stable | The existing `support_tickets` and `ticket_messages` tables are used unchanged; no migration or direct database intervention occurs. |
| Regression coverage passes | The focused server suite passes and no new type error appears beyond the three documented civic-poll errors. |
| Scope discipline | Diff is limited to the two implementation files, one new focused test, handover/tracker documentation, and generated checkpoint metadata. |

## Dependencies and non-goals

The work depends only on the current support schema, registered router, shared protected procedure, and existing tRPC client. It does not depend on the unapproved RLS implementation, civic-poll migration repair, Data API containment, or runtime-connection repair.

This scope does **not** add end-user ticket reopening, live updates, email/SMS notifications, attachments, ticket categorization, a dashboard, new routes, new tables, message deletion, or a redesign. If product owners later want replies to reopen resolved tickets, that is a separate workflow-policy decision and must not be inferred from this implementation.

## Deployment and rollout approach

This is an additive code-and-test release without a database migration. After implementation, save a checkpoint, run the focused suite and type check, and visually exercise a representative ticket thread in preview only if the current database path can support it. Because the environment currently reports a separate PostgreSQL SSL/fallback issue, automated mocked tests are the required proof for this scope; a failed managed-database preview must be reported as an existing platform dependency rather than worked around.

Publishing remains a user-controlled action. If the implementation is later approved and verified, the project owner can publish the checkpoint through the management interface. No environment switch, secret update, schema application, or direct Supabase operation is part of this release.

## Monitoring and rollback

No new telemetry is proposed. During post-release observation, review existing server and browser-console logs for `support.replyToTicket` errors, unexpected `NOT_FOUND`/state-error rates, and 5xx database failures. The success signal is a normal owner-reply flow with no increase in support-thread retrieval errors.

Rollback is code-only. If the new reply path causes a regression, restore the checkpoint immediately preceding the approved implementation. No database rollback is required because the existing `ticket_messages` table is unchanged; messages already submitted remain valid support records and must not be deleted. Do not compensate for an error by weakening ownership checks, reintroducing the placeholder `createTicket` path, altering RLS, or deleting any schema object.

## Final approval statement requested

If acceptable, provide one final approval in this form:

> “I explicitly approve the narrowly scoped support-ticket conversation completion: add the owner-checked existing-ticket reply mutation, wire the existing `/support/tickets/:id` composer, and add focused regression tests. Do not modify schemas, migrations, seeds, database state, RLS, runtime configuration, secrets, deployment configuration, or unrelated functionality.”

## Evidence references

[1]: `audit/PLATFORM_FUNCTIONALITY_RESTORATION_BACKLOG_2026-08-13.md` and `client/src/pages/TicketDetail.tsx:28-137` — confirmed visible unfinished ticket-reply flow.

[2]: `server/routers/support.ts:8-155`, `drizzle/schema.ts:1322-1353`, and `server/auth.logout.test.ts:1-62` — existing support contract, data model, and test-caller convention.
