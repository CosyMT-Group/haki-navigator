CREATE TABLE `action_completions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`journeyId` int NOT NULL,
	`nodeId` int NOT NULL,
	`userId` int NOT NULL,
	`completedAt` timestamp NOT NULL DEFAULT (now()),
	`notes` text,
	`wasBlocked` boolean DEFAULT false,
	`blockReason` text,
	CONSTRAINT `action_completions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `active_journeys` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`forMemberId` int,
	`templateId` int NOT NULL,
	`resumeCode` varchar(8) NOT NULL,
	`state` enum('S0_ENTRY','S1_INTAKE','S1A_DISAMBIGUATION','S1B_NO_COVERAGE','S2_JOURNEY_PRESENTED','S2A_DECISION_POINT','S3_ACTION_IN_PROGRESS','S3A_BLOCKED','S4_ACTION_COMPLETE','S5_JOURNEY_COMPLETE','S6_EMERGENCY','S7_HUMAN_HANDOFF','S8_FEEDBACK') NOT NULL DEFAULT 'S2_JOURNEY_PRESENTED',
	`currentNodeId` int,
	`situationText` text,
	`userAnswers` json,
	`notes` text,
	`isActive` boolean NOT NULL DEFAULT true,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `active_journeys_id` PRIMARY KEY(`id`),
	CONSTRAINT `active_journeys_resumeCode_unique` UNIQUE(`resumeCode`)
);
--> statement-breakpoint
CREATE TABLE `conversation_messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`sessionId` varchar(64) NOT NULL,
	`role` enum('user','assistant','system') NOT NULL,
	`content` text NOT NULL,
	`turnType` varchar(32),
	`groundingRef` text,
	`journeyId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `conversation_messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `delegations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`delegatorId` int NOT NULL,
	`delegateId` int NOT NULL,
	`scope` json NOT NULL,
	`expiresAt` timestamp,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `delegations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `emergency_contacts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` text NOT NULL,
	`category` varchar(64) NOT NULL,
	`phone` text NOT NULL,
	`altPhone` text,
	`description` text,
	`county` varchar(100),
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `emergency_contacts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `feedback` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`journeyId` int,
	`nodeId` int,
	`type` enum('correction','outdated','helpful','unclear','other') NOT NULL,
	`message` text NOT NULL,
	`status` enum('open','reviewed','resolved') NOT NULL DEFAULT 'open',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `feedback_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `household_members` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ownerId` int NOT NULL,
	`memberName` text NOT NULL,
	`relationship` varchar(64) NOT NULL,
	`dateOfBirth` varchar(20),
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `household_members_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `journey_nodes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`templateId` int NOT NULL,
	`stepNumber` int NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`institution` text NOT NULL,
	`institutionType` varchar(64),
	`requiredDocuments` json NOT NULL,
	`fees` json,
	`estimatedDays` int,
	`deadline` text,
	`commonFailureModes` json,
	`tips` json,
	`officeAddress` text,
	`officeHours` text,
	`phoneNumber` text,
	`website` text,
	`sourceUrl` text,
	`sourceName` text,
	`verificationTier` enum('official','verified','community','unverified') DEFAULT 'verified',
	`lastVerifiedAt` timestamp NOT NULL DEFAULT (now()),
	`isBranchPoint` boolean DEFAULT false,
	`branchCondition` text,
	`nextNodeIds` json,
	`isOptional` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `journey_nodes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `journey_templates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(128) NOT NULL,
	`title` text NOT NULL,
	`domain` varchar(64) NOT NULL,
	`situationTriggers` json NOT NULL,
	`description` text NOT NULL,
	`jurisdiction` varchar(64) NOT NULL DEFAULT 'KE',
	`estimatedDays` int,
	`complexity` enum('simple','moderate','complex') DEFAULT 'moderate',
	`tags` json,
	`isActive` boolean NOT NULL DEFAULT true,
	`lastVerifiedAt` timestamp NOT NULL DEFAULT (now()),
	`verifiedBy` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `journey_templates_id` PRIMARY KEY(`id`),
	CONSTRAINT `journey_templates_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `opportunities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` text NOT NULL,
	`type` enum('grant','scholarship','tender','loan','fellowship','award') NOT NULL,
	`provider` text NOT NULL,
	`description` text NOT NULL,
	`eligibility` json NOT NULL,
	`targetDomains` json,
	`targetLifeStages` json,
	`amount` text,
	`currency` varchar(8) DEFAULT 'KES',
	`deadline` varchar(64),
	`applicationUrl` text,
	`contactEmail` text,
	`contactPhone` text,
	`county` varchar(100),
	`jurisdiction` varchar(8) DEFAULT 'KE',
	`isActive` boolean NOT NULL DEFAULT true,
	`lastVerifiedAt` timestamp NOT NULL DEFAULT (now()),
	`sourceName` text,
	`sourceUrl` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `opportunities_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `county` varchar(100);--> statement-breakpoint
ALTER TABLE `users` ADD `lifeStage` varchar(64);--> statement-breakpoint
ALTER TABLE `users` ADD `preferredLanguage` varchar(16) DEFAULT 'en';--> statement-breakpoint
ALTER TABLE `users` ADD `phoneNumber` varchar(20);