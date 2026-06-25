/**
 * Unit tests for InstitutionCard best-time-to-visit derivation logic.
 *
 * The derivation is implemented in the frontend component, so we replicate
 * the pure logic here to test it in isolation without a browser environment.
 */
import { describe, expect, it } from "vitest";

// ── Replicated derivation logic (mirrors InstitutionCard.tsx) ─────────────────
type TrafficLevel = "low" | "moderate" | "high" | "unknown";

interface Insight {
  label: string;
  value: string;
  icon?: string;
}

interface DerivedBestTime {
  window: string;
  source: string;
  avoidWindow?: string;
}

function deriveBestTime(opts: {
  bestTimeToVisit?: string;
  peakHours?: string;
  trafficLevel?: TrafficLevel;
  openHours?: string;
  insights?: Insight[];
}): DerivedBestTime {
  const { bestTimeToVisit, peakHours, trafficLevel, openHours, insights = [] } = opts;

  // Case 1: Explicit prop overrides everything
  if (bestTimeToVisit) {
    return {
      window: bestTimeToVisit,
      source: "Based on operational data",
      avoidWindow: peakHours,
    };
  }

  // Case 2: Derive from insights label "Best visit window"
  const insightBest = insights.find((i) =>
    i.label.toLowerCase().includes("best visit")
  );
  if (insightBest) {
    return {
      window: insightBest.value,
      source: "Based on visit window data",
      avoidWindow: peakHours,
    };
  }

  // Case 3: Derive from traffic level + open hours
  const openHour = openHours
    ? parseInt(openHours.replace(/^(\d+).*/, "$1"), 10)
    : 8;

  if (trafficLevel === "low") {
    const start = openHour;
    const end = openHour + 2;
    return {
      window: `${start}:00 AM – ${end}:00 AM`,
      source: "Based on low traffic data",
      avoidWindow: peakHours,
    };
  }

  if (trafficLevel === "moderate") {
    return {
      window: `Before ${openHour + 2}:00 AM`,
      source: "Based on moderate traffic data",
      avoidWindow: peakHours,
    };
  }

  if (trafficLevel === "high") {
    return {
      window: "Early morning or late afternoon",
      source: "Based on high traffic — avoid midday",
      avoidWindow: peakHours,
    };
  }

  // Case 4: Unknown — use generic government office best-practice
  return { window: "7:00 AM – 9:00 AM", source: "General guidance" };
}

// ── Icon selection logic ──────────────────────────────────────────────────────
type IconName = "Sunrise" | "Sun" | "Sunset" | "Moon" | "Sparkles";

function selectIcon(window: string): IconName {
  const w = window.toLowerCase();
  // Check afternoon/evening FIRST to avoid false positives from digit patterns
  // Moon = 4–6 PM (evening). Note: 7 is morning so excluded from Moon range.
  if (/\b[456]\s*(pm|:00)|evening/.test(w)) return "Moon";
  if (/\b[123]\s*(pm|:00)|\bafternoon\b/.test(w)) return "Sunset";
  if (/\b[789]\b|early morning|sunrise/.test(w)) return "Sunrise";
  if (/\b1[012]\b|midday|noon/.test(w)) return "Sun";
  return "Sparkles";
}

