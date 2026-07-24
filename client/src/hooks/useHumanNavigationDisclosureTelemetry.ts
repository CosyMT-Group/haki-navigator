import { trpc } from "@/lib/trpc";
import { useEffect, useRef } from "react";

type DisclosureTelemetryInput = {
  surface: "navigate" | "universal_search" | "journey" | "resume_journey" | "offline_packs" | "emergency" | "accessibility_hub";
  sessionHash?: string;
  enabled: boolean;
};

/** Records one anonymized, consent-free presentation event per mounted surface. */
export function useHumanNavigationDisclosureTelemetry({ surface, sessionHash, enabled }: DisclosureTelemetryInput) {
  const recorded = useRef(false);
  const recordExperience = trpc.ops.recordExperience.useMutation();

  useEffect(() => {
    if (!enabled || recorded.current) return;
    recorded.current = true;
    recordExperience.mutate({
      entityType: "human_navigation_contract",
      entityId: 0,
      entitySlug: surface,
      jurisdictionCode: "KE",
      outcomeType: "guidance_disclosure_presented",
      sessionHash,
      deviceType: "web",
      networkType: navigator.onLine ? "online" : "offline",
      consentGiven: false,
    });
  }, [enabled, recordExperience, sessionHash, surface]);
}
