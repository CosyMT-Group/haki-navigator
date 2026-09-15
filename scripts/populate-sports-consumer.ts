import "dotenv/config";
import { getDb } from "../server/db";
import { organizationSectorTaxonomy, organizationClassifications } from "../drizzle/schema";
import { eq, and } from "drizzle-orm";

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
    if (existing) { console.log(`${label}: already classified, skipping`); return; }
    await db!.insert(organizationClassifications).values({ organizationId, taxonomyNodeId, isPrimary: false, classifiedBy: "system-ecosystem-population" });
    console.log(`${label}: added secondary -> ${ecosystemSlug}`);
  }

  await addSecondary(105, "sports-recreation-wellness", "Kenya National Sports Council");
  await addSecondary(250, "sports-recreation-wellness", "Sports Disputes Tribunal");

  // Safi Fresh Laundry: primary correction -- a laundry business does not
  // fit Professional/Business/Corporate Services; Consumer, Personal &
  // Everyday Services explicitly lists "Laundry" as a real subsector.
  const [primaryRow] = await db.select({ id: organizationClassifications.id })
    .from(organizationClassifications)
    .where(and(eq(organizationClassifications.organizationId, 2302), eq(organizationClassifications.isPrimary, true)))
    .limit(1);
  if (primaryRow) {
    await db.update(organizationClassifications)
      .set({ taxonomyNodeId: nodeId("consumer-personal-everyday-services"), classifiedAt: new Date(), classifiedBy: "system-correction" })
      .where(eq(organizationClassifications.id, primaryRow.id));
    console.log("Safi Fresh Laundry: primary corrected -> consumer-personal-everyday-services");
  }

  console.log("\nDone.");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
