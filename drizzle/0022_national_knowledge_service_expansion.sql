-- Sprint 5 — National Knowledge & Service Expansion (NKSE) v1.0
-- Governed By: DER v1.0, UMR v1.0, UPR v1.0, AGF v1.0, AIR v1.0, Architecture Baseline v1.2

CREATE TABLE IF NOT EXISTS `official_documents` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `slug` VARCHAR(128) NOT NULL UNIQUE,
  `uuid` VARCHAR(64) NOT NULL,
  `title` TEXT NOT NULL,
  `category` VARCHAR(64) NOT NULL,
  `issuingAuthority` TEXT NOT NULL,
  `validityPeriod` TEXT,
  `renewalRules` TEXT,
  `replacementRules` TEXT,
  `legalAuthority` TEXT,
  `dependencies` TEXT,
  `lifecycle` TEXT NOT NULL DEFAULT 'active',
  `fees` TEXT,
  `processingTime` TEXT,
  `version` VARCHAR(32) NOT NULL DEFAULT '1.0.0',
  `provenance` TEXT,
  `lastVerifiedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `service_quality_scores` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `entityType` VARCHAR(64) NOT NULL,
  `entitySlug` VARCHAR(128) NOT NULL,
  `completenessScore` REAL NOT NULL DEFAULT 1.0,
  `provenanceScore` REAL NOT NULL DEFAULT 1.0,
  `verificationScore` REAL NOT NULL DEFAULT 1.0,
  `reviewCurrencyScore` REAL NOT NULL DEFAULT 1.0,
  `relationshipIntegrityScore` REAL NOT NULL DEFAULT 1.0,
  `searchabilityScore` REAL NOT NULL DEFAULT 1.0,
  `offlineReadinessScore` REAL NOT NULL DEFAULT 1.0,
  `overallQualityScore` REAL NOT NULL DEFAULT 1.0,
  `assessmentDetails` TEXT,
  `assessedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `national_relationship_graph` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `citizenId` VARCHAR(64),
  `intentSlug` VARCHAR(128) NOT NULL,
  `lifeEventSlug` VARCHAR(128),
  `serviceSlug` VARCHAR(128) NOT NULL,
  `journeySlug` VARCHAR(128) NOT NULL,
  `institutionKey` VARCHAR(128) NOT NULL,
  `officeKey` VARCHAR(128),
  `documentSlug` VARCHAR(128),
  `lawSlug` VARCHAR(128),
  `notificationTemplate` TEXT,
  `analyticsEvent` VARCHAR(128),
  `offlineBundleKey` VARCHAR(128),
  `aiGuidancePrompt` TEXT,
  `graphVersion` VARCHAR(32) NOT NULL DEFAULT '1.0.0',
  `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `knowledge_governance_logs` (
  `id` INTEGER PRIMARY KEY AUTOINCREMENT,
  `articleSlug` VARCHAR(128) NOT NULL,
  `sourceAuthority` TEXT NOT NULL,
  `effectiveDate` VARCHAR(64) NOT NULL,
  `supersededVersion` VARCHAR(64),
  `reviewSchedule` TEXT,
  `applicableCounties` TEXT,
  `relatedLaws` TEXT,
  `relatedServices` TEXT,
  `relatedJourneys` TEXT,
  `reviewStatus` VARCHAR(64) NOT NULL DEFAULT 'APPROVED',
  `loggedAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
