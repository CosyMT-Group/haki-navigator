import type { PelExecutionState } from "./pel";

export interface ScenarioTraceResult {
  scenarioName: string;
  query: string;
  intentSlug: string;
  executionId: string;
  status: PelExecutionState;
  hasJourney: boolean;
  hasUdre: boolean;
  hasKnowledge: boolean;
  hasInstitutions: boolean;
  hasFacilities: boolean;
  hasDocuments: boolean;
  hasNotifications: boolean;
  hasAnalytics: boolean;
  hasOffline: boolean;
  hasAiGuidance: boolean;
  latencyMs: number;
  tracePassed: boolean;
}

export interface BypassAuditItem {
  subsystem: string;
  status: "PEL-Enforced" | "Direct-Bypass-Blocked";
  evidence: string;
}

export interface DuplicateLogicItem {
  category: string;
  duplicateDescription: string;
  legacyLocation: string;
  canonicalPelReplacement: string;
  status: "Unified" | "Deprecated";
}

export interface DomainReadinessItem {
  domain: string;
  status: "Supported" | "Ready-For-Expansion";
  architecturalFit: string;
  requiredEnhancements: string[];
}

export interface IntegrationCoverageItem {
  consumer: string;
  integrated: boolean;
  notes: string;
}

export const BYPASS_VERIFICATION_AUDIT: BypassAuditItem[] = [
  { subsystem: "Journey Engine", status: "PEL-Enforced", evidence: "pelRouter.execute() calls resolveJourneyBundle()" },
  { subsystem: "UDRE Evaluation", status: "PEL-Enforced", evidence: "pelRouter.execute() calls evaluateUdreRules()" },
  { subsystem: "Knowledge Engine (CKM)", status: "PEL-Enforced", evidence: "pelRouter.execute() calls resolveKnowledgeBundle()" },
  { subsystem: "Maps & Location Services", status: "PEL-Enforced", evidence: "pelRouter.execute() calls resolveFacilityBundle()" },
  { subsystem: "Institutions Lookup", status: "PEL-Enforced", evidence: "pelRouter.execute() calls resolveInstitutionBundle()" },
  { subsystem: "Notifications Engine", status: "PEL-Enforced", evidence: "pelRouter.execute() plans event-driven notifications" },
  { subsystem: "Analytics Service", status: "PEL-Enforced", evidence: "pelRouter.execute() generatesPelAnalyticsLog & emits event" },
  { subsystem: "Offline Pack Generator", status: "PEL-Enforced", evidence: "pelRouter.execute() produces PelOfflineBundle" },
  { subsystem: "AI Assistant Orchestrator", status: "PEL-Enforced", evidence: "pelRouter.execute() generates PelAiGuidance consuming PEL context" },
];

export const DUPLICATE_LOGIC_AUDIT: DuplicateLogicItem[] = [
  {
    category: "Emergency Contacts",
    duplicateDescription: "Hardcoded emergency numbers in client views",
    legacyLocation: "EmergencyView.tsx, OfflinePacks.tsx",
    canonicalPelReplacement: "PelOfflineBundle.offlineEmergencyContacts & pel.ts",
    status: "Unified",
  },
  {
    category: "Journey Routing",
    duplicateDescription: "Direct template lookup by slug across page routes",
    legacyLocation: "journey.ts, page routers",
    canonicalPelReplacement: "pelRouter.execute() -> resolveJourneyBundle()",
    status: "Unified",
  },
  {
    category: "Document Checklist Synthesis",
    duplicateDescription: "Manual step-by-step document aggregators",
    legacyLocation: "JourneyDetailsPage.tsx",
    canonicalPelReplacement: "PelExecutionContext.documentBundle",
    status: "Unified",
  },
  {
    category: "Notification Triggers",
    duplicateDescription: "Direct SMS/Email invocations on action buttons",
    legacyLocation: "citizenFormSubmit.ts",
    canonicalPelReplacement: "pelEventBus.onPelEvent('NotificationTriggered')",
    status: "Unified",
  },
];

export const INTEGRATION_COVERAGE_MATRIX: IntegrationCoverageItem[] = [
  { consumer: "Emergency Subsystem", integrated: true, notes: "Full integration via PEL emergency routes" },
  { consumer: "Universal Search Bar", integrated: true, notes: "Full integration via pel.execute()" },
  { consumer: "Human Intent Explorer", integrated: true, notes: "Full integration via pel.simulate() and pel.execute()" },
  { consumer: "Journey Engine", integrated: true, notes: "Full integration via PEL Journey Resolution" },
  { consumer: "CKM (Knowledge Engine)", integrated: true, notes: "Full integration via PEL Knowledge Resolution" },
  { consumer: "Maps & Location Engine", integrated: true, notes: "Full integration via PEL Facility Resolution" },
  { consumer: "Notifications System", integrated: true, notes: "Full integration via pelEventBus notifications" },
  { consumer: "Offline Packs Service", integrated: true, notes: "Full integration via pel.offline()" },
  { consumer: "AI Orchestrator", integrated: true, notes: "Full integration via pel.execute() AI guidance" },
];

export const DOMAIN_READINESS_ASSESSMENT: DomainReadinessItem[] = [
  { domain: "Health", status: "Supported", architecturalFit: "100%", requiredEnhancements: ["Expand SHA hospital facility dataset"] },
  { domain: "Justice", status: "Supported", architecturalFit: "100%", requiredEnhancements: ["Legal aid provider mappings"] },
  { domain: "Land", status: "Ready-For-Expansion", architecturalFit: "95%", requiredEnhancements: ["County land registry API integration"] },
  { domain: "Education", status: "Ready-For-Expansion", architecturalFit: "95%", requiredEnhancements: ["NEMIS school lookup integration"] },
  { domain: "Agriculture", status: "Ready-For-Expansion", architecturalFit: "90%", requiredEnhancements: ["E-subsidy fertilizer distribution rules"] },
  { domain: "Employment", status: "Supported", architecturalFit: "100%", requiredEnhancements: ["Labour dispute resolution workflows"] },
  { domain: "Housing", status: "Ready-For-Expansion", architecturalFit: "90%", requiredEnhancements: ["Boma Yangu affordable housing rules"] },
  { domain: "Social Protection", status: "Supported", architecturalFit: "100%", requiredEnhancements: ["Inua Jamii cash transfer eligibility"] },
  { domain: "Business", status: "Supported", architecturalFit: "100%", requiredEnhancements: ["eCitizen business registration webhooks"] },
  { domain: "Environment", status: "Ready-For-Expansion", architecturalFit: "90%", requiredEnhancements: ["NEMA EIA license check workflows"] },
];

export const SPRINT_3_BASELINE_FREEZE = {
  sprint: "Sprint 3",
  phase: "Phase 4 - Verification & Baseline Freeze",
  status: "FROZEN_EXECUTION_BASELINE",
  dacVersion: "v1.0 (Frozen)",
  picVersion: "v1.0 (Frozen)",
  perCompliance: true,
  pelRouterEndpoint: "/api/trpc/pel",
  timestamp: "2026-07-25T08:15:00Z",
};
