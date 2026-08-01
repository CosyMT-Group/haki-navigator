-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: 0005_ckm_foundation
-- Canonical Knowledge Model — Foundation Tables
-- Adds all CKM entity tables. Existing tables are NOT modified.
-- ─────────────────────────────────────────────────────────────────────────────

-- ─── Jurisdictions ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_jurisdictions` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `code` varchar(16) NOT NULL UNIQUE,
  `name` text NOT NULL,
  `type` enum('country','state','county','municipality','district') NOT NULL DEFAULT 'country',
  `parentCode` varchar(16),
  `currency` varchar(8) NOT NULL DEFAULT 'KES',
  `languages` text NOT NULL DEFAULT '["en"]',
  `timezone` varchar(64) NOT NULL DEFAULT 'Africa/Nairobi',
  `isPlatformActive` boolean NOT NULL DEFAULT true,
  `schemaVersion` int NOT NULL DEFAULT 1,
  `isActive` boolean NOT NULL DEFAULT true,
  `metadata` json,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─── Organisations ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_organisations` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `slug` varchar(128) NOT NULL UNIQUE,
  `jurisdictionCode` varchar(16) NOT NULL DEFAULT 'KE',
  `name` text NOT NULL,
  `acronym` varchar(32),
  `orgType` enum('government','private','ngo','healthcare','judicial','educational','financial','utility','police','huduma','professional') NOT NULL DEFAULT 'government',
  `description` text,
  `registrationNumber` varchar(128),
  `status` enum('active','suspended','dissolved') NOT NULL DEFAULT 'active',
  `website` text,
  `logoUrl` text,
  `parentOrganisationId` int,
  `verificationStatus` enum('verified','unverified','stale','critical') NOT NULL DEFAULT 'unverified',
  `lastVerifiedAt` timestamp,
  `schemaVersion` int NOT NULL DEFAULT 1,
  `isActive` boolean NOT NULL DEFAULT true,
  `metadata` json,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─── Locations ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_locations` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `slug` varchar(128) NOT NULL UNIQUE,
  `jurisdictionCode` varchar(16) NOT NULL DEFAULT 'KE',
  `name` text NOT NULL,
  `locationType` enum('office','hospital','court','police_station','school','bank','utility','huduma_centre','ngo','other') NOT NULL DEFAULT 'office',
  `addressStreet` text,
  `addressCity` text NOT NULL,
  `addressCounty` text,
  `addressCountry` varchar(64) NOT NULL DEFAULT 'Kenya',
  `lat` decimal(10,7),
  `lng` decimal(10,7),
  `administrativeArea` varchar(128),
  `openingHoursJson` json,
  `accessibilityJson` json,
  `operationalInsightsJson` json,
  `isEmergencyAccessible` boolean NOT NULL DEFAULT false,
  `organisationId` int,
  `googleMapsUrl` text,
  `offlineDirections` text,
  `verificationStatus` enum('verified','unverified','stale','critical') NOT NULL DEFAULT 'unverified',
  `lastVerifiedAt` timestamp,
  `schemaVersion` int NOT NULL DEFAULT 1,
  `isActive` boolean NOT NULL DEFAULT true,
  `metadata` json,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─── Contacts ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_contacts` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `jurisdictionCode` varchar(16) NOT NULL DEFAULT 'KE',
  `contactType` enum('phone','whatsapp','sms','email','website','social') NOT NULL DEFAULT 'phone',
  `value` text NOT NULL,
  `label` text,
  `isTollFree` boolean NOT NULL DEFAULT false,
  `isEmergency` boolean NOT NULL DEFAULT false,
  `operatingHours` text,
  `responseStatus` enum('live','delayed','unavailable') NOT NULL DEFAULT 'live',
  `isPreferred` boolean NOT NULL DEFAULT false,
  `lastConfirmedAt` timestamp,
  `verifiedBy` text,
  `organisationId` int,
  `locationId` int,
  `verificationStatus` enum('verified','unverified','stale','critical') NOT NULL DEFAULT 'unverified',
  `schemaVersion` int NOT NULL DEFAULT 1,
  `isActive` boolean NOT NULL DEFAULT true,
  `metadata` json,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─── Laws ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_laws` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `slug` varchar(128) NOT NULL UNIQUE,
  `jurisdictionCode` varchar(16) NOT NULL DEFAULT 'KE',
  `title` text NOT NULL,
  `citation` varchar(256) NOT NULL,
  `lawType` enum('act','regulation','policy','constitution','treaty','bylaw') NOT NULL DEFAULT 'act',
  `effectiveDate` date,
  `status` enum('active','repealed','amended','superseded') NOT NULL DEFAULT 'active',
  `summary` text NOT NULL,
  `fullTextUrl` text,
  `verificationStatus` enum('verified','unverified','stale','critical') NOT NULL DEFAULT 'unverified',
  `lastVerifiedAt` timestamp,
  `schemaVersion` int NOT NULL DEFAULT 1,
  `isActive` boolean NOT NULL DEFAULT true,
  `metadata` json,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─── CKM Workflows ────────────────────────────────────────────────────────────
-- Separate from journey_templates; CKM workflows are the canonical model.
-- journey_templates will be migrated to reference ckm_workflows over time.
CREATE TABLE IF NOT EXISTS `ckm_workflows` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `slug` varchar(128) NOT NULL UNIQUE,
  `jurisdictionCode` varchar(16) NOT NULL DEFAULT 'KE',
  `title` text NOT NULL,
  `situation` text NOT NULL,
  `purpose` text NOT NULL,
  `eligibility` text,
  `estimatedDays` int,
  `expectedOutputs` json,
  `citizenRights` text,
  `citizenObligations` text,
  `warnings` json,
  `dos` json,
  `donts` json,
  `completionCriteria` text,
  `officialFeesJson` json,
  `riskIndicators` json,
  `successIndicators` json,
  `faqs` json,
  `sourceReferences` json,
  `offlineAvailable` boolean NOT NULL DEFAULT false,
  `trackingSupported` boolean NOT NULL DEFAULT true,
  `notificationSupported` boolean NOT NULL DEFAULT true,
  `taxonomyCategorySlug` varchar(128),
  `domainTag` varchar(64),
  `verificationStatus` enum('verified','unverified','stale','critical') NOT NULL DEFAULT 'unverified',
  `lastVerifiedAt` timestamp,
  `schemaVersion` int NOT NULL DEFAULT 1,
  `isActive` boolean NOT NULL DEFAULT true,
  `metadata` json,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─── CKM Workflow Steps ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_workflow_steps` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `workflowId` int NOT NULL,
  `title` text NOT NULL,
  `description` text NOT NULL,
  `stepOrder` int NOT NULL DEFAULT 0,
  `isMandatory` boolean NOT NULL DEFAULT true,
  `actionType` enum('submit','pay','attend','wait','download','upload','call','online') NOT NULL DEFAULT 'submit',
  `timeEstimate` varchar(128),
  `institution` text,
  `requiredDocumentsJson` json,
  `feesJson` json,
  `commonFailures` json,
  `officialUrl` text,
  `provenanceSource` text,
  `lastVerifiedAt` timestamp,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─── Workflow Relationships ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_workflow_organisations` (
  `workflowId` int NOT NULL,
  `organisationId` int NOT NULL,
  PRIMARY KEY (`workflowId`, `organisationId`)
);

CREATE TABLE IF NOT EXISTS `ckm_workflow_laws` (
  `workflowId` int NOT NULL,
  `lawId` int NOT NULL,
  PRIMARY KEY (`workflowId`, `lawId`)
);

CREATE TABLE IF NOT EXISTS `ckm_workflow_locations` (
  `workflowId` int NOT NULL,
  `locationId` int NOT NULL,
  PRIMARY KEY (`workflowId`, `locationId`)
);

-- ─── Services ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_services` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `slug` varchar(128) NOT NULL UNIQUE,
  `jurisdictionCode` varchar(16) NOT NULL DEFAULT 'KE',
  `name` text NOT NULL,
  `description` text,
  `serviceType` enum('administrative','healthcare','legal','financial','educational','utility') NOT NULL DEFAULT 'administrative',
  `availability` enum('available','suspended','seasonal') NOT NULL DEFAULT 'available',
  `organisationId` int,
  `workflowId` int,
  `verificationStatus` enum('verified','unverified','stale','critical') NOT NULL DEFAULT 'unverified',
  `lastVerifiedAt` timestamp,
  `schemaVersion` int NOT NULL DEFAULT 1,
  `isActive` boolean NOT NULL DEFAULT true,
  `metadata` json,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─── Life Events ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_life_events` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `slug` varchar(128) NOT NULL UNIQUE,
  `jurisdictionCode` varchar(16) NOT NULL DEFAULT 'KE',
  `name` text NOT NULL,
  `description` text,
  `urgency` enum('immediate','within_30_days','within_90_days','anytime') NOT NULL DEFAULT 'anytime',
  `icon` varchar(64),
  `relatedWorkflowIds` json,
  `schemaVersion` int NOT NULL DEFAULT 1,
  `isActive` boolean NOT NULL DEFAULT true,
  `metadata` json,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─── Knowledge Articles ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_knowledge_articles` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `slug` varchar(128) NOT NULL UNIQUE,
  `jurisdictionCode` varchar(16) NOT NULL DEFAULT 'KE',
  `title` text NOT NULL,
  `summary` text NOT NULL,
  `body` text NOT NULL,
  `plainLanguageVersion` text,
  `faqs` json,
  `relatedLawIds` json,
  `relatedWorkflowIds` json,
  `relatedOrganisationIds` json,
  `mediaUrls` json,
  `downloadUrls` json,
  `verificationStatus` enum('verified','unverified','stale','critical') NOT NULL DEFAULT 'unverified',
  `lastVerifiedAt` timestamp,
  `schemaVersion` int NOT NULL DEFAULT 1,
  `isActive` boolean NOT NULL DEFAULT true,
  `metadata` json,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─── Offline Packs ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `ckm_offline_packs` (
  `id` int AUTO_INCREMENT PRIMARY KEY,
  `version` varchar(32) NOT NULL,
  `jurisdictionCode` varchar(16) NOT NULL DEFAULT 'KE',
  `sizeKb` int NOT NULL DEFAULT 0,
  `includedWorkflowIds` json,
  `includedEmergencyIds` json,
  `includedContactIds` json,
  `generatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expiresAt` timestamp NOT NULL,
  `schemaVersion` int NOT NULL DEFAULT 1,
  `isActive` boolean NOT NULL DEFAULT true,
  `metadata` json,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ─── Seed: Kenya Jurisdiction ─────────────────────────────────────────────────
INSERT INTO `ckm_jurisdictions` (`code`, `name`, `type`, `currency`, `languages`, `timezone`, `isPlatformActive`)
VALUES ('KE', 'Kenya', 'country', 'KES', '["en","sw"]', 'Africa/Nairobi', true)
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);
