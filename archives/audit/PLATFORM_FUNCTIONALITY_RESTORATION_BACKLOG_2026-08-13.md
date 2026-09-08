# Platform Functionality Restoration Backlog

**Review date:** 2026-08-13  
**Scope:** Read-only refresh of unfinished platform sections, disconnected user actions, and restoration candidates.  
**Implementation status:** No product behavior, route, component, server procedure, schema, migration, seed, data, secret, runtime configuration, or deployment configuration changed during this review.

## Purpose and review boundaries

The platform contains substantial route, page, router, schema, and component coverage, but several visible controls terminate in absent routes, local-only state, or unfinished server contracts. This backlog distinguishes **confirmed broken functionality** from preserved advanced-capability candidates. It does not infer that an unmounted component should be exposed, nor that a local control should be made persistent without an existing data contract.

The current user-facing build is also constrained by the unresolved civic-poll type contract: `server/seeds/polls.ts` imports three absent Drizzle exports, so TypeScript validation remains blocked. The user-approved RLS Option A work remains documentation-only and is not included in this functionality backlog.

## Current platform-functionality assessment

| Area | Current functional state | Evidence | Restoration classification |
|---|---|---|---|
| Support ticket conversations | Ticket history and creation work, but the ticket-detail reply box cannot send a message. The page reuses ticket creation as a placeholder, disables submission flow, and has no send handler; the server lacks an end-user reply procedure. | `TicketDetail.tsx:28-38, 118-137`; `server/routers/support.ts`. | **Confirmed visible unfinished flow.** |
| Community Pulse creation | Two visible controls navigate to unregistered `/pulse/create`, although a `participation.createPulse` capability exists. | `PulseInbox.tsx:33-39, 81-87`; prior functional restoration inventory. | **Confirmed broken route/action.** |
| Saved Searches | Header heart button has an accessibility label but no route, callback, or state mutation. A client-only platform context contains local search/saved-item helpers. | `AppLayout.tsx:431-440`; `UserPlatformContext.tsx`. | **Confirmed no-op with local-only candidate state.** |
| Business workspace navigation | Profile dropdown and sidebar link to `/workspace`, `/news`, `/saved`, and `/dashboard`; these destinations are not registered as generic routes. The restored Ask HAKI button is now correctly in-page and is not part of this gap. | `BusinessProfile.tsx:304-315, 346-368, 387-405`; `App.tsx`. | **Confirmed navigation dead ends.** |
| Business save/follow | Visible profile actions change local React state and toasts rather than a known persistence contract. | Prior restoration inventory R-06. | **Confirmed disconnected actions; persistence contract required.** |
| Notice follow/reminder/helpfulness | Notice saving is server-backed; the other persistent-sounding controls are component-local state and have no matching user-facing procedures. | Prior restoration inventory R-07; `NoticeDetail.tsx`; `server/routers/notices.ts`. | **Confirmed disconnected actions; backend contract required.** |
| Accessibility barrier report | The call-to-action renders with no click handler. A server mutation exists but requires target data the current hub does not collect. | `AccessibilityHub.tsx:224-242`; prior restoration inventory R-13. | **Confirmed blocked by missing capture contract.** |
| Civic polls | Active routed experience uses in-memory poll state while the seed expects an absent durable-table contract; three missing exports block TypeScript. | `server/seeds/polls.ts`; `server/routers/polls.ts`; civic-poll contract investigation. | **Confirmed build and data-authority blocker.** |
| User archetype directory | Database tables and data exist, but the active router serves an in-memory catalogue. | Prior restoration inventory R-09; civic/migration evidence. | **Confirmed data-authority divergence.** |
| Advanced modules and routers | Components such as `Business360IntelligencePanel`, `AIChatBox`, `EmergencyEngine`, and four registered router families lack a confirmed active user surface. | Prior restoration inventory and dead/stale register. | **Preserve pending intent/ownership evidence.** |
| Data-dependent platform flows | The server logs a PostgreSQL SSL failure and then starts a PGlite fallback with seed behavior, so preview function cannot certify the managed Supabase data path. | Current server logs; `server/db.ts`. | **Platform reliability dependency; separately scoped infrastructure work.** |

## Prioritized restoration roadmap

The ranking balances user impact, evidence confidence, existing-contract reuse, and dependency risk. It intentionally places contract/infrastructure blockers ahead of cosmetic or speculative new surfaces.

