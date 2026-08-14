import { afterAll, describe, expect, it } from "vitest";
import { Pool } from "pg";

const databaseUrl = process.env.CANONICAL_DATABASE_URL;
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
