import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), "utf8");

describe("production database and authentication hardening contract", () => {
  it("refuses to start the production HTTP server without its authoritative database", () => {
    const source = read("server/_core/index.ts");
    expect(source).toContain("const database = await getDb()");
    expect(source).toContain("if (!database)");
    expect(source).toContain("Refusing to start: authoritative PostgreSQL is unavailable.");
    expect(source).toContain('Buffer.byteLength(ENV.cookieSecret, "utf8") < 32');
    expect(source).toContain("if (!ENV.appId)");
  });

  it("binds signed sessions to the configured application ID", () => {
    const source = read("server/_core/sdk.ts");
    expect(source).toContain("appId !== ENV.appId");
  });

  it("does not silently report Phase 5 events as persisted when storage fails", () => {
    const source = read("server/routers/phase5Intelligence.ts");
    expect(source).toContain("Organization intelligence event storage is unavailable.");
    expect(source).toContain(".returning({ id: phase5AnalyticsEvents.id })");
    expect(source).toContain('databaseCode === "23505" && input.idempotencyKey');
    expect(source).not.toContain("return { success: true, eventId: inserted?.insertId || 1 }");
  });

  it("does not select or auto-apply remote production migrations from the Drizzle CLI", () => {
    const source = read("drizzle.config.ts");
    expect(source).toContain("process.env.DRIZZLE_DATABASE_URL");
    expect(source).not.toContain("process.env.DATABASE_URL");
    expect(source).not.toContain("CANONICAL_DATABASE_URL");
    expect(source).toContain('["localhost", "127.0.0.1", "::1"].includes(parsedUrl.hostname)');
    expect(source).toContain("Blocked remote Drizzle migration target.");
  });
});
