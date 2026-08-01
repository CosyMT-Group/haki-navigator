/**
 * Volume I — Chapter 10: Adaptive Guidance Model
 *
 * Canonical contract for the adaptive guidance system — how Haki Navigator
 * provides contextual guidance to citizens without fabricating information,
 * making decisions on their behalf, or storing behaviour without consent.
 *
 * Constitutional rule: guidance must always be inspectable, attributable,
 * and honest about its limitations. No guidance may substitute for
 * professional legal, medical, or financial advice.
 */

// ── Guidance mode types ───────────────────────────────────────────────────────

export const GUIDANCE_MODES = [
  "contextual_tooltip",
  "inline_explainer",
  "step_by_step",
  "decision_explainer",
  "gap_disclosure",
  "emergency_signpost",
  "offline_notice",
  "ai_conversation",
  "voice_guidance",
  "accessibility_adaptation",
] as const;
export type GuidanceMode = (typeof GUIDANCE_MODES)[number];

export const GUIDANCE_TRIGGER_TYPES = [
  "user_initiated",
  "context_detected",
  "step_transition",
  "error_state",
  "empty_state",
  "offline_state",
  "emergency_signal",
] as const;
export type GuidanceTriggerType = (typeof GUIDANCE_TRIGGER_TYPES)[number];

export const GUIDANCE_IMPLEMENTATION_STATUSES = [
  "implemented",
  "partial",
  "planned",
  "missing",
] as const;
export type GuidanceImplementationStatus =
  (typeof GUIDANCE_IMPLEMENTATION_STATUSES)[number];

// ── Guidance capability entries ───────────────────────────────────────────────

export interface GuidanceCapabilityEntry {
  id: string;
  mode: GuidanceMode;
  label: string;
  description: string;
  triggerTypes: GuidanceTriggerType[];
  implementationStatus: GuidanceImplementationStatus;
  offlineBehaviour: "full" | "partial" | "unavailable";
  existingArtifacts: string[];
  constitutionalConstraint: string | null;
  gapNote: string | null;
  privacyNote: string | null;
  professionalAdviceDisclaimer: boolean;
}

