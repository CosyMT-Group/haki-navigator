// Police-reporting eligibility decision model (Section 5/17 of the
// Institutional Reporting directive).
//
// Deliberately NOT "emergency = true -> create OB." Configuration-driven,
// keyed by the real emergency_scenarios vocabulary this session already
// built (migrations 0035/0039/0052), never invented ad hoc. A medical-only
// scenario recommendation is "not_required" even though it is a real
// emergency; a scenario with a genuine criminal allegation is
// "recommended" — HAKI's own workflow language, never claiming this is an
// official NPS determination (eligibilityStatus values: "not_required" |
// "recommended" | "requested" — "requested" is set only when a human
// explicitly asks for one, never inferred).
//
// This is a recommendation, not an automatic trigger: creating an
// institutional_reports row still requires an explicit call from a real
// human (the citizen, guardian, responder, or admin) with real standing on
// the incident — see createInstitutionalReport in
// server/routers/emergency.ts. This module only answers "should HAKI
// suggest police reporting for this scenario," never "did police reporting
// happen."

export type PoliceReportRecommendation = "not_required" | "recommended";

interface ScenarioPoliceGuidance {
  recommendation: PoliceReportRecommendation;
  // Real-world note on WHY, grounded in the sourced OB investigation
  // (theft/robbery/assault/GBV/missing-person/traffic-accident are the
  // categories the research corroborated as normally OB-relevant; see
  // migration 0052's header for citations) — never a bare boolean with no
  // reasoning trail.
  rationale: string;
  // Whether a human still has to explicitly request it even when
  // recommended, vs. whether HAKI should surface it proactively. Every row
  // here requires human action either way (Section 5: never automatic) —
  // this only controls whether the UI proactively suggests it.
  requiresHumanApproval: true;
}

// Section 17's matrix, as data. Scenario keys not listed here (e.g. every
// "rescue"/"medical" scenario) default to "not_required" — see
// getPoliceReportGuidance's fallback below, which is itself part of the
// matrix, not an omission.
export const POLICE_REPORT_MATRIX: Record<string, ScenarioPoliceGuidance> = {
  theft: {
    recommendation: "recommended",
    rationale: "Property crime — corroborated by sourced research as a standard OB-reportable category (needed for insurance/legal follow-up via an OB abstract).",
    requiresHumanApproval: true,
  },
  robbery: {
    recommendation: "recommended",
    rationale: "Property crime with force/threat — same OB-reportable category as theft, additionally a criminal-security dimension.",
    requiresHumanApproval: true,
  },
  physical_assault_or_threat: {
    recommendation: "recommended",
    rationale: "Assault is P3-form-linked in the sourced research (a P3 requires a prior OB entry) — a clear, corroborated OB-relevant category.",
    requiresHumanApproval: true,
  },
  domestic_violence: {
    recommendation: "recommended",
    rationale: "GBV cases are handled via NPS Gender Desks in the sourced research — still OB-relevant, but the reporting pathway must preserve the extra privacy the research found is intended for these cases.",
    requiresHumanApproval: true,
  },
  sexual_assault: {
    recommendation: "recommended",
    rationale: "Same Gender-Desk / heightened-privacy pathway as domestic_violence.",
    requiresHumanApproval: true,
  },
  femicide: {
    recommendation: "recommended",
    rationale: "A killing is unambiguously police-reportable; also a suspicious-death-adjacent category.",
    requiresHumanApproval: true,
  },
  abduction_kidnapping: {
    recommendation: "recommended",
    rationale: "Criminal-security category with a direct law-enforcement role.",
    requiresHumanApproval: true,
  },
  human_trafficking: {
    recommendation: "recommended",
    rationale: "Criminal-security category; DCI has a dedicated online reporting channel per the sourced research.",
    requiresHumanApproval: true,
  },
  missing_person: {
    recommendation: "recommended",
    rationale: "Missing persons are named in the sourced research as a standard OB-relevant category, distinct from HAKI's own missing_person_cases workflow (migration 0048) — a police report and a HAKI missing-person case are not the same thing and both can exist.",
    requiresHumanApproval: true,
  },
  road_traffic_accident: {
    recommendation: "recommended",
    rationale: "The sourced research specifically confirms an OB abstract is used for traffic-accident insurance claims — well-corroborated.",
    requiresHumanApproval: true,
  },
  unlawful_arrest_detention: {
    recommendation: "not_required",
    rationale: "A complaint against police conduct itself is more appropriately routed to IPOA (Independent Policing Oversight Authority) than to an OB at a police station — outside this module's scope; deliberately not marked \"recommended\" for the police-OB pathway to avoid implying the same institution investigates itself.",
    requiresHumanApproval: true,
  },
  torture: {
    recommendation: "not_required",
    rationale: "Same IPOA-appropriate reasoning as unlawful_arrest_detention when it involves state agents; genuinely ambiguous without more context than a scenario key alone provides — left as a human decision, not an automatic recommendation either way.",
    requiresHumanApproval: true,
  },
  enforced_disappearance: {
    recommendation: "not_required",
    rationale: "Same IPOA-appropriate reasoning as unlawful_arrest_detention/torture.",
    requiresHumanApproval: true,
  },
  extrajudicial_killing: {
    recommendation: "not_required",
    rationale: "Same IPOA-appropriate reasoning — a killing allegedly by state agents is not a standard OB-at-a-station scenario.",
    requiresHumanApproval: true,
  },
  child_abuse: {
    recommendation: "recommended",
    rationale: "Police-reportable, but HAKI's own child-safeguarding standing (guardianUserId, isMinor — migration 0049) governs who can act; this module only answers whether police reporting is normally relevant, not who may invoke it.",
    requiresHumanApproval: true,
  },
  fgm: {
    recommendation: "recommended",
    rationale: "A criminal offence under Kenyan law with a child-protection dimension.",
    requiresHumanApproval: true,
  },
};

export function getPoliceReportGuidance(scenarioKey: string): ScenarioPoliceGuidance {
  return POLICE_REPORT_MATRIX[scenarioKey] ?? {
    recommendation: "not_required",
    // Deliberate, documented default — not a silent omission. Every
    // "rescue" (fire/flood/earthquake/road-hazard-without-injury/etc.) and
    // "medical" scenario, and any scenario key not explicitly listed above,
    // falls here: HAKI never recommends police reporting for a scenario it
    // has no real basis to associate with OB relevance. A human can still
    // explicitly request one (eligibilityStatus: "requested") regardless of
    // this default — this only controls the proactive suggestion.
    rationale: "No sourced basis to recommend police reporting for this scenario by default. A human with standing on this incident may still explicitly request an institutional report.",
    requiresHumanApproval: true,
  };
}
