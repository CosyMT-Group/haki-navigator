import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { servicePartners, businessProfiles, ckmOrganisations } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

function makeAdminContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "admin", openId: `partner-bridge-test-${userId}`, name: "Partner Bridge Test Admin" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `partner-bridge-test-${userId}`, name: "Partner Bridge Test User" } as any,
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

// Duplication remediation plan, Section 7.1: service_partners was a third,
// completely unbridged organization-like system. The real overlap this
// fix targets: "Haki Navigator Secretariat" is seeded as an independent
// row in BOTH service_partners (slug haki-navigator) and ckm_organisations
// (slug haki-navigator-sec) by the exact same seed function
// (server/seeds/partners.ts) with no cross-reference between them --
// confirmed by reading the seed file directly, not assumed.
describe("Partner organization bridge — the real Haki Navigator Secretariat duplicate", () => {
  it("confirms the concrete duplicate this fix targets actually exists in seed data", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [partnerRow] = await db.select().from(servicePartners).where(eq(servicePartners.slug, "haki-navigator")).limit(1);
    const [ckmRow] = await db.select().from(ckmOrganisations).where(eq(ckmOrganisations.slug, "haki-navigator-sec")).limit(1);

    expect(partnerRow).toBeDefined();
    expect(ckmRow).toBeDefined();
    expect(partnerRow!.name).toBe("Haki Navigator Secretariat");
    expect(ckmRow!.name).toBe("Haki Navigator Secretariat");
    expect(partnerRow!.organizationId).toBeNull();
  }, 60000); // first DB-touching test in this file pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("a non-admin cannot link or scan for partner organization overlaps", async () => {
    const caller = appRouter.createCaller(makeUserContext(990_100_200));
    await expect(caller.partners.adminFindUnlinkedPartnerOverlaps()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.partners.adminAutoLinkUnambiguousPartnerOverlaps()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.partners.adminLinkPartnerOrganization({ partnerId: 1, ckmOrganisationId: 1 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("the reconciliation scan finds the real overlap", async () => {
    const adminCaller = appRouter.createCaller(makeAdminContext(990_300_400));
    const candidates = await adminCaller.partners.adminFindUnlinkedPartnerOverlaps();
    const match = candidates.find((c: any) => c.partnerSlug === "haki-navigator" && c.linkType === "ckm_organisation");
    expect(match).toBeDefined();
    expect(match!.targetSlug).toBe("haki-navigator-sec");
  });

  it("auto-link resolves the overlap, is idempotent, and getPartnerDetail then resolves one canonical identity", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const adminCaller = appRouter.createCaller(makeAdminContext(990_500_600));

    try {
      const firstRun = await adminCaller.partners.adminAutoLinkUnambiguousPartnerOverlaps();
      expect(firstRun.pairs.some((p: any) => p.partnerSlug === "haki-navigator")).toBe(true);

      const secondRun = await adminCaller.partners.adminAutoLinkUnambiguousPartnerOverlaps();
      expect(secondRun.pairs.some((p: any) => p.partnerSlug === "haki-navigator")).toBe(false);

      const publicCaller = appRouter.createCaller(makePublicContext());
      const detail = await publicCaller.partners.getPartnerDetail({ slug: "haki-navigator" });
      expect(detail.linkedCkmOrganisation).not.toBeNull();
      expect(detail.linkedCkmOrganisation!.slug).toBe("haki-navigator-sec");
    } finally {
      const [partnerRow] = await db.select().from(servicePartners).where(eq(servicePartners.slug, "haki-navigator")).limit(1);
      if (partnerRow) await adminCaller.partners.adminUnlinkPartnerOrganization({ partnerId: partnerRow.id });
    }
  });

  it("a ckm_organisations or business_profiles record can be linked to at most one partner — no duplicate claims", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [ckmRow] = await db.select().from(ckmOrganisations).where(eq(ckmOrganisations.slug, "haki-navigator-sec")).limit(1);
    if (!ckmRow) throw new Error("Fixture unavailable");

    const [otherPartner] = await db.insert(servicePartners).values({
      name: "Partner Bridge Conflict Test Org", slug: `partner-bridge-conflict-${Date.now()}`, partnerType: "other",
    } as any).returning();

    const adminCaller = appRouter.createCaller(makeAdminContext(990_700_800));

    try {
      await adminCaller.partners.adminLinkPartnerOrganization({ partnerId: otherPartner.id, ckmOrganisationId: ckmRow.id });
      const [haki] = await db.select().from(servicePartners).where(eq(servicePartners.slug, "haki-navigator")).limit(1);

      await expect(
        adminCaller.partners.adminLinkPartnerOrganization({ partnerId: haki!.id, ckmOrganisationId: ckmRow.id })
      ).rejects.toMatchObject({ code: "CONFLICT" });
    } finally {
      await db.delete(servicePartners).where(eq(servicePartners.id, otherPartner.id));
    }
  });

  it("reuses a linked business_profiles organization's real currency instead of a hardcoded string", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 990_900_100;
    const orgId = await createTestOrganization(db, "Partner Currency Test Org");
    const [org] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Partner Currency Test Org", slug: `partner-currency-test-${Date.now()}`,
      area: "Test-only validation record", category: "Technology", currency: "ZAR",
    } as any).returning();
    const [partner] = await db.insert(servicePartners).values({
      name: "Partner Currency Test Partner", slug: `partner-currency-partner-${Date.now()}`, partnerType: "other",
    } as any).returning();

    const adminCaller = appRouter.createCaller(makeAdminContext(991_100_200));

    try {
      await adminCaller.partners.adminLinkPartnerOrganization({ partnerId: partner.id, businessProfileId: org.id });

      const publicCaller = appRouter.createCaller(makePublicContext());
      const detail = await publicCaller.partners.getPartnerDetail({ slug: partner.slug });
      expect(detail.linkedBusinessProfile).not.toBeNull();
      expect(detail.linkedBusinessProfile!.currency).toBe("ZAR");
    } finally {
      await db.delete(servicePartners).where(eq(servicePartners.id, partner.id));
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
      await deleteTestOrganization(db, orgId);
    }
  });
});

describe("Partner organization bridge — UI wiring and no-fabrication", () => {
  it("PartnerDetail.tsx no longer hardcodes KSh — it reuses the linked organization's real currency", () => {
    const source = projectFile("client", "src", "pages", "PartnerDetail.tsx");
    expect(source).not.toContain("KSh {parseFloat");
    expect(source).toContain("linkedBusinessProfile?.currency");
  });

  it("PartnerDetail.tsx shows the cross-registry badges only from real linked data", () => {
    const source = projectFile("client", "src", "pages", "PartnerDetail.tsx");
    expect(source).toContain("linkedBusinessProfile &&");
    expect(source).toContain("linkedCkmOrganisation &&");
  });

  it("the admin business directory surfaces partner duplicate identities with a real, callable resolution action", () => {
    const source = projectFile("client", "src", "pages", "AdminBusinesses.tsx");
    expect(source).toContain("trpc.partners.adminFindUnlinkedPartnerOverlaps.useQuery");
    expect(source).toContain("trpc.partners.adminAutoLinkUnambiguousPartnerOverlaps.useMutation");
  });

  it("the migration establishes a real uniqueness constraint on the canonical bridge column, and deliberately contains no hardcoded one-time backfill", () => {
    const source = projectFile("drizzle", "migrations", "0031_service_partners_organization_bridge.sql");
    expect(source).toContain("service_partners_organization_unique");
    expect(source).not.toMatch(/UPDATE service_partners/i);
  });
});
