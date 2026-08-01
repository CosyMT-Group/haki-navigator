/**
 * Haki Navigator — Knowledge Governance Types
 * Phase 22: Knowledge Governance & Data Operations Framework
 *
 * This module defines the canonical TypeScript interfaces for every governance
 * entity. It is consumed by both the server (tRPC routers) and the client
 * (admin UI, quality dashboards).
 *
 * Design principles:
 * 1. Every knowledge object has a lifecycle status.
 * 2. Every fact is backed by at least one authoritative source.
 * 3. Every source is traceable to an issuing authority.
 * 4. Every change is versioned and never destructively overwritten.
 * 5. Every entity has a quality score before publication.
 * 6. Every action is logged in an immutable audit trail.
 */

// ─── Stage 1: Knowledge Lifecycle ────────────────────────────────────────────

export type KnowledgeLifecycleStatus =
  | "research"      // Information being gathered; not yet drafted
  | "draft"         // Being written; not yet reviewed
  | "in_review"     // Under editorial, legal, or technical review
  | "approved"      // Approved by publisher; ready to publish
  | "published"     // Live and visible to citizens
  | "monitoring"    // Published but flagged for active monitoring
  | "revision"      // Published but undergoing revision
  | "deprecated"    // Superseded by newer content; still accessible
  | "archived"      // Removed from active navigation; retained for history
  | "retired";      // Permanently removed; no longer valid

export const LIFECYCLE_ORDER: KnowledgeLifecycleStatus[] = [
  "research", "draft", "in_review", "approved", "published",
  "monitoring", "revision", "deprecated", "archived", "retired",
];

export const LIFECYCLE_LABELS: Record<KnowledgeLifecycleStatus, string> = {
  research:    "Research",
  draft:       "Draft",
  in_review:   "In Review",
  approved:    "Approved",
  published:   "Published",
  monitoring:  "Monitoring",
  revision:    "Under Revision",
  deprecated:  "Deprecated",
  archived:    "Archived",
  retired:     "Retired",
};

export const LIFECYCLE_COLORS: Record<KnowledgeLifecycleStatus, string> = {
  research:    "gray",
  draft:       "yellow",
  in_review:   "blue",
  approved:    "indigo",
  published:   "green",
  monitoring:  "orange",
  revision:    "amber",
  deprecated:  "red",
  archived:    "slate",
  retired:     "zinc",
};

// ─── Stage 2: Knowledge Source ────────────────────────────────────────────────

export type SourceType =
  | "government_website" | "government_portal" | "official_gazette"
  | "act_of_parliament" | "regulation" | "legal_notice" | "circular"
  | "ministry_guideline" | "county_notice" | "public_notice"
  | "court_decision" | "official_form" | "official_fee_schedule"
  | "official_api" | "official_contact" | "official_map"
  | "research_publication" | "international_standard" | "other";

export type SourceReliability = "authoritative" | "verified" | "secondary" | "unverified";
export type SourceStatus = "active" | "superseded" | "expired" | "withdrawn";

export interface GovSource {
  id: number;
  slug: string;
  jurisdictionCode: string;
  title: string;
  sourceType: SourceType;
  issuingAuthority?: string;
  publisher?: string;
  publicationDate?: string;
  effectiveDate?: string;
  reviewDate?: string;
  url?: string;
  documentIdentifier?: string;
  reliability: SourceReliability;
  status: SourceStatus;
  language: string;
  version?: string;
  digitalSignature?: string;
  notes?: string;
  translations?: Record<string, Record<string, string>>;
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
}

// ─── Stage 3: Evidence ────────────────────────────────────────────────────────

export type EvidenceType = "primary" | "secondary" | "corroborating" | "conflicting";

