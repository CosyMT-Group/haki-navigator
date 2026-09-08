# Mock-Admin Authorization Remediation — Approved Change Plan

**Approval date:** 2026-08-12  
**Implementation scope:** Remove the mock-administrator runtime identity in the shared tRPC procedure layer and frontend authentication hook, then add focused authorization-guard regression tests.  
**Approved exclusions:** No migration, seed, database-state, schema, Supabase migration-history, secret, runtime-configuration, or deployment-configuration changes.

## Purpose and security contract

The existing runtime code grants anonymous callers a fixed user with the `admin` role. This remediation restores a fail-closed authorization contract. Public procedures remain publicly callable. A protected procedure requires a real authenticated user, while an administrator procedure requires a real authenticated user whose stored role is `admin`.

| Procedure type | Context user | Expected outcome |
|---|---|---|
| `publicProcedure` | Present or absent | Handler may run; unchanged by this work. |
| `protectedProcedure` | Absent | Reject with tRPC code `UNAUTHORIZED`; handler must not run. |
| `protectedProcedure` | Present | Handler may run with the authentic context user. |
| `adminProcedure` | Absent | Reject with tRPC code `UNAUTHORIZED`; handler must not run. |
| `adminProcedure` | Present with a role other than `admin` | Reject with tRPC code `FORBIDDEN`; handler must not run. |
| `adminProcedure` | Present with role `admin` | Handler may run with the authentic context user. |

## Exact changes

| File | Approved change | Deliberate non-change |
|---|---|---|
| `server/_core/trpc.ts` | Delete the fixed `MOCK_ADMIN_USER` and `bypassAuth` middleware. Define real-user and administrator-role guard middleware that issue `UNAUTHORIZED` and `FORBIDDEN` errors as specified above. | Leave `publicProcedure`, context creation, OAuth/session handling, routers, database helpers, and environment behavior unchanged. |
| `client/src/_core/hooks/useAuth.ts` | Delete `MOCK_USER`. Derive `user`, `loading`, `error`, and `isAuthenticated` from `trpc.auth.me.useQuery()`. Invoke `trpc.auth.logout.useMutation()` and invalidate the `auth.me` cache after a successful logout. | Do not add route wrappers, change navigation, alter login URL behavior, or create a substitute frontend identity. |
| `server/authorizationGuards.test.ts` | Add isolated Vitest coverage for anonymous protected access, anonymous administrator access, non-administrator denial, and administrator success. | Do not invoke the database, edit router implementations, or add fixture data. |
| `HANDOVER.md` | Record implementation results, validation command outcomes, known unrelated TypeScript blockers, and the rollback position. | Do not modify prior audit evidence or migration documentation. |

## Implementation sequence

The shared tRPC guards will be changed first so every current protected and administrator procedure receives the restored server-side contract. The frontend hook will then consume the existing `auth.me` and `auth.logout` procedures as its sole source of session truth. Finally, a self-contained guard-only test will confirm the required denial and success cases without contacting PostgreSQL or modifying state.

## Validation criteria

The remediation is complete only when all criteria below are met.

| Validation activity | Passing condition |
|---|---|
| Focused authorization test | `pnpm vitest run server/authorizationGuards.test.ts` exits successfully and asserts `UNAUTHORIZED`, `FORBIDDEN`, and admin success. |
| Static mock-path check | The active server and frontend auth files no longer contain `MOCK_ADMIN_USER`, `MOCK_USER`, `anonymous-admin`, or a bypass that assigns a user when `ctx.user` is absent. |
| Type check | `pnpm check` introduces no new TypeScript errors. The existing four unrelated errors in `server/seeds/polls.ts` and `client/src/components/HomeNoticePanel.tsx` may remain and must be reported separately. |
| Scope verification | File changes are limited to this plan, the two authorized runtime files, the new focused test, `HANDOVER.md`, and `todo.md`; no prohibited database/configuration artifacts change. |
| Preview behavior | Anonymous preview users no longer receive administrator navigation or an authenticated state solely from the auth hook. Any resulting sign-in prompts are the intended fail-closed behavior. |

## Rollback procedure

Rollback must restore a previously checkpointed version of the project rather than reintroduce a mock identity. If the real authentication provider has a compatibility incident, protected and administrator procedures must continue to fail closed; only procedures intentionally designated as public may remain reachable.

1. Stop further code changes and preserve relevant test output and server logs.
2. Restore the prior checkpoint through the project version history, or revert the remediation commit while retaining the new security-test evidence where operationally feasible.
3. Run the focused guard test and `pnpm check` again, recording the outcome and the known unrelated baseline errors.
4. Investigate the authentication-provider or session defect separately. Do not compensate by adding a fallback user, elevating a user role, changing database data, or modifying secrets/configuration under this approval.

## Monitoring and follow-up

This narrowly scoped work does not add telemetry or alter audit storage. After a separately approved deployment, operations should monitor anonymous protected/admin procedure denials and use the former fixed identifier `anonymous-admin` only as a historical-log search pivot. Broader work such as route-level client gates, storage-proxy object authorization, session-policy review, and persistent audit telemetry remains outside this approval.
