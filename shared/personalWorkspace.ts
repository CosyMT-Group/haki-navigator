/**
 * Volume I — Chapter 9: Privacy-First Personal Workspace
 *
 * Canonical contract for the personal workspace — what data is stored,
 * under what consent basis, with what retention policy, and how it can
 * be exported or deleted by the citizen.
 *
 * Constitutional rule: no personal data is stored without explicit consent.
 * The workspace is citizen-controlled. Export and deletion are always available.
 */

// ── Workspace data category types ─────────────────────────────────────────────

export const WORKSPACE_DATA_CATEGORIES = [
  "profile",
  "journey_history",
  "saved_items",
  "household",
  "documents",
  "archetype_preference",
  "county_preference",
  "notification_preferences",
  "accessibility_settings",
  "consent_records",
  "audit_log",
] as const;
export type WorkspaceDataCategory = (typeof WORKSPACE_DATA_CATEGORIES)[number];

export const CONSENT_BASIS_TYPES = [
  "explicit_opt_in",
  "functional_necessity",
  "legitimate_interest",
  "not_collected",
] as const;
export type ConsentBasisType = (typeof CONSENT_BASIS_TYPES)[number];

export const DATA_RETENTION_POLICIES = [
  "session_only",
  "until_deleted",
  "30_days",
  "1_year",
  "permanent",
  "not_applicable",
] as const;
export type DataRetentionPolicy = (typeof DATA_RETENTION_POLICIES)[number];

export const WORKSPACE_IMPLEMENTATION_STATUSES = [
  "implemented",
  "partial",
  "planned",
  "missing",
] as const;
export type WorkspaceImplementationStatus =
  (typeof WORKSPACE_IMPLEMENTATION_STATUSES)[number];

// ── Workspace data category entries ──────────────────────────────────────────

export interface WorkspaceDataEntry {
  id: string;
  category: WorkspaceDataCategory;
  label: string;
  description: string;
  consentBasis: ConsentBasisType;
  retentionPolicy: DataRetentionPolicy;
  exportable: boolean;
  deletable: boolean;
  encryptedAtRest: boolean;
  implementationStatus: WorkspaceImplementationStatus;
  existingArtifacts: string[];
  gapNote: string | null;
  privacyNote: string | null;
}

