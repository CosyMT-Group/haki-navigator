import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("Phase 4 organization intelligence business profile", () => {
  it("removes journey-only fields and exposes contact reference metadata", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const result = await caller.businesses.getBusinessProfile({ slug: "muthokonjo-paints-cement" });
    const profile = result.profile as any;

    expect(profile.humanJourneys).toBeUndefined();
    expect(profile.intelligenceMetrics?.journeyReferrals).toBeUndefined();
    expect(profile.contactVerification.sourceUrl).toBe("https://www.muthokonjo.co.ke");
    expect(profile.contactVerification.channels.phone.value).toBe("0722 123 456");
    expect(profile.contactVerification.channels.email.value).toBe("info@muthokonjo.co.ke");
    expect(profile.contactVerification.channels.website.value).toBe("https://www.muthokonjo.co.ke");
  }, 45000); // first DB-touching test in this file pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("uses only Safaricom contact fields persisted on the canonical organization record", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const result = await caller.businesses.getBusinessProfile({ slug: "safaricom-plc" });
    const profile = result.profile as any;

    expect(profile.contactVerification.verificationState).toBe("verified");
    expect(profile.contactVerification.sourceUrl).toBe(profile.websiteUrl);
    expect(profile.contactVerification.channels.phone.status).toBe("verified");
    expect(profile.contactVerification.channels.phone.value).toBe(profile.contactPhone);
    expect(profile.contactVerification.channels.email.value).toBe(profile.contactEmail);
    expect(profile.contactVerification.channels.email.status).toBe("verified");
    expect(profile.contactVerification.channels.whatsapp).toBeUndefined();
    expect(profile.contactVerification.channels.website.value).toBe(profile.websiteUrl);
    expect(profile.contactVerification.supportingSources).toEqual([{ label: "Published organization website", url: profile.websiteUrl }]);
  }, 45000); // first DB-touching test in this file pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("returns NOT_FOUND for an unknown slug rather than substituting another organization", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    await expect(caller.businesses.getBusinessProfile({ slug: "missing-organization-regression" }))
      .rejects.toMatchObject({ code: "NOT_FOUND" });
  }, 45000); // first DB-touching test in this file pays the one-time PGlite master-reseed cost (see server/db.ts)
});
