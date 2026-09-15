import "dotenv/config";
import { getDb } from "../server/db";
import { organizationSectorTaxonomy, organizationClassifications } from "../drizzle/schema";
import { eq, and } from "drizzle-orm";

// User request: populate/correct ecosystems showing zero or few organizations
// with REAL, established Kenyan organizations. Investigation found nearly
// every strong candidate already exists in the database (reuse, don't
// duplicate) -- most sit correctly as Government institutions for their
// PRIMARY classification, but had no secondary tag for their real,
// specific sector, exactly matching this spec's own "Classification Law"
// worked example (a hospital-university: primary Healthcare, secondary
// Education). Two genuine primary miscategorizations were also found and
// are corrected here (never fabricated -- verified by reading each real
// row first, see scripts/check-existing-classifications.ts output).
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");

  const nodes = await db.select({ id: organizationSectorTaxonomy.id, slug: organizationSectorTaxonomy.slug }).from(organizationSectorTaxonomy);
  const idBySlug = new Map(nodes.map((n) => [n.slug, n.id]));
  function nodeId(slug: string): number {
    const id = idBySlug.get(slug);
    if (!id) throw new Error(`Unknown slug: ${slug}`);
    return id;
  }

  async function addSecondary(organizationId: number, ecosystemSlug: string, label: string) {
    const taxonomyNodeId = nodeId(ecosystemSlug);
    const [existing] = await db!.select({ id: organizationClassifications.id })
      .from(organizationClassifications)
      .where(and(eq(organizationClassifications.organizationId, organizationId), eq(organizationClassifications.taxonomyNodeId, taxonomyNodeId)))
      .limit(1);
    if (existing) {
      console.log(`${label}: already has this classification, skipping`);
      return;
    }
    await db!.insert(organizationClassifications).values({
      organizationId, taxonomyNodeId, isPrimary: false, classifiedBy: "system-ecosystem-population",
    });
    console.log(`${label}: added secondary -> ${ecosystemSlug}`);
  }

  async function fixPrimary(organizationId: number, ecosystemSlug: string, label: string) {
    const taxonomyNodeId = nodeId(ecosystemSlug);
    const [primaryRow] = await db!.select({ id: organizationClassifications.id })
      .from(organizationClassifications)
      .where(and(eq(organizationClassifications.organizationId, organizationId), eq(organizationClassifications.isPrimary, true)))
      .limit(1);
    if (!primaryRow) { console.log(`${label}: no primary row found, skipping`); return; }
    await db!.update(organizationClassifications)
      .set({ taxonomyNodeId, classifiedAt: new Date(), classifiedBy: "system-correction" })
      .where(eq(organizationClassifications.id, primaryRow.id));
    console.log(`${label}: primary corrected -> ${ecosystemSlug}`);
  }

  // --- Genuine miscategorization corrections (verified by name, not guessed) ---
  await fixPrimary(1883, "mining-minerals-forestry-natural-resources", "Base Titanium Limited (mineral sands mining, wrongly under Manufacturing)");
  await fixPrimary(557, "tourism-hospitality-travel-culture-heritage", "Java House Africa (restaurant/coffee-house chain, wrongly under Agriculture)");

  // --- Secondary ecosystem tags for real institutions already correctly
  // primary-classified as Government, adding their real specific-sector
  // identity (Classification Law: primary + secondary, never replacing a
  // correct primary) ---
  await addSecondary(256, "defence-strategic-security", "Kenya Defence Forces");
  await addSecondary(94, "defence-strategic-security", "Kenya Ordnance Factories Corporation");
  await addSecondary(87, "environment-climate-conservation", "Kenya Wildlife Service");
  await addSecondary(615, "environment-climate-conservation", "National Environment Management Authority Kenya");
  await addSecondary(653, "environment-climate-conservation", "National Environment Management Authority");
  await addSecondary(86, "mining-minerals-forestry-natural-resources", "Kenya Forest Service");
  await addSecondary(371, "mining-minerals-forestry-natural-resources", "Kenya Forestry Research Institute");
  await addSecondary(184, "labour-employment-workforce", "National Employment Authority");
  await addSecondary(121, "social-protection-community-human-development", "National Council for Persons with Disabilities");
  await addSecondary(77, "social-protection-community-human-development", "National Social Security Fund");

  console.log("\nDone.");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
