CREATE TABLE `accountAuditEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountId` int NOT NULL,
	`actorUserId` int NOT NULL,
	`action` varchar(100) NOT NULL,
	`entityType` varchar(80) NOT NULL,
	`entityId` int,
	`summary` varchar(500) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `accountAuditEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `account_audit_events_account_created_idx` ON `accountAuditEvents` (`accountId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `account_audit_events_account_actor_created_idx` ON `accountAuditEvents` (`accountId`,`actorUserId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `account_audit_events_account_action_created_idx` ON `accountAuditEvents` (`accountId`,`action`,`createdAt`);