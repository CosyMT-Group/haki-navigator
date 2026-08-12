# Mock-Admin Authorization Attack Surface Ledger

| Surface | Authentication expectation | Actual current code path | Impact | Severity | Evidence |
|---|---|---|---|---|---|
| Public browser UI | Anonymous user should see public-only controls. | `useAuth` returns admin mock and authenticated state. | Admin navigation and protected actions presented to all clients. | High | `client/src/_core/hooks/useAuth.ts:4-45` |
| tRPC protected procedure | Valid session/user required. | Missing/invalid session becomes null context, then mock admin injected. | User-scoped reads/writes execute as `userId 1`. | Critical | `server/_core/context.ts:14-21`; `server/_core/trpc.ts:30-42` |
| tRPC admin procedure | Valid session plus verified admin role required. | Same mock middleware makes role `admin`; direct-core admin procedures lack independent role validation. | Broad administrative read/write/control access. | Critical | `server/_core/trpc.ts:11-42` |
| Admin router | Verified administrator required. | Local role gate passes injected mock role. | Journey/content governance administration. | Critical | `server/routers/admin.ts:33-39` |
| PCP feature/config/control plane | Verified operator/admin required. | Core admin guard admits mock. | Flags, remote config, kill switches, announcements, experiments. | Critical | `server/routers/pcp.ts:356-778` |
| Support administration | Verified support admin required. | Core admin guard admits mock. | Ticket/feedback disclosure, updates, replies. | High | `server/routers/support.ts:90-151` |
| Civic content/participation admin | Verified civic moderator/admin required. | Core admin guard admits mock. | Notice, consultation, response, partner/institution governance. | High | Procedure inventory in security review. |
| SSE notifications | Valid session required. | Direct context check denies null context. | Narrower than tRPC; no mock injection. | Informational | `server/_core/index.ts:44-78` |
| OAuth callback | Valid authorization code/state required. | No mock use discovered. | Separate account/session surface. | Informational | `server/_core/oauth.ts:12-52` |
| Storage proxy | Object-level access policy expected. | Caller-supplied key obtains Forge presign redirect without session check. | Potential object access depending on backend key policy. | High candidate | `server/_core/storageProxy.ts:4-48` |

## Exploit path narrative

An unauthenticated HTTP client can call an admin/protected tRPC procedure directly. Context authentication fails or is absent, producing `ctx.user = null`. The shared bypass middleware substitutes `MOCK_ADMIN_USER`, and the procedure continues. If it is a router-local admin guard, its `ctx.user.role !== "admin"` check succeeds. If the data connector is reachable, the handler can execute reads and mutations. This is a server-side authorization failure, not merely a UI mock or client-side routing flaw.
