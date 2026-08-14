import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

describe("runtime database status contract", () => {
  it("keeps Vitest on the embedded fixture database and prioritizes the canonical managed connection outside test mode", () => {
    const dbSource = fs.readFileSync(path.join(root, "server/db.ts"), "utf8");
    const vitestSource = fs.readFileSync(path.join(root, "vitest.config.ts"), "utf8");

    expect(vitestSource).toContain('HAKI_TEST_MODE: "true"');
    expect(dbSource).toContain('const dbUrl = isTestMode ? undefined : process.env.CANONICAL_DATABASE_URL || process.env.DATABASE_URL;');
    expect(dbSource).toContain('isTestMode ? "test_fixture" : runtimeStatus.reason');
  });

  it("shows an accessible, credential-free warning only when the managed database is degraded", () => {
    const layoutSource = fs.readFileSync(path.join(root, "client/src/components/AppLayout.tsx"), "utf8");
    const runtimeSource = fs.readFileSync(path.join(root, "server/routers/runtime.ts"), "utf8");

    expect(layoutSource).toContain("trpc.runtime.databaseStatus.useQuery");
    expect(layoutSource).toContain('role="status" aria-live="polite"');
    expect(layoutSource).toContain("configured database connection is incompatible");
    expect(runtimeSource).toContain("resolveDatabaseRuntimeStatus");
    expect(runtimeSource).not.toContain("DATABASE_URL");
  });
});
