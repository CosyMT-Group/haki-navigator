import { defineConfig } from "drizzle-kit";

// The Drizzle CLI is deliberately restricted to a local PostgreSQL database.
// Do not point drizzle-kit at CANONICAL_DATABASE_URL or any remote Supabase
// host: production migrations require a separately reviewed and backed-up
// workflow after the live migration ledger has been reconciled.
const connectionString = process.env.DRIZZLE_DATABASE_URL || process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("Set DRIZZLE_DATABASE_URL to a local PostgreSQL development database before running Drizzle CLI commands.");
}

let parsedUrl: URL;
try {
  parsedUrl = new URL(connectionString);
} catch {
  throw new Error("Drizzle CLI requires a valid local PostgreSQL connection URL.");
}

if (!["postgres:", "postgresql:"].includes(parsedUrl.protocol)) {
  throw new Error("Drizzle CLI requires a PostgreSQL connection URL.");
}

if (!["localhost", "127.0.0.1", "::1"].includes(parsedUrl.hostname)) {
  throw new Error(
    "Blocked remote Drizzle migration target. Drizzle CLI is local-development only; production schema changes require a separately approved Supabase migration workflow after backup and restore verification.",
  );
}

export default defineConfig({
  schema: "./drizzle/schema.ts",
  out: "./drizzle/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: connectionString,
  },
});
