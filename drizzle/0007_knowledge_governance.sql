-- ═══════════════════════════════════════════════════════════════════════════════
-- PHASE 22: KNOWLEDGE GOVERNANCE & DATA OPERATIONS FRAMEWORK
-- Migration 0007
-- ═══════════════════════════════════════════════════════════════════════════════

-- ─── Stage 2: Knowledge Source Registry ──────────────────────────────────────
-- Every fact in the CKM must reference at least one authoritative source.
CREATE TABLE IF NOT EXISTS `gov_sources` (
  `id`                INT AUTO_INCREMENT PRIMARY KEY,
  `slug`              VARCHAR(128) NOT NULL UNIQUE,
  `jurisdictionCode`  VARCHAR(16)  NOT NULL DEFAULT 'KE',
  `title`             VARCHAR(512) NOT NULL,
  `sourceType`        ENUM(
    'government_website','government_portal','official_gazette',
    'act_of_parliament','regulation','legal_notice','circular',
    'ministry_guideline','county_notice','public_notice',
    'court_decision','official_form','official_fee_schedule',
    'official_api','official_contact','official_map',
    'research_publication','international_standard','other'
  ) NOT NULL DEFAULT 'government_website',
  `issuingAuthority`  VARCHAR(255),
  `publisher`         VARCHAR(255),
  `publicationDate`   DATE,
  `effectiveDate`     DATE,
  `reviewDate`        DATE,
  `url`               TEXT,
  `documentIdentifier` VARCHAR(255),
  `reliability`       ENUM('authoritative','verified','secondary','unverified') NOT NULL DEFAULT 'unverified',
  `status`            ENUM('active','superseded','expired','withdrawn') NOT NULL DEFAULT 'active',
  `language`          VARCHAR(8) NOT NULL DEFAULT 'en',
  `version`           VARCHAR(64),
  `digitalSignature`  VARCHAR(512),
  `notes`             TEXT,
  `translations`      JSON,
  `schemaVersion`     INT NOT NULL DEFAULT 1,
  `createdBy`         INT,
  `createdAt`         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt`         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_gov_sources_jurisdiction` (`jurisdictionCode`, `status`),
  INDEX `idx_gov_sources_type` (`sourceType`)
);

-- ─── Stage 3: Evidence Records ────────────────────────────────────────────────
-- Links a specific fact (on any CKM entity) to one or more sources.
CREATE TABLE IF NOT EXISTS `gov_evidence` (
  `id`              INT AUTO_INCREMENT PRIMARY KEY,
  `entityType`      VARCHAR(64) NOT NULL,
  `entityId`        INT NOT NULL,
  `entitySlug`      VARCHAR(128),
  `factField`       VARCHAR(128) NOT NULL,  -- e.g. "fee", "timeline", "eligibility"
  `factValue`       TEXT NOT NULL,          -- the actual claim being evidenced
  `sourceId`        INT NOT NULL,
  `evidenceType`    ENUM('primary','secondary','corroborating','conflicting') NOT NULL DEFAULT 'primary',
  `confidenceScore` TINYINT UNSIGNED NOT NULL DEFAULT 80, -- 0-100
  `notes`           TEXT,
  `expiresAt`       DATE,
  `isActive`        BOOLEAN NOT NULL DEFAULT TRUE,
  `createdBy`       INT,
  `createdAt`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_gov_evidence_entity` (`entityType`, `entityId`),
  INDEX `idx_gov_evidence_source` (`sourceId`),
  INDEX `idx_gov_evidence_active` (`isActive`, `expiresAt`)
);

-- ─── Stage 4: Version History ─────────────────────────────────────────────────
-- Immutable record of every published state of every CKM entity.
-- Never overwrites; always appends.
CREATE TABLE IF NOT EXISTS `gov_versions` (
  `id`              INT AUTO_INCREMENT PRIMARY KEY,
  `entityType`      VARCHAR(64) NOT NULL,
  `entityId`        INT NOT NULL,
  `entitySlug`      VARCHAR(128),
  `versionNumber`   INT NOT NULL DEFAULT 1,
  `status`          ENUM('draft','published','superseded','archived','scheduled') NOT NULL DEFAULT 'draft',
  `snapshotJson`    LONGTEXT NOT NULL,       -- full entity JSON at this version
  `changeSummary`   TEXT,
  `changeReason`    TEXT,
  `authorId`        INT,
  `reviewerId`      INT,
  `approverId`      INT,
  `publishedAt`     TIMESTAMP,
  `effectiveAt`     TIMESTAMP,
  `supersededAt`    TIMESTAMP,
  `scheduledFor`    TIMESTAMP,
  `rollbackNotes`   TEXT,
  `schemaVersion`   INT NOT NULL DEFAULT 1,
  `createdAt`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_gov_versions_entity` (`entityType`, `entityId`),
  INDEX `idx_gov_versions_status` (`status`),
  UNIQUE KEY `uq_entity_version` (`entityType`, `entityId`, `versionNumber`)
);

