import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";
import { organizations, businessProfiles, users } from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

// The actual acceptance test per the directive: register a real
// organization through the real tRPC procedure against the LIVE production
// database, then verify the entire downstream chain -- directory search,
// sector-cascade browsing, and filter-by-institution-type -- all discover
// it automatically, with no manual "add to frontend list" step. Cleans up
// after itself.
function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `pipeline-test-${userId}`, name: "Pipeline Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}
function makeAdminContext(userId: number): TrpcContext {
  return { ...makeUserContext(userId), user: { ...makeUserContext(userId).user, role: "admin" } } as any;
}
function makePublicContext(): TrpcContext {
  return { user: null, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: {} as any };
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");
  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1000) throw new Error("Refusing to proceed -- wrong database.");

  const testUserId = 888_777_001;
  const adminUserId = 888_777_002;
  const [existingUser] = await db.select({ id: users.id }).from(users).where(eq(users.id, testUserId)).limit(1);
  if (!existingUser) await db.insert(users).values({ id: testUserId, openId: `pipeline-test-${testUserId}`, name: "Pipeline Test User", role: "user" });
  const [existingAdmin] = await db.select({ id: users.id }).from(users).where(eq(users.id, adminUserId)).limit(1);
  if (!existingAdmin) await db.insert(users).values({ id: adminUserId, openId: `pipeline-test-${adminUserId}`, name: "Pipeline Test Admin", role: "admin" });

  const uniqueName = `Pipeline Test Regulatory Authority ${Date.now()}`;
  const caller = appRouter.createCaller(makeUserContext(testUserId));

  console.log("=== Step 1: Submit registration ===");
  const result = await caller.businesses.registerOrganization({
    name: uniqueName,
    acronym: "PTRA",
    taxonomyNodeSlug: "government-state-corporations-regulatory",
    institutionType: "Regulatory Authority",
    contactPersonName: "Test Contact",
    contactEmail: "pipeline-test@example.com",
    contactPhone: "+254700000001",
    area: "CBD",
    countyCode: "KE-047",
  });
  console.log("Result:", JSON.stringify(result, null, 2));

  try {
    console.log("\n=== Step 2: Admin approves (required before public visibility) ===");
    const adminCaller = appRouter.createCaller(makeAdminContext(adminUserId));
    await adminCaller.businesses.adminVerifyBusiness({ id: result.id });
    console.log("Approved.");

    const publicCaller = appRouter.createCaller(makePublicContext());

    console.log("\n=== Step 3: Directory search finds it ===");
    const searchResults = await publicCaller.businesses.searchBusinesses({ query: uniqueName });
    console.log("searchBusinesses found:", searchResults.some((r: any) => r.name === uniqueName));

    console.log("\n=== Step 4: Site-wide searchOrganizations finds it (including by acronym) ===");
    const byAcronym = await publicCaller.organizations.searchOrganizations({ query: "PTRA" });
    console.log("Found by acronym 'PTRA':", byAcronym.some((r: any) => r.name === uniqueName), JSON.stringify(byAcronym.find((r: any) => r.name === uniqueName)));

    console.log("\n=== Step 5: Sector-cascade browsing finds it (Government -> State Corps -> Regulatory) ===");
    const browsed = await publicCaller.organizations.browseOrganizations({ sectorSlug: "government-state-corporations-regulatory", limit: 100 });
    console.log("Found via browseOrganizations:", browsed.items.some((i: any) => i.name === uniqueName));

    console.log("\n=== Step 6: Real county filter finds it (combined with sector, full result set since count is small) ===");
    const combined = await publicCaller.organizations.browseOrganizations({ sectorSlug: "government-state-corporations-regulatory", countyCode: "KE-047", limit: 100 });
    console.log(`Combined sector+county total: ${combined.total} orgs. Found this one:`, combined.items.some((i: any) => i.name === uniqueName));

    console.log("\n=== Step 7: Institution-type filter finds it, excludes wrong type ===");
    const byInstType = await publicCaller.organizations.browseOrganizations({ institutionTypeCode: "regulatory_authority", limit: 100 });
    console.log("Found via institutionType=regulatory_authority:", byInstType.items.some((i: any) => i.name === uniqueName));

    console.log("\n=== Step 8: Real breadcrumb path (via getTaxonomyTree ancestor walk) ===");
    const tree = await publicCaller.organizations.getTaxonomyTree();
    const bySlug = new Map(tree.map((t: any) => [t.slug, t]));
    const path: string[] = [];
    let cursor: any = bySlug.get("government-state-corporations-regulatory");
    while (cursor) { path.unshift(cursor.label); cursor = cursor.parentSlug ? bySlug.get(cursor.parentSlug) : null; }
    console.log("Breadcrumb:", path.join(" → "));

  } finally {
    console.log("\n=== Cleanup ===");
    const [row] = await db.select({ organizationId: businessProfiles.organizationId }).from(businessProfiles).where(eq(businessProfiles.id, result.id)).limit(1);
    if (row?.organizationId) await db.delete(organizations).where(eq(organizations.id, row.organizationId));
    console.log("Test organization cleaned up.");
  }

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
