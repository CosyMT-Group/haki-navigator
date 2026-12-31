import { defineConfig } from "drizzle-kit";

// Drizzle CLI is restricted to an explicitly named local PostgreSQL sandbox.
// It cannot inherit DATABASE_URL or CANONICAL_DATABASE_URL from the app.
const connectionString = process.env.DRIZZLE_DATABASE_URL;
if (!connectionString) {
  throw new Error("Set DRIZZLE_DATABASE_URL to a dedicated local PostgreSQL sandbox before running Drizzle CLI commands.");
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
  throw new Error("Blocked remote Drizzle migration target. Use only a local isolated migration sandbox.");
}

export default defineConfig({
  schema: "./drizzle/schema.ts",
  out: "./drizzle/migrations",
  dialect: "postgresql",
  dbCredentials: { url: connectionString },
});
