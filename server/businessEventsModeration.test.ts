import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { businessProfiles, businessEvents } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

// businessEvents' moderation gate is the one real trust boundary this
// feature adds: a submitted event must be invisible to the public until an
// admin approves it, and only the org's own owner/editor/admin may submit
// on its behalf. Verifies both ends of that gate against a real, disposable
// test organization -- not mocked.

function makeUserContext(userId: number, role: "citizen" | "admin" = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `business-events-test-${userId}`, name: "Business Events Test User" } as any,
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

const OWNER_USER_ID = 900_100_001;
const OUTSIDER_USER_ID = 900_100_002;
const ADMIN_USER_ID = 900_100_003;

describe("businessEvents moderation gate", () => {
  let db: any;
  let orgId: number;
  let profileId: number;
  let submittedEventId: number;

  beforeAll(async () => {
    db = await getDb();
    orgId = await createTestOrganization(db, `Business Events Test Org ${Date.now()}`, "business");
    const [profile] = await db.insert(businessProfiles).values({
      organizationId: orgId,
      name: "Business Events Test Org",
      slug: `business-events-test-org-${Date.now()}`,
      category: "Technology",
      area: "Nairobi",
      description: "Disposable test fixture for the businessEvents moderation gate test.",
      claimedByUserId: OWNER_USER_ID,
    } as any).returning();
    profileId = profile.id;
  }, 60_000); // first getDb() call in a run triggers a full master seed on the in-memory test DB

  afterAll(async () => {
    if (submittedEventId) await db.delete(businessEvents).where(eq(businessEvents.id, submittedEventId));
    if (profileId) await db.delete(businessProfiles).where(eq(businessProfiles.id, profileId));
    if (orgId) await deleteTestOrganization(db, orgId);
  });

  const submitInput = {
    businessProfileId: 0, // filled in per-test from profileId
    title: "Moderation Gate Test Summit",
    eventType: "summit" as const,
    scheduledStart: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    isVirtual: false,
  };

  it("rejects submission from an unauthenticated caller", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await expect(
      caller.businessEvents.submit({ ...submitInput, businessProfileId: profileId })
    ).rejects.toThrow();
  });

  it("rejects submission from an authenticated user with no relationship to the organization", async () => {
    const caller = appRouter.createCaller(makeUserContext(OUTSIDER_USER_ID));
    await expect(
      caller.businessEvents.submit({ ...submitInput, businessProfileId: profileId })
    ).rejects.toThrow(/publishing access/i);
  });

  it("accepts submission from the organization's real owner, and it lands pending", async () => {
    const caller = appRouter.createCaller(makeUserContext(OWNER_USER_ID));
    const created = await caller.businessEvents.submit({ ...submitInput, businessProfileId: profileId });
    expect(created.moderationStatus).toBe("pending");
    submittedEventId = created.id;
  });

  it("a pending event is invisible in the public list", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const { items } = await caller.businessEvents.list({});
    expect(items.some((e: any) => e.id === submittedEventId)).toBe(false);
  });

  it("an admin-approved event becomes visible in the public list", async () => {
    const adminCaller = appRouter.createCaller(makeUserContext(ADMIN_USER_ID, "admin"));
    const updated = await adminCaller.businessEvents.adminModerate({ id: submittedEventId, decision: "approved" });
    expect(updated.moderationStatus).toBe("approved");

    const publicCaller = appRouter.createCaller(makePublicContext());
    const { items } = await publicCaller.businessEvents.list({});
    expect(items.some((e: any) => e.id === submittedEventId)).toBe(true);
  });
});
