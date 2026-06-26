-- Phase 21 Architecture Certification Migration
-- Adds missing CKM entities and performance indexes

-- ─── Administrative Areas ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_administrative_areas` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `slug` VARCHAR(128) NOT NULL UNIQUE,
  `jurisdictionCode` VARCHAR(16) NOT NULL DEFAULT 'KE',
  `name` VARCHAR(255) NOT NULL,
  `areaType` ENUM('country','county','district','ward','constituency','city','town') NOT NULL DEFAULT 'county',
  `parentSlug` VARCHAR(128),
  `code` VARCHAR(32),
  `population` INT,
  `lat` DECIMAL(10,7),
  `lng` DECIMAL(10,7),
  `translations` JSON,
  `schemaVersion` INT NOT NULL DEFAULT 1,
  `isActive` BOOLEAN NOT NULL DEFAULT TRUE,
  `metadata` JSON,
  `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─── Cases (active citizen workflow instances) ────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_cases` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL,
  `workflowId` INT,
  `workflowSlug` VARCHAR(128),
  `jurisdictionCode` VARCHAR(16) NOT NULL DEFAULT 'KE',
  `status` ENUM('not_started','in_progress','blocked','completed','abandoned') NOT NULL DEFAULT 'not_started',
  `currentStepOrder` INT NOT NULL DEFAULT 0,
  `blockReason` TEXT,
  `completedAt` TIMESTAMP,
  `notes` TEXT,
  `evidenceJson` JSON,
  `schemaVersion` INT NOT NULL DEFAULT 1,
  `metadata` JSON,
  `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_cases_user` (`userId`),
  INDEX `idx_cases_workflow` (`workflowId`),
  INDEX `idx_cases_status` (`status`)
);

-- ─── Complaints ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_complaints` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL,
  `organisationId` INT,
  `workflowId` INT,
  `jurisdictionCode` VARCHAR(16) NOT NULL DEFAULT 'KE',
  `subject` VARCHAR(512) NOT NULL,
  `description` TEXT NOT NULL,
  `status` ENUM('draft','submitted','under_review','resolved','dismissed') NOT NULL DEFAULT 'draft',
  `referenceNumber` VARCHAR(64),
  `resolutionNotes` TEXT,
  `resolvedAt` TIMESTAMP,
  `schemaVersion` INT NOT NULL DEFAULT 1,
  `metadata` JSON,
  `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_complaints_user` (`userId`),
  INDEX `idx_complaints_status` (`status`)
);

-- ─── Appeals ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_appeals` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL,
  `complaintId` INT,
  `caseId` INT,
  `jurisdictionCode` VARCHAR(16) NOT NULL DEFAULT 'KE',
  `groundsForAppeal` TEXT NOT NULL,
  `status` ENUM('draft','filed','under_review','upheld','dismissed') NOT NULL DEFAULT 'draft',
  `filedAt` TIMESTAMP,
  `decidedAt` TIMESTAMP,
  `decisionNotes` TEXT,
  `schemaVersion` INT NOT NULL DEFAULT 1,
  `metadata` JSON,
  `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_appeals_user` (`userId`)
);

-- ─── Analytics Records (privacy-safe) ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_analytics_records` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `eventType` ENUM('workflow_started','step_blocked','search_failed','emergency_triggered','workflow_completed','article_read','opportunity_viewed','organisation_viewed') NOT NULL,
  `entityType` VARCHAR(64),
  `entityId` INT,
  `entitySlug` VARCHAR(128),
  `jurisdictionCode` VARCHAR(16) NOT NULL DEFAULT 'KE',
  `anonymisedRegion` VARCHAR(128),
  `sessionId` VARCHAR(64),
  `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_analytics_event` (`eventType`),
  INDEX `idx_analytics_entity` (`entityType`, `entityId`),
  INDEX `idx_analytics_created` (`createdAt`)
);

-- ─── Generic Verification Records ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_verification_records` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `entityType` VARCHAR(64) NOT NULL,
  `entityId` INT NOT NULL,
  `entitySlug` VARCHAR(128),
  `status` ENUM('pending','in_review','verified','rejected') NOT NULL DEFAULT 'pending',
  `verifiedBy` VARCHAR(255),
  `notes` TEXT,
  `requestedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `resolvedAt` TIMESTAMP,
  INDEX `idx_verification_entity` (`entityType`, `entityId`),
  INDEX `idx_verification_status` (`status`)
);

