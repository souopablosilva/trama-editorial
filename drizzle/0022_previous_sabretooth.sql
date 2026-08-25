CREATE TABLE `adminAuditEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`actorUserId` int NOT NULL,
	`action` varchar(100) NOT NULL,
	`entityType` varchar(80) NOT NULL,
	`entityId` int,
	`summary` varchar(500) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `adminAuditEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `admin_audit_events_publication_created_idx` ON `adminAuditEvents` (`publicationId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `admin_audit_events_publication_actor_created_idx` ON `adminAuditEvents` (`publicationId`,`actorUserId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `admin_audit_events_publication_action_created_idx` ON `adminAuditEvents` (`publicationId`,`action`,`createdAt`);