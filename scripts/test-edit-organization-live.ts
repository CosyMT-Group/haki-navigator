import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";
import { organizations, businessProfiles, users } from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

// Verifies the new Edit Organization pipeline end-to-end against the LIVE
// database: register, then confirm getMyBusinessDashboard resolves the real
// taxonomyNodeSlug/countyCode (what EditOrganization.tsx pre-populates from),
// then updateMyOrganization changes the classification/county/contact, and
// confirm the dashboard reflects the new state. Cleans up after itself.
function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `edit-test-${userId}`, name: "Edit Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");
  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1000) throw new Error("Refusing to proceed -- wrong database.");

  const testUserId = 888_777_003;
  const [existingUser] = await db.select({ id: users.id }).from(users).where(eq(users.id, testUserId)).limit(1);
  if (!existingUser) await db.insert(users).values({ id: testUserId, openId: `edit-test-${testUserId}`, name: "Edit Test User", role: "user" });

  const uniqueName = `Edit Pipeline Test Org ${Date.now()}`;
  const caller = appRouter.createCaller(makeUserContext(testUserId));
  let resultId: number | undefined;

  try {
    console.log("=== Step 1: Register (baseline: Government / Regulatory, KE-047 Nairobi) ===");
    const result = await caller.businesses.registerOrganization({
      name: uniqueName,
      taxonomyNodeSlug: "government-state-corporations-regulatory",
      contactPersonName: "Test Contact",
      contactEmail: "edit-pipeline-test@example.com",
      contactPhone: "+254700000002",
      area: "CBD",
      countyCode: "KE-047",
    });
    resultId = result.id;
    console.log("Registered id:", result.id);

    console.log("\n=== Step 2: getMyBusinessDashboard resolves real taxonomyNodeSlug/countyCode ===");
    const dash1 = await caller.businesses.getMyBusinessDashboard();
    console.log("taxonomyNodeSlug:", dash1?.taxonomyNodeSlug, "| countyCode:", dash1?.countyCode);
    const step2ok = dash1?.taxonomyNodeSlug === "government-state-corporations-regulatory" && dash1?.countyCode === "KE-047";
    console.log("Step 2 PASS:", step2ok);

    console.log("\n=== Step 3: updateMyOrganization changes classification + county + contact ===");
    const update = await caller.businesses.updateMyOrganization({
      taxonomyNodeSlug: "government-national-security",
      countyCode: "KE-001",
      area: "Moi Avenue",
      contactEmail: "edit-pipeline-test-updated@example.com",
      contactPhone: "+254700000003",
    });
    console.log("Update summary:", JSON.stringify(update.summary, null, 2));

    console.log("\n=== Step 4: getMyBusinessDashboard reflects the update ===");
    const dash2 = await caller.businesses.getMyBusinessDashboard();
    console.log("taxonomyNodeSlug:", dash2?.taxonomyNodeSlug, "| countyCode:", dash2?.countyCode, "| contactEmail:", (dash2?.profile as any)?.contactEmail);
    const step4ok = dash2?.taxonomyNodeSlug === "government-national-security"
      && dash2?.countyCode === "KE-001"
      && (dash2?.profile as any)?.contactEmail === "edit-pipeline-test-updated@example.com";
    console.log("Step 4 PASS:", step4ok);

    console.log("\n=== Step 5: Directory/search reflects the new classification (no stale duplicate row) ===");
    const publicCaller = appRouter.createCaller({ user: null, req: { protocol: "https", headers: {} } as any, res: {} as any });
    const browsedOld = await publicCaller.organizations.browseOrganizations({ sectorSlug: "government-state-corporations-regulatory", limit: 100 });
    const browsedNew = await publicCaller.organizations.browseOrganizations({ sectorSlug: "government-national-security", limit: 100 });
    console.log("Still in OLD sector:", browsedOld.items.some((i: any) => i.name === uniqueName));
    console.log("Now in NEW sector:", browsedNew.items.some((i: any) => i.name === uniqueName));

    console.log("\nOVERALL:", step2ok && step4ok ? "PASS" : "FAIL");
  } finally {
    console.log("\n=== Cleanup ===");
    if (resultId) {
      const [row] = await db.select({ organizationId: businessProfiles.organizationId }).from(businessProfiles).where(eq(businessProfiles.id, resultId)).limit(1);
      if (row?.organizationId) await db.delete(organizations).where(eq(organizations.id, row.organizationId));
    }
    console.log("Test organization cleaned up.");
  }

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
