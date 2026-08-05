/**
 * Volume I — Chapter 7: Navigation Engine
 *
 * Canonical navigation engine contract.
 * Defines intent resolution strategies, routing modes, fallback ordering,
 * and the deterministic/non-fabricating resolution boundary.
 *
 * Implementation rule: the navigation engine MUST separate suggestions
 * from decisions. Recommendation rationale must always be inspectable.
 * No routing decision may fabricate content not present in CKM or UDRE.
 */

// ── Resolution strategy types ─────────────────────────────────────────────────

export const RESOLUTION_STRATEGIES = [
  "direct_intent_match",
  "taxonomy_traversal",
  "udre_query",
  "archetype_context",
  "location_context",
  "emergency_override",
  "offline_fallback",
  "no_match",
] as const;
export type ResolutionStrategy = (typeof RESOLUTION_STRATEGIES)[number];

export const ROUTING_MODES = [
  "deterministic",
  "suggestive",
  "emergency",
  "offline",
  "degraded",
] as const;
export type RoutingMode = (typeof ROUTING_MODES)[number];

export const RESOLUTION_STATUSES = [
  "resolved",
  "partial",
  "ambiguous",
  "no_match",
  "error",
] as const;
export type ResolutionStatus = (typeof RESOLUTION_STATUSES)[number];

// ── Navigation engine contract entries ───────────────────────────────────────

export interface NavigationEngineContractEntry {
  id: string;
  strategy: ResolutionStrategy;
  label: string;
  description: string;
  routingMode: RoutingMode;
  inputSignals: string[];
  outputSignals: string[];
  rationale: string;
  fallbackOrder: ResolutionStrategy[];
  offlineBehaviour: "full" | "partial" | "unavailable";
  constitutionalConstraint: string | null;
  existingArtifacts: string[];
  implementationStatus: "implemented" | "partial" | "planned" | "missing";
  gapNote: string | null;
}

/**
 * The canonical navigation engine contract.
 * Each entry defines a resolution strategy and its behaviour.
 */
