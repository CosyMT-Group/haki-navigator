/**
 * Volume I — Chapter 6: Journey Architecture
 *
 * Canonical journey component coverage matrix.
 * Defines the required components of a complete citizen journey and
 * maps each to existing platform artifacts, coverage status, and gaps.
 *
 * This is a reference and governance document — it does not hardcode
 * journey content. All journey data flows through CKM and UDRE.
 *
 * Implementation rule: components with status "missing" or "partial"
 * must surface an honest gap indicator in the UI — never simulate
 * completeness that is absent.
 */

export const JOURNEY_COMPONENT_STATUSES = [
  "covered",
  "partial",
  "missing",
  "not_applicable",
] as const;
export type JourneyComponentStatus = (typeof JOURNEY_COMPONENT_STATUSES)[number];

export const JOURNEY_COMPONENT_CATEGORIES = [
  "intent_eligibility",
  "requirements",
  "steps_process",
  "organisations",
  "documents",
  "costs_risks",
  "alternatives",
  "state_resume",
  "trust_compliance",
  "analytics_monitoring",
  "guidance_ai",
  "maps_location",
  "offline",
] as const;
export type JourneyComponentCategory = (typeof JOURNEY_COMPONENT_CATEGORIES)[number];

export interface JourneyComponentEntry {
  id: string;
  category: JourneyComponentCategory;
  label: string;
  description: string;
  status: JourneyComponentStatus;
  existingArtifacts: string[];
  gapNote: string | null;
  constitutionalConstraint: string | null;
}

/**
 * The canonical journey component coverage matrix.
 * Each entry represents a required component of a complete citizen journey.
 */
