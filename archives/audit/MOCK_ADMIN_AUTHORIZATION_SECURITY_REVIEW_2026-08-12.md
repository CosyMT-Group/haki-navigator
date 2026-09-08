# Mock-Admin Authorization Bypass — Security Review and Remediation Plan

**Review date:** 2026-08-12  
**Scope:** Read-only static authorization trace across frontend, backend, tRPC/SSE/HTTP entry points, configuration boundaries, feature controls, data effects, and user-facing routes.  
**Protected-state statement:** No source, migration, seed, database state, schema, Supabase history, secret, runtime configuration, deployment configuration, session, or browser state was changed.

## Executive assessment

The mock-admin implementation is a **critical authorization-bypass vulnerability** in the current source. Backend `protectedProcedure` and `adminProcedure` both invoke middleware that replaces a missing authenticated user with `MOCK_ADMIN_USER`, whose role is `admin`. [1] Frontend `useAuth` independently returns a mock administrator and `isAuthenticated: true`, while ignoring the authoritative `auth.me` query result. [2]

The backend bypass is the primary security issue because a caller need not rely on the UI: any unauthenticated request reaching a protected or administrator tRPC procedure receives the mock identity. The impact becomes concrete whenever the database connector is available: at least **25 feature routers** contain protected and/or admin procedure references, including administration of civic content, business/institution data, support records, notices, participation data, platform flags, remote configuration, kill switches, announcements, and experiments. [1] [3]

> **Risk conclusion:** The condition is statically exploitable on any reachable deployment where the tRPC API accepts a request without a valid session and the invoked procedure can reach a writable database. The current database/fallback failures may limit practical reliability of an exploit in this environment; they do not remove the vulnerability because the authorization decision is already bypassed before procedure execution.

| Attribute | Assessment |
|---|---|
| Severity | **Critical** |
| Attack prerequisite | Network access to `/api/trpc`; no valid session required by the vulnerable procedures. |
| User interaction required | None for direct tRPC invocation. |
| Privilege obtained | Mock user `id: 1`, `openId: anonymous-admin`, role `admin`. |
| Principal impacted | Anonymous/invalid-session callers are treated as authenticated administrators. |
| Data/control impact | Read and write exposure across user-scoped data, administrative governance data, system-owner notification, support data, operational configuration, and feature delivery controls. |
| Exploitability confidence | High static confidence; production runtime confirmation intentionally not attempted. |

## Authorization decision flow

```text
Browser or direct HTTP client
        │
        ├── /api/trpc/* ── createContext()
        │                  └── sdk.authenticateRequest(request)
        │                        ├── valid cookie/Bearer session → database user
        │                        └── invalid/missing session → throws → context.user = null
        │
        └── protectedProcedure/adminProcedure
                           └── bypassAuth middleware
                                  └── context.user || MOCK_ADMIN_USER
                                             └── role = admin  ← authorization bypass
```

`createContext` correctly attempts authentication and turns a failure into `user: null`; the later procedure middleware defeats that control by injecting an administrator identity. [4] `adminProcedure` is an alias of the same bypass middleware, and several routers rely on it directly. The `adminRouter` adds a role check, but it also succeeds because the injected user role is `admin`. [1] [5]

## Backend entry points, guards, and affected data

