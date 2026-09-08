-- ─── MySQL-compatible replacement for drizzle/0010_platform_control_plane.sql ─
-- The original file was written in SQLite syntax (AUTOINCREMENT, integer,
-- text, datetime('now')). This file is the correct MySQL/TiDB version.
-- Use this file when setting up a new environment instead of the original.

CREATE TABLE IF NOT EXISTS `pcp_feature_flags` (
  `id`               INT AUTO_INCREMENT PRIMARY KEY,
  `key`              VARCHAR(128) NOT NULL UNIQUE,
  `enabled`          BOOLEAN NOT NULL DEFAULT FALSE,
  `description`      TEXT,
  `rolloutPct`       INT NOT NULL DEFAULT 100,
  `jurisdictionCode` VARCHAR(16),
  `county`           VARCHAR(64),
  `audience`         VARCHAR(64),
  `expiresAt`        TIMESTAMP NULL,
  `createdAt`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `pcp_flag_history` (
  `id`          INT AUTO_INCREMENT PRIMARY KEY,
  `flagKey`     VARCHAR(128) NOT NULL,
  `previousVal` BOOLEAN,
  `newVal`      BOOLEAN NOT NULL,
  `changedBy`   VARCHAR(128),
  `reason`      TEXT,
  `createdAt`   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `pcp_config` (
  `id`               INT AUTO_INCREMENT PRIMARY KEY,
  `key`              VARCHAR(128) NOT NULL,
  `scope`            VARCHAR(64) NOT NULL DEFAULT 'global',
  `jurisdictionCode` VARCHAR(16),
  `county`           VARCHAR(64),
  `organisationSlug` VARCHAR(128),
  `featureKey`       VARCHAR(128),
  `valueType`        VARCHAR(32) NOT NULL DEFAULT 'string',
  `value`            TEXT NOT NULL,
  `description`      TEXT,
  `isSecret`         BOOLEAN NOT NULL DEFAULT FALSE,
  `version`          INT NOT NULL DEFAULT 1,
  `createdAt`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_pcp_config` (`key`(64), `scope`(32), `jurisdictionCode`(16), `county`(64))
);

CREATE TABLE IF NOT EXISTS `pcp_config_history` (
  `id`          INT AUTO_INCREMENT PRIMARY KEY,
  `configKey`   VARCHAR(128) NOT NULL,
  `scope`       VARCHAR(64) NOT NULL,
  `previousVal` TEXT,
  `newVal`      TEXT,
  `changedBy`   VARCHAR(128),
  `reason`      TEXT,
  `createdAt`   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `pcp_announcements` (
  `id`               INT AUTO_INCREMENT PRIMARY KEY,
  `key`              VARCHAR(128) NOT NULL UNIQUE,
  `type`             VARCHAR(32) NOT NULL DEFAULT 'info',
  `priority`         INT NOT NULL DEFAULT 50,
  `titleEn`          TEXT NOT NULL,
  `titleSw`          TEXT,
  `bodyEn`           TEXT,
  `bodySw`           TEXT,
  `ctaLabel`         TEXT,
  `ctaUrl`           TEXT,
  `isDismissible`    BOOLEAN NOT NULL DEFAULT TRUE,
  `jurisdictionCode` VARCHAR(16),
  `county`           VARCHAR(64),
  `audience`         VARCHAR(64),
  `startsAt`         TIMESTAMP NOT NULL,
  `endsAt`           TIMESTAMP NULL,
  `isActive`         BOOLEAN NOT NULL DEFAULT TRUE,
  `createdAt`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `pcp_experiments` (
  `id`               INT AUTO_INCREMENT PRIMARY KEY,
  `key`              VARCHAR(128) NOT NULL UNIQUE,
  `name`             TEXT NOT NULL,
  `description`      TEXT,
  `hypothesis`       TEXT,
  `status`           VARCHAR(32) NOT NULL DEFAULT 'draft',
  `type`             VARCHAR(32) NOT NULL DEFAULT 'ab',
  `rolloutPct`       INT NOT NULL DEFAULT 50,
  `jurisdictionCode` VARCHAR(16),
  `startsAt`         TIMESTAMP NULL,
  `endsAt`           TIMESTAMP NULL,
  `winnerVariant`    VARCHAR(64),
  `metadata`         JSON,
  `createdAt`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `pcp_experiment_variants` (
  `id`            INT AUTO_INCREMENT PRIMARY KEY,
  `experimentKey` VARCHAR(128) NOT NULL,
  `variantKey`    VARCHAR(64) NOT NULL,
  `name`          TEXT NOT NULL,
  `weight`        INT NOT NULL DEFAULT 50,
  `configJson`    JSON,
  UNIQUE KEY `uq_exp_variant` (`experimentKey`, `variantKey`)
);

CREATE TABLE IF NOT EXISTS `pcp_experiment_events` (
  `id`            INT AUTO_INCREMENT PRIMARY KEY,
  `experimentKey` VARCHAR(128) NOT NULL,
  `variantKey`    VARCHAR(64) NOT NULL,
  `eventType`     VARCHAR(64) NOT NULL,
  `sessionHash`   VARCHAR(64),
  `metadata`      JSON,
  `createdAt`     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `pcp_kill_switches` (
  `id`               INT AUTO_INCREMENT PRIMARY KEY,
  `capability`       VARCHAR(128) NOT NULL UNIQUE,
  `isKilled`         BOOLEAN NOT NULL DEFAULT FALSE,
  `reason`           TEXT,
  `killedBy`         VARCHAR(128),
  `killedAt`         TIMESTAMP NULL,
  `autoRestoreAt`    TIMESTAMP NULL,
  `jurisdictionCode` VARCHAR(16),
  `updatedAt`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS `idx_pcp_flags_key`             ON `pcp_feature_flags` (`key`, `enabled`);
CREATE INDEX IF NOT EXISTS `idx_pcp_flags_jurisdiction`    ON `pcp_feature_flags` (`jurisdictionCode`, `enabled`);
CREATE INDEX IF NOT EXISTS `idx_pcp_config_key_scope`      ON `pcp_config` (`key`(64), `scope`(32));
CREATE INDEX IF NOT EXISTS `idx_pcp_announcements_active`  ON `pcp_announcements` (`isActive`, `jurisdictionCode`, `startsAt`);
CREATE INDEX IF NOT EXISTS `idx_pcp_experiments_status`    ON `pcp_experiments` (`status`, `jurisdictionCode`);
CREATE INDEX IF NOT EXISTS `idx_pcp_kill_switches`         ON `pcp_kill_switches` (`capability`, `isKilled`);
