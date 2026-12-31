# Deployed application — canonical Supabase connectivity contract

## Canonical target

- Project: `haki-navigator-application`
- Ref: `lgrcqxsclmxgytifyrew`
- Runtime database: Supabase-managed PostgreSQL only.

## Required server-side environment

| Variable | Required | Purpose |
|---|---|---|
| `NODE_ENV` | yes | Must be `production` in production |
| `SUPABASE_PROJECT_REF` | yes | Must equal `lgrcqxsclmxgytifyrew` in staging and production |
| `CANONICAL_DATABASE_URL` | yes | Server-only PostgreSQL URL for the canonical project |
| `PORT` | platform | Render-assigned listening port |
| `SESSION_SECRET` | yes | Application session/JWT secret |

The exact PostgreSQL connection string must be copied from the Supabase project's Connect panel for the chosen network/pooler mode. Do not paste credentials into source code, GitHub issues, client variables, screenshots or logs.

## Required application behaviour

1. Validate project reference in every deployed environment, not only production.
2. Validate PostgreSQL scheme and Supabase host/pooler identity.
3. Ignore generic `DATABASE_URL` and all legacy provider variables.
4. Never instantiate PGlite outside explicit isolated test mode.
5. Refuse to report readiness until a real query to canonical PostgreSQL succeeds.
6. Keep one canonical pool for normal queries. If LISTEN/NOTIFY needs a session connection, it must use a compatible session endpoint for the same project and credentials, not another database.
7. Fail closed on connection failure; do not serve a misleading empty application.
8. Never expose the database URL, user, host or password in client responses or logs.

## Readiness and smoke-test requirements

The implementation must provide:
- Liveness: process is running; no database details.
- Readiness: real canonical DB query succeeds, expected project reference matches, required schema contract is satisfied.
- Safe diagnostic metadata: application version/commit, environment, readiness state and correlation ID only.
- A staging smoke test that calls a non-sensitive database-backed endpoint through the deployed app URL and validates the expected response shape and known fixture/source record.
- A negative test with missing/wrong project URL proving the app refuses readiness and never falls back.

## Render configuration checklist

Set the variables in the Render service's private Environment settings. Do not commit a populated `.env` file.

- `SUPABASE_PROJECT_REF=lgrcqxsclmxgytifyrew`
- `CANONICAL_DATABASE_URL=<secret>`
- `NODE_ENV=production`
- `SESSION_SECRET=<independent high-entropy secret>`

Use the Render start command from the reviewed build output. Confirm that the selected Supabase pooler supports the app's prepared statements and LISTEN/NOTIFY requirements. Confirm outbound network access and TLS.

## Evidence required before release

- Render service name and deployment commit.
- Redacted environment-variable presence report (never values).
- Database readiness check result.
- Canonical project-ref match.
- One real tRPC read from the deployed origin.
- No PGlite or alternate database runtime.
- Database role and privileges reviewed.
- Startup and connection retry logs free of credentials.
- Rollback and restore procedure documented.

This contract is a specification. It does not assert that Render is configured or that a deployment has been performed.