-- ─── Stage 5: Verification Metadata ──────────────────────────────────────────
-- Tracks the full verification lifecycle for any CKM entity.
CREATE TABLE IF NOT EXISTS `gov_verification_metadata` (
  `id`                INT AUTO_INCREMENT PRIMARY KEY,
  `entityType`        VARCHAR(64) NOT NULL,
  `entityId`          INT NOT NULL,
  `entitySlug`        VARCHAR(128),
  `verificationStatus` ENUM('unverified','pending_review','in_review','verified','rejected','stale','critical') NOT NULL DEFAULT 'unverified',
  `verifiedById`      INT,
  `verifiedByName`    VARCHAR(255),
  `verificationDate`  TIMESTAMP,
  `verificationMethod` ENUM('manual_review','official_source_check','api_verification','community_report','automated_check') NOT NULL DEFAULT 'manual_review',
  `reviewFrequency`   ENUM('weekly','monthly','quarterly','biannually','annually','on_change') NOT NULL DEFAULT 'quarterly',
  `nextReviewDate`    DATE,
  `confidenceLevel`   ENUM('high','medium','low','unknown') NOT NULL DEFAULT 'unknown',
  `approvalStatus`    ENUM('not_submitted','pending_approval','approved','rejected') NOT NULL DEFAULT 'not_submitted',
  `approvedById`      INT,
  `approvedAt`        TIMESTAMP,
  `verificationNotes` TEXT,
  `updatedAt`         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_entity_verification` (`entityType`, `entityId`),
  INDEX `idx_gov_verification_status` (`verificationStatus`),
  INDEX `idx_gov_verification_review` (`nextReviewDate`)
);

-- ─── Stage 5: Verification History ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `gov_verification_history` (
  `id`                INT AUTO_INCREMENT PRIMARY KEY,
  `entityType`        VARCHAR(64) NOT NULL,
  `entityId`          INT NOT NULL,
  `previousStatus`    VARCHAR(64),
  `newStatus`         VARCHAR(64) NOT NULL,
  `changedById`       INT,
  `changedByName`     VARCHAR(255),
  `notes`             TEXT,
  `createdAt`         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_gov_vhist_entity` (`entityType`, `entityId`)
);

-- ─── Stage 6: Editorial Workflow ─────────────────────────────────────────────
-- Tracks every editorial action on a knowledge object.
CREATE TABLE IF NOT EXISTS `gov_editorial_tasks` (
  `id`              INT AUTO_INCREMENT PRIMARY KEY,
  `entityType`      VARCHAR(64) NOT NULL,
  `entityId`        INT NOT NULL,
  `entitySlug`      VARCHAR(128),
  `taskType`        ENUM('research','draft','review','legal_review','technical_review','approval','publication','monitoring','revision','deprecation','archival') NOT NULL DEFAULT 'draft',
  `status`          ENUM('pending','in_progress','completed','rejected','skipped') NOT NULL DEFAULT 'pending',
  `assignedToId`    INT,
  `assignedToName`  VARCHAR(255),
  `assignedById`    INT,
  `dueDate`         DATE,
  `completedAt`     TIMESTAMP,
  `notes`           TEXT,
  `priority`        ENUM('low','medium','high','critical') NOT NULL DEFAULT 'medium',
  `schemaVersion`   INT NOT NULL DEFAULT 1,
  `createdAt`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_gov_editorial_entity` (`entityType`, `entityId`),
  INDEX `idx_gov_editorial_status` (`status`, `priority`),
  INDEX `idx_gov_editorial_assigned` (`assignedToId`, `status`)
);

-- ─── Stage 6: Audit Trail ─────────────────────────────────────────────────────
-- Immutable log of every action taken on any knowledge object.
CREATE TABLE IF NOT EXISTS `gov_audit_trail` (
  `id`          BIGINT AUTO_INCREMENT PRIMARY KEY,
  `entityType`  VARCHAR(64) NOT NULL,
  `entityId`    INT NOT NULL,
  `entitySlug`  VARCHAR(128),
  `action`      ENUM(
    'created','updated','published','unpublished','verified','rejected',
    'approved','archived','restored','deleted','imported','flagged',
    'reviewed','assigned','version_created','evidence_added','source_linked'
  ) NOT NULL,
  `actorId`     INT,
  `actorName`   VARCHAR(255),
  `actorRole`   VARCHAR(64),
  `changeJson`  JSON,   -- diff: { before: {...}, after: {...} }
  `ipAddress`   VARCHAR(64),
  `sessionId`   VARCHAR(64),
  `createdAt`   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_gov_audit_entity` (`entityType`, `entityId`),
  INDEX `idx_gov_audit_actor` (`actorId`),
  INDEX `idx_gov_audit_created` (`createdAt`)
);

