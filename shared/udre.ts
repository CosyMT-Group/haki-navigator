/**
 * Universal Decision & Rules Engine (UDRE) — Shared Types
 * Phase 24: Haki Navigator
 *
 * DESIGN PRINCIPLE:
 * - Rules determine outcomes. AI explains them.
 * - Application code contains ZERO business logic.
 * - All decisions originate from reusable, declarative, versioned rules.
 */

// ── Decision Categories ───────────────────────────────────────────────────────

export type UDREDecisionCategory =
  | "eligibility"
  | "routing"
  | "document"
  | "fee"
  | "timeline"
  | "emergency"
  | "notification"
  | "recommendation"
  | "journey"
  | "escalation";

export type UDREDecisionStatus = "draft" | "active" | "deprecated" | "archived";

export type UDREVerificationStatus = "unverified" | "verified" | "disputed";

// ── Rule Types ────────────────────────────────────────────────────────────────

export type UDRERuleDecisionType =
  | "boolean"
  | "value"
  | "list"
  | "route"
  | "score"
  | "action_set";

// ── Condition Operators ───────────────────────────────────────────────────────

export type UDREConditionOperator =
  | "eq" | "neq"
  | "gt" | "gte" | "lt" | "lte"
  | "in" | "not_in"
  | "contains" | "starts_with" | "ends_with"
  | "between"
  | "is_null" | "is_not_null"
  | "geofence"
  | "date_before" | "date_after" | "date_between"
  | "matches_regex"
  | "graph_has_edge"
  | "ops_status_is"
  | "confidence_gte";

export type UDRELogicalOperator = "AND" | "OR" | "NOT";

export type UDREValueType = "literal" | "input_ref" | "ckm_ref" | "ops_ref" | "computed";

// ── Action Types ──────────────────────────────────────────────────────────────

export type UDREActionType =
  | "select_workflow"
  | "branch_workflow"
  | "request_document"
  | "recommend_office"
  | "escalate_emergency"
  | "recommend_hospital"
  | "recommend_org"
  | "recommend_alternative"
  | "send_notification"
  | "set_reminder"
  | "suggest_appointment"
  | "return_eligibility"
  | "calculate_fee"
  | "estimate_timeline"
  | "navigate"
  | "recommend_offline_pack"
  | "create_case"
  | "recommend_appeal"
  | "recommend_article"
  | "explain_with_ai"
  | "record_analytics"
  | "set_variable"
  | "trigger_decision";

// ── Input Types ───────────────────────────────────────────────────────────────

export type UDREInputType =
  | "citizen_profile"
  | "document"
  | "location"
  | "operational"
  | "workflow_state"
  | "device"
  | "sensor"
  | "external_api";

export type UDREInputDataType =
  | "string" | "number" | "boolean" | "date" | "list" | "object";

// ── Emergency Types ───────────────────────────────────────────────────────────

export type UDREEmergencyType =
  | "road_accident"
  | "medical"
  | "fire"
  | "flood"
  | "crime"
  | "gbv"
  | "lost_child"
  | "natural_disaster"
  | "mental_health"
  | "poisoning"
  | "animal_attack"
  | "civil_unrest"
  | "structural_collapse"
  | "missing_person";

// ── Journey Step Types ────────────────────────────────────────────────────────

export type UDREJourneyStepType =
  | "decision"
  | "workflow"
  | "document"
  | "office_visit"
  | "online_service"
  | "wait"
  | "notification"
  | "checkpoint";

// ── AI Interaction Types ──────────────────────────────────────────────────────

export type UDREAIInteractionType =
  | "intent_interpretation"
  | "decision_mapping"
  | "outcome_explanation"
  | "knowledge_summary"
  | "question_answer"
  | "translation"
  | "language_simplification";

// ── Conflict Types ────────────────────────────────────────────────────────────

export type UDREConflictType =
  | "overlapping_conditions"
  | "contradictory_actions"
  | "circular_dependency"
  | "priority_tie";

// ── Execution Context ─────────────────────────────────────────────────────────

/**
 * The full context passed to the UDRE engine at execution time.
 * Every input defined in udre_inputs must be resolvable from this context.
 */
export interface UDREExecutionContext {
  // Citizen profile
  citizenProfile?: {
    age?: number;
    county?: string;
    country?: string;
    language?: string;
    disability?: boolean;
    disabilityType?: string;
    personaType?: "citizen" | "business" | "ngo" | "government" | "visitor";
    documents?: string[];     // List of document slugs the citizen has
    businessType?: string;
    healthStatus?: string;
  };

  // Location
  location?: {
    latitude?: number;
    longitude?: number;
    county?: string;
    subCounty?: string;
    ward?: string;
    country?: string;
  };

  // Current journey / workflow state
  journeyState?: {
    currentWorkflowSlug?: string;
    previousWorkflowSlug?: string;
    completedActions?: string[];
    pendingActions?: string[];
    appointments?: string[];
    blockedStepSlug?: string;
    journeyPlanSlug?: string;
  };

