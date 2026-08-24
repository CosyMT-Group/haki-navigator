import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { sql } from "drizzle-orm";

// Stage 3 Phase 2 (Entity/Relationship Integrity) -- a generic, schema-wide
// integrity suite per the directive's own §28: "no orphaned critical
// records," "no critical route points to a dead table." These checks are
// generic over whatever tables/FKs exist at test time (introspected from
// pg_catalog, not hardcoded per-table), so they keep working as new domains
// are added rather than needing per-table maintenance.

describe("Database-wide referential integrity (Stage 3 Phase 2)", () => {
  it("no foreign key in the public schema has an orphaned (dangling) reference", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const fks = await db.execute(sql`
      SELECT
        con.conrelid::regclass::text AS child_table,
        a.attname AS fk_column,
        con.confrelid::regclass::text AS parent_table,
        af.attname AS parent_column
      FROM pg_constraint con
      JOIN pg_attribute a ON a.attrelid = con.conrelid AND a.attnum = con.conkey[1]
      JOIN pg_attribute af ON af.attrelid = con.confrelid AND af.attnum = con.confkey[1]
      WHERE con.contype = 'f' AND con.connamespace = 'public'::regnamespace
      AND array_length(con.conkey, 1) = 1
    `);
    const fkRows = ((fks as any).rows ?? fks) as Array<{
      child_table: string; fk_column: string; parent_table: string; parent_column: string;
    }>;
    expect(fkRows.length).toBeGreaterThan(0);

    const orphans: string[] = [];
    for (const fk of fkRows) {
      const result = await db.execute(sql.raw(
        `SELECT count(*)::int AS c FROM ${fk.child_table} c WHERE c."${fk.fk_column}" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ${fk.parent_table} p WHERE p."${fk.parent_column}" = c."${fk.fk_column}")`
      ));
      const rows = ((result as any).rows ?? result) as Array<{ c: number }>;
      const count = rows[0]?.c ?? 0;
      if (count > 0) {
        orphans.push(`${fk.child_table}.${fk.fk_column} -> ${fk.parent_table}.${fk.parent_column}: ${count} orphaned row(s)`);
      }
    }
    expect(orphans, orphans.join("\n")).toEqual([]);
  });

  it("every foreign key column in the public schema has a supporting index (Stage 3 §22)", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const result = await db.execute(sql`
      SELECT c.conrelid::regclass AS table_name, a.attname AS fk_column
      FROM pg_constraint c
      JOIN unnest(c.conkey) WITH ORDINALITY AS k(attnum, ord) ON true
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.attnum
      WHERE c.contype = 'f' AND c.connamespace = 'public'::regnamespace
      AND NOT EXISTS (
        SELECT 1 FROM pg_index i
        WHERE i.indrelid = c.conrelid AND a.attnum = ANY(i.indkey) AND i.indkey[0] = a.attnum
      )
    `);
    const rows = ((result as any).rows ?? result) as Array<{ table_name: string; fk_column: string }>;
    const missing = rows.map((r) => `${r.table_name}.${r.fk_column}`);
    expect(missing, missing.join("\n")).toEqual([]);
  });
});
