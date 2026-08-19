import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { businessProfiles, ckmOrganisations } from "../drizzle/schema";
import { eq } from "drizzle-orm";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

function makeAdminContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "admin", openId: `dup-reconcile-test-${userId}`, name: "Reconciliation Test Admin" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `dup-reconcile-test-${userId}`, name: "Reconciliation Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// A follow-up read-only verification pass found that the original Gate 1
// fix's migration backfill only ever linked the ONE overlap the audit
// happened to spot-check (NTSA) -- Kenya Revenue Authority is genuinely
// duplicated across business_profiles and ckm_organisations too, and was
// silently left unlinked, because a one-time migration can never catch
// overlaps it wasn't specifically told about. This suite proves the real
// fix: a re-runnable, callable reconciliation capability that finds and
// links ALL unambiguous overlaps, not just the one that happened to be
// noticed first.
describe("Organization duplicate reconciliation — catches what the one-time migration missed", () => {
  it("a non-admin cannot run the reconciliation scan or auto-link", async () => {
    const caller = appRouter.createCaller(makeUserContext(980_100_200));
    await expect(caller.businesses.adminFindUnlinkedCkmOverlaps()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.businesses.adminAutoLinkUnambiguousCkmOverlaps()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("finds Kenya Revenue Authority as an unresolved duplicate — the exact gap the follow-up verification caught", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const [kraBusiness] = await db.select().from(businessProfiles).where(eq(businessProfiles.slug, "kenya-revenue-authority")).limit(1);
    const [kraCkm] = await db.select().from(ckmOrganisations).where(eq(ckmOrganisations.slug, "kenya-revenue-authority")).limit(1);
    expect(kraBusiness).toBeDefined();
    expect(kraCkm).toBeDefined();
    expect(kraBusiness!.ckmOrganisationId).toBeNull();

    const adminCaller = appRouter.createCaller(makeAdminContext(980_300_400));
    const candidates = await adminCaller.businesses.adminFindUnlinkedCkmOverlaps();
    const kraCandidate = candidates.find((c: any) => c.ckmSlug === "kenya-revenue-authority");
    expect(kraCandidate).toBeDefined();
    expect(kraCandidate!.businessSlug).toBe("kenya-revenue-authority");
  });

  it("auto-link resolves every unambiguous overlap in one call, and is safe to re-run (idempotent, never double-links)", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const adminCaller = appRouter.createCaller(makeAdminContext(980_500_600));

    try {
      const firstRun = await adminCaller.businesses.adminAutoLinkUnambiguousCkmOverlaps();
      expect(firstRun.linked).toBeGreaterThanOrEqual(1);
      expect(firstRun.pairs.some((p: any) => p.ckmSlug === "kenya-revenue-authority")).toBe(true);

      const [kraBusiness] = await db.select().from(businessProfiles).where(eq(businessProfiles.slug, "kenya-revenue-authority")).limit(1);
      expect(kraBusiness!.ckmOrganisationId).not.toBeNull();

      // Re-running finds nothing left to link — already-linked pairs are
      // never touched again, and nothing gets double-linked.
      const secondRun = await adminCaller.businesses.adminAutoLinkUnambiguousCkmOverlaps();
      expect(secondRun.linked).toBe(0);

      const publicCaller = appRouter.createCaller(makeUserContext(980_700_800));
      const kraProfile = await publicCaller.businesses.getBusinessProfile({ slug: "kenya-revenue-authority" });
      expect(kraProfile.governmentRecord).not.toBeNull();
      expect(kraProfile.governmentRecord.slug).toBe("kenya-revenue-authority");
    } finally {
      // Leave seed data as found for other tests in this run.
      const [kraBusiness] = await db.select().from(businessProfiles).where(eq(businessProfiles.slug, "kenya-revenue-authority")).limit(1);
      const [ntsaBusiness] = await db.select().from(businessProfiles).where(eq(businessProfiles.slug, "ntsa-kenya")).limit(1);
      if (kraBusiness) await adminCaller.businesses.adminUnlinkCkmOrganisation({ businessProfileId: kraBusiness.id });
      if (ntsaBusiness) await adminCaller.businesses.adminUnlinkCkmOrganisation({ businessProfileId: ntsaBusiness.id });
    }
  });

  it("jurisdiction auto-link resolves country-name matches without requiring exact migration-time casing", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 980_900_100;
    const [org] = await db.insert(businessProfiles).values({
      name: "Reconciliation Casing Test Org", slug: `reconcile-casing-test-${Date.now()}`,
      area: "Test-only validation record", category: "Technology",
      country: "kenya", // deliberately different casing than the seeded "Kenya" default / jurisdiction name
      claimedByUserId: ownerId, claimStatus: "verified", verificationStatus: "unverified",
    } as any).returning();

    try {
      const adminCaller = appRouter.createCaller(makeAdminContext(981_100_200));
      const result = await adminCaller.businesses.adminAutoLinkOrganizationJurisdictions();
      expect(result.linked).toBeGreaterThanOrEqual(1);

      const [refreshed] = await db.select().from(businessProfiles).where(eq(businessProfiles.id, org.id)).limit(1);
      expect(refreshed!.jurisdictionId).not.toBeNull();
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, org.id));
    }
  });
});

describe("Organization duplicate reconciliation — UI wiring", () => {
  it("the admin business directory surfaces unresolved duplicate identities with a real, callable resolution action", () => {
    const source = projectFile("client", "src", "pages", "AdminBusinesses.tsx");
    expect(source).toContain("trpc.businesses.adminFindUnlinkedCkmOverlaps.useQuery");
    expect(source).toContain("trpc.businesses.adminAutoLinkUnambiguousCkmOverlaps.useMutation");
    expect(source).toContain("Duplicate Identities");
  });
});
