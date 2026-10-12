# HAKI Navigator

Civic/life-navigation platform for Kenya (government, legal, healthcare,
education, business formation, emergency services). React 19 + wouter +
tRPC + Drizzle + Tailwind 4 on the frontend, Express + tRPC + PostgreSQL on
the backend.

## Running locally

```
pnpm install
cp .env.example .env   # fill in DATABASE_URL and SESSION_SECRET at minimum
pnpm dev                # http://localhost:3000
```

`pnpm check` runs the TypeScript compiler. `pnpm test` runs the Vitest suite
(uses an embedded PGlite fixture database, not your real DATABASE_URL — see
"Database" below). `pnpm build && pnpm start` runs a production build.

## Architecture: independently operable, no mandatory vendor

This app does not require any specific hosting platform, and the only
**mandatory** external dependency is a PostgreSQL database. Everything else
below is optional and the app degrades gracefully (clear error on the
specific feature, not a crash) when unconfigured.

### Authentication

Real, self-contained email/password auth (`server/routers/localAuth.ts`,
`server/_core/password.ts`): registration, login, logout, and password
reset, all backed by the app's own `users` table. Passwords are hashed with
Node's built-in `scrypt` (memory-hard KDF, no external dependency). Sessions
are signed JWTs (`server/_core/sdk.ts`, using `jose`) stored in an httpOnly
cookie, keyed on `SESSION_SECRET` — an app-owned secret, not tied to any
platform account.

