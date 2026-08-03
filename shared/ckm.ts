/**
 * Haki Navigator — Canonical Knowledge Model (CKM)
 * Universal entity interfaces. Every object in the platform inherits from these.
 * Version: 1.0
 *
 * These are TypeScript interfaces (not DB tables). They define the shape of
 * entities as consumed by the UI, APIs, and AI retrieval layer.
 */

// ─── Base Entity ─────────────────────────────────────────────────────────────

export interface CKMBase {
  id: string | number;
  slug?: string;
  jurisdictionCode: string; // ISO-3166 e.g. "KE", "NG"
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
  verificationStatus: "verified" | "unverified" | "stale" | "critical";
  lastVerifiedAt?: string;
  isActive: boolean;
  metadata?: Record<string, unknown>; // extensible key-value store
}

// ─── Jurisdiction ─────────────────────────────────────────────────────────────

export interface CKMJurisdiction extends CKMBase {
  entityType: "jurisdiction";
  code: string;
  name: string;
  type: "country" | "state" | "county" | "municipality" | "district";
  parentCode?: string;
  currency: string; // ISO-4217
  languages: string[]; // ISO-639-1
  timezone: string; // IANA
  isPlatformActive: boolean;
}

// ─── Organisation ─────────────────────────────────────────────────────────────

export type OrgType =
  | "government"
  | "private"
  | "ngo"
  | "healthcare"
  | "judicial"
  | "educational"
  | "financial"
  | "utility"
  | "police"
  | "huduma"
  | "professional";

export interface CKMOrganisation extends CKMBase {
  entityType: "organisation";
  name: string;
  acronym?: string;
  orgType: OrgType;
  description: string;
  registrationNumber?: string;
  status: "active" | "suspended" | "dissolved";
  website?: string;
  logoUrl?: string;
  parentOrganisationId?: string | number;
  locationIds: (string | number)[];
  serviceIds: (string | number)[];
  contactIds: (string | number)[];
  lawIds: (string | number)[];
}

// ─── Location ─────────────────────────────────────────────────────────────────

export interface CKMAddress {
  street?: string;
  city: string;
  county?: string;
  postcode?: string;
  country: string;
}

export interface CKMCoordinates {
  lat: number;
  lng: number;
}

export interface CKMOpeningHours {
  monday?: string;
  tuesday?: string;
  wednesday?: string;
  thursday?: string;
  friday?: string;
  saturday?: string;
  sunday?: string;
  publicHolidays?: string;
  notes?: string;
}

export interface CKMAccessibility {
  wheelchairAccess: boolean;
  signLanguage: boolean;
  ramp: boolean;
  parking: boolean;
  braille: boolean;
  notes?: string;
}

export interface CKMOperationalInsights {
  peakHours?: string;
  bestTimeToVisit?: string;
  averageWaitMinutes?: number;
  notes?: string;
}

export type LocationType =
  | "office"
  | "hospital"
  | "court"
  | "police_station"
  | "school"
  | "bank"
  | "utility"
  | "huduma_centre"
  | "ngo"
  | "other";

export interface CKMLocation extends CKMBase {
  entityType: "location";
  name: string;
  locationType: LocationType;
  address: CKMAddress;
  coordinates?: CKMCoordinates;
  administrativeArea?: string;
  openingHours?: CKMOpeningHours;
  accessibility?: CKMAccessibility;
  operationalInsights?: CKMOperationalInsights;
  nearbyAlternativeIds: (string | number)[];
  isEmergencyAccessible: boolean;
  organisationId?: string | number;
  googleMapsUrl?: string;
  offlineDirections?: string;
}

// ─── Contact ──────────────────────────────────────────────────────────────────

export type ContactType = "phone" | "whatsapp" | "sms" | "email" | "website" | "social";
export type ResponseStatus = "live" | "delayed" | "unavailable";

export interface CKMContact extends CKMBase {
  entityType: "contact";
  contactType: ContactType;
  value: string;
  label?: string;
  isTollFree: boolean;
  isEmergency: boolean;
  operatingHours?: string;
  responseStatus: ResponseStatus;
  isPreferred: boolean;
  lastConfirmedAt?: string;
  verifiedBy?: string;
  organisationId?: string | number;
  locationId?: string | number;
}

// ─── Law ──────────────────────────────────────────────────────────────────────

export type LawType = "act" | "regulation" | "policy" | "constitution" | "treaty" | "bylaw";
export type LawStatus = "active" | "repealed" | "amended" | "superseded";

export interface CKMLaw extends CKMBase {
  entityType: "law";
  title: string;
  citation: string;
  lawType: LawType;
  effectiveDate?: string;
  status: LawStatus;
  summary: string;
  fullTextUrl?: string;
  relatedLawIds: (string | number)[];
}

