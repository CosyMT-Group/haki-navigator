import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { appRouter } from "./routers";
import { getDb } from "./db";
import { businessAnnouncements, businessProfiles } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("Phase 4 organization communications", () => {
  it("returns only persisted announcements belonging to the requested organization", async () => {
    const db = await getDb();
    expect(db).toBeTruthy();
    if (!db) return;

    const suffix = Date.now().toString();
    const firstOrgId = await createTestOrganization(db, `Phase 4 Test Bank ${suffix}`);
    const secondOrgId = await createTestOrganization(db, `Unrelated Phase 4 Test Bank ${suffix}`);
    const [firstProfile] = await db
      .insert(businessProfiles)
      .values({
        organizationId: firstOrgId,
        name: `Phase 4 Test Bank ${suffix}`,
        slug: `phase4-test-bank-${suffix}`,
        category: "Financial Services",
        area: "Nairobi",
        verificationStatus: "verified",
      })
      .returning();
    const [secondProfile] = await db
      .insert(businessProfiles)
      .values({
        organizationId: secondOrgId,
        name: `Unrelated Phase 4 Test Bank ${suffix}`,
        slug: `unrelated-phase4-test-bank-${suffix}`,
        category: "Financial Services",
        area: "Nairobi",
        verificationStatus: "verified",
      })
      .returning();

    await db.insert(businessAnnouncements).values([
      {
        businessProfileId: firstProfile.id,
        businessName: firstProfile.name,
        title: "Verified profile announcement",
        summary: "An organization-scoped update.",
        content: "Full verified update content.",
        websiteUrl: "https://example.org/first",
        isVerified: true,
      },
      {
        businessProfileId: secondProfile.id,
        businessName: secondProfile.name,
        title: "Unrelated announcement",
        summary: "This must not leak into the first profile.",
        content: "Full unrelated update content.",
        websiteUrl: "https://example.org/second",
        isVerified: true,
      },
    ]);

    const caller = appRouter.createCaller(makePublicContext());
    const response = await caller.businesses.getBusinessProfile({ slug: firstProfile.slug });

    expect(response.profile.announcements).toHaveLength(1);
    expect(response.announcements).toHaveLength(1);
    expect(response.announcements[0]).toMatchObject({
      businessProfileId: firstProfile.id,
      title: "Verified profile announcement",
      isVerified: true,
    });
    expect(response.announcements.some((item: any) => item.businessProfileId === secondProfile.id)).toBe(false);

    await db.delete(businessAnnouncements).where(eq(businessAnnouncements.businessProfileId, firstProfile.id));
    await db.delete(businessAnnouncements).where(eq(businessAnnouncements.businessProfileId, secondProfile.id));
    await db.delete(businessProfiles).where(eq(businessProfiles.id, firstProfile.id));
    await db.delete(businessProfiles).where(eq(businessProfiles.id, secondProfile.id));
    await deleteTestOrganization(db, firstOrgId);
    await deleteTestOrganization(db, secondOrgId);
  });
});