export const WORKSPACE_DATA_CATALOG: WorkspaceDataEntry[] = [
  {
    id: "profile-data",
    category: "profile",
    label: "Citizen Profile",
    description:
      "Name, email, phone, language preference, and display settings stored in the user record.",
    consentBasis: "explicit_opt_in",
    retentionPolicy: "until_deleted",
    exportable: true,
    deletable: true,
    encryptedAtRest: true,
    implementationStatus: "implemented",
    existingArtifacts: ["Profile.tsx", "server/routers/profile.ts", "users table"],
    gapNote: null,
    privacyNote: "Email is used for authentication only — never shared with third parties.",
  },
  {
    id: "journey-history",
    category: "journey_history",
    label: "Journey History",
    description:
      "Record of journeys started, completed, or resumed by the citizen.",
    consentBasis: "explicit_opt_in",
    retentionPolicy: "until_deleted",
    exportable: true,
    deletable: true,
    encryptedAtRest: true,
    implementationStatus: "implemented",
    existingArtifacts: ["MyJourneys.tsx", "journeys table", "server/routers/journey.ts"],
    gapNote: null,
    privacyNote: "Journey history is private by default — never shared without consent.",
  },
  {
    id: "saved-items",
    category: "saved_items",
    label: "Saved Items",
    description:
      "Workflows, articles, and organisations bookmarked by the citizen for later reference.",
    consentBasis: "explicit_opt_in",
    retentionPolicy: "until_deleted",
    exportable: true,
    deletable: true,
    encryptedAtRest: false,
    implementationStatus: "partial",
    existingArtifacts: ["Profile.tsx (saved items section)"],
    gapNote:
      "Saved items UI exists in Profile. A dedicated bookmarks table and save/unsave tRPC procedures are not yet implemented.",
    privacyNote: null,
  },
  {
    id: "household-data",
    category: "household",
    label: "Household Members",
    description:
      "Optional household member records (name, relationship, life stage) for multi-member journey guidance.",
    consentBasis: "explicit_opt_in",
    retentionPolicy: "until_deleted",
    exportable: true,
    deletable: true,
    encryptedAtRest: true,
    implementationStatus: "implemented",
    existingArtifacts: ["Household.tsx", "household_members table", "server/routers/household.ts"],
    gapNote: null,
    privacyNote: "Household data is never used for profiling or advertising.",
  },
  {
    id: "document-references",
    category: "documents",
    label: "Document References",
    description:
      "References to documents the citizen has indicated they hold (e.g. ID, passport). No document images are stored.",
    consentBasis: "explicit_opt_in",
    retentionPolicy: "until_deleted",
    exportable: true,
    deletable: true,
    encryptedAtRest: true,
    implementationStatus: "partial",
    existingArtifacts: ["ContextIntakePage.tsx (document selection)"],
    gapNote:
      "Document selection exists in context intake. A persistent document reference store is not yet implemented.",
    privacyNote:
      "Document images are never stored. Only document type references are recorded.",
  },
  {
    id: "archetype-preference",
    category: "archetype_preference",
    label: "Archetype Preference",
    description:
      "The citizen's declared archetype (e.g. farmer, student, entrepreneur) used for journey relevance.",
    consentBasis: "explicit_opt_in",
    retentionPolicy: "until_deleted",
    exportable: true,
    deletable: true,
    encryptedAtRest: false,
    implementationStatus: "partial",
    existingArtifacts: ["UserArchetypeDirectory.tsx", "ContextIntakePage.tsx"],
    gapNote:
      "Archetype catalog and directory exist. Persistent archetype preference storage in user profile is not yet implemented.",
    privacyNote: "Archetype is a capability reference — never an eligibility gate.",
  },
  {
    id: "county-preference",
    category: "county_preference",
    label: "County Preference",
    description:
      "The citizen's preferred county for service filtering and location-aware guidance.",
    consentBasis: "explicit_opt_in",
    retentionPolicy: "until_deleted",
    exportable: true,
    deletable: true,
    encryptedAtRest: false,
    implementationStatus: "implemented",
    existingArtifacts: ["Profile.tsx", "profile router (county field)", "users table"],
    gapNote: null,
    privacyNote: "County preference is not GPS location — it is a manually selected preference.",
  },
  {
    id: "notification-preferences",
    category: "notification_preferences",
    label: "Notification Preferences",
    description:
      "The citizen's opt-in/opt-out settings for in-app notifications, email digests, and notice alerts.",
    consentBasis: "explicit_opt_in",
    retentionPolicy: "until_deleted",
    exportable: true,
    deletable: true,
    encryptedAtRest: false,
    implementationStatus: "partial",
    existingArtifacts: ["Profile.tsx (notification section)"],
    gapNote:
      "Notification preference UI exists. A dedicated preferences table and tRPC procedures are not yet implemented.",
    privacyNote: "All notifications require explicit opt-in. No push notifications without consent.",
  },
  {
    id: "accessibility-settings",
    category: "accessibility_settings",
    label: "Accessibility Settings",
    description:
      "The citizen's accessibility preferences: high contrast, font size, screen reader mode, language.",
    consentBasis: "functional_necessity",
    retentionPolicy: "until_deleted",
    exportable: true,
    deletable: true,
    encryptedAtRest: false,
    implementationStatus: "implemented",
    existingArtifacts: [
      "AccessibilityHub.tsx",
      "ThemeContext.tsx",
      "inclusion_profiles table",
    ],
    gapNote: null,
    privacyNote: null,
  },
  {
    id: "consent-records",
    category: "consent_records",
    label: "Consent Records",
    description:
      "Immutable log of all consent events: what was consented to, when, and on what basis.",
    consentBasis: "functional_necessity",
    retentionPolicy: "permanent",
    exportable: true,
    deletable: false,
    encryptedAtRest: true,
    implementationStatus: "partial",
    existingArtifacts: ["consent_records table (schema)", "workspace_audit_events (founder)"],
    gapNote:
      "consent_records table exists in schema. A consent management UI and tRPC procedures for recording and viewing consent are not yet implemented.",
    privacyNote:
      "Consent records are immutable — they cannot be deleted, only supplemented with withdrawal records.",
  },
  {
    id: "audit-log",
    category: "audit_log",
    label: "Personal Audit Log",
    description:
      "A citizen-visible log of all actions taken on their account: logins, data changes, consent events.",
    consentBasis: "functional_necessity",
    retentionPolicy: "1_year",
    exportable: true,
    deletable: false,
    encryptedAtRest: true,
    implementationStatus: "partial",
    existingArtifacts: ["workspace_audit_events (founder roadmap)"],
    gapNote:
      "Audit events exist for the founder workspace. A general citizen-visible audit log is not yet implemented.",
    privacyNote: null,
  },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

export function getWorkspaceStats(): {
  total: number;
  implemented: number;
  partial: number;
  planned: number;
  missing: number;
  exportableCount: number;
  deletableCount: number;
} {
  let implemented = 0, partial = 0, planned = 0, missing = 0;
  let exportableCount = 0, deletableCount = 0;
  for (const e of WORKSPACE_DATA_CATALOG) {
    if (e.implementationStatus === "implemented") implemented++;
    else if (e.implementationStatus === "partial") partial++;
    else if (e.implementationStatus === "planned") planned++;
    else missing++;
    if (e.exportable) exportableCount++;
    if (e.deletable) deletableCount++;
  }
  return {
    total: WORKSPACE_DATA_CATALOG.length,
    implemented,
    partial,
    planned,
    missing,
    exportableCount,
    deletableCount,
  };
}

export function isWorkspaceDataCategory(v: string): v is WorkspaceDataCategory {
  return WORKSPACE_DATA_CATEGORIES.includes(v as WorkspaceDataCategory);
}

export function isConsentBasisType(v: string): v is ConsentBasisType {
  return CONSENT_BASIS_TYPES.includes(v as ConsentBasisType);
}
