import { describe, expect, it } from "vitest";
import { convertMysqlToPostgres } from "./db";

// Newly discovered infrastructure defect (found while authoring migration
// 0005_ops_pcp_classb_expansion.sql this session): convertMysqlToPostgres +
// initPgliteSchema's naive semicolon-split have no awareness of SQL
// comments. A "-- comment" line containing a semicolon, or the literal
// phrase "ON DUPLICATE KEY UPDATE", silently corrupted the statement that
// followed it — confirmed directly: migration 0005's own header comment
// swallowed its CREATE UNIQUE INDEX statement this way, with the failure
// hidden by initPgliteSchema's blanket per-statement try/catch. Comments are
// now stripped before any other transform runs.

describe("convertMysqlToPostgres — comment-stripping fixes the statement-corruption bug", () => {
  it("does not let a semicolon inside a comment corrupt the following statement", () => {
    const input = `
-- This runner splits migration files on bare ";" characters like this one.
CREATE TABLE IF NOT EXISTS foo (id INTEGER);
`;
    const result = convertMysqlToPostgres(input);
    const statements = result.split(";").map((s) => s.trim()).filter(Boolean);
    expect(statements).toEqual(["CREATE TABLE IF NOT EXISTS foo (id INTEGER)"]);
  });

  it("does not let a comment containing the literal phrase 'ON DUPLICATE KEY UPDATE' corrupt the following statement", () => {
    const input = `
-- This replaces the old MySQL ON DUPLICATE KEY UPDATE upsert syntax.
CREATE UNIQUE INDEX IF NOT EXISTS foo_unique ON foo (id);
`;
    const result = convertMysqlToPostgres(input);
    expect(result).toContain("CREATE UNIQUE INDEX IF NOT EXISTS foo_unique ON foo (id)");
  });

  it("preserves the drizzle-kit statement-breakpoint marker while stripping ordinary comments", () => {
    const input = `
-- ordinary comment
CREATE TABLE a (id INTEGER)
--> statement-breakpoint
CREATE TABLE b (id INTEGER)
`;
    const result = convertMysqlToPostgres(input);
    const statements = result.split(";").map((s) => s.trim()).filter(Boolean);
    expect(statements).toEqual(["CREATE TABLE a (id INTEGER)", "CREATE TABLE b (id INTEGER)"]);
  });

  it("still applies a real ON DUPLICATE KEY UPDATE clause removal when it appears in actual SQL, not a comment", () => {
    const input = `INSERT INTO foo (id) VALUES (1) ON DUPLICATE KEY UPDATE id = 1;`;
    const result = convertMysqlToPostgres(input);
    expect(result.trim()).toBe("INSERT INTO foo (id) VALUES (1) ;".trim());
  });
});
