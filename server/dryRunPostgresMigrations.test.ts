import path from "node:path";
import { describe, expect, it } from "vitest";
import { listMigrationFiles, validateLocalDryRunUrl } from "../scripts/dry-run-postgres-migrations.mjs";

describe("local PostgreSQL migration dry run", () => {
  it("accepts only the dedicated local PostgreSQL dry-run database", () => {
    expect(() => validateLocalDryRunUrl("postgresql://postgres:postgres@127.0.0.1:5432/haki_navigator_dry_run")).not.toThrow();
    expect(() => validateLocalDryRunUrl("postgresql://postgres:password@lgrcqxsclmxgytifyrew.pooler.supabase.com:6543/postgres")).toThrow(/localhost/);
    expect(() => validateLocalDryRunUrl("postgresql://postgres:postgres@localhost:5432/postgres")).toThrow(/dedicated/);
  });

  it("discovers the canonical user-archetype migration in deterministic order", async () => {
    const files = await listMigrationFiles(path.resolve(process.cwd()));
    expect(files).toEqual([...files].sort());
    expect(files.some((file) => file.endsWith("0002_volume_i_user_archetypes.sql"))).toBe(true);
  });
});
