import { afterAll, describe, expect, it } from "vitest";
import { Pool } from "pg";

// This is an opt-in smoke test against a real managed database. It is
// intentionally excluded from ordinary unit/integration runs so CI never
// needs production credentials and local tests cannot accidentally connect
// to a live project merely because a developer has a populated .env file.
const runSmokeTest = process.env.RUN_CANONICAL_DATABASE_SMOKE_TEST === "true";
const databaseUrl = process.env.CANONICAL_DATABASE_URL || process.env.DATABASE_URL;
const pool = runSmokeTest && databaseUrl
  ? new Pool({
      connectionString: databaseUrl,
      connectionTimeoutMillis: 10_000,
      ssl: { rejectUnauthorized: false },
    })
  : null;

afterAll(async () => {
  await pool?.end();
});

describe.skipIf(!runSmokeTest)("canonical Supabase database connection", () => {
  it("uses a PostgreSQL URL and completes a read-only health query", async () => {
    expect(databaseUrl).toMatch(/^postgres(?:ql)?:\/\//i);
    expect(pool).not.toBeNull();

    const result = await pool!.query<{ healthy: number }>("SELECT 1 AS healthy");
    expect(result.rows).toEqual([{ healthy: 1 }]);
  }, 15_000);
});
