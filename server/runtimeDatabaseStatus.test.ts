import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

describe("runtime database status contract", () => {
  it("keeps Vitest isolated and requires the configured canonical Supabase project in production", () => {
    const dbSource = fs.readFileSync(path.join(root, "server/db.ts"), "utf8");
    const vitestSource = fs.readFileSync(path.join(root, "vitest.config.ts"), "utf8");

    expect(vitestSource).toContain('HAKI_TEST_MODE: "true"');
    expect(vitestSource).toContain("haki-vitest-only-session-secret");
    expect(vitestSource).toContain('VITE_APP_ID: "haki-navigator-vitest"');

    // Test mode is explicitly disabled in production.
    expect(dbSource).toContain('process.env.NODE_ENV !== "production" && process.env.HAKI_TEST_MODE === "true"');

    // Production must use the named canonical Supabase project and reject
    // missing, malformed, or cross-project PostgreSQL connection settings.
    expect(dbSource).toContain("const canonicalUrl = process.env.CANONICAL_DATABASE_URL");
    expect(dbSource).toContain("const expectedProjectRef = process.env.SUPABASE_PROJECT_REF");
    expect(dbSource).toContain("canonicalProjectRef !== expectedProjectRef");
    expect(dbSource).toContain("injectedProjectRef !== expectedProjectRef");
    expect(dbSource).toContain("Production requires CANONICAL_DATABASE_URL");
    expect(dbSource).toContain("Embedded PGlite fallback is disabled.");

    // Schema provisioning is opt-in and never runs as part of production boot.
    expect(dbSource).toContain('process.env.DATABASE_AUTOPROVISION === "true" && process.env.NODE_ENV !== "production"');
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