// ─── Required Document ────────────────────────────────────────────────────────

export interface CKMRequiredDocument extends CKMBase {
  entityType: "required_document";
  name: string;
  description: string;
  formatRequirements: string;
  validityPeriod?: string;
  digitalAccepted: boolean;
  issuingOrganisationId?: string | number;
}

// ─── Form ─────────────────────────────────────────────────────────────────────

export interface CKMForm extends CKMBase {
  entityType: "form";
  title: string;
  formNumber?: string;
  downloadUrl?: string;
  submissionMethod: "online" | "physical" | "email" | "both";
  filingFeeKes?: number;
}

// ─── Fee ──────────────────────────────────────────────────────────────────────

export interface CKMFee {
  label: string;
  amountKes?: number;
  amountDescription?: string; // for variable fees
  paymentMethod?: string;
  paymentUrl?: string;
  isMandatory: boolean;
}

// ─── Eligibility Rule ─────────────────────────────────────────────────────────

export type EligibilityField =
  | "age"
  | "gender"
  | "county"
  | "income"
  | "business_type"
  | "disability_status"
  | "citizenship"
  | "employment_status"
  | "education_level";

export type EligibilityOperator = "equals" | "not_equals" | "greater_than" | "less_than" | "in" | "not_in";

export interface CKMEligibilityRule {
  field: EligibilityField;
  operator: EligibilityOperator;
  value: string | number | string[];
  label: string; // human-readable description
}

// ─── Workflow ─────────────────────────────────────────────────────────────────

export type WorkflowStatus = "verified" | "unverified" | "stale" | "critical";

export interface CKMWorkflowStep {
  id: string | number;
  title: string;
  description: string;
  order: number;
  isMandatory: boolean;
  actionType: "submit" | "pay" | "attend" | "wait" | "download" | "upload" | "call" | "online";
  timeEstimate?: string;
  institution?: string;
  requiredDocuments: CKMRequiredDocument[];
  fees: CKMFee[];
  commonFailures: string[];
  officialUrl?: string;
  provenanceSource?: string;
  lastVerifiedAt?: string;
}

