/**
 * Haki Navigator — Operational Intelligence Shared Types
 * Phase 23: Operational Intelligence, Observability & Continuous Learning
 *
 * DESIGN PRINCIPLE:
 * Operational intelligence is ALWAYS separate from official knowledge.
 * Signals NEVER overwrite verified CKM facts.
 * Every insight carries: source, confidence, freshness, coverage,
 * verification level, and statistical reliability.
 */

// ─── Core Design Principle ────────────────────────────────────────────────────

/**
 * Every operational insight must carry this metadata.
 * Nothing appears as fact without supporting evidence.
 */
export interface OpsInsightMetadata {
  source:               OpsSignalSource;
  confidenceScore:      number;  // 0-100
  freshnessMinutes:     number;  // How old is this data?
  coveragePercent:      number;  // What % of possible signals does this represent?
  verificationLevel:    OpsVerificationLevel;
  statisticalReliability: OpsStatisticalReliability;
  sampleSize:           number;
  lastVerifiedAt:       string | null;
}

export type OpsVerificationLevel =
  | 'unverified'
  | 'citizen_reported'
  | 'field_verified'
  | 'partner_confirmed'
  | 'official_confirmed'
  | 'system_verified';

export type OpsStatisticalReliability =
  | 'insufficient_data'   // < 10 signals
  | 'low'                 // 10-49 signals
  | 'moderate'            // 50-199 signals
  | 'high'                // 200-999 signals
  | 'very_high';          // 1000+ signals

// ─── Stage 1: Operational Status ─────────────────────────────────────────────

export type OpsEntityStatus =
  | 'open'
  | 'closed'
  | 'busy'
  | 'offline'
  | 'limited_service'
  | 'emergency_mode'
  | 'strike'
  | 'maintenance'
  | 'holiday_schedule'
  | 'appointment_only'
  | 'partial_outage'
  | 'system_unavailable'
  | 'power_interruption'
  | 'network_disruption';

export const OPS_STATUS_LABELS: Record<OpsEntityStatus, string> = {
  open:                 'Open',
  closed:               'Closed',
  busy:                 'Busy',
  offline:              'Offline',
  limited_service:      'Limited Service',
  emergency_mode:       'Emergency Mode',
  strike:               'Strike Action',
  maintenance:          'Maintenance',
  holiday_schedule:     'Holiday Schedule',
  appointment_only:     'Appointment Only',
  partial_outage:       'Partial Outage',
  system_unavailable:   'System Unavailable',
  power_interruption:   'Power Interruption',
  network_disruption:   'Network Disruption',
};

export const OPS_STATUS_COLORS: Record<OpsEntityStatus, string> = {
  open:                 'bg-green-100 text-green-800 border-green-200',
  closed:               'bg-red-100 text-red-800 border-red-200',
  busy:                 'bg-amber-100 text-amber-800 border-amber-200',
  offline:              'bg-gray-100 text-gray-700 border-gray-200',
  limited_service:      'bg-yellow-100 text-yellow-800 border-yellow-200',
  emergency_mode:       'bg-red-200 text-red-900 border-red-300',
  strike:               'bg-orange-100 text-orange-800 border-orange-200',
  maintenance:          'bg-blue-100 text-blue-800 border-blue-200',
  holiday_schedule:     'bg-purple-100 text-purple-800 border-purple-200',
  appointment_only:     'bg-indigo-100 text-indigo-800 border-indigo-200',
  partial_outage:       'bg-orange-100 text-orange-800 border-orange-200',
  system_unavailable:   'bg-red-100 text-red-800 border-red-200',
  power_interruption:   'bg-yellow-200 text-yellow-900 border-yellow-300',
  network_disruption:   'bg-blue-100 text-blue-800 border-blue-200',
};

export interface OpsEntityObservability {
  id:                     number;
  jurisdictionCode:       string;
  entityType:             string;
  entityId:               number;
  entitySlug:             string | null;
  operationalStatus:      OpsEntityStatus;
  availabilityScore:      number | null;
  capacityPercent:        number | null;
  estimatedWaitMinutes:   number | null;
  averageCompletionMins:  number | null;
  throughputPerHour:      number | null;
  responseTimeMinutes:    number | null;
  failureRatePct:         number | null;
  escalationRatePct:      number | null;
  citizenSatisfaction:    number | null;
  accessibilityScore:     number | null;
  reliabilityScore:       number | null;
  operationalConfidence:  number;
  peakPeriods:            OpsPeakPeriod[];
  knownDisruptions:       OpsDisruption[];
  advisories:             OpsAdvisory[];
  statusMessage:          string | null;
  statusExpiresAt:        string | null;
  alternativeLocations:   OpsAlternativeLocation[];
  recommendedActions:     string[];
  operationalNotes:       string | null;
  signalCount:            number;
  lastSignalAt:           string | null;
  lastVerifiedAt:         string | null;
  verifiedByType:         string;
  updatedAt:              string;
}