| Priority | Candidate | User impact | Existing evidence and smallest plausible scope | Dependency / approval boundary | Recommended decision |
|---|---|---|---|---|---|
| **P0** | Civic-poll data-contract repair | Build assurance and poll trust are blocked. | Restore the historical five-table civic-poll contract only through a forward-only governed migration, matching Drizzle declarations and persistence-aware router behavior. | Migration governance, schema, Supabase state, and seed approval required. | **Do not implement under a general UI scope.** Complete after explicitly approved migration-governance work. |
| **P0** | Managed database runtime reliability | Live data assurance and persistent workflows cannot be certified while PostgreSQL fails and PGlite fallback seeds state. | Confirm and repair the managed server-to-Supabase connection and production initialization behavior. | Runtime configuration, connection, and seed behavior approval required. | **Separate infrastructure scope.** Do not mask this with new UI fallback behavior. |
| **P1** | Support-ticket reply completion | Users can see a conversation composer but cannot reply. | Add an end-user ticket-message mutation using the existing ticket/message model, wire the send/Enter flow, and add authorization/thread tests. | Application code and tests; schema change appears unnecessary but must be verified before implementation. | **Recommended first user-facing implementation candidate.** |
| **P1** | Community Pulse creation recovery | “Create a Pulse” and empty-state CTA terminate at an unregistered route. | Trace `participation.createPulse` input and historical parent; register/recover the smallest existing creation surface only if the data contract is confirmed. | Product-input and code/UI approval; may need moderation/authorization policy review. | **Recommended next discovery-and-repair scope.** |
| **P1** | Saved-search experience | A global header affordance is visibly inert. | Either connect it to the existing client-local history experience with honest scope labelling, or establish a durable saved-search contract. | Code/UI approval; persistence needs separate data-contract decision. | **Small safe UX candidate if limited to existing local state.** |
| **P1** | Accessibility barrier-report intake | The platform promises a report channel without a usable capture path. | Recover the target/context form contract for the existing `accessibility.submitReport` procedure; avoid invented sentinel targets. | Product/UX and code approval; form semantics must be specified. | **High civic value, blocked by a missing UI contract.** |
| **P2** | Business-profile navigation and engagement | Several profile links dead-end; Save/Follow may mislead users about persistence. | Map each link to an existing destination or remove/relabel only after product ownership decides the intended workspace/news/saved/dashboard experience. | Navigation/product approval; save/follow needs persistence-contract review. | **Bundle as one evidence-led directory-navigation scope.** |
| **P2** | Notice engagement completeness | Follow, reminder, and helpfulness controls are local-only while save persists. | Design/prove subscription, reminder, and feedback procedures before wiring controls. | Data model, notification, and code approval may be required. | **Do not turn local state into claims of persistence.** |
| **P2** | Database-backed archetype directory | Current display can diverge from seeded managed data. | Reconnect the authoritative source only after managed database runtime and migration status are verified. | Runtime/database and code approval. | **Defer until platform data path is reliable.** |
| **P3** | Advanced unmounted components and routers | Possible hidden investment, but no confirmed user journey. | Trace owners, historical mounts, dynamic imports, and external consumers before exposing, deleting, or rebuilding. | Product-ownership approval. | **Preserve; do not implement speculatively.** |

## Recommended implementation sequence

The platform should not attempt a broad “finish everything” pass. The evidence supports a dependency-aware sequence.

1. **Resolve the data/runtime foundations under separate approval.** The civic-poll contract and managed database connection are prerequisite to certifying data-driven platform behavior, but they require schema/runtime authority and are not general frontend work.
2. **Restore the support ticket reply flow as the first bounded user-facing capability.** It is visible, demonstrably nonfunctional, and likely reuses existing ticket/message tables without a new data model.
3. **Recover the Pulse creation path only after verifying the existing mutation’s required input and moderation contract.** This directly resolves a prominent navigation dead end without inventing a new participation system.
4. **Choose a deliberate saved-search and business-navigation product contract.** Reconnecting inert controls is useful only if destinations or state are honest and recoverable.
5. **Design the accessibility barrier-report form and notice engagement policies.** These flows should be completed only with their required capture, notification, and persistence semantics.
6. **Defer advanced/unmounted capability exposure.** No user-facing route or new feature should be created merely because a component or router already exists.

## Suggested next approval choices

| Choice | Narrow proposed scope | Expected artifacts | Not included |
|---|---|---|---|
| **A. Support conversation completion** | Repair user replies in existing ticket threads. | One guarded server mutation, ticket-detail send wiring, focused authorization/behavior tests, handover update. | No migration, no new support data model, no RLS implementation, no notification system. |
| **B. Pulse creation contract recovery** | Read-only trace followed by an explicitly approved existing-contract route/form restoration. | Input/ownership map, route decision, focused tests if implementation is later approved. | New civic-poll schema, new moderation system, invented data fields. |
| **C. Platform navigation triage** | Restore or truthfully label the smallest verified destinations for Saved Searches and business-profile links. | Route/action map, implementation plan, targeted UI tests. | New dashboards, news system, or durable bookmarks without a contract. |
| **D. Accessibility barrier-report design** | Define the existing mutation’s required target/context capture contract and a minimal accessible form plan. | UX/data-contract specification and validation plan. | Fake target IDs, anonymous report assumptions, schema changes without approval. |
| **E. Civic-poll and runtime foundation package** | Separately govern the historical schema repair and managed database runtime reliability. | Approved migration/governance plan and staging validation protocol. | Unreviewed direct migration/history/configuration changes. |

## Preservation constraints

The RLS Option A plan, all migration-governance controls, Option B, further Data API consumer analysis, and the four older unchecked tracker items remain outside this platform-functionality review. The currently known three civic-poll TypeScript errors remain unresolved and intentionally unchanged. Any implementation begins only after a user selects and explicitly approves one of the bounded scopes above.

## Evidence references

[1]: `audit/FUNCTIONAL_RESTORATION_INVENTORY_2026-08-12.md` — prior functional map, restoration ledger, and preserved dependencies.

[2]: `audit/HAKI_NAVIGATOR_DEAD_STALE_UNFINISHED_REGISTER_2026-08-12.md` — static unfinished/candidate classification.

[3]: `client/src/components/AppLayout.tsx:431-440`, `client/src/pages/BusinessProfile.tsx:304-405`, `client/src/pages/PulseInbox.tsx:33-87`, `client/src/pages/AccessibilityHub.tsx:224-242`, and `client/src/pages/TicketDetail.tsx:28-137` — current static confirmation of visible actions and route gaps.

[4]: `audit/MANAGED_SUPABASE_MIGRATION_HISTORY_AND_CIVIC_POLL_CONTRACT_2026-08-12.md` and `audit/OPTION_A_SERVER_MEDIATED_CONTAINMENT_PREPARATION_PLAN_2026-08-13.md` — preserved database/runtime and security constraints.
