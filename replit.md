# Haki Navigator

Kenya's civic life-navigation platform — a full-stack TypeScript app helping citizens navigate government, legal, healthcare, and business processes.

## Stack

- **Frontend:** React 19 + Vite + Wouter (routing) + Tailwind CSS v4 + shadcn/ui + tRPC client
- **Backend:** Express + tRPC v11 (25+ routers)
- **Database:** PostgreSQL (Replit built-in) via Drizzle ORM
- **Auth:** JWT sessions via `jose` (cookie-based); OAuth callback at `/api/oauth/callback`
- **Storage:** AWS S3 (optional — storage proxy at `/api/storage`)

## How to run

The **Start application** workflow runs the dev server:

```
NODE_ENV=development tsx watch server/_core/index.ts
```

The server listens on port **5000** and serves both the API (`/api/trpc/*`) and the Vite-powered React frontend.

## Key files

| File | Purpose |
|------|---------|
| `server/_core/index.ts` | Express entry point |
| `server/routers.ts` | tRPC router registry (25+ sub-routers) |
| `drizzle/schema.ts` | All PostgreSQL table definitions |
| `drizzle.config.ts` | Drizzle Kit config (dialect: postgresql) |
| `server/db.ts` | DB connection + `upsertUser` helper |
| `server/_core/env.ts` | Environment variable aliases |
| `client/src/App.tsx` | All frontend routes (~60) |
| `client/src/components/AppLayout.tsx` | Unified shell — all pages must use this |

## Environment variables

| Key | Required | Notes |
|-----|----------|-------|
| `DATABASE_URL` | ✅ | Auto-set by Replit PostgreSQL |
| `SESSION_SECRET` | ✅ | Used as JWT cookie signing key |
| `OAUTH_SERVER_URL` | ⚠️ | Only needed for OAuth login flow |
| `VITE_APP_ID` | ⚠️ | Only needed for OAuth login flow |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` / `AWS_BUCKET_NAME` | ⚠️ | Only needed for file uploads |

## Architecture

The app is a **permanently frozen** data-driven platform with 5 architectural pillars:
1. **CKM** — Canonical Knowledge Model (42 entity types in DB)
2. **UDRE** — Universal Decision & Rules Engine
3. **Knowledge Governance** — editorial lifecycle for all data
4. **PCP** — Platform Control Plane
5. **TII** — Trust Intelligence Infrastructure

See `handover.md` for full developer rules, `references/NEXT_SESSION.md` for current implementation status.

## Database schema

Push schema changes to the DB:

```
npx drizzle-kit push --config drizzle.config.ts
```

## User preferences

- Keep the architecture frozen — no new DB tables or engines without EARB review
- Zero hardcoding of civic logic in React/Node.js
- Zero new TypeScript errors (pre-existing errors in KnowledgeBase.tsx and OfflinePacks.tsx are acceptable)