export const JOURNEY_COMPONENT_MATRIX: JourneyComponentEntry[] = [
  // ── Intent & Eligibility ─────────────────────────────────────────────────
  {
    id: "intent-declaration",
    category: "intent_eligibility",
    label: "Intent Declaration",
    description: "Explicit statement of what the citizen wants to achieve, mapped to a canonical human intent.",
    status: "covered",
    existingArtifacts: ["shared/humanIntent.ts", "HumanIntentExplorer.tsx", "ContextIntakePage.tsx"],
    gapNote: null,
    constitutionalConstraint: "Intent must map to CKM taxonomy — no hardcoded intent lists.",
  },
  {
    id: "eligibility-check",
    category: "intent_eligibility",
    label: "Eligibility Check",
    description: "Determine whether the citizen meets the criteria to pursue the journey.",
    status: "covered",
    existingArtifacts: ["UDRE execute/query", "OrchestratorPage.tsx", "DecisionExplainer.tsx"],
    gapNote: null,
    constitutionalConstraint: "Eligibility rules must flow through UDRE — never hardcoded in UI.",
  },
  {
    id: "archetype-context",
    category: "intent_eligibility",
    label: "Archetype Context",
    description: "Map the citizen's archetype to relevant journey variants and capability constraints.",
    status: "partial",
    existingArtifacts: ["shared/userArchetypes.ts", "ContextIntakePage.tsx"],
    gapNote: "Archetype-to-journey mapping exists in the catalog but is not yet wired to UDRE execution context.",
    constitutionalConstraint: "Archetype is a capability reference — never an eligibility gate.",
  },

  // ── Requirements ─────────────────────────────────────────────────────────
  {
    id: "document-requirements",
    category: "requirements",
    label: "Required Documents",
    description: "List of documents the citizen must prepare before or during the journey.",
    status: "covered",
    existingArtifacts: ["CKM workflow document nodes", "WorkflowRenderer.tsx", "JourneyView.tsx"],
    gapNote: null,
    constitutionalConstraint: "Document lists must come from CKM — never hardcoded.",
  },
  {
    id: "prerequisite-journeys",
    category: "requirements",
    label: "Prerequisite Journeys",
    description: "Other journeys that must be completed before this one can proceed.",
    status: "partial",
    existingArtifacts: ["CKM workflow dependency edges"],
    gapNote: "Dependency edges exist in CKM schema but are not surfaced in the journey UI as explicit prerequisites.",
    constitutionalConstraint: null,
  },
  {
    id: "fees-costs",
    category: "requirements",
    label: "Fees & Costs",
    description: "Estimated costs, government fees, and third-party charges for the journey.",
    status: "partial",
    existingArtifacts: ["CKM workflow nodes (cost fields)"],
    gapNote: "Cost fields exist in schema. UI displays 'KSh — to verify' per constitution. No live fee data.",
    constitutionalConstraint: "All cost figures must use 'KSh — to verify' until officially confirmed.",
  },

  // ── Steps & Process ──────────────────────────────────────────────────────
  {
    id: "step-by-step-guidance",
    category: "steps_process",
    label: "Step-by-Step Process Guidance",
    description: "Ordered, numbered steps with instructions, tips, and completion indicators.",
    status: "covered",
    existingArtifacts: ["WorkflowRenderer.tsx", "JourneyOrchestrator.tsx", "JourneyView.tsx"],
    gapNote: null,
    constitutionalConstraint: null,
  },
  {
    id: "decision-points",
    category: "steps_process",
    label: "Decision Points & Branching",
    description: "Conditional steps that branch based on citizen context or eligibility outcomes.",
    status: "covered",
    existingArtifacts: ["UDRE execute", "DecisionExplainer.tsx", "OrchestratorPage.tsx"],
    gapNote: null,
    constitutionalConstraint: "Decision logic must flow through UDRE — no UI-level eligibility logic.",
  },
  {
    id: "timeline-estimates",
    category: "steps_process",
    label: "Timeline Estimates",
    description: "Expected duration for each step and the overall journey.",
    status: "partial",
    existingArtifacts: ["CKM workflow nodes (timeline fields)"],
    gapNote: "Timeline fields exist. UI uses 'Planning estimate: to verify' per constitution.",
    constitutionalConstraint: "All timelines must use 'Planning estimate: to verify' until officially confirmed.",
  },
  {
    id: "risk-warnings",
    category: "steps_process",
    label: "Risk Warnings & Failure Modes",
    description: "Known risks, common failure points, and what to do if a step fails.",
    status: "partial",
    existingArtifacts: ["CKM workflow nodes (risk fields)"],
    gapNote: "Risk fields exist in schema but are not consistently surfaced in the journey UI.",
    constitutionalConstraint: null,
  },

  // ── Organisations ────────────────────────────────────────────────────────
  {
    id: "responsible-organisation",
    category: "organisations",
    label: "Responsible Organisation",
    description: "The government body or institution responsible for each step.",
    status: "covered",
    existingArtifacts: ["CKM organisations", "OrganisationDetail.tsx", "WorkflowRenderer.tsx"],
    gapNote: null,
    constitutionalConstraint: null,
  },
  {
    id: "organisation-trust-profile",
    category: "organisations",
    label: "Organisation Trust Profile",
    description: "Trust score, verification status, and service quality indicators for the responsible body.",
    status: "covered",
    existingArtifacts: ["OrganisationTrustProfilePage.tsx", "TrustIntelligenceDashboardPage.tsx", "OPS trust router"],
    gapNote: null,
    constitutionalConstraint: "Trust scores must come from OPS — never hardcoded.",
  },

  // ── Documents ────────────────────────────────────────────────────────────
  {
    id: "document-templates",
    category: "documents",
    label: "Document Templates & Forms",
    description: "Downloadable or fillable templates for required forms.",
    status: "partial",
    existingArtifacts: ["CKM document nodes", "ResourceHub.tsx"],
    gapNote: "Document templates are referenced in CKM but direct download/fill is not yet implemented.",
    constitutionalConstraint: null,
  },
  {
    id: "document-checklist",
    category: "documents",
    label: "Document Checklist",
    description: "Interactive checklist of documents to gather before starting the journey.",
    status: "partial",
    existingArtifacts: ["JourneyView.tsx (step completion tracking)"],
    gapNote: "Step completion tracking exists. A dedicated pre-journey document checklist is not yet implemented.",
    constitutionalConstraint: null,
  },

  // ── Costs & Risks ────────────────────────────────────────────────────────
  {
    id: "cost-breakdown",
    category: "costs_risks",
    label: "Cost Breakdown",
    description: "Itemised breakdown of all fees, charges, and potential hidden costs.",
    status: "partial",
    existingArtifacts: ["CKM workflow cost fields"],
    gapNote: "Cost fields exist. Itemised breakdown UI not yet implemented.",
    constitutionalConstraint: "All cost figures must use 'KSh — to verify'.",
  },
  {
    id: "risk-mitigation",
    category: "costs_risks",
    label: "Risk Mitigation Guidance",
    description: "Actionable advice for avoiding or recovering from common journey risks.",
    status: "missing",
    existingArtifacts: [],
    gapNote: "Risk mitigation guidance not yet implemented. Requires CKM editorial population.",
    constitutionalConstraint: "Must not provide legal advice — only procedural guidance.",
  },

  // ── Alternatives ─────────────────────────────────────────────────────────
  {
    id: "alternative-journeys",
    category: "alternatives",
    label: "Alternative Journeys",
    description: "Other paths to achieve the same goal, including digital, in-person, and agent-assisted options.",
    status: "partial",
    existingArtifacts: ["UDRE query (alternative results)", "UniversalSearch.tsx"],
    gapNote: "Alternative results are returned by UDRE but not surfaced as explicit 'alternative journey' cards.",
    constitutionalConstraint: null,
  },
  {
    id: "emergency-alternative",
    category: "alternatives",
    label: "Emergency Alternative Path",
    description: "Fast-track or emergency route for urgent situations.",
    status: "covered",
    existingArtifacts: ["Emergency.tsx", "emergency router", "UDRE emergency execution"],
    gapNote: null,
    constitutionalConstraint: null,
  },

  // ── State & Resume ───────────────────────────────────────────────────────
  {
    id: "journey-state-persistence",
    category: "state_resume",
    label: "Journey State Persistence",
    description: "Save and resume journey progress across sessions and devices.",
    status: "covered",
    existingArtifacts: ["MyJourneys.tsx", "ResumeJourney.tsx", "journey router (resume by code)"],
    gapNote: null,
    constitutionalConstraint: null,
  },
  {
    id: "anonymous-state",
    category: "state_resume",
    label: "Anonymous State (No Login)",
    description: "Temporary journey state for users who have not logged in.",
    status: "partial",
    existingArtifacts: ["ResumeJourney.tsx (code-based resume)"],
    gapNote: "Code-based resume exists. Local browser state persistence for anonymous users not yet implemented.",
    constitutionalConstraint: "Anonymous state must never be linked to identity without explicit consent.",
  },

  // ── Trust & Compliance ───────────────────────────────────────────────────
  {
    id: "source-verification",
    category: "trust_compliance",
    label: "Source Verification Display",
    description: "Show the verified source and last-updated date for all journey content.",
    status: "partial",
    existingArtifacts: ["CKM workflow verification fields", "AdminDashboard freshness tracking"],
    gapNote: "Verification metadata exists. Not yet consistently displayed in citizen-facing journey UI.",
    constitutionalConstraint: "All content must show source and verification status — never imply certainty without evidence.",
  },
  {
    id: "continuous-compliance",
    category: "trust_compliance",
    label: "Continuous Compliance Monitoring",
    description: "Detect when a journey's underlying regulations or requirements have changed.",
    status: "partial",
    existingArtifacts: ["Governance router", "OPS router", "AdminDashboard freshness/staleness tracking"],
    gapNote: "Staleness tracking exists in admin. Citizen-facing change alerts not yet implemented.",
    constitutionalConstraint: null,
  },

  // ── Analytics & Monitoring ───────────────────────────────────────────────
  {
    id: "journey-analytics",
    category: "analytics_monitoring",
    label: "Journey Completion Analytics",
    description: "Track journey start, step completion, drop-off, and completion rates.",
    status: "partial",
    existingArtifacts: ["OPS router", "journey router (status tracking)"],
    gapNote: "Journey status is tracked. Aggregate analytics dashboard for journey completion not yet implemented.",
    constitutionalConstraint: "Analytics must be consent-aware and anonymised by default.",
  },

  // ── Guidance & AI ────────────────────────────────────────────────────────
  {
    id: "ai-guidance-with-disclosure",
    category: "guidance_ai",
    label: "AI Guidance with Mandatory Disclosure",
    description: "AI-assisted recommendations with clear disclosure of AI involvement.",
    status: "covered",
    existingArtifacts: ["GuidanceDisclosure.tsx", "useHumanNavigationContract.ts"],
    gapNote: null,
    constitutionalConstraint: "AI guidance must always disclose AI involvement and provide a non-AI alternative.",
  },
  {
    id: "explainable-decisions",
    category: "guidance_ai",
    label: "Explainable Decision Rationale",
    description: "Show the reasoning behind UDRE decisions and recommendations.",
    status: "covered",
    existingArtifacts: ["DecisionExplainer.tsx", "UDRE execute (rationale field)"],
    gapNote: null,
    constitutionalConstraint: null,
  },

  // ── Maps & Location ──────────────────────────────────────────────────────
  {
    id: "service-location-map",
    category: "maps_location",
    label: "Service Location Map",
    description: "Map showing the physical location of offices and service points for each journey step.",
    status: "partial",
    existingArtifacts: ["LocationFinder.tsx", "CKM location data"],
    gapNote: "Location finder exists. Inline map within journey steps not yet implemented.",
    constitutionalConstraint: null,
  },

  // ── Offline ──────────────────────────────────────────────────────────────
  {
    id: "offline-journey-access",
    category: "offline",
    label: "Offline Journey Access",
    description: "Access journey steps and requirements without network connectivity.",
    status: "partial",
    existingArtifacts: ["OfflinePacks.tsx", "offline router"],
    gapNote: "Offline packs cover knowledge content. Journey state sync when reconnecting is not yet implemented.",
    constitutionalConstraint: null,
  },
];

