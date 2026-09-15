import "dotenv/config";
import { appRouter } from "../server/routers";
import { getDb } from "../server/db";
import { organizationSectorTaxonomy } from "../drizzle/schema";
import { isNull, eq } from "drizzle-orm";

async function main() {
  const caller = appRouter.createCaller({ user: null, req: {protocol:"https",headers:{}} as any, res: {clearCookie:()=>{},cookie:()=>{}} as any });
  const db = await getDb();
  if (!db) throw new Error("no db");
  const roots = await db.select({ slug: organizationSectorTaxonomy.slug, label: organizationSectorTaxonomy.label })
    .from(organizationSectorTaxonomy).where(isNull(organizationSectorTaxonomy.parentSlug));

  for (const root of roots) {
    const result = await caller.organizations.browseOrganizations({ sectorSlug: root.slug, page: 1, limit: 100 });
    const noHref = result.items.filter((i: any) => !i.href);
    if (result.total > 0 && noHref.length > 0) {
      console.log(`\n=== ${root.label} (${root.slug}) === total=${result.total}, unclickable(no href)=${noHref.length}`);
      for (const item of noHref.slice(0, 5)) console.log(`   - orgId=${item.organizationId} name="${item.name}" kind=${item.kind}`);
    }
  }
  console.log("\nDone.");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
