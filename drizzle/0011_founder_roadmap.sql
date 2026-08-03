-- Migration 0011: Founder Roadmap — Phase 1
-- Creates private workspace, stage, task, evidence, gate, and audit tables.
-- All tables are private-by-default; access is controlled by ownerId and workspace_members.

CREATE TABLE IF NOT EXISTS `founder_workspaces` (
  `id` int AUTO_INCREMENT PRIMARY KEY NOT NULL,
  `ownerId` int NOT NULL,
  `slug` varchar(128) NOT NULL,
  `title` varchar(255) NOT NULL,
  `subtitle` varchar(512),
  `templateId` varchar(64) NOT NULL DEFAULT 'haki-navigator-v1',
  `isArchived` boolean NOT NULL DEFAULT false,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE (`slug`)
);

CREATE TABLE IF NOT EXISTS `workspace_members` (
  `id` int AUTO_INCREMENT PRIMARY KEY NOT NULL,
  `workspaceId` int NOT NULL,
  `userId` int NOT NULL,
  `role` enum('owner','collaborator','advisor','reviewer') NOT NULL DEFAULT 'collaborator',
  `invitedBy` int,
  `acceptedAt` timestamp,
  `createdAt` timestamp NOT NULL DEFAULT (now())
);

CREATE TABLE IF NOT EXISTS `roadmap_stages` (
  `id` int AUTO_INCREMENT PRIMARY KEY NOT NULL,
  `workspaceId` int NOT NULL,
  `stageNumber` int NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text NOT NULL,
  `objective` text,
  `estimatedTimelineLabel` varchar(128) DEFAULT 'Planning estimate: to verify',
  `costStatusLabel` varchar(128) DEFAULT 'KSh — to verify',
  `status` enum('not_started','in_progress','awaiting_evidence','review_needed','completed') NOT NULL DEFAULT 'not_started',
  `unlockedAt` timestamp,
  `completedAt` timestamp,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `roadmap_tasks` (
  `id` int AUTO_INCREMENT PRIMARY KEY NOT NULL,
  `stageId` int NOT NULL,
  `workspaceId` int NOT NULL,
  `taskOrder` int NOT NULL DEFAULT 0,
  `title` varchar(255) NOT NULL,
  `description` text,
  `evidencePrompt` text,
  `isRequired` boolean NOT NULL DEFAULT true,
  `status` enum('not_started','in_progress','completed','skipped') NOT NULL DEFAULT 'not_started',
  `completedAt` timestamp,
  `completedBy` int,
  `notes` text,
  `createdAt` timestamp NOT NULL DEFAULT (now()),
  `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS `task_evidence` (
  `id` int AUTO_INCREMENT PRIMARY KEY NOT NULL,
  `taskId` int NOT NULL,
  `workspaceId` int NOT NULL,
  `uploadedBy` int NOT NULL,
  `evidenceType` enum('document','note','link','decision_log','external_ref') NOT NULL DEFAULT 'note',
  `title` varchar(255) NOT NULL,
  `content` text,
  `storageKey` varchar(512),
  `mimeType` varchar(128),
  `isConfidential` boolean NOT NULL DEFAULT true,
  `isSuperseded` boolean NOT NULL DEFAULT false,
  `supersededBy` int,
  `createdAt` timestamp NOT NULL DEFAULT (now())
);

CREATE TABLE IF NOT EXISTS `stage_gates` (
  `id` int AUTO_INCREMENT PRIMARY KEY NOT NULL,
  `workspaceId` int NOT NULL,
  `fromStageNumber` int NOT NULL,
  `toStageNumber` int NOT NULL,
  `gateType` enum('all_required_tasks','evidence_attached','manual_review','self_confirm') NOT NULL DEFAULT 'all_required_tasks',
  `isSatisfied` boolean NOT NULL DEFAULT false,
  `satisfiedAt` timestamp,
  `satisfiedBy` int,
  `notes` text,
  `createdAt` timestamp NOT NULL DEFAULT (now())
);

CREATE TABLE IF NOT EXISTS `workspace_audit_events` (
  `id` int AUTO_INCREMENT PRIMARY KEY NOT NULL,
  `workspaceId` int NOT NULL,
  `actorId` int NOT NULL,
  `eventType` varchar(64) NOT NULL,
  `entityType` varchar(64),
  `entityId` int,
  `metadata` json,
  `createdAt` timestamp NOT NULL DEFAULT (now())
);
