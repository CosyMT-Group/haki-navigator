-- ─── MySQL-compatible replacement for drizzle/0009_udre.sql ──────────────────
-- The original file was written in SQLite syntax (AUTOINCREMENT, TEXT, INTEGER,
-- datetime('now')). This file is the correct MySQL/TiDB version.
-- Use this file when setting up a new environment instead of the original.

CREATE TABLE IF NOT EXISTS `udre_decisions` (
  `id`              INT AUTO_INCREMENT PRIMARY KEY,
  `slug`            VARCHAR(128) NOT NULL UNIQUE,
  `title`           TEXT NOT NULL,
  `description`     TEXT,
  `category`        VARCHAR(64) NOT NULL DEFAULT 'general',
  `jurisdictionCode` VARCHAR(16) NOT NULL DEFAULT 'KE',
  `inputSchema`     JSON,
  `outputSchema`    JSON,
  `defaultOutcome`  TEXT,
  `isActive`        BOOLEAN NOT NULL DEFAULT TRUE,
  `status`          ENUM('draft','active','deprecated') NOT NULL DEFAULT 'draft',
  `version`         INT NOT NULL DEFAULT 1,
  `createdAt`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `udre_rules` (
  `id`            INT AUTO_INCREMENT PRIMARY KEY,
  `slug`          VARCHAR(128) NOT NULL UNIQUE,
  `decisionId`    INT NOT NULL,
  `title`         TEXT NOT NULL,
  `description`   TEXT,
  `priority`      INT NOT NULL DEFAULT 0,
  `logicOperator` ENUM('AND','OR','NOT') NOT NULL DEFAULT 'AND',
  `outcome`       TEXT NOT NULL,
  `outcomeType`   VARCHAR(64) NOT NULL DEFAULT 'guidance',
  `isActive`      BOOLEAN NOT NULL DEFAULT TRUE,
  `createdAt`     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt`     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `udre_inputs` (
  `id`           INT AUTO_INCREMENT PRIMARY KEY,
  `decisionId`   INT NOT NULL,
  `fieldKey`     VARCHAR(128) NOT NULL,
  `label`        TEXT NOT NULL,
  `inputType`    VARCHAR(32) NOT NULL DEFAULT 'text',
  `isRequired`   BOOLEAN NOT NULL DEFAULT TRUE,
  `options`      JSON,
  `validation`   JSON,
  `helpText`     TEXT,
  `sortOrder`    INT NOT NULL DEFAULT 0,
  `createdAt`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `udre_condition_groups` (
  `id`           INT AUTO_INCREMENT PRIMARY KEY,
  `ruleId`       INT NOT NULL,
  `logicOperator` ENUM('AND','OR') NOT NULL DEFAULT 'AND',
  `groupOrder`   INT NOT NULL DEFAULT 0,
  `createdAt`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `udre_conditions` (
  `id`             INT AUTO_INCREMENT PRIMARY KEY,
  `groupId`        INT NOT NULL,
  `field`          VARCHAR(128) NOT NULL,
  `operator`       VARCHAR(32) NOT NULL,
  `value`          TEXT NOT NULL,
  `conditionOrder` INT NOT NULL DEFAULT 0,
  `createdAt`      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `udre_actions` (
  `id`          INT AUTO_INCREMENT PRIMARY KEY,
  `ruleId`      INT NOT NULL,
  `actionType`  VARCHAR(64) NOT NULL,
  `parameters`  JSON,
  `actionOrder` INT NOT NULL DEFAULT 0,
  `createdAt`   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `udre_journey_plans` (
  `id`              INT AUTO_INCREMENT PRIMARY KEY,
  `slug`            VARCHAR(128) NOT NULL UNIQUE,
  `decisionId`      INT NOT NULL,
  `title`           TEXT NOT NULL,
  `description`     TEXT,
  `estimatedDays`   INT,
  `jurisdictionCode` VARCHAR(16) NOT NULL DEFAULT 'KE',
  `isActive`        BOOLEAN NOT NULL DEFAULT TRUE,
  `createdAt`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `udre_journey_steps` (
  `id`            INT AUTO_INCREMENT PRIMARY KEY,
  `planId`        INT NOT NULL,
  `title`         TEXT NOT NULL,
  `description`   TEXT,
  `stepOrder`     INT NOT NULL DEFAULT 0,
  `actionType`    VARCHAR(64),
  `conditionJson` JSON,
  `createdAt`     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `udre_emergency_rules` (
  `id`               INT AUTO_INCREMENT PRIMARY KEY,
  `slug`             VARCHAR(128) NOT NULL UNIQUE,
  `emergencyType`    VARCHAR(64) NOT NULL,
  `jurisdictionCode` VARCHAR(16) NOT NULL DEFAULT 'KE',
  `title`            TEXT NOT NULL,
  `immediateActions` JSON NOT NULL,
  `contacts`         JSON,
  `isActive`         BOOLEAN NOT NULL DEFAULT TRUE,
  `createdAt`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `udre_executions` (
  `id`                  INT AUTO_INCREMENT PRIMARY KEY,
  `sessionHash`         VARCHAR(64) NOT NULL,
  `decisionSlug`        VARCHAR(128) NOT NULL,
  `journeyPlanSlug`     VARCHAR(128),
  `inputSnapshot`       JSON NOT NULL,
  `rulesEvaluated`      JSON NOT NULL,
  `conditionsEvaluated` JSON NOT NULL,
  `actionsTriggered`    JSON NOT NULL,
  `outputSummary`       JSON NOT NULL,
  `explanation`         TEXT,
  `alternativePaths`    JSON,
  `confidenceScore`     INT NOT NULL DEFAULT 80,
  `executionTimeMs`     INT,
  `fromCache`           BOOLEAN NOT NULL DEFAULT FALSE,
  `offlineExecution`    BOOLEAN NOT NULL DEFAULT FALSE,
  `jurisdictionCode`    VARCHAR(16) NOT NULL DEFAULT 'KE',
  `createdAt`           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `udre_ai_interactions` (
  `id`                  INT AUTO_INCREMENT PRIMARY KEY,
  `sessionHash`         VARCHAR(64) NOT NULL,
  `interactionType`     VARCHAR(64) NOT NULL,
  `userInput`           TEXT,
  `interpretedIntent`   TEXT,
  `mappedDecisionSlug`  VARCHAR(128),
  `aiExplanation`       TEXT,
  `rulesUsed`           JSON,
  `aiModel`             VARCHAR(64),
  `confidenceScore`     INT,
  `wasHelpful`          BOOLEAN,
  `jurisdictionCode`    VARCHAR(16) NOT NULL DEFAULT 'KE',
  `createdAt`           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `udre_rule_tests` (
  `id`                  INT AUTO_INCREMENT PRIMARY KEY,
  `ruleSlug`            VARCHAR(128) NOT NULL,
  `testName`            TEXT NOT NULL,
  `description`         TEXT,
  `inputFixture`        JSON NOT NULL,
  `expectedOutput`      JSON NOT NULL,
  `expectedActionsJson` JSON,
  `lastRunAt`           TIMESTAMP NULL,
  `lastRunResult`       ENUM('pass','fail','error'),
  `lastRunOutput`       JSON,
  `createdByUserId`     INT,
  `isActive`            BOOLEAN NOT NULL DEFAULT TRUE,
  `createdAt`           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `udre_conflict_log` (
  `id`             INT AUTO_INCREMENT PRIMARY KEY,
  `detectedAt`     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `conflictType`   VARCHAR(64) NOT NULL,
  `ruleSlugA`      VARCHAR(128) NOT NULL,
  `ruleSlugB`      VARCHAR(128) NOT NULL,
  `description`    TEXT,
  `severity`       ENUM('info','warning','critical') NOT NULL DEFAULT 'warning',
  `resolvedAt`     TIMESTAMP NULL,
  `resolvedBy`     VARCHAR(128),
  `resolutionNote` TEXT
);

CREATE TABLE IF NOT EXISTS `udre_execution_cache` (
  `id`               INT AUTO_INCREMENT PRIMARY KEY,
  `cacheKey`         VARCHAR(64) NOT NULL UNIQUE,
  `decisionSlug`     VARCHAR(128) NOT NULL,
  `outputSummary`    JSON NOT NULL,
  `actionsTriggered` JSON NOT NULL,
  `confidenceScore`  INT NOT NULL,
  `hitCount`         INT NOT NULL DEFAULT 0,
  `jurisdictionCode` VARCHAR(16) NOT NULL DEFAULT 'KE',
  `expiresAt`        TIMESTAMP NOT NULL,
  `createdAt`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS `idx_udre_decisions_jurisdiction` ON `udre_decisions` (`jurisdictionCode`, `status`, `isActive`);
CREATE INDEX IF NOT EXISTS `idx_udre_decisions_category`     ON `udre_decisions` (`category`, `isActive`);
CREATE INDEX IF NOT EXISTS `idx_udre_rules_decision`         ON `udre_rules` (`decisionId`, `priority`, `isActive`);
CREATE INDEX IF NOT EXISTS `idx_udre_conditions_group`       ON `udre_conditions` (`groupId`, `conditionOrder`);
CREATE INDEX IF NOT EXISTS `idx_udre_actions_rule`           ON `udre_actions` (`ruleId`, `actionOrder`);
CREATE INDEX IF NOT EXISTS `idx_udre_executions_session`     ON `udre_executions` (`sessionHash`, `createdAt`);
CREATE INDEX IF NOT EXISTS `idx_udre_executions_decision`    ON `udre_executions` (`decisionSlug`, `createdAt`);
CREATE INDEX IF NOT EXISTS `idx_udre_emergency_type`         ON `udre_emergency_rules` (`emergencyType`, `jurisdictionCode`, `isActive`);
CREATE INDEX IF NOT EXISTS `idx_udre_cache_key`              ON `udre_execution_cache` (`cacheKey`, `expiresAt`);
