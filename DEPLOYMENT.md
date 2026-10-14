# Deployment

HAKI Navigator is a standard Node.js + PostgreSQL app. It runs on any host
that can run a Node process and reach a Postgres database — no
platform-specific build step, no vendor SDK tying it to one provider.

## 1. Provision a PostgreSQL database

Any Postgres 14+ works: a managed instance (Supabase, Neon, RDS, Render,
...) or a self-hosted server. Get its connection string.

## 2. Set environment variables

Required:

- `DATABASE_URL` — the Postgres connection string from step 1.
- `SESSION_SECRET` — generate with:
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
  The server refuses to start without this set.

Everything else in `.env.example` is optional; see that file and
`CLAUDE.md`'s "Architecture" section for what each one enables.

## 3. Install, migrate, build

```
pnpm install
pnpm db:push        # applies drizzle/migrations/ to DATABASE_URL
pnpm build          # vite build (client) + esbuild (server) -> dist/
```

## 4. Run

```
NODE_ENV=production pnpm start     # node dist/index.js
```

The server listens on `PORT` (default `3000`) on `0.0.0.0`. Put it behind
any reverse proxy / load balancer that terminates TLS and forwards
`X-Forwarded-Proto` — the session cookie's `Secure`/`SameSite` logic
(`server/_core/cookies.ts`) reads that header to detect HTTPS.

**If you deploy behind a reverse proxy/load balancer**, also set Express's
`trust proxy` (e.g. `app.set("trust proxy", 1)` for exactly one hop, in
`server/_core/index.ts`) — it is currently unset (`false`), which means
`req.ip` is always the proxy's own IP, not the real client's. That matters
because the login/register/password-reset rate limiter
(`server/_core/index.ts`) keys on `req.ip`: with `trust proxy` off behind a
proxy, every client behind it shares one rate-limit bucket (one abusive
client can lock everyone else out); set naively to `true` (trust
everything), it can be spoofed via `X-Forwarded-For`. Set it to the exact
number of trusted hops in front of the app, not a blanket `true`.

## Zero-downtime / rolling deploys

The app is stateless per-instance (sessions are signed JWTs, not
server-side session storage) except for:

- The Postgres connection pool, re-established per instance on boot.
- A cross-instance event bus over Postgres `LISTEN`/`NOTIFY`
  (`server/_core/eventBus.ts`) for realtime features — reconnects
  automatically with backoff, exposed via a health check.
- An in-process per-user cache with a short TTL (`server/_core/cache.ts`),
  invalidated via the same event bus so multiple instances stay consistent.

Multiple instances behind a load balancer work as long as they all share
the same `DATABASE_URL` and `SESSION_SECRET`.

## Database migrations in production

```
DATABASE_URL="<prod-connection-string>" pnpm db:push
```

Run this from a trusted machine/CI step with network access to the
database, before starting instances on a new schema version. Migrations in
`drizzle/migrations/` are plain, version-controlled SQL — review them like
any other code change before applying to production.

## Backup / restore

Use your Postgres provider's own backup mechanism (e.g. Supabase's
point-in-time recovery, or `pg_dump`/`pg_restore` for self-hosted). This
app does not implement its own backup tooling — there is nothing
proprietary in the schema that would require one.

```
pg_dump "$DATABASE_URL" -Fc -f backup.dump
pg_restore -d "$NEW_DATABASE_URL" backup.dump
```

Always restore to a fresh/scratch database and verify before pointing a
real deployment at it.

## Migrating off the current managed Postgres host

1. Take a verified backup of the current database (`pg_dump` above, or the
   provider's own export).
2. Provision the destination Postgres instance.
3. Restore the backup there; run `pnpm db:push` if the destination is on an
   older schema version than `drizzle/migrations/` expects.
4. Point a staging deployment at the new `DATABASE_URL` and verify the app
   end-to-end (login, a few core flows) before changing production.
5. Only then update production's `DATABASE_URL` and redeploy.

This repo does not perform step 4/5 automatically, and nothing in this pass
touched the live database's schema or data — this is a procedure, not
something already executed.

## What's optional vs required

| Variable | Required? | Enables |
|---|---|---|
| `DATABASE_URL` | Yes | Everything — app won't start without a reachable Postgres. |
| `SESSION_SECRET` | Yes | Session signing — app refuses to start without it. |
| `OPENAI_API_KEY` | No | Ask HAKI / CIPE / situation AI features. |
| `AWS_ACCESS_KEY_ID` + friends | No | Confidential task-evidence file uploads (not yet wired to a UI). |
| `OAUTH_SERVER_URL` + `VITE_OAUTH_PORTAL_URL` | No | Legacy external OAuth sign-in button. Local email/password auth works with neither set. |
| `VITE_ANALYTICS_ENDPOINT`/`WEBSITE_ID` | No | Self-hosted Umami analytics snippet. |
| `PORT` | No | Defaults to 3000. |

`.replit` is Replit's own optional dev-environment file. It is not read by
anything outside Replit and can be deleted if you don't use Replit.
