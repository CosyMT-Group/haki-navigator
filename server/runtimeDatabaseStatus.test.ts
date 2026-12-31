import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

describe("runtime database status contract", () => {
  it("keeps Vitest isolated and requires the configured canonical Supabase project in every non-test runtime", () => {
    const dbSource = fs.readFileSync(path.join(root, "server/db.ts"), "utf8");
    const vitestSource = fs.readFileSync(path.join(root, "vitest.config.ts"), "utf8");

    expect(vitestSource).toContain('HAKI_TEST_MODE: "true"');
    expect(vitestSource).toContain("haki-vitest-only-session-secret");
    expect(vitestSource).toContain('VITE_APP_ID: "haki-navigator-vitest"');

    // Test mode is explicitly disabled in production.
    expect(dbSource).toContain('process.env.NODE_ENV !== "production" && process.env.HAKI_TEST_MODE === "true"');

    // Every non-test runtime must use the named canonical Supabase project and reject
    // missing, malformed, or cross-project PostgreSQL connection settings.
    expect(dbSource).toContain("const canonicalUrl = process.env.CANONICAL_DATABASE_URL");
    expect(dbSource).toContain("const configuredProjectRef = process.env.SUPABASE_PROJECT_REF");
    expect(dbSource).toContain('export const CANONICAL_SUPABASE_PROJECT_REF = "lgrcqxsclmxgytifyrew"');
    expect(dbSource).toContain("configuredProjectRef !== CANONICAL_SUPABASE_PROJECT_REF");
    expect(dbSource).toContain("canonicalProjectRef !== CANONICAL_SUPABASE_PROJECT_REF");
    expect(dbSource).toContain("Startup refused: CANONICAL_DATABASE_URL and SUPABASE_PROJECT_REF must identify HAKI");

    // Schema provisioning is opt-in and never runs as part of production boot.
    expect(dbSource).not.toContain("process.env.DATABASE_URL");
    expect(dbSource).not.toContain("autoMigrateDatabase");
    expect(dbSource).toContain("Embedded PGlite fallback is test-only.");
    expect(dbSource).toContain("canonicalProjectRef !== expectedProjectRef");
    expect(dbSource).toContain("export async function checkCanonicalDatabaseConnection");
  });

  it("shows an accessible, credential-free warning only when the managed database is degraded", () => {
    const layoutSource = fs.readFileSync(path.join(root, "client/src/components/AppLayout.tsx"), "utf8");
    const runtimeSource = fs.readFileSync(path.join(root, "server/routers/runtime.ts"), "utf8");

    expect(layoutSource).toContain("trpc.runtime.databaseStatus.useQuery");
    expect(layoutSource).toContain('role="status" aria-live="polite"');
    expect(layoutSource).toContain("configured database connection is incompatible");
    expect(runtimeSource).toContain("resolveDatabaseRuntimeStatus");
    expect(runtimeSource).not.toContain("DATABASE_URL");

    const serverSource = fs.readFileSync(path.join(root, "server/_core/index.ts"), "utf8");
    expect(serverSource).toContain('app.get("/health/live"');
    expect(serverSource).toContain('app.get("/health/ready"');
    expect(serverSource).toContain("checkCanonicalDatabaseConnection");
  });
});