export interface CKMWorkflow extends CKMBase {
  entityType: "workflow";
  title: string;
  situation: string; // plain-language trigger
  purpose: string;
  eligibility: string;
  eligibilityRules: CKMEligibilityRule[];
  estimatedDays?: number;
  officialFees: CKMFee[];
  expectedOutputs: string[];
  citizenRights?: string;
  citizenObligations?: string;
  warnings: string[];
  dos: string[];
  donts: string[];
  completionCriteria?: string;
  steps: CKMWorkflowStep[];
  responsibleOrganisations: CKMOrganisation[];
  officeLocations: CKMLocation[];
  contacts: CKMContact[];
  applicableLaws: CKMLaw[];
  requiredDocuments: CKMRequiredDocument[];
  requiredForms: CKMForm[];
  relatedWorkflowIds: (string | number)[];
  faqs: Array<{ question: string; answer: string }>;
  sourceReferences: string[];
  offlineAvailable: boolean;
  trackingSupported: boolean;
  notificationSupported: boolean;
  riskIndicators: string[];
  successIndicators: string[];
  taxonomyCategorySlug?: string;
  domainTag?: string;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export type ServiceType = "administrative" | "healthcare" | "legal" | "financial" | "educational" | "utility";
export type ServiceAvailability = "available" | "suspended" | "seasonal";

export interface CKMService extends CKMBase {
  entityType: "service";
  name: string;
  description: string;
  serviceType: ServiceType;
  availability: ServiceAvailability;
  organisationId?: string | number;
  locationIds: (string | number)[];
  workflowId?: string | number;
}

// ─── Life Event ───────────────────────────────────────────────────────────────

export type LifeEventUrgency = "immediate" | "within_30_days" | "within_90_days" | "anytime";

export interface CKMLifeEvent extends CKMBase {
  entityType: "life_event";
  name: string;
  description: string;
  relatedWorkflowIds: (string | number)[];
  urgency: LifeEventUrgency;
  icon?: string;
}

// ─── Emergency ────────────────────────────────────────────────────────────────

export type EmergencySeverity = "critical" | "high" | "medium";

export interface CKMEmergency extends CKMBase {
  entityType: "emergency";
  situationType: string;
  severity: EmergencySeverity;
  immediateActions: string[];
  safetyProtocol: string;
  evidenceGuidance?: string;
  escalationPath: Array<{ label: string; contactId?: string | number; organisationId?: string | number }>;
  recoveryGuidance?: string;
  contacts: CKMContact[];
  nearestFacilityTypes: LocationType[];
}

// ─── Opportunity ──────────────────────────────────────────────────────────────

export type OpportunityType = "grant" | "loan" | "scholarship" | "tender" | "fellowship" | "job";

export interface CKMOpportunity extends CKMBase {
  entityType: "opportunity";
  title: string;
  description: string;
  opportunityType: OpportunityType;
  provider: string;
  organisationId?: string | number;
  value?: string;
  deadline?: string;
  eligibilityRules: CKMEligibilityRule[];
  applicationUrl?: string;
  applicationWorkflowId?: string | number;
  isOpen: boolean;
}

// ─── Knowledge Article ────────────────────────────────────────────────────────

export interface CKMKnowledgeArticle extends CKMBase {
  entityType: "knowledge_article";
  title: string;
  summary: string;
  body: string;
  plainLanguageVersion?: string;
  faqs: Array<{ question: string; answer: string }>;
  relatedLawIds: (string | number)[];
  relatedWorkflowIds: (string | number)[];
  relatedOrganisationIds: (string | number)[];
  mediaUrls: string[];
  downloadUrls: string[];
}

// ─── Notification ─────────────────────────────────────────────────────────────

export type NotificationType = "reminder" | "alert" | "opportunity_match" | "system_update" | "blocked_case";
export type DeliveryChannel = "in_app" | "sms" | "whatsapp" | "email";

export interface CKMNotification extends CKMBase {
  entityType: "notification";
  personId: string | number;
  notificationType: NotificationType;
  message: string;
  deliveryChannel: DeliveryChannel;
  scheduledAt?: string;
  deliveredAt?: string;
  readAt?: string;
  triggerEntityId?: string | number;
  triggerEntityType?: string;
}

// ─── Case ─────────────────────────────────────────────────────────────────────

export type CaseStatus = "not_started" | "in_progress" | "blocked" | "completed" | "abandoned";

export interface CKMCase extends CKMBase {
  entityType: "case";
  resumeCode: string;
  personId: string | number;
  workflowId: string | number;
  workflowTitle: string;
  status: CaseStatus;
  currentStepId?: string | number;
  blockReason?: string;
  startedAt: string;
  completedAt?: string;
  lastActivityAt: string;
  notes?: string;
}

// ─── Offline Pack ─────────────────────────────────────────────────────────────

export interface CKMOfflinePack extends CKMBase {
  entityType: "offline_pack";
  version: string;
  sizeKb: number;
  includedWorkflowIds: (string | number)[];
  includedEmergencyIds: (string | number)[];
  includedContactIds: (string | number)[];
  generatedAt: string;
  expiresAt: string;
}

// ─── AI Recommendation ────────────────────────────────────────────────────────

export type RecommendedAction = "start_workflow" | "read_article" | "call_contact" | "escalate" | "browse_category";

export interface CKMAIRecommendation {
  queryText: string;
  jurisdictionCode: string;
  matchedWorkflowIds: (string | number)[];
  matchedLawIds: (string | number)[];
  confidenceScore: number; // 0.0–1.0
  disambiguationQuestion?: string;
  recommendedAction: RecommendedAction;
  generatedAt: string;
}

// ─── Entity Union ─────────────────────────────────────────────────────────────

export type CKMEntity =
  | CKMJurisdiction
  | CKMOrganisation
  | CKMLocation
  | CKMContact
  | CKMLaw
  | CKMWorkflow
  | CKMService
  | CKMLifeEvent
  | CKMEmergency
  | CKMOpportunity
  | CKMKnowledgeArticle
  | CKMNotification
  | CKMCase
  | CKMOfflinePack;

export type CKMEntityType = CKMEntity["entityType"];

// ─── Entity Registry ──────────────────────────────────────────────────────────

export const CKM_ENTITY_TYPES: Record<CKMEntityType, { label: string; icon: string; color: string }> = {
  jurisdiction: { label: "Jurisdiction", icon: "globe", color: "blue" },
  organisation: { label: "Organisation", icon: "building-2", color: "indigo" },
  location: { label: "Location", icon: "map-pin", color: "green" },
  contact: { label: "Contact", icon: "phone", color: "teal" },
  law: { label: "Law", icon: "scale", color: "purple" },
  workflow: { label: "Workflow", icon: "git-branch", color: "orange" },
  service: { label: "Service", icon: "briefcase", color: "cyan" },
  life_event: { label: "Life Event", icon: "calendar-heart", color: "pink" },
  emergency: { label: "Emergency", icon: "alert-triangle", color: "red" },
  opportunity: { label: "Opportunity", icon: "star", color: "yellow" },
  knowledge_article: { label: "Knowledge Article", icon: "book-open", color: "slate" },
  notification: { label: "Notification", icon: "bell", color: "amber" },
  case: { label: "Case", icon: "folder-open", color: "violet" },
  offline_pack: { label: "Offline Pack", icon: "download", color: "gray" },
};
