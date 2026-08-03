---
name: Missing ops/pcp/gov tables
description: The ops_*, pcp_*, gov_* tables are not in drizzle/schema.ts; they exist only in MySQL migration SQL files and must be pushed to the DB manually via psql conversion.
---

## Situation
`drizzle/schema.ts` only covers the main app tables. Three groups of admin/operational tables exist only as MySQL migration files:

- `drizzle/0007_knowledge_governance.sql` → creates `gov_sources`, `gov_evidence`, `gov_versions`, `gov_verification_metadata`, `gov_verification_history`, `gov_editorial_tasks`, `gov_audit_trail`, `gov_quality_scores`, `gov_change_flags`, `gov_import_jobs`, `gov_knowledge_edges`
- `drizzle/0008_operational_intelligence.sql` → creates all `ops_*` tables (~12 tables)
- `drizzle/0010_platform_control_plane.sql` → creates all `pcp_*` tables (~7 tables)

## How to recreate them (if DB is reset)
1. Run the MySQL→PG conversion script (`/tmp/convert_and_run.js` pattern)
2. Execute converted SQL via `psql "$DATABASE_URL" -f /tmp/<file>.pg.sql`
3. For `gov_versions` specifically: LONGTEXT must be manually changed to TEXT before running
4. For ALTER TABLE ... AFTER: remove the AFTER clause (PostgreSQL doesn't support column ordering in ALTER TABLE)
5. The `gov_*` tables also need: `ALTER TABLE ckm_organisations/ckm_workflows/etc. ADD COLUMN IF NOT EXISTS currentVersionId INTEGER` and `lifecycleStatus TEXT NOT NULL DEFAULT 'draft'`

## Key conversion rules (MySQL → PG)
- Backticks → remove
- `INT AUTO_INCREMENT PRIMARY KEY` → `SERIAL PRIMARY KEY`
- `integer PRIMARY KEY AUTOINCREMENT NOT NULL` → `SERIAL PRIMARY KEY`
- `ENUM(...)` → `TEXT`
- `TINYINT UNSIGNED` → `SMALLINT`
- `JSON` → `JSONB`
- `DATETIME` → `TIMESTAMP`
- `ON UPDATE CURRENT_TIMESTAMP` → remove
- `DEFAULT (datetime('now'))` → `DEFAULT CURRENT_TIMESTAMP`
- MySQL-style INDEX inside CREATE TABLE → skip or run as separate CREATE INDEX

**Why:** drizzle-kit push only handles schema.ts. These tables are treated as raw SQL migrations and must be applied separately. Do NOT add them to schema.ts unless you also update all the raw SQL router code to use Drizzle ORM.
