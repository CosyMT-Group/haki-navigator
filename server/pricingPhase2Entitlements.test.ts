import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { users, businessProfiles, businessInquiries, organizationPlans, organizationSubscriptions } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `pricing-phase2-test-${userId}`, name: "Pricing Phase 2 Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// HAKI commercial packages Phase 2 (2026-10-02/03) -- the live-browser
// verification pass for this phase could reach every PUBLIC-facing part
// (pricing CTA, end-to-end enquiry send) but could not reach the three
// capabilities that require an authenticated org-owner session, since this
// app has only real OAuth and no dev-login bypass; minting a session JWT to
// impersonate a real account was correctly refused as a security bypass.
// This file verifies those three capabilities the way the rest of this
// suite already does for OIC auth -- calling the real tRPC procedures
// through appRouter.createCaller() with a test context, never a forged
// browser session.
describe("Pricing Phase 2 — entitlements, gated analytics, and enquiry replies", () => {
  const ownerUserId = 910_200_300;
  const otherUserId = 910_200_301;
  let organizationId: number;
  let businessProfileId: number;

  beforeAll(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    // The embedded PGlite test fallback starts with an empty
    // organization_plans table (it's seeded on the real DB via a one-off
    // script, not a migration -- see drizzle/migrations/0094's header).
    // requestPaidSubscription needs real priceKesMonthly rows for
    // "professional"/"organization_intelligence" to resolve a price, so
    // seed exactly what this test needs; onConflictDoNothing makes this
    // safe to run even where the catalog is already real (e.g. if a future
    // seed script populates it before this file runs).
    await db.insert(organizationPlans).values([
      { slug: "professional", name: "Professional", tagline: "t", priceKesMonthly: 4999, priceKesAnnual: 49990, priceLabel: "KSh 4,999 / month", features: [], ctaLabel: "Subscribe to Professional", ctaType: "subscribe", sortOrder: 2 },
      { slug: "organization_intelligence", name: "Organization Intelligence", tagline: "t", priceKesMonthly: 14999, priceKesAnnual: 149990, priceLabel: "KSh 14,999 / month", features: [], ctaLabel: "Unlock Organization Intelligence", ctaType: "oic", sortOrder: 3 },
    ] as any).onConflictDoNothing({ target: organizationPlans.slug });

    // organization_subscriptions.requestedByUserId is a real FK to users.id
    // -- unlike the OIC auth-gateway tests (which never insert through that
    // column), requestPaidSubscription does, so the test user needs a real
    // row here.
    await db.insert(users).values([
      { id: ownerUserId, openId: `pricing-phase2-test-${ownerUserId}`, name: "Pricing Phase 2 Test Owner" },
      { id: otherUserId, openId: `pricing-phase2-test-${otherUserId}`, name: "Pricing Phase 2 Test Other" },
    ] as any).onConflictDoNothing({ target: users.id });

    organizationId = await createTestOrganization(db, "Pricing Phase 2 Test Org");
    const [profile] = await db.insert(businessProfiles).values({
      organizationId,
      name: "Pricing Phase 2 Test Org",
      slug: `pricing-phase2-test-org-${organizationId}`,
      category: "Technology", // must match a category with analytics_events for demand intelligence to have real data; absence of matching events is fine -- we only assert detailLevel, not totalSearches
      area: "Nairobi",
      claimedByUserId: ownerUserId,
    } as any).returning({ id: businessProfiles.id });
    businessProfileId = profile!.id;
  }, 60_000); // the embedded test DB's cold-start init + master seed can exceed vitest's 10s default hook timeout

  afterAll(async () => {
    const db = await getDb();
    if (!db) return;
    await db.delete(businessInquiries).where(eq(businessInquiries.businessProfileId, businessProfileId));
    await deleteTestOrganization(db, organizationId); // cascades business_profiles + organization_subscriptions
    await db.delete(users).where(eq(users.id, ownerUserId));
    await db.delete(users).where(eq(users.id, otherUserId));
  }, 60_000);

  describe("requestPaidSubscription generalized to Professional", () => {
    it("creates a real pending_payment row with planSlug=professional and the live catalog price, not a hardcoded one", async () => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      const [professionalPlan] = await db.select({ priceKesMonthly: organizationPlans.priceKesMonthly })
        .from(organizationPlans).where(eq(organizationPlans.slug, "professional")).limit(1);
      expect(professionalPlan?.priceKesMonthly).toBeTruthy();

      const caller = appRouter.createCaller(makeUserContext(ownerUserId));
      const result = await caller.businesses.requestPaidSubscription({ plan: "monthly", planSlug: "professional" });

      expect(result.success).toBe(true);
      expect(result.subscription.planSlug).toBe("professional");
      expect(result.subscription.status).toBe("pending_payment");
      expect(result.subscription.amountKsh).toBe(professionalPlan.priceKesMonthly);
    });

    it("still defaults to organization_intelligence for the pre-existing OIC caller (no planSlug passed)", async () => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      const [oicPlan] = await db.select({ priceKesMonthly: organizationPlans.priceKesMonthly })
        .from(organizationPlans).where(eq(organizationPlans.slug, "organization_intelligence")).limit(1);

      const caller = appRouter.createCaller(makeUserContext(ownerUserId));
      const result = await caller.businesses.requestPaidSubscription({ plan: "monthly" });

      expect(result.subscription.planSlug).toBe("organization_intelligence");
      expect(result.subscription.amountKsh).toBe(oicPlan.priceKesMonthly);
    });
  });

  describe("respondToInquiry", () => {
    it("lets the owning organization reply, advancing status to responded", async () => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      const [inquiry] = await db.insert(businessInquiries).values({
        businessProfileId,
        senderName: "Test Citizen",
        senderEmail: "test-citizen@example.com",
        message: "What are your rates?",
        status: "unread",
      }).returning({ id: businessInquiries.id });

      const caller = appRouter.createCaller(makeUserContext(ownerUserId));
      const result = await caller.businesses.respondToInquiry({ inquiryId: inquiry!.id, response: "Our rates start at KSh 5,000." });

      expect(result.success).toBe(true);
      expect(result.inquiry.status).toBe("responded");
      expect(result.inquiry.response).toBe("Our rates start at KSh 5,000.");
      expect(result.inquiry.respondedByUserId).toBe(ownerUserId);
      expect(result.inquiry.respondedAt).toBeTruthy();
    });

    it("refuses a reply from a user who does not own this organization", async () => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      const [inquiry] = await db.insert(businessInquiries).values({
        businessProfileId,
        senderName: "Test Citizen 2",
        senderEmail: "test-citizen-2@example.com",
        message: "Second enquiry.",
        status: "unread",
      }).returning({ id: businessInquiries.id });

      const caller = appRouter.createCaller(makeUserContext(otherUserId));
      await expect(caller.businesses.respondToInquiry({ inquiryId: inquiry!.id, response: "Not mine to answer." }))
        .rejects.toMatchObject({ code: "FORBIDDEN" });
    });
  });

  describe("Analytics detail gating via canAccess()", () => {
    it("a Starter-tier organization (no active subscription) sees totals only -- no daily trend, county split, or top queries", async () => {
      const caller = appRouter.createCaller(makeUserContext(ownerUserId));
      const engagement = await caller.ops.getOrganizationEngagementIntelligence();
      const demand = await caller.ops.getOrganizationDemandIntelligence();

      expect(engagement?.detailLevel).toBe("totals_only");
      expect(engagement?.byDay).toEqual([]);
      expect(demand?.detailLevel).toBe("totals_only");
      expect(demand?.byDay).toEqual([]);
      expect(demand?.byCounty).toEqual([]);
      expect(demand?.topQueries).toEqual([]);
    });

    it("the same organization sees the full breakdown once it holds an active Professional subscription", async () => {
      const db = await getDb();
      if (!db) throw new Error("Database unavailable");
      await db.insert(organizationSubscriptions).values({
        organizationId,
        plan: "monthly",
        planSlug: "professional",
        status: "active",
        amountKsh: 4999,
        startedAt: new Date(),
      });

      const caller = appRouter.createCaller(makeUserContext(ownerUserId));
      const engagement = await caller.ops.getOrganizationEngagementIntelligence();
      const demand = await caller.ops.getOrganizationDemandIntelligence();

      expect(engagement?.detailLevel).toBe("full");
      expect(demand?.detailLevel).toBe("full");
    });
  });
});
