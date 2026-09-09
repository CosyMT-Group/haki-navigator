import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

// MASTER/10 Track 7 (documentation hygiene): HANDOVER.md's "Database
// Migration Protocol" section previously instructed new engineers to set
// up MySQL/TiDB and apply "MySQL-compatible" migration files — but the
// live stack is PostgreSQL (Supabase in production, PGlite for local
// dev/tests), confirmed via drizzle/schema.ts's pgTable usage throughout.
// A new engineer following the old instructions would provision the
// wrong database engine and reference nonexistent-in-context compat
// files. Also fixed a stale "next task" claim (FI-08 was described as
// still pending when it has already been built) and npm/pnpm command
// drift.
// Moved to archives/reports/ by the "Reorganize repo" cleanup (commit
// 5b32618) once PROJECT_STATE.md became the living status doc -- this test
// still guards the archived file's historical accuracy rather than being
// deleted, per this project's "mark superseded, never remove" convention.
describe("HANDOVER.md accuracy", () => {
  it("describes the real database technology, not the stale MySQL/TiDB claim", () => {
    const source = projectFile("archives", "reports", "HANDOVER.md");

    expect(source).not.toMatch(/\*\*Database\*\*: MySQL/);
    expect(source).not.toMatch(/will fail on MySQL/);
    expect(source).toContain("PostgreSQL");
  });

  it("does not claim FI-08 is still pending", () => {
    const source = projectFile("archives", "reports", "HANDOVER.md");
    expect(source).not.toMatch(/Your next task is \*\*Feature Implementation 08/);
  });

  it("uses pnpm, not npm, in the setup commands", () => {
    const source = projectFile("archives", "reports", "HANDOVER.md");
    expect(source).not.toMatch(/(?<!p)npm install/);
    expect(source).not.toMatch(/(?<!p)npm run db:push/);
  });

  it("does not assert a single unqualified 'Immediate Next Action' as authoritative", () => {
    const source = projectFile("archives", "reports", "HANDOVER.md");
    expect(source).not.toMatch(/\*\*Immediate Next Action:\*\* Phase 14/);
  });
});