export const NAVIGATION_ENGINE_CONTRACT: NavigationEngineContractEntry[] = [
  {
    id: "direct-intent-match",
    strategy: "direct_intent_match",
    label: "Direct Intent Match",
    description:
      "Resolve a citizen's stated intent directly to a canonical human intent slug, then route to the corresponding journey or knowledge surface.",
    routingMode: "deterministic",
    inputSignals: ["intent slug", "search query", "taxonomy category"],
    outputSignals: ["journey template ID", "workflow slug", "knowledge node ID"],
    rationale:
      "The citizen has expressed a clear intent that maps 1:1 to a canonical intent in the catalog.",
    fallbackOrder: ["taxonomy_traversal", "udre_query", "no_match"],
    offlineBehaviour: "full",
    constitutionalConstraint:
      "Intent must resolve to CKM taxonomy — never fabricate a journey for an unrecognised intent.",
    existingArtifacts: [
      "shared/humanIntent.ts",
      "HumanIntentExplorer.tsx",
      "ContextIntakePage.tsx",
      "Navigate.tsx",
    ],
    implementationStatus: "implemented",
    gapNote: null,
  },
  {
    id: "taxonomy-traversal",
    strategy: "taxonomy_traversal",
    label: "Taxonomy Traversal",
    description:
      "Navigate the CKM taxonomy tree to find the closest matching domain, category, or life event for an ambiguous query.",
    routingMode: "suggestive",
    inputSignals: ["partial query", "domain hint", "life event keyword"],
    outputSignals: ["taxonomy node list", "suggested intent slugs"],
    rationale:
      "The citizen's query is ambiguous but can be narrowed by traversing the taxonomy hierarchy.",
    fallbackOrder: ["udre_query", "no_match"],
    offlineBehaviour: "full",
    constitutionalConstraint:
      "Suggestions must be labelled as suggestions — never presented as definitive routing decisions.",
    existingArtifacts: [
      "Navigate.tsx",
      "KnowledgeBase.tsx",
      "server/routers/ckm.ts (taxonomy procedures)",
    ],
    implementationStatus: "implemented",
    gapNote: null,
  },
  {
    id: "udre-query-resolution",
    strategy: "udre_query",
    label: "UDRE Query Resolution",
    description:
      "Use the UDRE rules engine to evaluate citizen context (archetype, county, documents, life stage) and return ranked journey recommendations with rationale.",
    routingMode: "deterministic",
    inputSignals: ["archetype slug", "county", "document list", "life stage", "intent slug"],
    outputSignals: ["ranked journey list", "decision rationale", "eligibility flags"],
    rationale:
      "The citizen's context requires rule-based evaluation to determine the most appropriate journey path.",
    fallbackOrder: ["taxonomy_traversal", "no_match"],
    offlineBehaviour: "unavailable",
    constitutionalConstraint:
      "UDRE decisions must expose their rationale. Eligibility must never be hardcoded in UI.",
    existingArtifacts: [
      "OrchestratorPage.tsx",
      "DecisionExplainer.tsx",
      "server/routers/udre.ts",
      "ContextIntakePage.tsx",
    ],
    implementationStatus: "implemented",
    gapNote: null,
  },
  {
    id: "archetype-context-routing",
    strategy: "archetype_context",
    label: "Archetype Context Routing",
    description:
      "Use the citizen's declared archetype to filter and prioritise journey recommendations relevant to their role and capabilities.",
    routingMode: "suggestive",
    inputSignals: ["archetype slug", "archetype group", "accessibility flags"],
    outputSignals: ["filtered journey list", "capability-adjusted UI mode"],
    rationale:
      "The citizen's archetype provides context that improves recommendation relevance without acting as an eligibility gate.",
    fallbackOrder: ["udre_query", "taxonomy_traversal"],
    offlineBehaviour: "full",
    constitutionalConstraint:
      "Archetype is a capability reference — never an eligibility gate. Must not restrict access.",
    existingArtifacts: [
      "shared/userArchetypes.ts",
      "ContextIntakePage.tsx",
      "UserArchetypeDirectory.tsx",
    ],
    implementationStatus: "partial",
    gapNote:
      "Archetype catalog exists and is linked from context intake. Archetype-to-UDRE execution context wiring is not yet complete.",
  },
  {
    id: "location-context-routing",
    strategy: "location_context",
    label: "Location Context Routing",
    description:
      "Use the citizen's county preference or GPS location to filter service offices, county-specific procedures, and local contacts.",
    routingMode: "suggestive",
    inputSignals: ["county preference", "GPS coordinates", "county name"],
    outputSignals: ["county-filtered service list", "nearest office list"],
    rationale:
      "Many government services are county-specific. Location context improves relevance without restricting access.",
    fallbackOrder: ["taxonomy_traversal", "no_match"],
    offlineBehaviour: "partial",
    constitutionalConstraint:
      "GPS access requires explicit browser permission. Location is never stored without consent.",
    existingArtifacts: [
      "LocationFinder.tsx",
      "server/county.test.ts",
      "profile router (county preference)",
    ],
    implementationStatus: "partial",
    gapNote:
      "County preference and location finder exist. Inline county-filtered journey routing not yet wired end-to-end.",
  },
  {
    id: "emergency-override",
    strategy: "emergency_override",
    label: "Emergency Override Routing",
    description:
      "Immediately route to emergency contacts, fast-track procedures, and crisis resources, bypassing normal navigation flow.",
    routingMode: "emergency",
    inputSignals: ["emergency keyword", "emergency category", "crisis signal"],
    outputSignals: ["emergency contact list", "fast-track procedure", "crisis resource"],
    rationale:
      "Emergency situations require immediate, unambiguous routing to life-safety resources.",
    fallbackOrder: ["direct_intent_match"],
    offlineBehaviour: "full",
    constitutionalConstraint:
      "Emergency routing must always be available, even offline. Must never be gated behind authentication.",
    existingArtifacts: [
      "Emergency.tsx",
      "server/routers/emergency.ts",
      "AppLayout.tsx (emergency nav link)",
    ],
    implementationStatus: "implemented",
    gapNote: null,
  },
  {
    id: "offline-fallback-routing",
    strategy: "offline_fallback",
    label: "Offline Fallback Routing",
    description:
      "Route to locally cached content, downloaded offline packs, and static emergency contacts when network is unavailable.",
    routingMode: "offline",
    inputSignals: ["network status", "cached pack list", "intent slug"],
    outputSignals: ["cached journey content", "offline knowledge node", "static emergency contacts"],
    rationale:
      "Citizens in low-connectivity areas must still access critical information.",
    fallbackOrder: ["no_match"],
    offlineBehaviour: "full",
    constitutionalConstraint:
      "Offline content must be clearly labelled with its last-updated date.",
    existingArtifacts: [
      "OfflinePacks.tsx",
      "server/routers/offline.ts",
    ],
    implementationStatus: "partial",
    gapNote:
      "Offline packs exist. Automatic offline-mode detection and routing not yet implemented.",
  },
  {
    id: "no-match-handling",
    strategy: "no_match",
    label: "No-Match Honest Gap Response",
    description:
      "When no resolution strategy produces a confident result, surface an honest gap message with search and contact options.",
    routingMode: "degraded",
    inputSignals: ["failed resolution chain"],
    outputSignals: ["gap message", "search suggestion", "support contact"],
    rationale:
      "Honest gap responses are better than fabricated or misleading results.",
    fallbackOrder: [],
    offlineBehaviour: "full",
    constitutionalConstraint:
      "Must never fabricate a journey or result. Always surface an honest gap with next steps.",
    existingArtifacts: [
      "NotFound.tsx",
      "UniversalSearch.tsx (empty state)",
    ],
    implementationStatus: "partial",
    gapNote:
      "404 and empty search states exist. A structured 'no-match' response with guided next steps is not yet standardised.",
  },
];

// ── Type guards and helpers ───────────────────────────────────────────────────

export function isResolutionStrategy(v: string): v is ResolutionStrategy {
  return RESOLUTION_STRATEGIES.includes(v as ResolutionStrategy);
}

export function isRoutingMode(v: string): v is RoutingMode {
  return ROUTING_MODES.includes(v as RoutingMode);
}

export function getContractByStrategy(
  strategy: ResolutionStrategy
): NavigationEngineContractEntry | undefined {
  return NAVIGATION_ENGINE_CONTRACT.find((e) => e.strategy === strategy);
}

export function getContractsByMode(
  mode: RoutingMode
): NavigationEngineContractEntry[] {
  return NAVIGATION_ENGINE_CONTRACT.filter((e) => e.routingMode === mode);
}

export function getNavigationEngineStats(): {
  total: number;
  implemented: number;
  partial: number;
  planned: number;
  missing: number;
} {
  let implemented = 0, partial = 0, planned = 0, missing = 0;
  for (const e of NAVIGATION_ENGINE_CONTRACT) {
    if (e.implementationStatus === "implemented") implemented++;
    else if (e.implementationStatus === "partial") partial++;
    else if (e.implementationStatus === "planned") planned++;
    else missing++;
  }
  return {
    total: NAVIGATION_ENGINE_CONTRACT.length,
    implemented,
    partial,
    planned,
    missing,
  };
}
