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
  }, 15000);

  it("keeps an official customer-care reference for scam comparison", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const result = await caller.businesses.getBusinessProfile({ slug: "safaricom-plc" });
    const profile = result.profile as any;

    expect(profile.contactVerification.verificationState).toBe("verified");
    expect(profile.contactVerification.sourceUrl).toBe("https://www.safaricom.co.ke/about/contact-us");
    expect(profile.contactVerification.channels.phone.status).toBe("verified");
    expect(profile.contactVerification.channels.phone.value).toContain("+254 722 002 100");
    expect(profile.contactVerification.channels.email.value).toBe("customercare@safaricom.co.ke");
    expect(profile.contactVerification.channels.email.status).toBe("verified");
    expect(profile.contactVerification.channels.whatsapp.value).toBe("0722 000 100 (Zuri)");
    expect(profile.contactVerification.channels.website.value).toBe("https://www.safaricom.co.ke");
    expect(profile.contactVerification.supportingSources).toHaveLength(3);
    expect(profile.contactVerification.antiScamNote).toContain("M-PESA PIN");
  }, 15000);
});