export const GUIDANCE_CAPABILITY_CATALOG: GuidanceCapabilityEntry[] = [
  {
    id: "contextual-tooltip",
    mode: "contextual_tooltip",
    label: "Contextual Tooltip",
    description:
      "Short inline explanations for legal terms, document names, and process steps — surfaced on hover or tap.",
    triggerTypes: ["user_initiated"],
    implementationStatus: "partial",
    offlineBehaviour: "full",
    existingArtifacts: ["WorkflowDetail.tsx (term explanations)", "KnowledgeBase.tsx"],
    constitutionalConstraint:
      "Tooltip content must come from CKM — never hardcoded in component.",
    gapNote:
      "Term explanations exist in workflow detail. A reusable Tooltip component wired to CKM term definitions is not yet standardised.",
    privacyNote: null,
    professionalAdviceDisclaimer: false,
  },
  {
    id: "inline-explainer",
    mode: "inline_explainer",
    label: "Inline Explainer",
    description:
      "Expandable inline explanation panels for complex requirements, eligibility criteria, and cost breakdowns.",
    triggerTypes: ["user_initiated", "context_detected"],
    implementationStatus: "implemented",
    offlineBehaviour: "full",
    existingArtifacts: [
      "DecisionExplainer.tsx",
      "OrchestratorPage.tsx (rationale panel)",
      "WorkflowDetail.tsx",
    ],
    constitutionalConstraint:
      "Explainer content must be attributable to a CKM source — never fabricated.",
    gapNote: null,
    privacyNote: null,
    professionalAdviceDisclaimer: false,
  },
  {
    id: "step-by-step-guidance",
    mode: "step_by_step",
    label: "Step-by-Step Guidance",
    description:
      "Sequential step guidance through a workflow — showing current step, next action, and progress.",
    triggerTypes: ["step_transition", "user_initiated"],
    implementationStatus: "implemented",
    offlineBehaviour: "full",
    existingArtifacts: [
      "OrchestratorPage.tsx",
      "JourneyView.tsx",
      "ContextIntakePage.tsx",
    ],
    constitutionalConstraint:
      "Steps must come from UDRE workflow definition — never hardcoded in UI.",
    gapNote: null,
    privacyNote: null,
    professionalAdviceDisclaimer: false,
  },
  {
    id: "decision-explainer",
    mode: "decision_explainer",
    label: "Decision Explainer",
    description:
      "Transparent explanation of why a particular journey or recommendation was surfaced, including the rules applied.",
    triggerTypes: ["user_initiated", "context_detected"],
    implementationStatus: "implemented",
    offlineBehaviour: "partial",
    existingArtifacts: [
      "DecisionExplainer.tsx",
      "OrchestratorPage.tsx (rationale display)",
      "server/routers/udre.ts",
    ],
    constitutionalConstraint:
      "Decision rationale must always be inspectable. No black-box recommendations.",
    gapNote: null,
    privacyNote: null,
    professionalAdviceDisclaimer: false,
  },
  {
    id: "gap-disclosure",
    mode: "gap_disclosure",
    label: "Gap Disclosure",
    description:
      "Honest disclosure when information is incomplete, outdated, or unavailable — with next steps.",
    triggerTypes: ["empty_state", "error_state"],
    implementationStatus: "partial",
    offlineBehaviour: "full",
    existingArtifacts: [
      "NotFound.tsx",
      "UniversalSearch.tsx (empty state)",
      "EvidencePanel.tsx (awaiting evidence)",
    ],
    constitutionalConstraint:
      "Gaps must never be hidden or simulated. Always surface an honest gap with next steps.",
    gapNote:
      "Individual gap states exist. A standardised GapDisclosure component with consistent messaging is not yet implemented.",
    privacyNote: null,
    professionalAdviceDisclaimer: false,
  },
  {
    id: "emergency-signpost",
    mode: "emergency_signpost",
    label: "Emergency Signpost",
    description:
      "Immediate, unambiguous routing to emergency contacts and crisis resources when an emergency signal is detected.",
    triggerTypes: ["emergency_signal", "user_initiated"],
    implementationStatus: "implemented",
    offlineBehaviour: "full",
    existingArtifacts: [
      "Emergency.tsx",
      "AppLayout.tsx (emergency nav link)",
      "server/routers/emergency.ts",
    ],
    constitutionalConstraint:
      "Emergency signposting must always be available — never gated behind authentication.",
    gapNote: null,
    privacyNote: null,
    professionalAdviceDisclaimer: false,
  },
  {
    id: "offline-notice",
    mode: "offline_notice",
    label: "Offline Mode Notice",
    description:
      "Clear notice when the citizen is in offline mode, with indication of what content is available locally.",
    triggerTypes: ["offline_state"],
    implementationStatus: "partial",
    offlineBehaviour: "full",
    existingArtifacts: ["OfflinePacks.tsx"],
    constitutionalConstraint:
      "Offline content must be labelled with its last-updated date.",
    gapNote:
      "Offline packs exist. Automatic offline-mode detection and a persistent offline banner are not yet implemented.",
    privacyNote: null,
    professionalAdviceDisclaimer: false,
  },
  {
    id: "ai-conversation",
    mode: "ai_conversation",
    label: "AI Conversation Guidance",
    description:
      "Conversational AI guidance for complex queries — with explicit disclosure that it is AI-generated and not legal advice.",
    triggerTypes: ["user_initiated"],
    implementationStatus: "missing",
    offlineBehaviour: "unavailable",
    existingArtifacts: [],
    constitutionalConstraint:
      "AI guidance must be clearly labelled as AI-generated. Must include a professional advice disclaimer. Must not fabricate legal or procedural information.",
    gapNote:
      "AI conversation guidance not implemented. Requires LLM integration, privacy impact assessment, and a mandatory disclaimer framework.",
    privacyNote:
      "Conversation content must not be stored without explicit consent and a clear retention policy.",
    professionalAdviceDisclaimer: true,
  },
  {
    id: "voice-guidance",
    mode: "voice_guidance",
    label: "Voice Guidance",
    description:
      "Text-to-speech guidance for citizens with visual impairments or low literacy.",
    triggerTypes: ["user_initiated", "context_detected"],
    implementationStatus: "partial",
    offlineBehaviour: "partial",
    existingArtifacts: ["useVoiceNavigation.ts"],
    constitutionalConstraint:
      "Voice guidance must not store audio without consent.",
    gapNote:
      "Voice navigation hook exists. Full text-to-speech guidance for workflow steps is not yet implemented.",
    privacyNote:
      "No audio is recorded or stored during voice guidance.",
    professionalAdviceDisclaimer: false,
  },
  {
    id: "accessibility-adaptation",
    mode: "accessibility_adaptation",
    label: "Accessibility Adaptation",
    description:
      "Automatic UI adaptation based on the citizen's accessibility settings: high contrast, font size, screen reader mode.",
    triggerTypes: ["context_detected", "user_initiated"],
    implementationStatus: "implemented",
    offlineBehaviour: "full",
    existingArtifacts: [
      "AccessibilityHub.tsx",
      "ThemeContext.tsx",
      "inclusion_profiles table",
      "NavigationUtilityBar.tsx",
    ],
    constitutionalConstraint:
      "Accessibility settings must be citizen-controlled and never inferred from behaviour.",
    gapNote: null,
    privacyNote: null,
    professionalAdviceDisclaimer: false,
  },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

export function getGuidanceStats(): {
  total: number;
  implemented: number;
  partial: number;
  planned: number;
  missing: number;
  withDisclaimer: number;
} {
  let implemented = 0, partial = 0, planned = 0, missing = 0, withDisclaimer = 0;
  for (const e of GUIDANCE_CAPABILITY_CATALOG) {
    if (e.implementationStatus === "implemented") implemented++;
    else if (e.implementationStatus === "partial") partial++;
    else if (e.implementationStatus === "planned") planned++;
    else missing++;
    if (e.professionalAdviceDisclaimer) withDisclaimer++;
  }
  return {
    total: GUIDANCE_CAPABILITY_CATALOG.length,
    implemented,
    partial,
    planned,
    missing,
    withDisclaimer,
  };
}

export function isGuidanceMode(v: string): v is GuidanceMode {
  return GUIDANCE_MODES.includes(v as GuidanceMode);
}

export function isGuidanceTriggerType(v: string): v is GuidanceTriggerType {
  return GUIDANCE_TRIGGER_TYPES.includes(v as GuidanceTriggerType);
}
