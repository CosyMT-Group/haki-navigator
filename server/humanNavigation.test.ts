import { describe, expect, it } from "vitest";
import { buildGuidanceDisclosure, normalizeHumanIntent } from "../shared/humanNavigation";

describe("Human Navigation Contract", () => {
  it("preserves user choice in an assisted guidance disclosure", () => {
    const disclosure = buildGuidanceDisclosure({ verification: "verified", availability: "offline_ready", assisted: true });
    expect(disclosure.trustLabel).toBe("Verified knowledge");
    expect(disclosure.availabilityLabel).toBe("Available offline");
    expect(disclosure.choiceDescription).toContain("not an automated decision");
  });

  it("treats unverified content as a confirmation requirement", () => {
    const disclosure = buildGuidanceDisclosure({ verification: "needs_confirmation", availability: "connection_limited" });
    expect(disclosure.trustLabel).toBe("Confirm before acting");
    expect(disclosure.availabilityDescription).toContain("live details");
  });

  it("normalizes a human intent without assigning a civic outcome", () => {
    expect(normalizeHumanIntent("  I   need  help with  housing ")).toBe("i need help with housing");
  });
});
