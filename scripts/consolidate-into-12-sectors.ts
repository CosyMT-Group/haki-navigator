import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { organizationSectorTaxonomy } from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

// Consolidates the 26 existing curated Level-0 sectors into the user's exact
// 12-sector structure. Two operations only: (1) relabel a sector in place
// (same slug, so nothing pointing at it -- child nodes or classified
// organizations -- is affected), (2) reparent a sector to become a child of
// another (changes parentSlug + level, but again the sector's own slug and
// everything beneath it is untouched). Nothing is deleted here.

const RELABEL: Record<string, string> = {
  "government-public-administration": "Government & Public Administration",
  "healthcare": "Healthcare & Social Services",
  "finance": "Financial Services",
  "construction-real-estate": "Construction & Built Environment",
  "education": "Education & Training",
  "agriculture": "Agriculture, Food & Natural Resources",
  "technology-ict": "Technology & Digital",
  "manufacturing": "Manufacturing & Industrial",
  "transport-logistics": "Transport, Logistics & Mobility",
  "ngos-civil-society": "Non-Governmental, Civil Society & Development",
  "legal-professional-services": "Legal, Professional & Business Services",
};

// slug -> new parentSlug (reparenting an existing Level-0 sector to become
// an Industry-level child of one of the 12 canonical sectors above)
const REPARENT: Record<string, string> = {
  "county-government": "government-public-administration",
  "food-beverage": "agriculture",
  "telecommunications": "technology-ict",
  "mining-natural-resources": "manufacturing",
  "environment-climate": "manufacturing",
  "water-sanitation": "manufacturing",
  "energy-utilities": "manufacturing",
  "international-diplomatic": "ngos-civil-society",
  "faith-based-organizations": "ngos-civil-society",
  "professional-trade-associations": "legal-professional-services",
  "regulatory-standards-bodies": "legal-professional-services",
  "research-academic-institutions": "education",
  "tourism-hospitality": "other-commercial-consumer-services",
  "retail-wholesale": "other-commercial-consumer-services",
  "media-entertainment": "other-commercial-consumer-services",
  "security-safety": "other-commercial-consumer-services",
};

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  // 1. Create the one genuinely new top-level sector this consolidation needs.
  const [existingCatchAll] = await db.select({ id: organizationSectorTaxonomy.id })
    .from(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, "other-commercial-consumer-services")).limit(1);
  if (!existingCatchAll) {
    await db.insert(organizationSectorTaxonomy).values({
      slug: "other-commercial-consumer-services",
      parentSlug: null,
      label: "Other Commercial & Consumer Services",
      description: "Hospitality, tourism, retail, wholesale, media, entertainment, sports, personal services, and other registered enterprises that don't naturally fit the other 11 sectors.",
      level: 0,
      jurisdiction: "KE",
      isCurated: true,
      isActive: true,
      sortOrder: 12,
      isLeaf: false,
    });
    console.log("Created new sector: Other Commercial & Consumer Services");
  }

  // 2. Add the two explicit Level-1 catch-all children the user named that
  // don't map onto any existing sector (Sports, Personal services).
  const newLeaves: Array<{ slug: string; parentSlug: string; label: string; description: string; sortOrder: number }> = [
    { slug: "sports-organizations", parentSlug: "other-commercial-consumer-services", label: "Sports", description: "Sports clubs, federations, and sporting-goods enterprises.", sortOrder: 90 },
    { slug: "personal-services", parentSlug: "other-commercial-consumer-services", label: "Personal Services", description: "Salons, personal care, and similar consumer-facing service enterprises.", sortOrder: 91 },
    { slug: "other-registered-enterprises", parentSlug: "other-commercial-consumer-services", label: "Other Registered Enterprises", description: "Registered enterprises that don't naturally fit any other sector -- an honest catch-all, not a dumping ground for unclassified data.", sortOrder: 99 },
    { slug: "social-service-organizations", parentSlug: "healthcare", label: "Social-Service Organizations", description: "Organizations delivering social welfare and community-support services alongside or adjacent to healthcare.", sortOrder: 90 },
  ];
  for (const leaf of newLeaves) {
    const [existing] = await db.select({ id: organizationSectorTaxonomy.id }).from(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, leaf.slug)).limit(1);
    if (!existing) {
      await db.insert(organizationSectorTaxonomy).values({ ...leaf, description: leaf.description, level: 1, jurisdiction: "KE", isCurated: true, isActive: true, isLeaf: true });
      console.log("Created new leaf:", leaf.label);
    }
  }

  // 3. Relabel in place.
  for (const [slug, label] of Object.entries(RELABEL)) {
    const result = await db.update(organizationSectorTaxonomy).set({ label, updatedAt: new Date() }).where(eq(organizationSectorTaxonomy.slug, slug));
    console.log(`Relabeled ${slug} -> "${label}"`);
  }

  // 4. Reparent.
  for (const [slug, newParent] of Object.entries(REPARENT)) {
    await db.update(organizationSectorTaxonomy).set({ parentSlug: newParent, updatedAt: new Date() }).where(eq(organizationSectorTaxonomy.slug, slug));
    console.log(`Reparented ${slug} -> under ${newParent}`);
  }

  // 5. Recompute level for every row bottom-up (parentSlug is the source of truth).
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

  // 6. Recompute isLeaf for every row (has at least one child -> not a leaf).
  const parentSlugs = new Set(rows.map((r) => r.parentSlug).filter(Boolean));
  let leafUpdates = 0;
  for (const row of rows) {
    const shouldBeLeaf = !parentSlugs.has(row.slug);
    await db.update(organizationSectorTaxonomy).set({ isLeaf: shouldBeLeaf }).where(eq(organizationSectorTaxonomy.id, row.id));
    leafUpdates++;
  }
  console.log("isLeaf recompute: touched", leafUpdates, "rows");

  const final = await db.execute(sql`SELECT level, count(*)::int as count FROM organization_sector_taxonomy GROUP BY level ORDER BY level;`);
  console.log("Final level distribution:", JSON.stringify(final.rows ?? final));
  const l0 = await db.execute(sql`SELECT slug, label FROM organization_sector_taxonomy WHERE level = 0 ORDER BY "sortOrder", label;`);
  console.log("Final Level-0 sectors:", JSON.stringify((l0.rows ?? l0).map((r: any) => r.label)));

  process.exit(0);
}
main().catch((err) => { console.error("FAILED:", err); process.exit(1); });
