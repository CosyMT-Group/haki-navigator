import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Client } = pg;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);
const DRY_RUN_DATABASE_NAME = "haki_navigator_dry_run";

export function validateLocalDryRunUrl(rawUrl) {
  if (!rawUrl) return null;

  const parsed = new URL(rawUrl);
  if (!["postgres:", "postgresql:"].includes(parsed.protocol)) {
    throw new Error("DRY_RUN_DATABASE_URL must use a PostgreSQL connection string.");
  }
  if (!LOCAL_HOSTS.has(parsed.hostname)) {
    throw new Error("DRY_RUN_DATABASE_URL must point to localhost, 127.0.0.1, or ::1.");
  }
  if (parsed.pathname.replace(/^\//, "") !== DRY_RUN_DATABASE_NAME) {
    throw new Error(`DRY_RUN_DATABASE_URL must target the dedicated ${DRY_RUN_DATABASE_NAME} database.`);
  }

  return parsed;
}

export async function listMigrationFiles(projectRoot = process.cwd()) {
  const migrationDirectory = path.join(projectRoot, "drizzle", "migrations");
  const entries = await fs.readdir(migrationDirectory, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".sql"))
    .map((entry) => path.join(migrationDirectory, entry.name))
    .sort();
}

export async function loadMigrationPlan(projectRoot = process.cwd()) {
  const files = await listMigrationFiles(projectRoot);
  return Promise.all(files.map(async (file) => {
    const sql = await fs.readFile(file, "utf8");
    if (/\bCREATE\s+INDEX\s+CONCURRENTLY\b/i.test(sql)) {
      throw new Error(`${path.basename(file)} contains CREATE INDEX CONCURRENTLY and cannot be verified inside a rollback transaction.`);
    }
    return { file, sql };
  }));
}

async function run() {
  const rawUrl = process.env.DRY_RUN_DATABASE_URL;
  if (!rawUrl) {
    console.log("No database was contacted.");
    console.log(`To run locally, create ${DRY_RUN_DATABASE_NAME} and set DRY_RUN_DATABASE_URL to a localhost PostgreSQL URL.`);
    return;
  }

  validateLocalDryRunUrl(rawUrl);
  const migrations = await loadMigrationPlan();
  const client = new Client({ connectionString: rawUrl, connectionTimeoutMillis: 5000, ssl: false });

  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL lock_timeout = '3s'");
    await client.query("SET LOCAL statement_timeout = '30s'");

    for (const migration of migrations) {
      console.log(`Dry-running ${path.basename(migration.file)}`);
      await client.query(migration.sql);
    }

    console.log(`Validated ${migrations.length} migration file(s). Rolling back all test changes.`);
  } finally {
    await client.query("ROLLBACK").catch(() => undefined);
    await client.end();
  }
}

const invokedAsScript = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedAsScript) {
  run().catch((error) => {
    console.error(`[local-postgres-dry-run] ${error.message}`);
    process.exitCode = 1;
  });
}