  // Operational intelligence (from ops layer)
  operationalContext?: {
    entityType?: string;
    entityId?: number;
    operationalStatus?: string;
    estimatedWaitMinutes?: number;
    availabilityScore?: number;
  };

  // Device & connectivity
  deviceContext?: {
    deviceType?: "mobile" | "desktop" | "tablet" | "feature_phone";
    networkType?: "online" | "offline" | "low_bandwidth";
    offlinePacksAvailable?: string[];
    language?: string;
  };

  // Emergency context
  emergencyContext?: {
    emergencyType?: UDREEmergencyType;
    severity?: "critical" | "high" | "medium" | "low";
    location?: { latitude: number; longitude: number };
  };

  // Arbitrary additional inputs (for future extensibility)
  additionalInputs?: Record<string, unknown>;
}

// ── Execution Result ──────────────────────────────────────────────────────────

export interface UDREConditionResult {
  conditionId: number;
  inputSlug: string;
  operator: UDREConditionOperator;
  expectedValue: unknown;
  actualValue: unknown;
  result: boolean;
  explanation?: string;
}

export interface UDRERuleResult {
  ruleSlug: string;
  ruleName: string;
  matched: boolean;
  conditionResults: UDREConditionResult[];
  actionsTriggered: UDREActionResult[];
  reason: string;
  confidenceScore: number;
}

export interface UDREActionResult {
  actionType: UDREActionType;
  parameters: Record<string, unknown>;
  result: unknown;
  success: boolean;
  error?: string;
}

export interface UDREDecisionOutput {
  decisionSlug: string;
  decisionName: string;
  category: UDREDecisionCategory;
  rulesEvaluated: UDRERuleResult[];
  actionsTriggered: UDREActionResult[];
  outputSummary: Record<string, unknown>;
  explanation: string;
  explanationSw?: string;
  alternativePaths: AlternativePath[];
  confidenceScore: number;
  executionTimeMs: number;
  fromCache: boolean;
  offlineExecution: boolean;
  applicableLaws?: string[];
  applicableWorkflows?: string[];
  opsIntelligenceUsed?: boolean;
}

export interface AlternativePath {
  description: string;
  decisionSlug?: string;
  workflowSlug?: string;
  conditionsThatWouldChange: string[];
}

// ── Journey Plan ──────────────────────────────────────────────────────────────

export interface UDREJourneyPlan {
  slug: string;
  name: string;
  description?: string;
  triggerDecisionSlug: string;
  jurisdictionCode: string;
  domainSlug?: string;
  targetPersonaType?: string;
  estimatedDurationDays?: number;
  steps: UDREJourneyStep[];
}

export interface UDREJourneyStep {
  stepOrder: number;
  stepType: UDREJourneyStepType;
  name: string;
  description?: string;
  decisionSlug?: string;
  workflowSlug?: string;
  isOptional: boolean;
  branchCondition?: unknown;
  onCompleteDecision?: string;
  onBlockDecision?: string;
  estimatedDurationDays?: number;
}

// ── Emergency Routing ─────────────────────────────────────────────────────────

export interface UDREEmergencyRoute {
  emergencyType: UDREEmergencyType;
  jurisdictionCode: string;
  priority: number;
  immediateActions: string[];
  primaryContacts: EmergencyContact[];
  nearestFacilityType?: string;
  alternativeFacilityType?: string;
  escalationPath: EscalationStep[];
  safetyProtocol: string[];
  evidenceGuidance: string[];
  recoveryWorkflowSlug?: string;
  caseTrackingEnabled: boolean;
  offlineAvailable: boolean;
}

export interface EmergencyContact {
  name: string;
  number: string;
  type: "ambulance" | "police" | "fire" | "rescue" | "helpline" | "hospital" | "other";
  isOfflineAvailable: boolean;
}

export interface EscalationStep {
  order: number;
  action: string;
  contact?: string;
  conditionToEscalate?: string;
}

// ── Rule Administration ───────────────────────────────────────────────────────

export interface UDRERuleTest {
  ruleSlug: string;
  testName: string;
  description?: string;
  inputFixture: UDREExecutionContext;
  expectedOutput: Record<string, unknown>;
  expectedActionTypes?: UDREActionType[];
}

export interface UDRERuleTestResult {
  testName: string;
  passed: boolean;
  actualOutput: Record<string, unknown>;
  actualActionTypes: UDREActionType[];
  diff?: string;
  executionTimeMs: number;
}

export interface UDREConflict {
  conflictType: UDREConflictType;
  ruleSlugA: string;
  ruleSlugB: string;
  description: string;
  severity: "info" | "warning" | "critical";
}

// ── AI Integration Boundary ───────────────────────────────────────────────────

/**
 * AI ROLE BOUNDARY — STRICTLY ENFORCED:
 * AI may: interpret intent, map to decisions, explain outcomes, summarise knowledge, translate.
 * AI must NOT: evaluate conditions, trigger actions, modify rules, or override decisions.
 */
