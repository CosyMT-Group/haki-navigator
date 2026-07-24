/**
 * Volume I Human Navigation Contract.
 *
 * This file deliberately contains interaction semantics rather than civic facts.
 * Civic knowledge remains in CKM and deterministic decisions remain in UDRE.
 */
export const HUMAN_NAVIGATION_PRINCIPLES = [
  "human_first",
  "journey_first",
  "privacy_first",
  "offline_first",
  "trust_first",
  "knowledge_first",
  "context_aware",
  "ai_assisted_not_dependent",
  "universally_usable",
  "scalable_by_design",
] as const;

export type HumanNavigationPrinciple = (typeof HUMAN_NAVIGATION_PRINCIPLES)[number];
export type GuidanceVerification = "verified" | "needs_confirmation" | "unavailable";
export type GuidanceAvailability = "online" | "offline_ready" | "connection_limited";

export type GuidanceDisclosureInput = {
  verification: GuidanceVerification;
  availability: GuidanceAvailability;
  personalized?: boolean;
  assisted?: boolean;
};

export type GuidanceDisclosure = {
  trustLabel: string;
  trustDescription: string;
  availabilityLabel: string;
  availabilityDescription: string;
  choiceDescription: string;
};

export function buildGuidanceDisclosure(input: GuidanceDisclosureInput): GuidanceDisclosure {
  const trust = input.verification === "verified"
    ? { label: "Verified knowledge", description: "This guidance is grounded in a Haki Navigator knowledge record with a visible verification state." }
    : input.verification === "needs_confirmation"
      ? { label: "Confirm before acting", description: "Some details may change. Review the linked source or contact the responsible institution before relying on this guidance." }
      : { label: "Information unavailable", description: "Haki Navigator cannot verify this information yet. Use another route, official source, or human support." };

  const availability = input.availability === "offline_ready"
    ? { label: "Available offline", description: "This guidance can be included in a supported offline pack." }
    : input.availability === "connection_limited"
      ? { label: "Connection limited", description: "Some live details may not be available. Saved offline guidance and emergency options remain available where supported." }
      : { label: "Online guidance", description: "Current guidance is being retrieved through the governed platform services." };

  return {
    trustLabel: trust.label,
    trustDescription: trust.description,
    availabilityLabel: availability.label,
    availabilityDescription: availability.description,
    choiceDescription: input.personalized
      ? "Your voluntary context may refine suggestions. You can continue without saving personal information and choose another route at any time."
      : input.assisted
        ? "This is a suggestion, not an automated decision. You can compare alternatives, review the evidence, or continue manually."
        : "You remain in control: compare options, review evidence, or continue without sharing optional personal information.",
  };
}

export function normalizeHumanIntent(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}