// ── Type guards and helpers ───────────────────────────────────────────────────

export function isJourneyComponentCategory(v: string): v is JourneyComponentCategory {
  return JOURNEY_COMPONENT_CATEGORIES.includes(v as JourneyComponentCategory);
}

export function isJourneyComponentStatus(v: string): v is JourneyComponentStatus {
  return JOURNEY_COMPONENT_STATUSES.includes(v as JourneyComponentStatus);
}

export function getComponentsByCategory(
  category: JourneyComponentCategory
): JourneyComponentEntry[] {
  return JOURNEY_COMPONENT_MATRIX.filter((e) => e.category === category);
}

export function getComponentsByStatus(
  status: JourneyComponentStatus
): JourneyComponentEntry[] {
  return JOURNEY_COMPONENT_MATRIX.filter((e) => e.status === status);
}

export function getComponentById(id: string): JourneyComponentEntry | undefined {
  return JOURNEY_COMPONENT_MATRIX.find((e) => e.id === id);
}

export function getJourneyCoverageStats(): Record<
  JourneyComponentCategory,
  Record<JourneyComponentStatus, number>
> {
  const stats = {} as Record<
    JourneyComponentCategory,
    Record<JourneyComponentStatus, number>
  >;
  for (const cat of JOURNEY_COMPONENT_CATEGORIES) {
    stats[cat] = { covered: 0, partial: 0, missing: 0, not_applicable: 0 };
  }
  for (const entry of JOURNEY_COMPONENT_MATRIX) {
    stats[entry.category][entry.status]++;
  }
  return stats;
}

export function getOverallCoverageScore(): {
  covered: number;
  partial: number;
  missing: number;
  total: number;
  scorePercent: number;
} {
  let covered = 0;
  let partial = 0;
  let missing = 0;
  for (const entry of JOURNEY_COMPONENT_MATRIX) {
    if (entry.status === "covered") covered++;
    else if (entry.status === "partial") partial++;
    else if (entry.status === "missing") missing++;
  }
  const total = JOURNEY_COMPONENT_MATRIX.length;
  const scorePercent = Math.round(((covered + partial * 0.5) / total) * 100);
  return { covered, partial, missing, total, scorePercent };
}
