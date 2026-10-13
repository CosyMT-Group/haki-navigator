/**
 * Executive Summary narrative -- OIC Command Center rebuild.
 *
 * Generates the plain-language briefing sentence(s) the Executive Summary
 * panel leads with. This is template selection over REAL, already-computed
 * values (the same ones ExecutiveCommandCenterPanel.tsx derives for its
 * signal tiles and evidence strip), not free text generation -- every
 * sentence that can appear is gated by a real condition, and no sentence
 * ever states a magnitude ("N areas", "N signals") that wasn't actually
 * counted. When the organization has too little real data to say anything
 * specific, the function says exactly that, rather than reaching for a
 * plausible-sounding placeholder -- same standard as every other honest-
 * empty state on this screen.
 *
 * Kept separate from the panel component so it's independently testable and
 * reusable if another OIC layer wants a similar briefing line later.
 */

export type RiskTier = "low" | "medium" | "high";
export type TrendDirection = "improving" | "declining" | "stable" | "insufficient_data";

export type NarrativeInput = {
  riskTier: RiskTier;
  trendDirection: TrendDirection;
  openDecisionsCount: number;
  unreviewedSignalsCount: number;
  bottlenecksCount: number;
  /** null when no real demand trend could be derived (too little data) -- never guessed. */
  demandTrendUp: boolean | null;
  demandTotalSearches: number | null;
  hasQualityScore: boolean;
  hasProvisionalRating: boolean;
};

export type NarrativeResult = {
  headline: string;
  supportingLines: string[];
};

export function generateExecutiveNarrative(input: NarrativeInput): NarrativeResult {
  const {
    riskTier, trendDirection, openDecisionsCount, unreviewedSignalsCount,
    bottlenecksCount, demandTrendUp, demandTotalSearches, hasQualityScore, hasProvisionalRating,
  } = input;

  const totalAttentionItems = unreviewedSignalsCount + bottlenecksCount + (trendDirection === "declining" ? 1 : 0);
  const hasAnyRealSignal = hasQualityScore || hasProvisionalRating || totalAttentionItems > 0 || trendDirection !== "insufficient_data";

  // Headline: the single most important real condition, worst-first -- the
  // same priority order the signal tiles above it already use.
  let headline: string;
  if (riskTier === "high") {
    headline = "Your organization has elevated risk signals that need attention.";
  } else if (trendDirection === "declining") {
    headline = "Service performance is declining and needs review.";
  } else if (!hasAnyRealSignal) {
    headline = "Your organization's intelligence picture is still building.";
  } else if (totalAttentionItems > 0) {
    headline = "Your organization is stable, with items to review.";
  } else if (trendDirection === "improving") {
    headline = "Your organization is performing well, with improving trends.";
  } else {
    headline = "Your organization is stable.";
  }

  const supportingLines: string[] = [];

  // Demand -- only ever stated when a real trend was actually derivable;
  // never invents an "N areas" breakdown the backend doesn't compute.
  if (demandTotalSearches != null && demandTotalSearches > 0 && demandTrendUp !== null) {
    supportingLines.push(demandTrendUp ? "Demand is strengthening." : "Demand has softened recently.");
  }

  if (bottlenecksCount > 0) {
    supportingLines.push(`${bottlenecksCount} open operational bottleneck${bottlenecksCount > 1 ? "s are" : " is"} on file.`);
  } else if (hasAnyRealSignal) {
    supportingLines.push("No open operational bottlenecks are on file.");
  }

  if (unreviewedSignalsCount > 0) {
    supportingLines.push(`${unreviewedSignalsCount} emerging signal${unreviewedSignalsCount > 1 ? "s" : ""} require${unreviewedSignalsCount > 1 ? "" : "s"} executive attention.`);
  }

  if (openDecisionsCount > 0) {
    supportingLines.push(`${openDecisionsCount} decision${openDecisionsCount > 1 ? "s are" : " is"} awaiting your input.`);
  }

  if (!hasAnyRealSignal) {
    supportingLines.push("Check back as more real activity, signals, and evidence accumulate for this organization.");
  }

  return { headline, supportingLines: supportingLines.slice(0, 3) };
}