-- ─── Stage 7: Knowledge Quality Scores ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS `gov_quality_scores` (
  `id`                    INT AUTO_INCREMENT PRIMARY KEY,
  `entityType`            VARCHAR(64) NOT NULL,
  `entityId`              INT NOT NULL,
  `entitySlug`            VARCHAR(128),
  -- Individual dimension scores (0-100)
  `completenessScore`     TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `accuracyScore`         TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `consistencyScore`      TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `freshnessScore`        TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `evidenceCoverageScore` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `verificationScore`     TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `relationshipScore`     TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `languageQualityScore`  TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `accessibilityScore`    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `aiReadinessScore`      TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `offlineReadinessScore` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  -- Composite
  `overallScore`          TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `minimumThreshold`      TINYINT UNSIGNED NOT NULL DEFAULT 60,
  `meetsThreshold`        BOOLEAN NOT NULL DEFAULT FALSE,
  `scoringNotes`          TEXT,
  `lastScoredAt`          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `scoredById`            INT,
  UNIQUE KEY `uq_quality_entity` (`entityType`, `entityId`),
  INDEX `idx_gov_quality_score` (`overallScore`),
  INDEX `idx_gov_quality_threshold` (`meetsThreshold`)
);

-- ─── Stage 8: Change Detection Flags ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `gov_change_flags` (
  `id`              INT AUTO_INCREMENT PRIMARY KEY,
  `entityType`      VARCHAR(64) NOT NULL,
  `entityId`        INT NOT NULL,
  `entitySlug`      VARCHAR(128),
  `flagType`        ENUM(
    'website_changed','gazette_update','legal_notice','api_change',
    'org_update','office_relocation','contact_change','fee_change',
    'policy_amendment','document_expired','source_unavailable','community_report'
  ) NOT NULL,
  `severity`        ENUM('info','warning','critical') NOT NULL DEFAULT 'warning',
  `description`     TEXT NOT NULL,
  `sourceUrl`       TEXT,
  `detectedAt`      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `status`          ENUM('open','under_review','resolved','dismissed') NOT NULL DEFAULT 'open',
  `resolvedById`    INT,
  `resolvedAt`      TIMESTAMP,
  `resolutionNotes` TEXT,
  `schemaVersion`   INT NOT NULL DEFAULT 1,
  INDEX `idx_gov_flags_entity` (`entityType`, `entityId`),
  INDEX `idx_gov_flags_status` (`status`, `severity`)
);

-- ─── Stage 9: Data Import Jobs ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `gov_import_jobs` (
  `id`              INT AUTO_INCREMENT PRIMARY KEY,
  `jobName`         VARCHAR(255) NOT NULL,
  `jurisdictionCode` VARCHAR(16) NOT NULL DEFAULT 'KE',
  `entityType`      VARCHAR(64) NOT NULL,
  `importFormat`    ENUM('csv','excel','json','xml','pdf','manual','api','bulk_upload') NOT NULL DEFAULT 'json',
  `status`          ENUM('pending','validating','validated','importing','completed','failed','cancelled') NOT NULL DEFAULT 'pending',
  `totalRecords`    INT NOT NULL DEFAULT 0,
  `validRecords`    INT NOT NULL DEFAULT 0,
  `invalidRecords`  INT NOT NULL DEFAULT 0,
  `importedRecords` INT NOT NULL DEFAULT 0,
  `errorLog`        JSON,
  `validationLog`   JSON,
  `sourceFileUrl`   TEXT,
  `mappingJson`     JSON,   -- field mapping from source to CKM schema
  `createdById`     INT,
  `startedAt`       TIMESTAMP,
  `completedAt`     TIMESTAMP,
  `schemaVersion`   INT NOT NULL DEFAULT 1,
  `createdAt`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_gov_import_status` (`status`),
  INDEX `idx_gov_import_entity` (`entityType`)
);

-- ─── Stage 10: Knowledge Graph Edges ─────────────────────────────────────────
-- Explicit, typed relationships between any two CKM entities.
-- Replaces implicit JSON arrays (relatedWorkflowIds, etc.) with a proper graph.
CREATE TABLE IF NOT EXISTS `gov_knowledge_edges` (
  `id`              INT AUTO_INCREMENT PRIMARY KEY,
  `fromEntityType`  VARCHAR(64) NOT NULL,
  `fromEntityId`    INT NOT NULL,
  `fromEntitySlug`  VARCHAR(128),
  `toEntityType`    VARCHAR(64) NOT NULL,
  `toEntityId`      INT NOT NULL,
  `toEntitySlug`    VARCHAR(128),
  `relationshipType` ENUM(
    'governs','requires','produces','supersedes','references',
    'located_at','operated_by','part_of','leads_to','triggers',
    'appeals_to','complements','conflicts_with','replaces',
    'enforced_by','funded_by','eligible_for','related_to'
  ) NOT NULL DEFAULT 'related_to',
  `weight`          TINYINT UNSIGNED NOT NULL DEFAULT 50,  -- 0-100, for AI ranking
  `isDirectional`   BOOLEAN NOT NULL DEFAULT TRUE,
  `notes`           TEXT,
  `sourceId`        INT,   -- which source established this relationship
  `isActive`        BOOLEAN NOT NULL DEFAULT TRUE,
  `createdById`     INT,
  `createdAt`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_gov_edges_from` (`fromEntityType`, `fromEntityId`),
  INDEX `idx_gov_edges_to` (`toEntityType`, `toEntityId`),
  INDEX `idx_gov_edges_type` (`relationshipType`),
  UNIQUE KEY `uq_edge` (`fromEntityType`, `fromEntityId`, `toEntityType`, `toEntityId`, `relationshipType`)
);

