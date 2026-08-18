import type {
  ContextProfile,
  IntentMatchResult,
  IntentResolutionResult,
} from "./humanIntent";

export const PEL_EXECUTION_STATES = [
  "RECEIVED",
  "INTENT_RESOLVED",
  "CONTEXT_RESOLVED",
  "JOURNEY_SELECTED",
  "RULES_EXECUTED",
  "KNOWLEDGE_RETRIEVED",
  "INSTITUTIONS_RESOLVED",
  "FACILITIES_RESOLVED",
  "DOCUMENTS_SYNTHESIZED",
  "NOTIFICATIONS_PLANNED",
  "ANALYTICS_LOGGED",
  "OFFLINE_PREPARED",
  "COMPLETED",
  "FAILED",
  "PARTIAL",
  "CANCELLED",
  "DISAMBIGUATION_REQUIRED",
] as const;

export type PelExecutionState = (typeof PEL_EXECUTION_STATES)[number];

export interface PelCitizenContext extends ContextProfile {
  citizenId?: string;
}

export interface PelExecutionRequest {
  executionId?: string;
  query: string;
  citizenContext?: PelCitizenContext;
  jurisdiction?: string;
  county?: string;
  language?: string;
  allowPartial?: boolean;
  simulation?: boolean;
}

export interface PelJourneyStep {
  stepNumber: number;
  id?: string | number;
  title: string;
  description: string;
  institution: string;
  estimatedDays?: number;
  costInKes?: number;
  requiredDocuments?: string[];
  tips?: string[];
  officeAddress?: string;
  website?: string;
}

export interface PelJourneyBundle {
  templateId?: number;
  slug: string;
  title: string;
  description: string;
  domain: string;
  jurisdiction: string;
  steps: PelJourneyStep[];
  estimatedTotalDays?: number;
  totalCostInKes?: number;
  // "recorded" — a real, verified journey_templates row was found.
  // "illustrative" — no matching journey exists yet; this is a generic
  // process outline, not institution-specific verified guidance (MASTER/10
  // Track 1.5 governance ruling: illustrative fallback content must be
  // explicitly disclosed, never indistinguishable from real data).
  dataStatus: "recorded" | "illustrative";
}

export interface PelUdreEvaluation {
  ruleCode: string;
  ruleName: string;
  isEligible: boolean;
  reason: string;
  score?: number;
  conditionsMet: string[];
  missingConditions: string[];
}

export interface PelKnowledgeArticle {
  id: number | string;
  title: string;
  slug: string;
  summary: string;
  verificationStatus?: string;
  verified?: boolean;
  type: "article" | "law" | "workflow" | "service";
  citation?: string;
  href?: string;
}

export interface PelInstitutionItem {
  id: number | string;
  name: string;
  slug: string;
  category: string;
  contactEmail?: string;
  contactPhone?: string;
  officeLocations?: string[];
  href?: string;
}

export interface PelFacilityItem {
  id: number | string;
  name: string;
  facilityType: string;
  county: string;
  address?: string;
  verified: boolean;
  coordinates?: { lat: number; lng: number };
  distanceKm?: number;
  href?: string;
}

export interface PelDocumentItem {
  documentCode: string;
  title: string;
  description: string;
  isRequired: boolean;
  issuingAuthority?: string;
}

export interface PelNotificationItem {
  type: "sms" | "email" | "push" | "reminder";
  triggerEvent: string;
  scheduledFor?: string;
  template: string;
  recipientRole?: string;
}

export interface PelAnalyticsLog {
  eventId: string;
  executionId: string;
  intentSlug?: string;
  jurisdiction: string;
  county?: string;
  timestamp: string;
  executionDurationMs: number;
  stepsCount: number;
  status: PelExecutionState;
}

export interface PelOfflineBundle {
  bundleId: string;
  generatedAt: string;
  intentSlug: string;
  journeySlug?: string;
  offlineHtmlSummary: string;
  cachedKnowledge: PelKnowledgeArticle[];
  cachedFacilities: PelFacilityItem[];
  offlineEmergencyContacts?: Array<{ name: string; phone: string }>;
}

export interface PelAiGuidance {
  summary: string;
  keyTakeaways: string[];
  recommendedNextAction: string;
  confidence: number;
}

export interface PelExecutionContext {
  executionId: string;
  createdAt: string;
  updatedAt: string;
  state: PelExecutionState;
  inputQuery: string;
  jurisdiction: string;
  county: string;
  language: string;
  citizenContext: PelCitizenContext;
  intentResolution?: IntentResolutionResult;
  journeyBundle?: PelJourneyBundle;
  udreEvaluations: PelUdreEvaluation[];
  knowledgeBundle: PelKnowledgeArticle[];
  institutionBundle: PelInstitutionItem[];
  facilityBundle: PelFacilityItem[];
  documentBundle: PelDocumentItem[];
  plannedNotifications: PelNotificationItem[];
  analyticsLog?: PelAnalyticsLog;
  offlineBundle?: PelOfflineBundle;
  aiGuidance?: PelAiGuidance;
  warnings: string[];
  errors: string[];
  executionTimeMs: number;
}

export interface PelExecutionResponse {
  executionId: string;
  status: PelExecutionState;
  isPartial: boolean;
  context: PelExecutionContext;
  primaryRoute?: {
    type: "journey" | "emergency" | "service" | "knowledge" | "institution" | "search";
    targetSlug: string;
    label: string;
  };
}