| Entry point / path | Guard path | Affected capability or data class | Exploitability assessment |
|---|---|---|---|
| `/api/trpc/*` | tRPC context → `protectedProcedure` / `adminProcedure` | All registered protected and admin procedures. | **Critical:** direct API caller can bypass without using client UI. |
| `system.notifyOwner` | `adminProcedure` | Owner-directed notification delivery. | High: message abuse/social-engineering and operational noise. [6] |
| `admin.*` | Local `adminProcedure` over bypassed protected procedure | Journey-node inventory, verification requests, feedback status, AI draft acceptance, admin statistics. | Critical: mock role passes explicit local admin check. [5] |
| `pcp.*` administrative mutations | Core `adminProcedure` | Feature flags, remote config, secret-marked config metadata/value writes, kill switches, public announcements, experiments, experiment statistics. | **Critical:** platform behavior and rollout control. [7] |
| `support.admin*` | `adminProcedure` | Ticket/feedback list, resolution, updates, replies. | High: confidential support data and message integrity. |
| `notices.*` administrative operations | `adminProcedure` | Notice administration and publication workflow. | High: public civic-information integrity. |
| `participation.*` administrative operations | `adminProcedure` | Pulse/consultation governance and response handling. | High: civic participation integrity. |
| `businesses`, `institutions`, `resources`, `accessibility`, `analytics`, `cipe`, `partners` admin paths | `adminProcedure` | Directory, institution, resource, accessibility, analytics, consultation, and partner control surfaces. | High: broad content/governance exposure. |
| User-scoped routers such as `journey`, `household`, `profile`, `founder`, `taxonomy`, `notifications`, `support`, `udre` | `protectedProcedure` | User records, journeys, household data, recent/pinned taxonomy, workspace data, notifications, rules, tickets. | High: every unauthenticated caller is mapped to mock `userId: 1`, permitting access/write operations scoped to that identity. |
| `/api/notifications/stream` | Direct `createContext` check | SSE notification stream. | Not bypassed by tRPC middleware; unauthenticated context returns 401. This inconsistency confirms bypass is procedure-layer specific. [8] |
| `/api/oauth/callback` | OAuth code exchange/session issue | Account provisioning and session issuance. | Separate auth surface; no mock-admin injection found here. [9] |
| `/manus-storage/*` | No session guard in proxy | Presigned fetch by caller-supplied storage key using project Forge credential. | Separate high-priority authorization review candidate; not the mock-admin mechanism but a public credentialed API path. [10] |

## Affected router inventory

The table uses static source counts of guard references; it does not infer that every procedure is externally called by the frontend. It establishes that the shared bypass applies to these router modules.

| Router | Protected references | Admin references | Principal impact |
|---|---:|---:|---|
| `accessibility` | 5 | 4 | Accessibility preferences/reports and administration. |
| `admin` | 2 | 13 | Journey/content governance and verification administration. |
| `analytics` | 2 | 7 | Analytics and administrative insight. |
| `businesses` | 3 | 7 | Directory and business administration. |
| `cipe` | 2 | 1 | Civic consultation operations. |
| `ckm` | 5 | 0 | Knowledge-management user operations. |
| `founder` | 13 | 3 | Founder workspace/member/data workflow. |
| `governance` | 21 | 0 | Governance workflows with mock user identity. |
| `household` | 7 | 0 | Household member data. |
| `institutions` | 6 | 6 | Institution data and administration. |
| `journey` | 9 | 0 | User journey actions and completion state. |
| `notices` | 2 | 6 | Notice access and publishing governance. |
| `notifications` | 1 | 0 | User notification state. |
| `offline` | 2 | 0 | Offline-pack user operations. |
| `ops` | 11 | 0 | Operational workflows. |
| `participation` | 8 | 9 | Pulse/consultation response and governance. |
| `partners` | 2 | 4 | Partner management. |
| `pcp` | 1 | 15 | Feature flags, remote config, kill switches, announcements, experiments. |
| `polls` | 1 | 0 | Poll user operations. |
| `profile` | 3 | 0 | Profile read/write. |
| `resources` | 1 | 2 | Resource administration. |
| `situation` | 1 | 0 | Situation-guidance user operation. |
| `support` | 5 | 6 | Support tickets, feedback, admin replies. |
| `taxonomy` | 6 | 0 | User taxonomy pins and recents. |
| `udre` | 9 | 0 | Rule/decision management. |

## Frontend routes, guards, and entry points

All application routes are registered in `App.tsx` without a route-level authorization wrapper. Client visibility therefore relies on each page/layout and, ultimately, the backend procedure guard. [11] The frontend auth hook returns a fixed administrator state, making UI controls, protected layouts, and the Admin menu appear available even if the actual `auth.me` request fails. [2] [12]

