import "dotenv/config";
import { appRouter } from "../server/routers";

async function main() {
  const caller = appRouter.createCaller({ user: null, req: {protocol:"https",headers:{}} as any, res: {clearCookie:()=>{},cookie:()=>{}} as any });
  const countRows = await caller.organizations.countBySector();

  const db = await import("../server/db").then(m => m.getDb());
  const { organizationSectorTaxonomy } = await import("../drizzle/schema");
  const { isNull } = await import("drizzle-orm");
  if (!db) throw new Error("no db");
  const roots = await db.select({ slug: organizationSectorTaxonomy.slug, label: organizationSectorTaxonomy.label })
    .from(organizationSectorTaxonomy).where(isNull(organizationSectorTaxonomy.parentSlug));

  for (const root of roots) {
    const countRow = countRows.find((r: any) => r.label === root.label);
    const browseResult = await caller.organizations.browseOrganizations({ sectorSlug: root.slug, page: 1, limit: 1 });
    const countVal = countRow?.count ?? 0;
    const browseVal = browseResult.total;
    const mismatch = countVal !== browseVal;
    console.log(`${mismatch ? "*** MISMATCH ***" : "OK"} ${root.label}: countBySector=${countVal} browseOrganizations=${browseVal}`);
  }
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