export interface OpsPeakPeriod {
  dayOfWeek:  number;  // 0=Sunday, 6=Saturday
  startHour:  number;
  endHour:    number;
  intensity:  'low' | 'moderate' | 'high' | 'very_high';
}

export interface OpsDisruption {
  type:        string;
  description: string;
  startDate:   string;
  endDate:     string | null;
}

export interface OpsAdvisory {
  message:   string;
  severity:  'info' | 'warning' | 'critical';
  expiresAt: string | null;
}

export interface OpsAlternativeLocation {
  entityType:  string;
  entityId:    number;
  entitySlug:  string;
  label:       string;
  distanceKm?: number;
}

// ─── Stage 2: Signal Engine ───────────────────────────────────────────────────

export type OpsSignalSource =
  | 'citizen_report'
  | 'official_announcement'
  | 'government_api'
  | 'organisation_update'
  | 'sensor_feed'
  | 'emergency_alert'
  | 'system_monitoring'
  | 'field_verification'
  | 'partner_organisation'
  | 'ai_observation'
  | 'scheduled_check';

export type OpsSignalSeverity = 'info' | 'warning' | 'critical' | 'emergency';

export interface OpsSignal {
  id:               number;
  jurisdictionCode: string;
  signalSource:     OpsSignalSource;
  originatorType:   string;
  signalCategory:   string;
  signalTitle:      string | null;
  signalBody:       string | null;
  severity:         OpsSignalSeverity;
  evidenceJson:     OpsEvidence[];
  confidenceScore:  number;
  locationJson:     OpsLocation | null;
  affectedEntities: OpsEntityRef[];
  observedAt:       string;
  estimatedDuration: number | null;
  expiresAt:        string | null;
  reviewStatus:     string;
  resolutionStatus: string;
  createdAt:        string;
}

export interface OpsEvidence {
  type:      'photo' | 'document' | 'url' | 'api_response' | 'observation' | 'testimony';
  value:     string;
  url?:      string;
  timestamp: string;
}

export interface OpsLocation {
  lat:      number;
  lng:      number;
  county?:  string;
  ward?:    string;
  placeId?: string;
}

export interface OpsEntityRef {
  entityType:  string;
  entityId:    number;
  entitySlug?: string;
}

// ─── Stage 3: Service Performance ────────────────────────────────────────────

export interface OpsServicePerformance {
  id:                     number;
  jurisdictionCode:       string;
  entityType:             string;
  entityId:               number;
  entitySlug:             string | null;
  periodType:             string;
  periodStart:            string;
  periodEnd:              string;
  officialTimelineDays:   number | null;
  actualMedianDays:       number | null;
  actualP90Days:          number | null;
  totalRequests:          number;
  completedRequests:      number;
  failedRequests:         number;
  abandonedRequests:      number;
  completionRatePct:      number | null;
  failureRatePct:         number | null;
  abandonmentRatePct:     number | null;
  appealRatePct:          number | null;
  escalationRatePct:      number | null;
  avgOfficeVisits:        number | null;
  avgWaitTimeMinutes:     number | null;
  citizenEffortScore:     number | null;
  resolutionQualityScore: number | null;
  operationalStabilityPct: number | null;
  confidenceScore:        number;
  sampleSize:             number;
}

// ─── Stage 5: Citizen Experience ─────────────────────────────────────────────

export type OpsCitizenOutcome =
  | 'journey_completed'
  | 'journey_abandoned'
  | 'delay_encountered'
  | 'requirement_inconsistency'
  | 'broker_pressure'
  | 'unofficial_payment_request'
  | 'poor_accessibility'
  | 'positive_experience'
  | 'exceptional_service'
  | 'missing_information'
  | 'broken_workflow'
  | 'confusing_guidance'
  | 'navigation_issue'
  | 'support_request'
  | 'emergency_outcome';

export const OUTCOME_SENTIMENT: Record<OpsCitizenOutcome, 'positive' | 'negative' | 'neutral'> = {
  journey_completed:          'positive',
  positive_experience:        'positive',
  exceptional_service:        'positive',
  journey_abandoned:          'negative',
  delay_encountered:          'negative',
  requirement_inconsistency:  'negative',
  broker_pressure:            'negative',
  unofficial_payment_request: 'negative',
  poor_accessibility:         'negative',
  missing_information:        'negative',
  broken_workflow:            'negative',
  confusing_guidance:         'negative',
  navigation_issue:           'negative',
  support_request:            'neutral',
  emergency_outcome:          'neutral',
};