-- ─── Notifications ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_notifications` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `userId` INT NOT NULL,
  `notificationType` ENUM('reminder','alert','opportunity_match','system_update','blocked_case') NOT NULL DEFAULT 'alert',
  `title` VARCHAR(255) NOT NULL,
  `body` TEXT NOT NULL,
  `deliveryChannel` ENUM('in_app','sms','whatsapp','email') NOT NULL DEFAULT 'in_app',
  `isRead` BOOLEAN NOT NULL DEFAULT FALSE,
  `entityType` VARCHAR(64),
  `entityId` INT,
  `actionUrl` VARCHAR(512),
  `scheduledAt` TIMESTAMP,
  `sentAt` TIMESTAMP,
  `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_notifications_user` (`userId`),
  INDEX `idx_notifications_unread` (`userId`, `isRead`)
);

-- ─── Add translations column to all CKM entity tables ─────────────────────────
ALTER TABLE `ckm_organisations` ADD COLUMN IF NOT EXISTS `translations` JSON AFTER `metadata`;
ALTER TABLE `ckm_locations` ADD COLUMN IF NOT EXISTS `translations` JSON AFTER `metadata`;
ALTER TABLE `ckm_laws` ADD COLUMN IF NOT EXISTS `translations` JSON AFTER `metadata`;
ALTER TABLE `ckm_workflows` ADD COLUMN IF NOT EXISTS `translations` JSON AFTER `metadata`;
ALTER TABLE `ckm_knowledge_articles` ADD COLUMN IF NOT EXISTS `translations` JSON AFTER `metadata`;
ALTER TABLE `ckm_life_events` ADD COLUMN IF NOT EXISTS `translations` JSON AFTER `metadata`;
ALTER TABLE `ckm_services` ADD COLUMN IF NOT EXISTS `translations` JSON AFTER `metadata`;

-- ─── Add schemaVersion to tables that are missing it ─────────────────────────
ALTER TABLE `ckm_workflow_steps` ADD COLUMN IF NOT EXISTS `schemaVersion` INT NOT NULL DEFAULT 1 AFTER `lastVerifiedAt`;

-- ─── Performance indexes ──────────────────────────────────────────────────────
-- Taxonomy: jurisdiction + parent lookups (most common query)
CREATE INDEX IF NOT EXISTS `idx_taxonomy_jurisdiction_parent` ON `taxonomy_categories` (`jurisdictionCode`, `parentSlug`);
CREATE INDEX IF NOT EXISTS `idx_taxonomy_active_sort` ON `taxonomy_categories` (`isActive`, `sortOrder`);

-- CKM: jurisdiction-scoped lookups (primary partition key per CKM spec)
CREATE INDEX IF NOT EXISTS `idx_ckm_orgs_jurisdiction` ON `ckm_organisations` (`jurisdictionCode`, `isActive`);
CREATE INDEX IF NOT EXISTS `idx_ckm_workflows_jurisdiction` ON `ckm_workflows` (`jurisdictionCode`, `isActive`);
CREATE INDEX IF NOT EXISTS `idx_ckm_laws_jurisdiction` ON `ckm_laws` (`jurisdictionCode`, `isActive`);
CREATE INDEX IF NOT EXISTS `idx_ckm_locations_jurisdiction` ON `ckm_locations` (`jurisdictionCode`, `isActive`);
CREATE INDEX IF NOT EXISTS `idx_ckm_articles_jurisdiction` ON `ckm_knowledge_articles` (`jurisdictionCode`, `isActive`);
CREATE INDEX IF NOT EXISTS `idx_ckm_services_jurisdiction` ON `ckm_services` (`jurisdictionCode`, `isActive`);
CREATE INDEX IF NOT EXISTS `idx_ckm_life_events_jurisdiction` ON `ckm_life_events` (`jurisdictionCode`, `isActive`);

-- CKM: workflow steps lookup by workflow
CREATE INDEX IF NOT EXISTS `idx_ckm_steps_workflow` ON `ckm_workflow_steps` (`workflowId`, `stepOrder`);

-- CKM: contacts lookup by organisation and location
CREATE INDEX IF NOT EXISTS `idx_ckm_contacts_org` ON `ckm_contacts` (`organisationId`);
CREATE INDEX IF NOT EXISTS `idx_ckm_contacts_location` ON `ckm_contacts` (`locationId`);