A legacy **optional** external-OAuth sign-in path still exists
(`server/_core/oauth.ts`, `server/_core/sdk.ts`'s `OAuthService`) for
Google/Apple/Microsoft sign-in via a hosted OAuth portal. It is inert unless
both `OAUTH_SERVER_URL` (server) and `VITE_OAUTH_PORTAL_URL` (frontend) are
explicitly set — the "Continue with Google / Apple / Microsoft" button on
`/login` only renders when configured, and `getLoginUrl()`
(`client/src/const.ts`) falls back to the local `/login` page otherwise.
This talks to a specific RPC contract (`webdev.v1.WebDevAuthPublicService`)
that only the originating AI-dev platform's auth service implements — it is
not a generic OAuth2 integration point. **It was kept rather than removed**
because whether any live user accounts were created through it couldn't be
verified without direct production database access during this pass (see
"Known gaps" below) — removing it blind risked locking out real users with
no password set. If a query confirms zero non-local accounts, this file and
`server/_core/oauth.ts` can be deleted outright.

Rate limiting on `auth.login`/`auth.register`/`auth.requestPasswordReset`/
`auth.resetPassword` (10 requests / 15 min per caller) plus a general API
rate limiter are wired in `server/_core/index.ts`. CSRF is mitigated by
`SameSite` cookies plus the absence of any permissive CORS middleware (a
cross-origin JSON POST can't complete its preflight), not a separate CSRF
token — there was nothing to add here, not an oversight.

The server refuses to start if `SESSION_SECRET` (or the `JWT_SECRET` alias)
is unset — an empty signing secret would make every session forgeable.

### Database

Plain PostgreSQL via `pg`/Drizzle (`server/db.ts`) — no Supabase SDK, no
proprietary client. Works against any Postgres 14+ host. Drizzle migrations
live in `drizzle/migrations/`; run them with `pnpm db:push`. Tests always
run against an embedded PGlite fixture (`HAKI_TEST_MODE=true`, set
automatically by `vitest.config.ts`), never your real database.

`DATABASE_URL` is the variable to set going forward. `CANONICAL_DATABASE_URL`
is kept as a deprecated alias for backward compatibility — but the
resolution is **not** a plain "prefer `DATABASE_URL`, else fall back"
(`server/db.ts`, `server/_core/eventBus.ts`): some hosting platforms
auto-inject their own `DATABASE_URL` pointing at a *different*, often
incompatible database (this project's original platform auto-injects a
MySQL connection string, not Postgres, into `DATABASE_URL` — which is the
whole reason `CANONICAL_DATABASE_URL` was introduced historically). So both
variables are checked and whichever one actually parses as a `postgres://`
URL wins, preferring `DATABASE_URL` when both qualify. **If you deploy
anywhere that auto-sets its own `DATABASE_URL`, explicitly override it
yourself with your real connection string** — don't rely on the fallback
alone to protect you, since a plausible-but-wrong Postgres URL in
`DATABASE_URL` would still win over a correct `CANONICAL_DATABASE_URL`.

The `supabase/migrations/` directory contains historical SQL from when
Supabase CLI was used to apply migrations against the managed database —
it's plain SQL, not a dependency on Supabase's auth/storage/realtime/edge
functions (none of those are used anywhere in this codebase). Row-Level
Security policies in `drizzle/migrations/*rls*.sql` are standard Postgres
RLS, portable to any Postgres host.

### AI assistant features (optional)

"Ask HAKI", CIPE drafting assistance, and situation guidance
(`server/_core/llm.ts`) call an OpenAI-compatible chat completions API.
Set `OPENAI_API_KEY` (your own key) to enable them; `LLM_API_BASE_URL` can
point at any other OpenAI-compatible provider instead of the real OpenAI
API. Unconfigured, these specific features throw a clear "not configured"
error — the rest of the app is unaffected.

This used to proxy through a specific AI-dev platform's hosted gateway
(`forge.manus.im`, keyed by `BUILT_IN_FORGE_API_KEY`) — that proxy is gone;
the wire format is the same (OpenAI-compatible), so only the base URL and
key source changed.

### File storage (optional, not yet wired to any UI)

Confidential task-evidence uploads (`server/routers/founder.ts`,
`server/storage.ts`) use S3-compatible object storage via your own AWS
credentials (`AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` /
`AWS_REGION` / `S3_BUCKET_NAME`, or any S3-compatible provider via
`S3_ENDPOINT`). As of this pass there is still no client-side UI calling
`storagePut` — the schema/backend/download-auth plumbing is ready, upload
is not wired to a page yet. Previously also proxied through the AI-dev
platform's storage gateway; now uses the already-installed
`@aws-sdk/client-s3`/`@aws-sdk/s3-request-presigner` directly.

### Other integrations (all explicit, user-owned, optional)

- **M-Pesa** (`server/payments/mpesa.ts`) and **Stripe** — real third-party
  payment providers, configured with your own merchant credentials. Not
  platform-tied; left unchanged.
- **Self-hosted Umami analytics** (`client/index.html`) — only loads if
  `VITE_ANALYTICS_ENDPOINT`/`VITE_ANALYTICS_WEBSITE_ID` are set.
- **Leaflet + OpenStreetMap/Nominatim** for the location map — free, keyless,
  no account of any kind.

### Removed in this pass

Five modules that proxied through the AI-dev platform's "Forge" gateway and
had **zero callers anywhere in the app** (verified before deletion, not
assumed): `server/_core/dataApi.ts`, `heartbeat.ts` (an unused
cron-job-registration client — no job was ever actually created through
it; no `/api/scheduled/*` route exists), `imageGeneration.ts`,
`voiceTranscription.ts`, and `map.ts` (a server-side geocoding proxy; the
client-side map was already rebuilt on Leaflet/OSM in an earlier pass).
Also removed: a weak session secret (`JWT_SECRET = "use-session-secret-placeholder"`)
that was committed in plaintext in `.replit`'s shared environment block.

### Deployment

No Replit/Manus-specific requirement remains in the runtime. The server
reads `PORT` (defaults to 3000) instead of a hardcoded port, and the only
required env vars are `DATABASE_URL` and `SESSION_SECRET`. `.replit` is
Replit's own optional dev-environment config — harmless if present, not
read by anything outside Replit, safe to delete if you don't use Replit at
all. See `DEPLOYMENT.md` for the full runbook.

### Known gaps / external actions still needed

1. **Verify whether any production user accounts were created via the
   legacy OAuth path** (non-`local_`-prefixed `openId`) before deciding to
   delete `server/_core/oauth.ts` and the OAuth-sync fallback in
   `sdk.ts`'s `authenticateRequest`. A direct read-only query against the
   production database was blocked by this environment's permission
   classifier during this pass; run it yourself or grant DB access to
   finish this.
2. **Rotate the database credential and session secret.** Both were
   pasted into this chat in an earlier turn and must be treated as
   compromised per your own instruction. This requires your Supabase (or
   new Postgres host) dashboard — not something achievable from here.
3. **No email provider is configured anywhere.** Password-reset links are
   real, secure, single-use tokens, but are only ever returned directly
   to the caller in non-production mode (clearly labeled as a dev
   stand-in) — nothing sends an actual email yet. Pick a provider
   (Postmark, SES, Resend, ...) when you're ready to wire it up.
4. **AI/storage features need your own keys** to keep working
   (`OPENAI_API_KEY`, `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY`) — see
   above.
