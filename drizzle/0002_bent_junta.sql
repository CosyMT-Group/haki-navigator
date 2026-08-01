CREATE TABLE `verification_requests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`nodeId` int,
	`templateId` int,
	`requestedBy` int NOT NULL,
	`assignedTo` int,
	`priority` enum('low','medium','high','critical') NOT NULL DEFAULT 'medium',
	`status` enum('open','in_review','resolved','dismissed') NOT NULL DEFAULT 'open',
	`notes` text,
	`resolvedNotes` text,
	`resolvedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `verification_requests_id` PRIMARY KEY(`id`)
);
