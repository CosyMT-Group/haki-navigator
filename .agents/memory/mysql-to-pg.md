---
name: MySQL to PostgreSQL migration
description: Haki Navigator was imported from Manus (MySQL) and converted to Replit PostgreSQL
---

## Rule
All `mysqlEnum` columns were converted to `text` (not `pgEnum`) to avoid PostgreSQL enum type naming conflicts across 40+ tables.

**Why:** The schema has 40+ tables each with multiple inline `mysqlEnum` columns. Many reuse the same column name (e.g. `status`, `type`, `role`) with different values per table. Defining separate named `pgEnum` types for each would require a unique name per enum — too complex for mechanical migration. Using `text` is behaviorally equivalent since MySQL enums are stored as strings anyway.

**How to apply:** When adding new "enum" columns in this project, use `text("colName").default("val")` with a comment listing allowed values, not `pgEnum`.

## Other key changes made
- `mysqlTable` → `pgTable`
- `int("id").autoincrement().primaryKey()` → `serial("id").primaryKey()`
- `int("col")` (non-PK) → `integer("col")`
- `.onUpdateNow()` removed (MySQL-only; no PostgreSQL equivalent in Drizzle)
- `float` → `real` (though no float columns existed in practice)
- `drizzle-orm/mysql-core` → `drizzle-orm/pg-core`
- `drizzle-orm/mysql2` driver → `drizzle-orm/node-postgres` + `pg`
- `drizzle.config.ts` dialect: `"mysql"` → `"postgresql"`
- `mysql2` removed from `package.json`, `pg` + `@types/pg` added

## Package firewall issues encountered
- `vitest@2.1.9` was blocked → updated to `^3.2.0`
- `fast-xml-parser@5.x` (AWS SDK dep) was blocked → overridden to `^4.5.0` via pnpm overrides
