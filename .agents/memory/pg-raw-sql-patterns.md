---
name: PG raw SQL patterns
description: Patterns for db.execute() in drizzle-orm/node-postgres and MySQL-isms that needed fixing across governance.ts, ops.ts, pcp.ts
---

## db.execute() return type
- MySQL/Drizzle: `const [rows] = await db.execute(...)` — destructures first element of tuple
- PG/Drizzle: `const rows = (await db.execute(...)).rows as any[]` — result has `.rows` property
- Also: `(await db.execute(...))[0]` → `(await db.execute(...)).rows` (no index access on QueryResult)

## db.insert().returning() for new IDs
- MySQL: `const [result] = await db.insert(T).values({...})` → `result.insertId`
- PG: `const [result] = await db.insert(T).values({...}).returning()` → `result.id`

## MySQL functions → PostgreSQL equivalents
| MySQL | PostgreSQL |
|-------|-----------|
| `FIELD(col, 'a','b','c')` | `CASE col WHEN 'a' THEN 1 WHEN 'b' THEN 2 WHEN 'c' THEN 3 ELSE 4 END` |
| `DATE_SUB(NOW(), INTERVAL N DAY)` | `NOW() - INTERVAL 'N days'` |
| `DATE_SUB(NOW(), INTERVAL N MONTH)` | `NOW() - INTERVAL 'N months'` |
| `DATE_FORMAT(col, '%Y-%m')` | `TO_CHAR(col, 'YYYY-MM')` |
| `JSON_CONTAINS(col, JSON_OBJECT(...))` | `col::jsonb @> jsonb_build_object(...)` |
| `onDuplicateKeyUpdate(...)` | `onConflictDoUpdate({ target: T.col, set: {...} })` |
| `LONGTEXT` | `TEXT` |
| `INT AUTO_INCREMENT` | `SERIAL` |
| `ENUM(...)` | `TEXT` |
| `TINYINT(1)` | `BOOLEAN` |
| `ON UPDATE CURRENT_TIMESTAMP` | remove (not supported) |
| `ALTER TABLE ... ADD COLUMN ... AFTER x` | `ALTER TABLE ... ADD COLUMN IF NOT EXISTS ...` (no AFTER) |

**Why:** drizzle-orm/node-postgres (pg driver) vs drizzle-orm/mysql2 have fundamentally different APIs. Every raw SQL call must use PG syntax.

**How to apply:** Any new raw SQL in ops.ts/governance.ts/pcp.ts must use PG syntax. If adding new tables from MySQL migrations, convert with the psql approach below.
