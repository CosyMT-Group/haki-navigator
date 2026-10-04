import { describe, expect, it } from "vitest";
import { calculateBusinessIntelligenceScore } from "./businessIntelligence";

// MASTER/10 Track 4.5: this function was previously not dormant (confirmed
// wired into server/routers/businesses.ts) but contained several
// unconditionally-fabricated fields — a flat "+124" padding on every
// business's interaction count, a hardcoded fake "0.96 verifiedRatio / 98%
// confidence / PASS" anti-manipulation audit regardless of any real check,
// and marketing-style "factors" claims (e.g. "94%+ First Contact
// Resolution") shown for every business with zero backing data. This suite
// proves those specific fabrications are gone and that the honest,
// real-data-derived replacement behaves correctly at both the zero-data and
// populated-data ends.

describe("calculateBusinessIntelligenceScore — no fabricated data", () => {
  it("reports zero interactions honestly for a business with no real data, not a padded minimum", () => {
    const profile = { verificationStatus: "unverified", claimStatus: "unclaimed" };
    const result = calculateBusinessIntelligenceScore(profile);

    expect(result.totalInteractions).toBe(0);
    expect(result.explanation).not.toMatch(/\d/); // no fabricated number mentioned
    // Nothing on file at all (no credentials, no offerings, no interactions)
    // is a distinct, more honest state than "has credentials but no
    // interactions yet" -- the explanation says so rather than implying
    // credentials exist when none were ever recorded.
    expect(result.explanation.toLowerCase()).toContain("no verified credentials, listed offerings, or customer interactions recorded yet");
    expect(result.assessmentStatus).toBe("not_yet_assessed");
    expect(result.overallScore).toBeNull();
  });

  it("never claims a manipulation-audit PASS or a fabricated confidence score", () => {
    const profile = { verificationStatus: "unverified" };
    const result = calculateBusinessIntelligenceScore(profile);

    expect(result.antiManipulationAudit.auditStatus).not.toMatch(/PASS/i);
    expect(result.antiManipulationAudit.confidenceScore).not.toBe(98);
    // isSuspiciousPattern must be omitted (no real check ran), never defaulted to false
    expect(result.antiManipulationAudit.isSuspiciousPattern).toBeUndefined();
    expect(result.antiManipulationAudit.verifiedRatio).toBe(0);
  });

  it("never includes the removed unconditional marketing-style factor claims", () => {
    const profile = { verificationStatus: "unverified" };
    const result = calculateBusinessIntelligenceScore(profile);
    const allFactors = result.breakdown.flatMap((b) => b.factors);

    expect(allFactors).not.toContain("94%+ First Contact Resolution");
    expect(allFactors).not.toContain("Transparent Complaint Resolution Process");
    expect(allFactors).not.toContain("Verified Delivery Options Available");
    expect(allFactors).not.toContain("Clear Pricing & SLA Requirements");
    expect(allFactors).not.toContain("Active Registration Standing"); // only when registrationStatus is actually Registered/Active
    expect(allFactors).not.toContain("Full Branch & Coverage Presence");
    expect(allFactors).not.toContain("Authentic Brand Portfolio");
    expect(allFactors).not.toContain("Specialized Industry Capabilities");
    expect(allFactors).not.toContain("Multi-channel Digital Support");
    expect(allFactors).not.toContain("Active Platform Interaction");
    expect(allFactors).not.toContain("< 2 Hours Response SLA");
  });

  it("computes totalInteractions exactly from real inputs, with no flat padding added", () => {
    const profile = { reviewCount: 6, verificationStatus: "verified" };
    const inquiries = [{ status: "read" }, { status: "unread" }];
    const result = calculateBusinessIntelligenceScore(profile, [], inquiries, []);

    // Previously this would have been 6 + 2 + 124 = 132. Must now be exactly 8.
    expect(result.totalInteractions).toBe(8);
  });

  it("surfaces real conditional factors only when the backing data actually exists", () => {
    const profile = {
      verificationStatus: "verified",
      registrationStatus: "Registered",
      branchLocations: ["Nairobi", "Mombasa"],
      brandsCarried: ["Brand A"],
      digitalChannels: ["WhatsApp", "Email"],
      deliveryOptions: ["Pickup"],
    };
    const inquiries = [{ status: "read" }];
    const result = calculateBusinessIntelligenceScore(profile, [], inquiries, []);
    const allFactors = result.breakdown.flatMap((b) => b.factors);

    expect(allFactors).toContain("Active Registration Standing");
    expect(allFactors).toContain("2 Branch Locations On File");
    expect(allFactors).toContain("1 Brand Carried");
    expect(allFactors).toContain("2 Digital Channels Listed");
    expect(allFactors).toContain("Delivery Options Listed");
  });

  it("derives confidenceScore from real sample size, not a fixed value", () => {
    const lowSample = calculateBusinessIntelligenceScore({}, [], [], []);
    const highSample = calculateBusinessIntelligenceScore(
      { reviewCount: 250 }, [], [], []
    );
    expect(lowSample.antiManipulationAudit.confidenceScore).toBeLessThan(highSample.antiManipulationAudit.confidenceScore);
  });

  it("insight about trust is conditional on the actual trust score, not always positive", () => {
    const lowTrust = calculateBusinessIntelligenceScore({ verificationStatus: "unverified" });
    const trustInsight = lowTrust.insights.find((i) => i.category === "Trust & Verification");
    expect(trustInsight?.type).toBe("info");
    expect(trustInsight?.title).not.toContain("Strong Customer Trust");
  });
});