// ─── Stage 7: Change Intelligence ────────────────────────────────────────────

export type OpsChangeType =
  | 'office_relocated'
  | 'phone_changed'
  | 'website_changed'
  | 'hours_changed'
  | 'fee_changed'
  | 'law_amended'
  | 'organisation_renamed'
  | 'emergency_declared'
  | 'service_suspended'
  | 'workflow_modified'
  | 'infrastructure_disruption'
  | 'contact_changed'
  | 'capacity_changed'
  | 'new_requirement'
  | 'requirement_removed';

// ─── Stage 8: Decision Support ────────────────────────────────────────────────

export type OpsRecommendationType =
  | 'nearest_office'
  | 'shortest_queue'
  | 'best_hospital'
  | 'alternative_location'
  | 'best_submission_time'
  | 'faster_workflow'
  | 'nearby_organisation'
  | 'safer_emergency_route'
  | 'best_service_provider'
  | 'optimal_timing';

export interface OpsRecommendation {
  id:                     number;
  recommendationType:     OpsRecommendationType;
  recommendedEntityType:  string;
  recommendedEntityId:    number;
  recommendedEntitySlug:  string | null;
  reason:                 string;
  confidenceScore:        number;
  supportingEvidence:     OpsEvidence[];
  alternatives:           OpsAlternativeRecommendation[];
  lastVerifiedAt:         string | null;
  validUntil:             string | null;
  generatedByAI:          boolean;
}

export interface OpsAlternativeRecommendation {
  entityType:  string;
  entityId:    number;
  entitySlug?: string;
  reason:      string;
  confidence:  number;
}

// ─── Stage 9: Analytics ───────────────────────────────────────────────────────

export type OpsAnalyticsAudience =
  | 'citizen'
  | 'government'
  | 'organisation'
  | 'researcher'
  | 'policy_maker'
  | 'public';

export interface OpsAnalyticsSnapshot {
  id:               number;
  jurisdictionCode: string;
  snapshotType:     string;
  dimensionType:    string | null;
  dimensionId:      string | null;
  periodType:       string;
  periodStart:      string;
  periodEnd:        string;
  metricsJson:      Record<string, unknown>;
  audienceType:     OpsAnalyticsAudience;
  sampleSize:       number;
  confidenceScore:  number;
  isPublishable:    boolean;
  generatedAt:      string;
}

// ─── Stage 10: AI Learning ────────────────────────────────────────────────────

export type OpsAILearningType =
  | 'recommendation_feedback'
  | 'workflow_sequencing'
  | 'emergency_routing'
  | 'search_ranking'
  | 'office_recommendation'
  | 'service_discovery'
  | 'citizen_guidance'
  | 'query_pattern'
  | 'outcome_pattern';

export interface OpsAILearningEvent {
  learningType:    OpsAILearningType;
  sessionHash:     string;
  contextJson:     Record<string, unknown>;
  signalType:      'positive' | 'negative' | 'neutral' | 'correction';
  signalStrength:  number;
  outcomeJson:     Record<string, unknown>;
  predictedJson:   Record<string, unknown> | null;
  actualJson:      Record<string, unknown> | null;
  modelVersion:    string;
}

// ─── Separation Guarantee ─────────────────────────────────────────────────────

/**
 * This type enforces the architectural separation at the TypeScript level.
 * Operational intelligence enriches citizen decision-making.
 * It NEVER modifies official CKM knowledge.
 */
export interface OpsEnrichedEntity<T> {
  /** The official CKM entity — read-only from the ops layer */
  readonly officialKnowledge: T;
  /** Operational intelligence — separate, mutable, confidence-scored */
  operationalIntelligence: OpsEntityObservability | null;
  /** Metadata about the intelligence quality */
  insightMetadata: OpsInsightMetadata | null;
  /** Explicit separation guarantee */
  readonly dataLayerSeparation: 'official_knowledge_unchanged';
}

export function createEnrichedEntity<T>(
  official: T,
  ops: OpsEntityObservability | null,
  metadata: OpsInsightMetadata | null
): OpsEnrichedEntity<T> {
  return {
    officialKnowledge: official,
    operationalIntelligence: ops,
    insightMetadata: metadata,
    dataLayerSeparation: 'official_knowledge_unchanged',
  };
}
