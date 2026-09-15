import "dotenv/config";
import { getDb } from "../server/db";
import { organizationSectorTaxonomy } from "../drizzle/schema";
import { isNull, sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection");

  const orgCount = await db.execute(sql`SELECT count(*)::int AS n FROM organizations`);
  console.log("organizations count:", (orgCount as any).rows[0].n);

  const classCount = await db.execute(sql`SELECT count(*)::int AS n FROM organization_classifications`);
  console.log("organization_classifications count:", (classCount as any).rows[0].n);

  const roots = await db.select({ slug: organizationSectorTaxonomy.slug, label: organizationSectorTaxonomy.label, metadata: organizationSectorTaxonomy.metadata })
    .from(organizationSectorTaxonomy)
    .where(isNull(organizationSectorTaxonomy.parentSlug));
  console.log(`\ntop-level (parentSlug IS NULL) count: ${roots.length}`);
  for (const r of roots) console.log(` - ${r.slug} | ${r.label} | metadata=${JSON.stringify(r.metadata)}`);

  const totalNodes = await db.execute(sql`SELECT count(*)::int AS n FROM organization_sector_taxonomy`);
  console.log("\ntotal organization_sector_taxonomy rows:", (totalNodes as any).rows[0].n);
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