export interface UDREAIRequest {
  userInput: string;
  context: UDREExecutionContext;
  preferredLanguage?: string;
  jurisdictionCode?: string;
}

export interface UDREAIResponse {
  interpretedIntent: string;
  mappedDecisionSlug?: string;
  explanation: string;
  rulesReferenced: string[];
  confidenceScore: number;
  suggestedFollowUpQuestions?: string[];
  translatedExplanation?: Record<string, string>;
}

// ── Seed Data Helpers ─────────────────────────────────────────────────────────

export const UDRE_EMERGENCY_CONTACTS_KE: Record<UDREEmergencyType, EmergencyContact[]> = {
  road_accident:      [{ name: "Kenya Red Cross", number: "1199", type: "ambulance", isOfflineAvailable: true }, { name: "Police Emergency", number: "999", type: "police", isOfflineAvailable: true }],
  medical:            [{ name: "Ambulance", number: "999", type: "ambulance", isOfflineAvailable: true }, { name: "Kenya Red Cross", number: "1199", type: "ambulance", isOfflineAvailable: true }],
  fire:               [{ name: "Fire Brigade", number: "999", type: "fire", isOfflineAvailable: true }, { name: "Police Emergency", number: "999", type: "police", isOfflineAvailable: true }],
  flood:              [{ name: "Kenya Red Cross", number: "1199", type: "rescue", isOfflineAvailable: true }, { name: "National Disaster Operations Centre", number: "0800723225", type: "rescue", isOfflineAvailable: true }],
  crime:              [{ name: "Police Emergency", number: "999", type: "police", isOfflineAvailable: true }, { name: "DCI", number: "0800722203", type: "police", isOfflineAvailable: true }],
  gbv:                [{ name: "GBV Hotline", number: "1195", type: "helpline", isOfflineAvailable: true }, { name: "Police Emergency", number: "999", type: "police", isOfflineAvailable: true }],
  lost_child:         [{ name: "Police Emergency", number: "999", type: "police", isOfflineAvailable: true }, { name: "Childline Kenya", number: "116", type: "helpline", isOfflineAvailable: true }],
  natural_disaster:   [{ name: "Kenya Red Cross", number: "1199", type: "rescue", isOfflineAvailable: true }, { name: "National Disaster Operations Centre", number: "0800723225", type: "rescue", isOfflineAvailable: true }],
  mental_health:      [{ name: "Befrienders Kenya", number: "0800723253", type: "helpline", isOfflineAvailable: true }, { name: "Mathari Hospital", number: "+254202725000", type: "hospital", isOfflineAvailable: false }],
  poisoning:          [{ name: "Ambulance", number: "999", type: "ambulance", isOfflineAvailable: true }, { name: "Poison Control", number: "+254202726300", type: "hospital", isOfflineAvailable: false }],
  animal_attack:      [{ name: "Ambulance", number: "999", type: "ambulance", isOfflineAvailable: true }, { name: "Kenya Wildlife Service", number: "+254202379407", type: "other", isOfflineAvailable: false }],
  civil_unrest:       [{ name: "Police Emergency", number: "999", type: "police", isOfflineAvailable: true }, { name: "Kenya Red Cross", number: "1199", type: "rescue", isOfflineAvailable: true }],
  structural_collapse:[{ name: "Fire Brigade", number: "999", type: "fire", isOfflineAvailable: true }, { name: "Ambulance", number: "999", type: "ambulance", isOfflineAvailable: true }],
  missing_person:     [{ name: "Police Emergency", number: "999", type: "police", isOfflineAvailable: true }, { name: "DCI", number: "0800722203", type: "police", isOfflineAvailable: true }],
};

export const UDRE_ACTION_LABELS: Record<UDREActionType, string> = {
  select_workflow:        "Select Workflow",
  branch_workflow:        "Branch Workflow",
  request_document:       "Request Document",
  recommend_office:       "Recommend Office",
  escalate_emergency:     "Escalate Emergency",
  recommend_hospital:     "Recommend Hospital",
  recommend_org:          "Recommend Organisation",
  recommend_alternative:  "Recommend Alternative",
  send_notification:      "Send Notification",
  set_reminder:           "Set Reminder",
  suggest_appointment:    "Suggest Appointment",
  return_eligibility:     "Return Eligibility Result",
  calculate_fee:          "Calculate Fee",
  estimate_timeline:      "Estimate Timeline",
  navigate:               "Navigate",
  recommend_offline_pack: "Recommend Offline Pack",
  create_case:            "Create Case",
  recommend_appeal:       "Recommend Appeal",
  recommend_article:      "Recommend Knowledge Article",
  explain_with_ai:        "Explain with AI",
  record_analytics:       "Record Analytics Event",
  set_variable:           "Set Variable",
  trigger_decision:       "Trigger Decision",
};
