import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { organizationSectorTaxonomy } from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const rows: { id: number; slug: string; parentSlug: string | null; level: number }[] =
    await db.select({ id: organizationSectorTaxonomy.id, slug: organizationSectorTaxonomy.slug, parentSlug: organizationSectorTaxonomy.parentSlug, level: organizationSectorTaxonomy.level }).from(organizationSectorTaxonomy);

  console.log("Total rows loaded:", rows.length);

  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  const computedLevel = new Map<string, number>();

  function levelOf(slug: string, seen: Set<string> = new Set()): number {
    if (computedLevel.has(slug)) return computedLevel.get(slug)!;
    const row = bySlug.get(slug);
    if (!row) return 0;
    if (!row.parentSlug) {
      computedLevel.set(slug, 0);
      return 0;
    }
    if (seen.has(slug)) {
      console.warn("Cycle detected at", slug, "- treating as level 0");
      computedLevel.set(slug, 0);
      return 0;
    }
    seen.add(slug);
    const parentLevel = levelOf(row.parentSlug, seen);
    const lvl = parentLevel + 1;
    computedLevel.set(slug, lvl);
    return lvl;
  }

  let updated = 0;
  const distribution: Record<number, number> = {};
  for (const row of rows) {
    const newLevel = levelOf(row.slug);
    distribution[newLevel] = (distribution[newLevel] ?? 0) + 1;
    if (newLevel !== row.level) {
      await db.update(organizationSectorTaxonomy).set({ level: newLevel }).where(eq(organizationSectorTaxonomy.id, row.id));
      updated++;
    }
  }

  console.log("Rows updated:", updated);
  console.log("New level distribution:", JSON.stringify(distribution));

  const check = await db.execute(sql`SELECT level, count(*)::int as count FROM organization_sector_taxonomy GROUP BY level ORDER BY level;`);
  console.log("Live DB verification:", JSON.stringify(check.rows ?? check));
  process.exit(0);
}
main().catch((err) => { console.error("FAILED:", err); process.exit(1); });
