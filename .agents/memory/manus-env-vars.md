---
name: Manus platform env vars
description: Haki Navigator was built on Manus; several env vars are Manus-specific and optional on Replit
---

## Rule
Manus-specific env vars gracefully degrade to empty strings — the app runs without them on Replit.

**Why:** The app was built on the Manus AI platform which provided OAuth infrastructure. On Replit, those services are unavailable but the app still loads because `createContext` catches authentication errors and sets `user = null`.

## Env var map

| Var | Manus purpose | Replit equivalent |
|-----|--------------|------------------|
| `JWT_SECRET` | JWT cookie signing | `SESSION_SECRET` (already set; `env.ts` uses it as primary) |
| `OAUTH_SERVER_URL` | Manus OAuth endpoint | Not needed unless implementing login |
| `VITE_APP_ID` | Manus app registration | Not needed |
| `OWNER_OPEN_ID` | Manus owner identity | Not needed |
| `BUILT_IN_FORGE_API_URL` | Manus AI/Forge API | Not needed |
| `BUILT_IN_FORGE_API_KEY` | Manus AI/Forge API key | Not needed |
| `DATABASE_URL` | MySQL connection | Auto-set by Replit PostgreSQL |

## Key modification
`server/_core/env.ts` — `cookieSecret` now reads `SESSION_SECRET ?? JWT_SECRET` so the Replit-managed secret works without any extra setup.
