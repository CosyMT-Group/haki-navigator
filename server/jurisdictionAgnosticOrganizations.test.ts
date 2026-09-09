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
    user: { id: userId, role: "citizen", openId: `jurisdiction-test-${userId}`, name: "Jurisdiction Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Universal Organization Intelligence audit, Gate 5 fix: "Kenya-first, not
// Kenya-hardcoded." Kenya/KES remain the platform's real defaults — these
// tests confirm that explicitly — but an organization's country and
// currency are now genuinely overridable, owner-gated fields, and the one
// UI surface that used to force a "KSh" prefix onto every organization's
// pricing regardless of where it actually operates now reads the real
// field instead.
describe("Jurisdiction & currency — Kenya-first default preserved", () => {
  it("an organization created without specifying country/currency still defaults to Kenya/KES (Kenya-first)", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const orgId = await createTestOrganization(db, "Kenya Default Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Kenya Default Test Org", slug: `kenya-default-test-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
    } as any).returning();

    try {
      expect(org.country).toBe("Kenya");
      expect((org as any).currency).toBe("KES");
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });
});

describe("Jurisdiction & currency — genuinely overridable, not hardcoded", () => {
  it("an unauthenticated caller cannot change an organization's jurisdiction", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await expect(
      caller.businesses.updateOrganizationJurisdiction({ businessProfileId: 1, country: "South Africa", currency: "ZAR" })
    ).rejects.toThrow();
  });

  it("the real owner can relocate their organization to a different country and currency, and it is publicly readable", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 950_100_200;
    const orgId = await createTestOrganization(db, "New Country Tomorrow Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "New Country Tomorrow Test Org", slug: `new-country-test-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();

    try {
      const ownerCaller = appRouter.createCaller(makeUserContext(ownerId));
      const result = await ownerCaller.businesses.updateOrganizationJurisdiction({
        businessProfileId: org.id, country: "South Africa", region: "Western Cape", currency: "ZAR",
      });
      expect(result.success).toBe(true);
      expect(result.country).toBe("South Africa");
      expect(result.currency).toBe("ZAR");

      const publicCaller = appRouter.createCaller(makePublicContext());
      const profileResult = await publicCaller.businesses.getBusinessProfile({ slug: org.slug });
      expect((profileResult.profile as any).country).toBe("South Africa");
      expect((profileResult.profile as any).currency).toBe("ZAR");
      // No Kenya leakage — this organization genuinely operates elsewhere.
      expect((profileResult.profile as any).country).not.toBe("Kenya");
      expect((profileResult.profile as any).currency).not.toBe("KES");
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });

  it("rejects a currency code that isn't 3 uppercase letters, rather than accepting free text", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 950_300_400;
    const orgId = await createTestOrganization(db, "Currency Validation Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Currency Validation Test Org", slug: `currency-validation-test-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();

    try {
      const ownerCaller = appRouter.createCaller(makeUserContext(ownerId));
      await expect(
        ownerCaller.businesses.updateOrganizationJurisdiction({ businessProfileId: org.id, country: "South Africa", currency: "rands" })
      ).rejects.toThrow();
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });

  it("organization B's owner cannot relocate organization A", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerA = 950_500_600;
    const ownerB = 950_700_800;
    const orgAId = await createTestOrganization(db, "Jurisdiction Cross-Org Test A");
    const [orgA] = await db.insert(businessProfiles).values({
      organizationId: orgAId,
      name: "Jurisdiction Cross-Org Test A", slug: `jurisdiction-cross-a-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      claimedByUserId: ownerA, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();

    try {
      const callerB = appRouter.createCaller(makeUserContext(ownerB));
      await expect(
        callerB.businesses.updateOrganizationJurisdiction({ businessProfileId: orgA.id, country: "Nigeria", currency: "NGN" })
      ).rejects.toMatchObject({ code: "FORBIDDEN" });
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, orgA.id));
      await deleteTestOrganization(db, orgAId);
    }
  });
});

describe("Jurisdiction & currency — no hardcoded currency string remains in the UI", () => {
  it("BusinessDashboard.tsx no longer forces 'KSh' onto every organization's pricing — it reads the organization's own currency field", () => {
    const source = projectFile("client", "src", "pages", "BusinessDashboard.tsx");
    expect(source).not.toMatch(/`KSh \$\{/);
    expect(source).toContain('(profile as any).currency ?? "KES"');
  });

  it("the organization workspace lets the real owner set country/region/currency via the real, validated, ownership-gated mutation", () => {
    const source = projectFile("client", "src", "pages", "BusinessDashboard.tsx");
    expect(source).toContain("trpc.businesses.updateOrganizationJurisdiction.useMutation");
    expect(source).toContain("Kenya and KES are HAKI's defaults, not a requirement");
  });

  it("the migration is additive only — a new column with a Kenya-first default, no existing data touched", () => {
    const source = projectFile("drizzle", "migrations", "0017_business_profiles_currency.sql");
    expect(source).toContain('ADD COLUMN IF NOT EXISTS "currency"');
    expect(source).toContain("DEFAULT 'KES'");
    expect(source).not.toMatch(/DROP|ALTER COLUMN|RENAME/i);
  });
});
