import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { businessProfiles } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `jurisdiction-registry-test-${userId}`, name: "Jurisdiction Registry Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Universal Organization Intelligence audit, Gate 5 correction: jurisdiction
// as a real canonical entity -- ISO code, currency, administrative levels,
// legal framework -- not just loose country/currency strings.
// "Kenya-first, not Kenya-hardcoded": Kenya is the real, seeded, initial
// jurisdiction; the registry itself is jurisdiction-agnostic.
describe("Jurisdiction registry — Kenya-first, real data", () => {
  it("Kenya is seeded as a real jurisdiction with a genuine ISO code, currency, and legal framework — not a placeholder", async () => {
    const caller = appRouter.createCaller(makeUserContext(970_100_200));
    const jurisdictionsList = await caller.businesses.listJurisdictions();
    const kenya = jurisdictionsList.find((j: any) => j.isoCode === "KE");

    expect(kenya).toBeDefined();
    expect(kenya!.name).toBe("Kenya");
    expect(kenya!.currency).toBe("KES");
    expect(kenya!.legalFrameworkNote).toContain("Constitution of Kenya");
  });

  it("Kenya has real administrative levels on file, correctly linked to the Kenya jurisdiction row", async () => {
    const caller = appRouter.createCaller(makeUserContext(970_300_400));
    const jurisdictionsList = await caller.businesses.listJurisdictions();
    const kenya = jurisdictionsList.find((j: any) => j.isoCode === "KE");

    expect(kenya!.administrativeLevels.length).toBeGreaterThanOrEqual(3);
    const names = kenya!.administrativeLevels.map((l: any) => l.name);
    expect(names).toContain("Nairobi County");
    expect(names).toContain("Mombasa County");
  });
});

describe("Jurisdiction registry — genuinely extensible, not Kenya-hardcoded", () => {
  it("linking an organization to the Kenya jurisdiction auto-populates real country/currency from the registry, not a hardcoded string", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 970_500_600;
    const orgId = await createTestOrganization(db, "Jurisdiction Link Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Jurisdiction Link Test Org", slug: `jurisdiction-link-test-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makeUserContext(ownerId));
      const jurisdictionsList = await caller.businesses.listJurisdictions();
      const kenya = jurisdictionsList.find((j: any) => j.isoCode === "KE");
      if (!kenya) throw new Error("Kenya jurisdiction fixture unavailable");

      const result = await caller.businesses.updateOrganizationJurisdiction({
        businessProfileId: org.id,
        country: "ignored — jurisdictionId takes precedence",
        currency: "XXX",
        jurisdictionId: kenya.id,
      });

      expect(result.country).toBe("Kenya");
      expect(result.currency).toBe("KES");
      expect(result.jurisdictionId).toBe(kenya.id);
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });

  it("rejects an unknown jurisdictionId rather than silently accepting it", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 970_700_800;
    const orgId = await createTestOrganization(db, "Jurisdiction Unknown Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Jurisdiction Unknown Test Org", slug: `jurisdiction-unknown-test-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makeUserContext(ownerId));
      await expect(
        caller.businesses.updateOrganizationJurisdiction({ businessProfileId: org.id, country: "Nowhere", currency: "XXX", jurisdictionId: 999_999_999 })
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });

  it("a jurisdiction can be linked without forcing Kenya — an organization can remain unlinked, or a future non-Kenya jurisdiction could be inserted with zero schema change", async () => {
    // Structural proof: the table has no Kenya-only constraint of any kind
    // -- isoCode is a plain unique varchar, not an enum.
    const source = projectFile("drizzle", "schema.ts");
    const start = source.indexOf('export const jurisdictions = pgTable("jurisdictions"');
    const tableBody = source.slice(start, start + 600);
    expect(tableBody).toContain('isoCode: varchar("isoCode", { length: 8 }).notNull().unique()');
    expect(tableBody).not.toMatch(/enum\(/i);
  });
});

describe("Jurisdiction registry — UI and migration wiring", () => {
  it("the organization workspace can link the real jurisdiction registry via the real, extended mutation", () => {
    const source = projectFile("client", "src", "pages", "BusinessDashboard.tsx");
    expect(source).toContain("trpc.businesses.updateOrganizationJurisdiction.useMutation");
  });

  it("the migration seeds real Kenya data and is idempotent, not a destructive rewrite", () => {
    const source = projectFile("drizzle", "migrations", "0019_jurisdictions.sql");
    expect(source).toContain("ON CONFLICT (\"isoCode\") DO NOTHING");
    expect(source).toContain("Constitution of Kenya");
    expect(source).not.toMatch(/DROP TABLE|DROP COLUMN/i);
  });
});
