import { describe, expect, it } from "vitest";
import { hasVoiceNavigationFallback, resolveVoiceNavigationCommand } from "../shared/voiceNavigation";

describe("voice navigation command resolution", () => {
  it("routes supported spoken intents locally", () => {
    expect(resolveVoiceNavigationCommand("I need emergency help")).toMatchObject({ href: "/emergency" });
    expect(resolveVoiceNavigationCommand("open my journeys")).toMatchObject({ href: "/my-journeys" });
    expect(resolveVoiceNavigationCommand("take me to offline packs")).toMatchObject({ href: "/offline" });
  });

  it("does not infer a destination from unsupported speech", () => {
    expect(resolveVoiceNavigationCommand("tell me about the weather")).toBeNull();
  });

  it("requires a visible fallback for unsupported, denied, and unrecognized voice states", () => {
    expect(hasVoiceNavigationFallback("unsupported")).toBe(true);
    expect(hasVoiceNavigationFallback("error")).toBe(true);
    expect(hasVoiceNavigationFallback("unrecognized")).toBe(true);
    expect(hasVoiceNavigationFallback("idle")).toBe(false);
    expect(hasVoiceNavigationFallback("listening")).toBe(false);
  });
});
