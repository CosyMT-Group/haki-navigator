#!/usr/bin/env node
/**
 * Apply one raw-SQL migration file from drizzle/migrations to the database.
 *
 * Why this exists: HAKI's raw SQL migrations (0030+) are not tracked by
 * drizzle-kit's journal, and `autoMigrateDatabase` only runs when
 * DATABASE_AUTOPROVISION=true (deliberately off for production, so serving
 * traffic never triggers schema changes). That left applying one reviewed
 * migration to production as an ad-hoc affair.
 *
 * It also fixes a real trap found the hard way: naively splitting a migration
 * on ";" breaks whenever a `--` comment contains a semicolon, feeding comment
 * prose to Postgres as SQL ("syntax error at or near ..."). This strips
 * line comments BEFORE splitting.
 *
 * Deliberate choices:
 * - Uses a raw pg Client, never getDb(), so there is no chance of triggering
 *   seeding/autoprovision side effects.
 * - Connects on the session-mode port when the URL is a Supabase
 *   transaction-mode pooler, since some DDL and all LISTEN work needs it.
 * - Prints each statement and its timing, then re-reads the resulting indexes
 *   so the outcome is verified rather than assumed.
 * - Does NOT record migration state anywhere, matching how 0030+ already
 *   work; every statement should therefore be idempotent (IF NOT EXISTS).
 *
 * Usage:
 *   node scripts/apply-sql-migration.mjs 0097_platform_notifications_indexes.sql [--dry-run]
 */
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ override: true, quiet: true });

const fileArg = process.argv[2];
const dryRun = process.argv.includes("--dry-run");

if (!fileArg) {
  console.error("Usage: node scripts/apply-sql-migration.mjs <file.sql> [--dry-run]");
  process.exit(1);
}

const filePath = path.resolve(process.cwd(), "drizzle", "migrations", fileArg);
if (!fs.existsSync(filePath)) {
  console.error(`Migration not found: ${filePath}`);
  process.exit(1);
}

const rawUrl = process.env.CANONICAL_DATABASE_URL || process.env.DATABASE_URL;
if (!rawUrl || !/^postgres(ql)?:\/\//i.test(rawUrl)) {
  console.error("No PostgreSQL CANONICAL_DATABASE_URL/DATABASE_URL found in environment.");
  process.exit(1);
}
// Session mode for DDL safety against a transaction-mode pooler.
const connectionString = rawUrl.includes(".pooler.supabase.com:6543")
  ? rawUrl.replace(":6543", ":5432")
  : rawUrl;

/**
 * Strip `--` line comments, then split on ";". Comments are removed first
 * precisely because they may legitimately contain semicolons.
 * Note: this intentionally does not attempt to parse dollar-quoted bodies or
 * block comments -- if a future migration needs those, run it directly rather
 * than making this script cleverer and more fragile.
 */
function parseStatements(sql) {
  const withoutComments = sql
    .split("\n")
    .map((line) => {
      const idx = line.indexOf("--");
      return idx === -1 ? line : line.slice(0, idx);
    })
    .join("\n");
  return withoutComments
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
}

const sql = fs.readFileSync(filePath, "utf8");
const statements = parseStatements(sql);

if (sql.includes("$$") || sql.includes("/*")) {
  console.error("Refusing to run: file contains dollar-quoting or block comments, which this simple parser does not handle safely.");
  process.exit(1);
}

console.log(`Migration: ${fileArg}`);
console.log(`Target host: ${new URL(connectionString).host}`);
console.log(`Statements parsed: ${statements.length}`);
statements.forEach((s, i) => console.log(`  [${i + 1}] ${s.replace(/\s+/g, " ").slice(0, 110)}`));

if (dryRun) {
  console.log("\n--dry-run: nothing was executed.");
  process.exit(0);
}

const tableMatch = sql.match(/ON\s+(?:public\.)?"?([a-zA-Z0-9_]+)"?/);
const tableName = tableMatch?.[1];

const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 20000,
});

try {
  await client.connect();
  console.log("\nApplying...");
  for (const [i, statement] of statements.entries()) {
    const started = Date.now();
    await client.query(statement);
    console.log(`  [${i + 1}/${statements.length}] OK (${Date.now() - started}ms)`);
  }

  if (tableName) {
    const result = await client.query(
      `SELECT i.relname AS name, x.indisvalid AS valid
         FROM pg_index x
         JOIN pg_class i ON i.oid = x.indexrelid
         JOIN pg_class t ON t.oid = x.indrelid
        WHERE t.relname = $1
        ORDER BY i.relname`,
      [tableName],
    );
    console.log(`\nIndexes now on ${tableName}:`);
    for (const row of result.rows) {
      console.log(`  ${row.name} | valid: ${row.valid}`);
      if (!row.valid) process.exitCode = 1;
    }
  }
  console.log("\nDone.");
} catch (error) {
  console.error("\nFAILED:", error.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