export interface GovEvidence {
  id: number;
  entityType: string;
  entityId: number;
  entitySlug?: string;
  factField: string;          // e.g. "fee", "timeline", "eligibility"
  factValue: string;          // the actual claim being evidenced
  sourceId: number;
  source?: GovSource;         // populated on join
  evidenceType: EvidenceType;
  confidenceScore: number;    // 0-100
  notes?: string;
  expiresAt?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── Stage 4: Version History ─────────────────────────────────────────────────

export type VersionStatus = "draft" | "published" | "superseded" | "archived" | "scheduled";

export interface GovVersion {
  id: number;
  entityType: string;
  entityId: number;
  entitySlug?: string;
  versionNumber: number;
  status: VersionStatus;
  snapshotJson: string;       // full entity JSON at this version
  changeSummary?: string;
  changeReason?: string;
  authorId?: number;
  reviewerId?: number;
  approverId?: number;
  publishedAt?: string;
  effectiveAt?: string;
  supersededAt?: string;
  scheduledFor?: string;
  rollbackNotes?: string;
  schemaVersion: number;
  createdAt: string;
}

// ─── Stage 5: Verification Metadata ──────────────────────────────────────────

export type VerificationStatus =
  | "unverified" | "pending_review" | "in_review"
  | "verified" | "rejected" | "stale" | "critical";

export type VerificationMethod =
  | "manual_review" | "official_source_check" | "api_verification"
  | "community_report" | "automated_check";

export type ReviewFrequency =
  | "weekly" | "monthly" | "quarterly" | "biannually" | "annually" | "on_change";

export type ConfidenceLevel = "high" | "medium" | "low" | "unknown";
export type ApprovalStatus = "not_submitted" | "pending_approval" | "approved" | "rejected";

export interface GovVerificationMetadata {
  id: number;
  entityType: string;
  entityId: number;
  entitySlug?: string;
  verificationStatus: VerificationStatus;
  verifiedById?: number;
  verifiedByName?: string;
  verificationDate?: string;
  verificationMethod: VerificationMethod;
  reviewFrequency: ReviewFrequency;
  nextReviewDate?: string;
  confidenceLevel: ConfidenceLevel;
  approvalStatus: ApprovalStatus;
  approvedById?: number;
  approvedAt?: string;
  verificationNotes?: string;
  updatedAt: string;
}

export interface GovVerificationHistoryEntry {
  id: number;
  entityType: string;
  entityId: number;
  previousStatus?: string;
  newStatus: string;
  changedById?: number;
  changedByName?: string;
  notes?: string;
  createdAt: string;
}

// ─── Stage 6: Editorial Workflow ─────────────────────────────────────────────

export type EditorialTaskType =
  | "research" | "draft" | "review" | "legal_review" | "technical_review"
  | "approval" | "publication" | "monitoring" | "revision" | "deprecation" | "archival";

export type EditorialTaskStatus = "pending" | "in_progress" | "completed" | "rejected" | "skipped";
export type EditorialPriority = "low" | "medium" | "high" | "critical";

export interface GovEditorialTask {
  id: number;
  entityType: string;
  entityId: number;
  entitySlug?: string;
  taskType: EditorialTaskType;
  status: EditorialTaskStatus;
  assignedToId?: number;
  assignedToName?: string;
  assignedById?: number;
  dueDate?: string;
  completedAt?: string;
  notes?: string;
  priority: EditorialPriority;
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
}

// ─── Stage 6: Audit Trail ─────────────────────────────────────────────────────

export type AuditAction =
  | "created" | "updated" | "published" | "unpublished" | "verified" | "rejected"
  | "approved" | "archived" | "restored" | "deleted" | "imported" | "flagged"
  | "reviewed" | "assigned" | "version_created" | "evidence_added" | "source_linked";

export interface GovAuditEntry {
  id: number;
  entityType: string;
  entityId: number;
  entitySlug?: string;
  action: AuditAction;
  actorId?: number;
  actorName?: string;
  actorRole?: string;
  changeJson?: { before?: Record<string, unknown>; after?: Record<string, unknown> };
  ipAddress?: string;
  sessionId?: string;
  createdAt: string;
}

// ─── Stage 7: Knowledge Quality Score ────────────────────────────────────────

export interface GovQualityScore {
  id: number;
  entityType: string;
  entityId: number;
  entitySlug?: string;
  // Dimension scores (0-100)
  completenessScore: number;
  accuracyScore: number;
  consistencyScore: number;
  freshnessScore: number;
  evidenceCoverageScore: number;
  verificationScore: number;
  relationshipScore: number;
  languageQualityScore: number;
  accessibilityScore: number;
  aiReadinessScore: number;
  offlineReadinessScore: number;
  // Composite
  overallScore: number;
  minimumThreshold: number;
  meetsThreshold: boolean;
  scoringNotes?: string;
  lastScoredAt: string;
  scoredById?: number;
}

// Quality score dimension weights for composite calculation
export const QUALITY_WEIGHTS: Record<keyof Omit<GovQualityScore,
  "id"|"entityType"|"entityId"|"entitySlug"|"overallScore"|"minimumThreshold"|"meetsThreshold"|"scoringNotes"|"lastScoredAt"|"scoredById"
>, number> = {
  completenessScore:     20,
  accuracyScore:         20,
  consistencyScore:      10,
  freshnessScore:        15,
  evidenceCoverageScore: 15,
  verificationScore:     10,
  relationshipScore:      5,
  languageQualityScore:   2,
  accessibilityScore:     1,
  aiReadinessScore:       1,
  offlineReadinessScore:  1,
};

export function computeQualityScore(scores: Omit<GovQualityScore,
  "id"|"entityType"|"entityId"|"entitySlug"|"overallScore"|"minimumThreshold"|"meetsThreshold"|"scoringNotes"|"lastScoredAt"|"scoredById"
>): number {
  const total = Object.entries(QUALITY_WEIGHTS).reduce((sum, [key, weight]) => {
    const score = scores[key as keyof typeof scores] as number;
    return sum + (score * weight) / 100;
  }, 0);
  return Math.round(total);
}

// ─── Stage 8: Change Detection Flags ─────────────────────────────────────────

export type ChangeFlagType =
  | "website_changed" | "gazette_update" | "legal_notice" | "api_change"
  | "org_update" | "office_relocation" | "contact_change" | "fee_change"
  | "policy_amendment" | "document_expired" | "source_unavailable" | "community_report";

export type ChangeFlagSeverity = "info" | "warning" | "critical";
export type ChangeFlagStatus = "open" | "under_review" | "resolved" | "dismissed";

export interface GovChangeFlag {
  id: number;
  entityType: string;
  entityId: number;
  entitySlug?: string;
  flagType: ChangeFlagType;
  severity: ChangeFlagSeverity;
  description: string;
  sourceUrl?: string;
  detectedAt: string;
  status: ChangeFlagStatus;
  resolvedById?: number;
  resolvedAt?: string;
  resolutionNotes?: string;
  schemaVersion: number;
}

// ─── Stage 9: Import Jobs ─────────────────────────────────────────────────────

export type ImportFormat = "csv" | "excel" | "json" | "xml" | "pdf" | "manual" | "api" | "bulk_upload";
export type ImportStatus =
  | "pending" | "validating" | "validated" | "importing" | "completed" | "failed" | "cancelled";

export interface GovImportJob {
  id: number;
  jobName: string;
  jurisdictionCode: string;
  entityType: string;
  importFormat: ImportFormat;
  status: ImportStatus;
  totalRecords: number;
  validRecords: number;
  invalidRecords: number;
  importedRecords: number;
  errorLog?: Array<{ row: number; field: string; message: string }>;
  validationLog?: Array<{ row: number; field: string; message: string; severity: string }>;
  sourceFileUrl?: string;
  mappingJson?: Record<string, string>;
  createdById?: number;
  startedAt?: string;
  completedAt?: string;
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
}

// ─── Stage 10: Knowledge Graph Edges ─────────────────────────────────────────

export type RelationshipType =
  | "governs" | "requires" | "produces" | "supersedes" | "references"
  | "located_at" | "operated_by" | "part_of" | "leads_to" | "triggers"
  | "appeals_to" | "complements" | "conflicts_with" | "replaces"
  | "enforced_by" | "funded_by" | "eligible_for" | "related_to";

export interface GovKnowledgeEdge {
  id: number;
  fromEntityType: string;
  fromEntityId: number;
  fromEntitySlug?: string;
  toEntityType: string;
  toEntityId: number;
  toEntitySlug?: string;
  relationshipType: RelationshipType;
  weight: number;         // 0-100, used for AI ranking
  isDirectional: boolean;
  notes?: string;
  sourceId?: number;
  isActive: boolean;
  createdById?: number;
  createdAt: string;
}

// ─── Governance Summary (used in admin dashboards) ────────────────────────────

export interface GovEntitySummary {
  entityType: string;
  entityId: number;
  entitySlug?: string;
  entityTitle: string;
  lifecycleStatus: KnowledgeLifecycleStatus;
  verificationStatus: VerificationStatus;
  qualityScore: number;
  meetsThreshold: boolean;
  openFlags: number;
  pendingTasks: number;
  lastUpdated: string;
  nextReviewDate?: string;
}

// ─── Editorial Role Permissions ───────────────────────────────────────────────

export type EditorialRole =
  | "researcher"
  | "knowledge_contributor"
  | "reviewer"
  | "legal_reviewer"
  | "technical_reviewer"
  | "senior_editor"
  | "publisher"
  | "administrator";

export const ROLE_PERMISSIONS: Record<EditorialRole, EditorialTaskType[]> = {
  researcher:             ["research"],
  knowledge_contributor:  ["research", "draft"],
  reviewer:               ["review"],
  legal_reviewer:         ["legal_review"],
  technical_reviewer:     ["technical_review"],
  senior_editor:          ["review", "legal_review", "technical_review", "revision", "deprecation"],
  publisher:              ["approval", "publication", "monitoring", "archival"],
  administrator:          [
    "research", "draft", "review", "legal_review", "technical_review",
    "approval", "publication", "monitoring", "revision", "deprecation", "archival"
  ],
};