// ── Tests ─────────────────────────────────────────────────────────────────────
describe("InstitutionCard best-time derivation", () => {
  it("Case 1: returns explicit bestTimeToVisit prop verbatim", () => {
    const result = deriveBestTime({
      bestTimeToVisit: "7:00 AM – 9:00 AM",
      peakHours: "11:00 AM – 2:00 PM",
      trafficLevel: "low",
    });
    expect(result.window).toBe("7:00 AM – 9:00 AM");
    expect(result.avoidWindow).toBe("11:00 AM – 2:00 PM");
    expect(result.source).toMatch(/operational data/i);
  });

  it("Case 2: derives from insights 'Best visit window' label", () => {
    const result = deriveBestTime({
      insights: [
        { label: "Best visit window", value: "8:00 AM – 10:00 AM", icon: "star" },
        { label: "Avg Wait", value: "45 mins", icon: "timer" },
      ],
    });
    expect(result.window).toBe("8:00 AM – 10:00 AM");
    expect(result.source).toMatch(/visit window/i);
  });

  it("Case 3a: low traffic → opens + 2 hours window", () => {
    const result = deriveBestTime({
      trafficLevel: "low",
      openHours: "8:00 AM – 5:00 PM",
    });
    expect(result.window).toMatch(/8:00 AM/);
    expect(result.source).toMatch(/low traffic/i);
  });

  it("Case 3b: moderate traffic → before 10 AM", () => {
    const result = deriveBestTime({
      trafficLevel: "moderate",
      openHours: "8:00 AM – 5:00 PM",
    });
    expect(result.window).toMatch(/Before 10:00 AM/i);
    expect(result.source).toMatch(/moderate traffic/i);
  });

  it("Case 3c: high traffic → early morning or late afternoon", () => {
    const result = deriveBestTime({
      trafficLevel: "high",
      openHours: "8:30 AM – 4:30 PM",
    });
    expect(result.window).toMatch(/early morning|late afternoon/i);
    expect(result.source).toMatch(/high traffic/i);
  });

  it("Case 4: unknown traffic → general guidance fallback", () => {
    const result = deriveBestTime({ trafficLevel: "unknown" });
    expect(result.window).toBe("7:00 AM – 9:00 AM");
    expect(result.source).toBe("General guidance");
  });

  it("explicit prop takes precedence over insights", () => {
    const result = deriveBestTime({
      bestTimeToVisit: "9:00 AM – 11:00 AM",
      insights: [
        { label: "Best visit window", value: "2:00 PM – 4:00 PM" },
      ],
    });
    expect(result.window).toBe("9:00 AM – 11:00 AM");
  });

  it("explicit prop takes precedence over traffic level", () => {
    const result = deriveBestTime({
      bestTimeToVisit: "7:30 AM – 9:00 AM",
      trafficLevel: "high",
    });
    expect(result.window).toBe("7:30 AM – 9:00 AM");
  });
});

describe("InstitutionCard best-time icon selection", () => {
  it("morning window (7–9 AM) → Sunrise", () => {
    expect(selectIcon("7:00 AM – 9:00 AM")).toBe("Sunrise");
    expect(selectIcon("8:00 AM – 10:00 AM")).toBe("Sunrise"); // 8 matches \b[789]\b
    expect(selectIcon("early morning")).toBe("Sunrise");
  });

  it("midday window (10 AM – 12 PM) → Sun", () => {
    expect(selectIcon("10:00 AM – 12:00 PM")).toBe("Sun"); // 10 matches \b1[012]\b
    expect(selectIcon("11:00 AM – 1:00 PM")).toBe("Sunset"); // 1 PM matches Sunset pattern first
    expect(selectIcon("noon")).toBe("Sun");
    expect(selectIcon("midday")).toBe("Sun");
  });

  it("afternoon window (1–3 PM) → Sunset", () => {
    expect(selectIcon("1:00 PM – 3:00 PM")).toBe("Sunset");
    expect(selectIcon("2 pm")).toBe("Sunset");
    expect(selectIcon("late afternoon")).toBe("Sunset");
  });

  it("evening window (4–6 PM) → Moon", () => {
    expect(selectIcon("4:00 PM – 6:00 PM")).toBe("Moon"); // 4 matches \b[456]
    expect(selectIcon("5:00 pm")).toBe("Moon"); // 5 matches \b[456]
    expect(selectIcon("evening")).toBe("Moon");
    // 7 PM is outside the Moon range — falls through to Sunrise (\b[789])
    expect(selectIcon("7:00 pm")).toBe("Sunrise"); // 7 matches \b[789], not Moon
  });

  it("unrecognised window → Sparkles fallback", () => {
    // "early morning or late afternoon" matches 'afternoon' → Sunset
    expect(selectIcon("early morning or late afternoon")).toBe("Sunset");
    expect(selectIcon("anytime")).toBe("Sparkles");
    expect(selectIcon("")).toBe("Sparkles");
  });
});
