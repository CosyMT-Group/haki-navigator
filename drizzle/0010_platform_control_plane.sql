-- Migration 0010: Platform Control Plane
-- Phase 25: Feature Flags, Remote Configuration, Announcements, Experiments
-- No business logic. Operational control only.

-- ── Feature Flags ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `pcp_feature_flags` (
  `id`               integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `key`              text NOT NULL UNIQUE,
  `displayName`      text NOT NULL,
  `description`      text,
  `enabled`          integer NOT NULL DEFAULT 0,
  `rolloutMode`      text NOT NULL DEFAULT 'global',
  `rolloutPct`       integer NOT NULL DEFAULT 100,
  `targetAudience`   text,
  `jurisdictionCode` text,
  `county`           text,
  `platform`         text,
  `minAppVersion`    text,
  `maxAppVersion`    text,
  `environment`      text NOT NULL DEFAULT 'production',
  `effectiveDate`    text,
  `expiryDate`       text,
  `dependencies`     text,
  `owner`            text,
  `tags`             text,
  `metadata`         text,
  `createdAt`        text NOT NULL DEFAULT (datetime('now')),
  `updatedAt`        text NOT NULL DEFAULT (datetime('now'))
);

-- ── Feature Flag Audit History ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `pcp_flag_history` (
  `id`          integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `flagKey`     text NOT NULL,
  `action`      text NOT NULL,
  `previousVal` text,
  `newVal`      text,
  `changedBy`   text,
  `reason`      text,
  `createdAt`   text NOT NULL DEFAULT (datetime('now'))
);

-- ── Remote Configuration ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `pcp_config` (
  `id`               integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `key`              text NOT NULL,
  `scope`            text NOT NULL DEFAULT 'global',
  `jurisdictionCode` text,
  `county`           text,
  `organisationSlug` text,
  `featureKey`       text,
  `valueType`        text NOT NULL DEFAULT 'string',
  `value`            text NOT NULL,
  `description`      text,
  `isSecret`         integer NOT NULL DEFAULT 0,
  `version`          integer NOT NULL DEFAULT 1,
  `createdAt`        text NOT NULL DEFAULT (datetime('now')),
  `updatedAt`        text NOT NULL DEFAULT (datetime('now')),
  UNIQUE(`key`, `scope`, `jurisdictionCode`, `county`)
);

-- ── Config Audit History ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `pcp_config_history` (
  `id`           integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `configKey`    text NOT NULL,
  `scope`        text NOT NULL,
  `previousVal`  text,
  `newVal`       text,
  `changedBy`    text,
  `reason`       text,
  `createdAt`    text NOT NULL DEFAULT (datetime('now'))
);

-- ── Operational Announcements ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `pcp_announcements` (
  `id`               integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `key`              text NOT NULL UNIQUE,
  `type`             text NOT NULL DEFAULT 'info',
  `priority`         integer NOT NULL DEFAULT 50,
  `titleEn`          text NOT NULL,
  `titleSw`          text,
  `bodyEn`           text,
  `bodySw`           text,
  `ctaLabel`         text,
  `ctaUrl`           text,
  `isDismissible`    integer NOT NULL DEFAULT 1,
  `jurisdictionCode` text,
  `county`           text,
  `audience`         text,
  `startsAt`         text NOT NULL,
  `endsAt`           text,
  `isActive`         integer NOT NULL DEFAULT 1,
  `createdAt`        text NOT NULL DEFAULT (datetime('now')),
  `updatedAt`        text NOT NULL DEFAULT (datetime('now'))
);

-- ── Experiments (A/B Testing) ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `pcp_experiments` (
  `id`               integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `key`              text NOT NULL UNIQUE,
  `name`             text NOT NULL,
  `description`      text,
  `hypothesis`       text,
  `status`           text NOT NULL DEFAULT 'draft',
  `type`             text NOT NULL DEFAULT 'ab',
  `rolloutPct`       integer NOT NULL DEFAULT 50,
  `jurisdictionCode` text,
  `startsAt`         text,
  `endsAt`           text,
  `winnerVariant`    text,
  `metadata`         text,
  `createdAt`        text NOT NULL DEFAULT (datetime('now')),
  `updatedAt`        text NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS `pcp_experiment_variants` (
  `id`           integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `experimentKey` text NOT NULL,
  `variantKey`   text NOT NULL,
  `name`         text NOT NULL,
  `weight`       integer NOT NULL DEFAULT 50,
  `configJson`   text,
  UNIQUE(`experimentKey`, `variantKey`)
);

CREATE TABLE IF NOT EXISTS `pcp_experiment_events` (
  `id`            integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `experimentKey` text NOT NULL,
  `variantKey`    text NOT NULL,
  `eventType`     text NOT NULL,
  `sessionHash`   text,
  `metadata`      text,
  `createdAt`     text NOT NULL DEFAULT (datetime('now'))
);

-- ── Kill Switches ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `pcp_kill_switches` (
  `id`               integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `capability`       text NOT NULL UNIQUE,
  `isKilled`         integer NOT NULL DEFAULT 0,
  `reason`           text,
  `killedBy`         text,
  `killedAt`         text,
  `autoRestoreAt`    text,
  `jurisdictionCode` text,
  `updatedAt`        text NOT NULL DEFAULT (datetime('now'))
);

-- ── Indexes ───────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS `idx_pcp_flags_key`          ON `pcp_feature_flags` (`key`, `enabled`);
CREATE INDEX IF NOT EXISTS `idx_pcp_flags_jurisdiction` ON `pcp_feature_flags` (`jurisdictionCode`, `enabled`);
CREATE INDEX IF NOT EXISTS `idx_pcp_config_key_scope`   ON `pcp_config` (`key`, `scope`);
CREATE INDEX IF NOT EXISTS `idx_pcp_announcements_active` ON `pcp_announcements` (`isActive`, `jurisdictionCode`, `startsAt`);
CREATE INDEX IF NOT EXISTS `idx_pcp_experiments_status` ON `pcp_experiments` (`status`, `jurisdictionCode`);
CREATE INDEX IF NOT EXISTS `idx_pcp_kill_switches`      ON `pcp_kill_switches` (`capability`, `isKilled`);
