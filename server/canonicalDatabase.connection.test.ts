import { afterAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import dotenv from "dotenv";

// Unlike every other test file here, this one talks to the real managed
// database directly (not the HAKI_TEST_MODE PGlite fallback), so it needs
// DATABASE_URL (or the deprecated CANONICAL_DATABASE_URL alias) from .env --
// which a plain `vitest run` never loads on its own (nothing else in this
// suite needs it, since getDb() forces PGlite in test mode regardless of
// env). Without this, the test fails with "expected undefined to match
// /^postgres/" in any environment that doesn't happen to already have the
// var exported in its shell.
dotenv.config();

const databaseUrl = process.env.DATABASE_URL || process.env.CANONICAL_DATABASE_URL;
const pool = databaseUrl
  ? new Pool({
      connectionString: databaseUrl,
      connectionTimeoutMillis: 10_000,
      ssl: { rejectUnauthorized: false },
    })
  : null;

afterAll(async () => {
  await pool?.end();
});

describe("canonical Supabase database connection", () => {
  it("uses a PostgreSQL URL and completes a read-only health query", async () => {
    expect(databaseUrl).toMatch(/^postgres(?:ql)?:\/\//i);
    expect(pool).not.toBeNull();

    const result = await pool!.query<{ healthy: number }>("SELECT 1 AS healthy");
    expect(result.rows).toEqual([{ healthy: 1 }]);
  }, 15_000);
});
