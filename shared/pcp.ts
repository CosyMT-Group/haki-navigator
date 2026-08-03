/**
 * Platform Control Plane (PCP) — Shared TypeScript Types
 * Phase 25: Feature Flags, Remote Config, Announcements, Experiments, Kill Switches
 * Operational control only. No business logic.
 */

// ── Rollout Modes ─────────────────────────────────────────────────────────────
export type PCPRolloutMode =
  | "global"
  | "country"
  | "county"
  | "role"
  | "user_group"
  | "beta"
  | "percentage"
  | "device_version";

// ── Feature Flag ──────────────────────────────────────────────────────────────
export interface PCPFeatureFlag {
  id: number;
  key: string;
  displayName: string;
  description?: string;
  enabled: boolean;
  rolloutMode: PCPRolloutMode;
  rolloutPct: number;
  targetAudience?: string[];
  jurisdictionCode?: string;
  county?: string;
  platform?: "web" | "mobile" | "all";
  minAppVersion?: string;
  maxAppVersion?: string;
  environment: "production" | "staging" | "development" | "all";
  effectiveDate?: string;
  expiryDate?: string;
  dependencies?: string[];
  owner?: string;
  tags?: string[];
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface PCPFlagEvaluationContext {
  userId?: string;
  sessionHash?: string;
  jurisdictionCode?: string;
  county?: string;
  role?: string;
  userGroup?: string;
  isBeta?: boolean;
  platform?: string;
  appVersion?: string;
  environment?: string;
}

export interface PCPFlagEvaluationResult {
  key: string;
  enabled: boolean;
  reason: "enabled_globally" | "enabled_by_rollout" | "enabled_by_jurisdiction" | "enabled_by_county" | "enabled_by_role" | "enabled_by_beta" | "disabled" | "expired" | "not_yet_effective" | "dependency_failed" | "killed";
  rolloutMode: PCPRolloutMode;
}

// ── Remote Configuration ──────────────────────────────────────────────────────
export type PCPConfigScope = "global" | "country" | "county" | "organisation" | "feature";
export type PCPConfigValueType = "string" | "number" | "boolean" | "json" | "array";

export interface PCPConfig {
  id: number;
  key: string;
  scope: PCPConfigScope;
  jurisdictionCode?: string;
  county?: string;
  organisationSlug?: string;
  featureKey?: string;
  valueType: PCPConfigValueType;
  value: string;
  description?: string;
  isSecret: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface PCPResolvedConfig {
  key: string;
  value: unknown;
  resolvedScope: PCPConfigScope;
  version: number;
}

// ── Announcements ─────────────────────────────────────────────────────────────
export type PCPAnnouncementType = "info" | "warning" | "critical" | "maintenance" | "emergency" | "outage";

export interface PCPAnnouncement {
  id: number;
  key: string;
  type: PCPAnnouncementType;
  priority: number;
  titleEn: string;
  titleSw?: string;
  bodyEn?: string;
  bodySw?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  isDismissible: boolean;
  jurisdictionCode?: string;
  county?: string;
  audience?: string[];
  startsAt: string;
  endsAt?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ── Experiments ───────────────────────────────────────────────────────────────
export type PCPExperimentStatus = "draft" | "running" | "paused" | "completed" | "cancelled";
export type PCPExperimentType = "ab" | "multivariate" | "feature" | "ui" | "navigation" | "search";

export interface PCPExperiment {
  id: number;
  key: string;
  name: string;
  description?: string;
  hypothesis?: string;
  status: PCPExperimentStatus;
  type: PCPExperimentType;
  rolloutPct: number;
  jurisdictionCode?: string;
  startsAt?: string;
  endsAt?: string;
  winnerVariant?: string;
  variants: PCPExperimentVariant[];
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface PCPExperimentVariant {
  experimentKey: string;
  variantKey: string;
  name: string;
  weight: number;
  configJson?: Record<string, unknown>;
}

// ── Kill Switches ─────────────────────────────────────────────────────────────
export type PCPCapability =
  | "ai"
  | "notifications"
  | "search"
  | "maps"
  | "offline_downloads"
  | "reporting"
  | "analytics"
  | "marketplace"
  | "premium_services"
  | "experiments"
  | "knowledge_base"
  | "emergency_engine"
  | "udre";

export interface PCPKillSwitch {
  id: number;
  capability: PCPCapability;
  isKilled: boolean;
  reason?: string;
  killedBy?: string;
  killedAt?: string;
  autoRestoreAt?: string;
  jurisdictionCode?: string;
  updatedAt: string;
}

// ── Runtime Config Bundle ─────────────────────────────────────────────────────
export interface PCPRuntimeBundle {
  flags: Record<string, boolean>;
  config: Record<string, unknown>;
  killSwitches: Record<PCPCapability, boolean>;
  announcements: PCPAnnouncement[];
  bundledAt: string;
  ttlSeconds: number;
}
