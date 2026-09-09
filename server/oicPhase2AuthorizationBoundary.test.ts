import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { businessProfiles } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

function makeUserContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "citizen", openId: `oic-test-${userId}`, name: "OIC Test User" } as any,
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

// OIC Phase 2 — Authorization Boundary. This is the single server-side
// gate every future OIC screen/procedure will build on:
// authenticated user -> authorized organization -> OIC capability.
// It re-derives ownership from ctx.user.id exactly like
// getMyBusinessDashboard/respondToFeedback — never trusts a client-
// supplied organization ID. These tests are the load-bearing guarantee
// for the rest of OIC: if this boundary is wrong, every screen built on
// top of it is wrong.
describe("OIC authorization boundary (businesses.getMyOicAuthorization)", () => {
  it("an unauthenticated caller cannot call the procedure at all (protectedProcedure)", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await expect(caller.businesses.getMyOicAuthorization()).rejects.toThrow();
  });

  it("an authenticated user who owns no organization is reported unauthorized, with no organization identity leaked", async () => {
    const caller = appRouter.createCaller(makeUserContext(999_888_777));
    const result = await caller.businesses.getMyOicAuthorization();
    expect(result.authorized).toBe(false);
    expect(result.organizationId).toBeNull();
    expect(result.organizationSlug).toBeNull();
  });

  it("an authenticated user who owns a real organization is reported authorized for exactly that organization", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");

    const ownerId = 555_444_333;
    const slug = `oic-auth-test-${Date.now()}`;
    const orgId = await createTestOrganization(db, "OIC Auth Test Org");
    const [inserted] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "OIC Auth Test Org",
      slug,
      area: "Test-only validation record",
      category: "Technology",
      subcategory: "ICT & Software Companies",
      claimedByUserId: ownerId,
      claimStatus: "verified",
      verificationStatus: "unverified",
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makeUserContext(ownerId));
      const result = await caller.businesses.getMyOicAuthorization();
      expect(result.authorized).toBe(true);
      expect(result.organizationId).toBe(inserted.id);
      expect(result.organizationSlug).toBe(slug);

      // Cross-organization isolation: a DIFFERENT authenticated user must
      // never be reported as authorized for this organization.
      const otherCaller = appRouter.createCaller(makeUserContext(111_222_333));
      const otherResult = await otherCaller.businesses.getMyOicAuthorization();
      expect(otherResult.authorized).toBe(false);
      expect(otherResult.organizationId).not.toBe(inserted.id);
    } finally {
      await db.delete(businessProfiles).where(eq(businessProfiles.id, inserted.id));
      await deleteTestOrganization(db, orgId);
    }
  });
});
