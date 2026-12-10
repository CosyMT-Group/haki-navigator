import { defineConfig } from "drizzle-kit";

// Prefer HAKI's explicit canonical Supabase connection over host-injected DATABASE_URL.
const connectionString = process.env.CANONICAL_DATABASE_URL || process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required to run drizzle commands");
}

export default defineConfig({
  schema: "./drizzle/schema.ts",
  out: "./drizzle/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: connectionString,
  },
});