-- ─── Governance metadata columns on all CKM entity tables ────────────────────
-- Add governance linkage to existing CKM tables so every entity can
-- reference its verification metadata, current version, and quality score.
ALTER TABLE `ckm_organisations`       ADD COLUMN IF NOT EXISTS `currentVersionId` INT AFTER `translations`;
ALTER TABLE `ckm_workflows`           ADD COLUMN IF NOT EXISTS `currentVersionId` INT AFTER `translations`;
ALTER TABLE `ckm_laws`                ADD COLUMN IF NOT EXISTS `currentVersionId` INT AFTER `translations`;
ALTER TABLE `ckm_knowledge_articles`  ADD COLUMN IF NOT EXISTS `currentVersionId` INT AFTER `translations`;
ALTER TABLE `ckm_locations`           ADD COLUMN IF NOT EXISTS `currentVersionId` INT AFTER `translations`;
ALTER TABLE `ckm_services`            ADD COLUMN IF NOT EXISTS `currentVersionId` INT AFTER `translations`;
ALTER TABLE `ckm_life_events`         ADD COLUMN IF NOT EXISTS `currentVersionId` INT AFTER `translations`;

-- Add lifecycle status to all CKM entity tables
ALTER TABLE `ckm_organisations`       ADD COLUMN IF NOT EXISTS `lifecycleStatus` ENUM('research','draft','in_review','approved','published','monitoring','revision','deprecated','archived','retired') NOT NULL DEFAULT 'draft' AFTER `currentVersionId`;
ALTER TABLE `ckm_workflows`           ADD COLUMN IF NOT EXISTS `lifecycleStatus` ENUM('research','draft','in_review','approved','published','monitoring','revision','deprecated','archived','retired') NOT NULL DEFAULT 'draft' AFTER `currentVersionId`;
ALTER TABLE `ckm_laws`                ADD COLUMN IF NOT EXISTS `lifecycleStatus` ENUM('research','draft','in_review','approved','published','monitoring','revision','deprecated','archived','retired') NOT NULL DEFAULT 'draft' AFTER `currentVersionId`;
ALTER TABLE `ckm_knowledge_articles`  ADD COLUMN IF NOT EXISTS `lifecycleStatus` ENUM('research','draft','in_review','approved','published','monitoring','revision','deprecated','archived','retired') NOT NULL DEFAULT 'draft' AFTER `currentVersionId`;
ALTER TABLE `ckm_locations`           ADD COLUMN IF NOT EXISTS `lifecycleStatus` ENUM('research','draft','in_review','approved','published','monitoring','revision','deprecated','archived','retired') NOT NULL DEFAULT 'draft' AFTER `currentVersionId`;
ALTER TABLE `ckm_services`            ADD COLUMN IF NOT EXISTS `lifecycleStatus` ENUM('research','draft','in_review','approved','published','monitoring','revision','deprecated','archived','retired') NOT NULL DEFAULT 'draft' AFTER `currentVersionId`;
ALTER TABLE `ckm_life_events`         ADD COLUMN IF NOT EXISTS `lifecycleStatus` ENUM('research','draft','in_review','approved','published','monitoring','revision','deprecated','archived','retired') NOT NULL DEFAULT 'draft' AFTER `currentVersionId`;
