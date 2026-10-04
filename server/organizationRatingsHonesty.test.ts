import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { eq } from "drizzle-orm";
import { appRouter } from "./routers";
import { getDb } from "./db";
import { businessProfiles } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";
import { createTestOrganization, deleteTestOrganization } from "./testHelpers/organizationFixture";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Forensic finding: the Organizations "Top Trusted Organizations Leaderboard"
// was displaying fabricated 4.8-star / 30-review placeholder data for every
// real, unreviewed organization (client/src/pages/BusinessDirectory.tsx's
// `org.rating || 4.8` / `org.reviewCount || 30`), and the seed script was
// separately planting synthetic reviews with invented reviewer names
// ("David Ochieng", "Wambui Njeri") plus hardcoded rating/reviewCount
// literals directly on business_profiles. Both bypassed the real,
// correctly-implemented aggregate submitFeedback already computes from
// genuine business_feedback rows. This test locks in: (1) the real
// aggregate path still works, (2) organizations with zero real reviews are
// honestly excluded rather than papered over, (3) the fabrication sources
// are gone from source.
describe("Organization ratings are real, not fabricated", () => {
  it("submitFeedback computes rating/reviewCount from real reviews only", async () => {
    const db = await getDb();
    expect(db).toBeTruthy();
    if (!db) return;

    const suffix = Date.now().toString();
    const orgId = await createTestOrganization(db, `Ratings Honesty Test Co ${suffix}`);
    const [profile] = await db
      .insert(businessProfiles)
      .values({
        organizationId: orgId,
        name: `Ratings Honesty Test Co ${suffix}`,
        slug: `ratings-honesty-test-${suffix}`,
        category: "Financial Services",
        area: "Nairobi",
        county: "Nairobi",
        verificationStatus: "verified",
      })
      .returning();

    try {
      // Before any real review: honest zero, not an invented fallback.
      const [before] = await db.select().from(businessProfiles).where(eq(businessProfiles.id, profile!.id));
      expect(before!.rating).toBe(0);
      expect(before!.reviewCount).toBe(0);

      const caller = appRouter.createCaller(makePublicContext());
      await caller.businesses.submitFeedback({
        businessProfileId: profile!.id,
        rating: 4,
        experienceType: "positive",
        feedbackText: "Genuinely helpful staff and fast turnaround on my application.",
        isAnonymous: false,
      });
      await caller.businesses.submitFeedback({
        businessProfileId: profile!.id,
        rating: 2,
        experienceType: "negative",
        feedbackText: "Long queues and unclear instructions at the front desk.",
        isAnonymous: false,
      });

      const [after] = await db.select().from(businessProfiles).where(eq(businessProfiles.id, profile!.id));
      expect(after!.reviewCount).toBe(2);
      expect(after!.rating).toBe(3); // real average of 4 and 2
    } finally {
      await deleteTestOrganization(db, orgId);
    }
  });

  it("getEcosystemAnalytics excludes unreviewed organizations from the trust leaderboard", async () => {
    const db = await getDb();
    expect(db).toBeTruthy();
    if (!db) return;

    const suffix = Date.now().toString();
    const unreviewedOrgId = await createTestOrganization(db, `Unreviewed Test Co ${suffix}`);
    await db.insert(businessProfiles).values({
      organizationId: unreviewedOrgId,
      name: `Unreviewed Test Co ${suffix}`,
      slug: `unreviewed-test-${suffix}`,
      category: "Financial Services",
      area: "Nairobi",
        county: "Nairobi",
      verificationStatus: "verified",
    });

    try {
      const caller = appRouter.createCaller(makePublicContext());
      const analytics = await caller.businesses.getEcosystemAnalytics();

      for (const org of analytics.topTrusted) {
        expect(org.reviewCount).toBeGreaterThan(0);
      }
      expect(analytics.topTrusted.some((o: any) => o.name === `Unreviewed Test Co ${suffix}`)).toBe(false);
    } finally {
      await deleteTestOrganization(db, unreviewedOrgId);
    }
  });

  it("the leaderboard UI no longer fabricates a rating/review fallback for unreviewed organizations", () => {
    const source = projectFile("client", "src", "pages", "BusinessDirectory.tsx");
    expect(source).not.toContain("org.rating || 4.8");
    expect(source).not.toContain("org.reviewCount || 30");
    // Honest empty state must exist for when nobody has real reviews yet.
    expect(source).toContain("No customer-reviewed organizations yet");
  });

  it("the seed script no longer plants fabricated ratings or synthetic reviewer names", () => {
    const source = projectFile("server", "seeds", "businesses.ts");
    expect(source).not.toMatch(/rating:\s*[\d.]+,\s*\n\s*reviewCount:\s*\d+/);
    expect(source).not.toContain('authorName: "David Ochieng"');
    expect(source).not.toContain('authorName: "Wambui Njeri"');
    expect(source).not.toContain("businessFeedback).values([");
  });
});