| Frontend entry point | Mock-auth effect | Security significance |
|---|---|---|
| `useAuth()` consumers | `isAuthenticated` is always true; mock role is always `admin`. | Client-side gates cannot distinguish anonymous, user, and admin states. |
| `AppLayout` | Shows Admin navigation when `user.role === admin`. | Admin entry is visible to every client using the hook. [12] |
| `DashboardLayout` | Treats mock user as authenticated. | Dashboard guard is non-authoritative. |
| `AdminDashboard`, `AdminCKM`, `AdminFounderRoadmap` | Render/admin-query through mock-auth assumptions. | UI makes high-risk paths discoverable; backend is the decisive exploit path. [13] |
| Journey, profile, household, taxonomy, support, founder, workflow, and business pages | Use `isAuthenticated` to conditionally invoke protected data/mutations. | Mock frontend can trigger protected calls as the injected server identity. |
| Login/logout controls | Logout clears only client cache and reports bypass mode. | Session lifecycle is materially misrepresented to users. [2] |

## Environment, feature flag, and deployment considerations

No environment variable was read or changed. The authorization contract depends on `SESSION_SECRET` or `JWT_SECRET`, `OAUTH_SERVER_URL`, `VITE_APP_ID`, and OAuth/session behavior through `ENV`. [14] The source contains no environment/feature-flag condition that confines the mock-admin bypass to a local development-only mode. The mock identity is unconditional in both server and frontend code. [1] [2]

The Platform Control Plane is especially sensitive: unauthenticated mock-admin access can create/update flags, configuration, kill switches, public announcements, and experiment definitions. Audit history fields use `ctx.user?.id`, which would attribute administrative changes to the fixed mock identity, reducing accountability rather than providing real provenance. [7]

## Remediation plan — not executed

### Phase A: Containment and authorization contract

| Proposed change | Files / boundaries | Expected outcome | Rollback plan |
|---|---|---|---|
| Remove `MOCK_ADMIN_USER` and `bypassAuth` from production procedure construction. | `server/_core/trpc.ts` | `protectedProcedure` rejects absent user with `UNAUTHORIZED`; `adminProcedure` requires a real user and verified admin role. | Restore prior guard only in an explicitly isolated local test fixture; never reintroduce in runtime middleware. |
| Define two separate middleware layers: authenticated-user and administrator-role. | `server/_core/trpc.ts`; router imports only if names change. | Explicit, composable, auditable authorization semantics. | Revert implementation commit if test failures occur; preserve audit test fixtures. |
| Keep `publicProcedure` only for intentionally public endpoints and document every exception. | Root/feature routers. | Public surface becomes deliberate rather than fallback behavior. | Restore a procedure’s public designation only after documented product/security approval. |
| Replace frontend mock identity with `auth.me`-driven state and an explicit unauthenticated/loading/error model. | `client/src/_core/hooks/useAuth.ts`; consumers only where type corrections are necessary. | UI reflects actual session/role state; login/logout semantics become truthful. | Feature-flag a client-only rollout only if real auth state is retained; do not restore admin mock. |

### Phase B: Route and API hardening

| Proposed change | Scope | Validation criterion | Rollback plan |
|---|---|---|---|
| Add a route-level `RequireAuth` and `RequireAdmin` presentation wrapper for admin/owner pages while retaining backend enforcement. | `App.tsx`, layouts, admin routes. | Anonymous page load redirects/shows access boundary; direct tRPC remains independently denied. | Revert route wrapper only if a legitimate public route was incorrectly classified; backend guard remains mandatory. |
| Review storage proxy against an object-level authorization policy or an approved public-key namespace. | `server/_core/storageProxy.ts`, storage metadata contract. | Unauthorized path keys cannot be redeemed; approved public files still resolve. | Disable non-public proxy access or revert policy change with documented public allowlist. |
| Shorten/review session lifetime and `sameSite` policy after compatibility analysis. | `sdk.ts`, `cookies.ts`, OAuth test harness. | Valid session persistence across intended origin contexts, invalidation on logout, CSRF/session tests pass. | Restore last known-safe cookie policy after compatibility verification; never set insecure defaults. |

### Phase C: Data integrity and observability

| Proposed control | Purpose | Validation |
|---|---|---|
| Principal-aware audit events | Record real subject, request correlation ID, procedure, input classification, and outcome. | Audit records map to authenticated IDs; no placeholder identity appears. |
| Authorization-denial telemetry | Alert on anomalous anonymous protected/admin calls and repeated role denials. | Test events reach controlled monitoring sink without secrets in logs. |
| Configuration-change approval log | Require meaningful real actor, reason, before/after, and approval reference for PCP changes. | Flag/config/kill-switch mutations have traceable actor and correlation ID. |
| Rate/abuse controls for public endpoints | Protect public owner-notification-adjacent and storage-facing surfaces. | Negative tests demonstrate throttling and sanitised error responses. |

