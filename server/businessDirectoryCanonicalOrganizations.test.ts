import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { organizations, businessProfiles } from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Business Directory forensic investigation: searchBusinesses used to query
// business_profiles exclusively, with zero reference to the canonical
// organizations table (Foundational Remediation Phase 5). Confirmed live in
// production: 31 real orgType='business' organizations exist with no
// business_profiles row at all, and were therefore completely invisible to
// the Directory -- not because of a bad WHERE clause, but because the base
// table itself never included them. Fixed via a FULL JOIN from
// organizations (not LEFT JOIN -- see the second test below for why that
// distinction matters).
describe("Business Directory queries the canonical organizations table (production-fit fix)", () => {
  it("a business-type organization with no business_profiles row is still discoverable and honestly labeled, and never crowds out a fully-profiled listing", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [profileLessOrg] = await db.insert(organizations).values({
      canonicalName: `Test-only Profile-less Business ${Date.now()}`, orgType: "business", verificationStatus: "unverified",
    } as any).returning();
    const [profiledOrg] = await db.insert(organizations).values({
      canonicalName: `Test-only Profiled Business ${Date.now()}`, orgType: "business", verificationStatus: "unverified",
    } as any).returning();
    const [profile] = await db.insert(businessProfiles).values({
      organizationId: profiledOrg.id, name: `Test-only Profiled Business Ltd ${Date.now()}`,
      slug: `test-only-profiled-business-${Date.now()}`, category: "Technology", area: "Nairobi",
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makePublicContext());
      const results = await caller.businesses.searchBusinesses({ limit: 5000 });

      const found = results.find((r: any) => r.organizationId === profileLessOrg.id);
      expect(found).toBeTruthy();
      expect(found!.hasProfile).toBe(false);
      expect(found!.name).toBe(profileLessOrg.canonicalName);
      expect(found!.slug).toBeNull();

      const foundProfiled = results.find((r: any) => r.id === profile.id);
      expect(foundProfiled).toBeTruthy();
      expect(foundProfiled!.hasProfile).toBe(true);
      expect(foundProfiled!.organizationId).toBe(profiledOrg.id);

      // Ordering fix: a profiled listing (real data) must never sort behind
      // a profile-less stub just because Postgres defaults DESC to NULLS
      // FIRST on the profile-less row's entirely-null rating column.
      const profiledIndex = results.findIndex((r: any) => r.id === profile.id);
      const profileLessIndex = results.findIndex((r: any) => r.organizationId === profileLessOrg.id);
      expect(profiledIndex).toBeLessThan(profileLessIndex);

      const count = await caller.businesses.countBusinesses({});
      expect(count.total).toBeGreaterThanOrEqual(2);
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, profile.id));
      await db.delete(organizations).where(eq(organizations.id, profileLessOrg.id));
      await db.delete(organizations).where(eq(organizations.id, profiledOrg.id));
    }
  });

  // Originally guarded against reintroducing the mirror-image bug: a
  // business_profiles row created without a canonical-organization link
  // (organizationId null) needing FULL JOIN, not LEFT JOIN, from
  // organizations to stay reachable. migration 0071 made organizationId
  // NOT NULL (with a real FK), so this precondition can no longer be
  // constructed at all -- every profile row is now guaranteed to join to a
  // real organizations row. Skipped rather than deleted or faked: the FULL
  // JOIN discipline itself still matters for the organizations-with-no-
  // profile direction, proven by the test above.
  it.skip("a business_profiles row with no linked organizationId is still discoverable (FULL JOIN, not LEFT JOIN) -- obsolete since organizationId became NOT NULL", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [orphanProfile] = await db.insert(businessProfiles).values({
      name: `Test-only Orphan Profile ${Date.now()}`, slug: `test-only-orphan-profile-${Date.now()}`,
      category: "Technology", area: "Nairobi",
      // organizationId deliberately omitted -- null, unlinked.
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makePublicContext());
      const results = await caller.businesses.searchBusinesses({ query: orphanProfile.name, limit: 50 });
      expect(results.some((r: any) => r.id === orphanProfile.id)).toBe(true);
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, orphanProfile.id));
    }
  });
});
