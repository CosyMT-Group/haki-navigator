import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { organizationSectorTaxonomy } from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

// Final consolidation pass: reparent every remaining legacy top-level node
// under the correct one of the 12 canonical sectors. Nothing is deleted --
// every organization currently classified under any of these nodes keeps
// its classification, it just becomes reachable through the right sector
// instead of sitting as an orphaned top-level duplicate.
const REPARENT: Record<string, string> = {
  "government": "government-public-administration",
  "government-owned-businesses": "government-public-administration",
  "government-environmental-regulation": "government-public-administration",
  "government-water-infrastructure": "government-public-administration",
  "government-water-regulation": "government-public-administration",
  "construction": "construction-real-estate",
  "real-estate": "construction-real-estate",
  "engineering-construction": "construction-real-estate",
  "engineering-infrastructure": "construction-real-estate",
  "engineering-technology": "construction-real-estate",
  "insurance": "finance",
  "legal-governance": "legal-professional-services",
  "business-professional-services": "legal-professional-services",
  "professional-bodies": "legal-professional-services",
  "industry-association": "legal-professional-services",
  "manufacturing-industry": "manufacturing",
  "technology": "technology-ict",
  "ngos": "ngos-civil-society",
  "civil-society": "ngos-civil-society",
  "international-organizations": "ngos-civil-society",
  "diplomatic-missions": "ngos-civil-society",
  "faith-community": "ngos-civil-society",
  "research": "education",
  "research-training": "education",
  "tourism": "other-commercial-consumer-services",
  "media": "other-commercial-consumer-services",
  "consumer-retail": "other-commercial-consumer-services",
  "utilities": "manufacturing",
  "energy": "manufacturing",
  "atmospheric-water-generation": "water-sanitation",
  "community-water-solutions": "water-sanitation",
  "desalination-water-treatment": "water-sanitation",
  "filtration-separation": "water-sanitation",
  "pump-water-technology": "water-sanitation",
  "water-energy-solutions": "water-sanitation",
  "water-environmental-services": "water-sanitation",
  "water-sanitation-ngo": "water-sanitation",
  "water-waste-management": "water-sanitation",
  "water-automation-energy-management": "water-sanitation",
  "water-automation-scada": "water-sanitation",
  "water-filtration-membranes": "water-sanitation",
  "water-infrastructure": "water-sanitation",
  "water-quality-analysis": "water-sanitation",
  "water-technology": "water-sanitation",
  "water-testing-treatment": "water-sanitation",
  "water-treatment": "water-sanitation",
  "water-treatment-chemicals-systems": "water-sanitation",
  "water-treatment-engineering": "water-sanitation",
  "water-treatment-equipment": "water-sanitation",
  "water-treatment-membranes": "water-sanitation",
  "water-utility": "water-sanitation",
  "water-wastewater-sanitation-engineering": "water-sanitation",
};

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  let count = 0;
  for (const [slug, newParent] of Object.entries(REPARENT)) {
    const [target] = await db.select({ id: organizationSectorTaxonomy.id }).from(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, slug)).limit(1);
    if (!target) { console.log(`SKIP (not found): ${slug}`); continue; }
    await db.update(organizationSectorTaxonomy).set({ parentSlug: newParent, updatedAt: new Date() }).where(eq(organizationSectorTaxonomy.slug, slug));
    count++;
  }
  console.log("Reparented:", count, "nodes");

  // Recompute level bottom-up for the whole tree in one pass (small table, single query load).
  const rows: { id: number; slug: string; parentSlug: string | null; level: number }[] =
    await db.select({ id: organizationSectorTaxonomy.id, slug: organizationSectorTaxonomy.slug, parentSlug: organizationSectorTaxonomy.parentSlug, level: organizationSectorTaxonomy.level }).from(organizationSectorTaxonomy);
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  const computed = new Map<string, number>();
  function levelOf(slug: string, seen = new Set<string>()): number {
    if (computed.has(slug)) return computed.get(slug)!;
    const row = bySlug.get(slug);
    if (!row || !row.parentSlug || seen.has(slug)) { computed.set(slug, 0); return 0; }
    seen.add(slug);
    const lvl = levelOf(row.parentSlug, seen) + 1;
    computed.set(slug, lvl);
    return lvl;
  }
  let levelUpdates = 0;
  for (const row of rows) {
    const newLevel = levelOf(row.slug);
    if (newLevel !== row.level) {
      await db.update(organizationSectorTaxonomy).set({ level: newLevel }).where(eq(organizationSectorTaxonomy.id, row.id));
      levelUpdates++;
    }
  }
  console.log("Level recompute: updated", levelUpdates, "rows");

  // Batched isLeaf recompute (single statement, not per-row).
  await db.execute(sql`
    UPDATE organization_sector_taxonomy t
    SET "isLeaf" = NOT EXISTS (SELECT 1 FROM organization_sector_taxonomy c WHERE c."parentSlug" = t.slug);
  `);

  const final = await db.execute(sql`SELECT level, count(*)::int as count FROM organization_sector_taxonomy GROUP BY level ORDER BY level;`);
  console.log("Final level distribution:", JSON.stringify(final.rows ?? final));
  const l0 = await db.execute(sql`SELECT label FROM organization_sector_taxonomy WHERE level = 0 ORDER BY "sortOrder", label;`);
  const l0list = (l0.rows ?? l0).map((r: any) => r.label);
  console.log("Final Level-0 count:", l0list.length);
  console.log("Final Level-0 sectors:", JSON.stringify(l0list));
  process.exit(0);
}
main().catch((err) => { console.error("FAILED:", err); process.exit(1); });