## Required security test plan

| Test class | Scenario | Expected result after remediation |
|---|---|---|
| Unit | `protectedProcedure` with `ctx.user = null`. | `UNAUTHORIZED`; no handler execution. |
| Unit | `adminProcedure` with real non-admin user. | `FORBIDDEN`; no handler execution. |
| Unit | `adminProcedure` with real admin user. | Allowed only for intended procedure. |
| API integration | Direct unauthenticated tRPC mutation for representative admin, PCP, support, notice, and journey procedures. | Denied before database access/write. |
| API integration | Invalid/expired cookie and invalid Bearer token. | Denied; no mock or fallback principal. |
| API integration | Valid ordinary user invoking own profile/journey/ticket and another user’s resource. | Own permitted action succeeds; cross-user access denied. |
| Browser integration | Anonymous, ordinary-user, and admin navigation. | Admin menu/routes only visible/usable for verified admin; user UI accurately reflects session. |
| Regression | OAuth callback, logout, SSE notification stream, cron identity, and storage-proxy policy. | Existing legitimate flows retained; stream remains session-protected. |
| Audit/monitoring | PCP mutation with admin identity. | Event has real actor, procedure, reason, timestamp, correlation ID; no secret value logged. |

## Go/no-go validation criteria

Implementation must not be approved for production until all protected/admin procedure tests deny invalid sessions, no `MOCK_ADMIN_USER`/`MOCK_USER` runtime path remains, representative direct-tRPC abuse tests pass, real admin roles are sourced from the user record/approved identity provider, and audit/monitoring controls demonstrate a real principal. A staging environment using the intended managed PostgreSQL/Supabase connection is required for final validation.

## Monitoring and incident considerations

Before implementation, preserve a forensic snapshot of affected administrative tables and configuration history under approved operational controls. During rollout, monitor spikes in unauthorized tRPC requests, accesses to admin procedure namespaces, owner-notification attempts, PCP changes, and discrepancies between browser session user and server context user. If evidence of exploitation exists, treat the fixed mock identity (`id 1`, `anonymous-admin`) as a search pivot in audit logs but do not assume it represents a genuine actor.

## Rollback principles

Rollback must restore a previously tested real-authorization release, not the mock-admin bypass. Feature gating may control UI exposure but must never replace server-side authorization. If authentication provider availability causes incidents, fail closed for protected/admin procedures and retain explicitly public procedures only. Revert database changes only through separately approved migration/runbook steps; this remediation plan intentionally makes no database change.

## References

[1]: `server/_core/trpc.ts:10-42` — unconditional mock-admin construction and shared procedure middleware.

[2]: `client/src/_core/hooks/useAuth.ts:4-45` — unconditional frontend mock administrator and disabled logout semantics.

[3]: Static protected/admin router inventory recorded in `security-audit-procedure-counts` evidence; router declarations in `server/routers.ts:49-103`.

[4]: `server/_core/context.ts:11-28`; `server/_core/sdk.ts:258-320` — authentication failure becomes null context user before procedure layer.

[5]: `server/routers/admin.ts:33-39`, `45-78` — local admin role check and privileged data read.

[6]: `server/_core/systemRouter.ts:5-29` — system owner-notification mutation.

[7]: `server/routers/pcp.ts:356-421`, `459-524`, `527-571`, `611-712`, `733-778` — high-impact platform-control operations.

[8]: `server/_core/index.ts:44-78` — direct SSE context authentication check.

[9]: `server/_core/oauth.ts:12-52`; `server/_core/sdk.ts:147-320` — OAuth callback and session authentication.

[10]: `server/_core/storageProxy.ts:4-48` — public storage proxy path.

[11]: `client/src/App.tsx:78-175` — registered route layer.

[12]: `client/src/components/AppLayout.tsx:308-312`, `458-612` — frontend authenticated/admin navigation reliance.

[13]: `client/src/pages/AdminDashboard.tsx:135-189` — representative admin UI queries/mutations.

[14]: `server/_core/env.ts:1-11`; `server/_core/cookies.ts:24-48` — environment and cookie boundary.
