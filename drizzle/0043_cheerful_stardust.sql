CREATE TABLE `publicationWebhookDeliveries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`eventId` int NOT NULL,
	`endpointId` int NOT NULL,
	`status` enum('pending','processing','delivered','failed','skipped') NOT NULL DEFAULT 'pending',
	`attemptCount` int NOT NULL DEFAULT 0,
	`nextAttemptAt` timestamp,
	`leaseExpiresAt` timestamp,
	`responseStatus` int,
	`errorMessage` varchar(500),
	`lastAttemptAt` timestamp,
	`deliveredAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publicationWebhookDeliveries_id` PRIMARY KEY(`id`),
	CONSTRAINT `publication_webhook_deliveries_event_endpoint_unique` UNIQUE(`eventId`,`endpointId`)
);
--> statement-breakpoint
CREATE TABLE `publicationWebhookEndpoints` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`createdByUserId` int NOT NULL,
	`label` varchar(120) NOT NULL,
	`url` varchar(1200) NOT NULL,
	`subscribedEvents` longtext NOT NULL,
	`secretSalt` varchar(64) NOT NULL,
	`status` enum('active','disabled') NOT NULL DEFAULT 'active',
	`lastDeliveryAt` timestamp,
	`lastFailureAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publicationWebhookEndpoints_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `publicationWebhookEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`eventUid` varchar(36) NOT NULL,
	`eventType` varchar(100) NOT NULL,
	`payload` longtext NOT NULL,
	`occurredAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `publicationWebhookEvents_id` PRIMARY KEY(`id`),
	CONSTRAINT `publication_webhook_events_uid_unique` UNIQUE(`eventUid`)
);
--> statement-breakpoint
CREATE INDEX `publication_webhook_deliveries_status_next_idx` ON `publicationWebhookDeliveries` (`status`,`nextAttemptAt`);--> statement-breakpoint
CREATE INDEX `publication_webhook_deliveries_publication_created_idx` ON `publicationWebhookDeliveries` (`publicationId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `publication_webhook_endpoints_publication_status_idx` ON `publicationWebhookEndpoints` (`publicationId`,`status`);--> statement-breakpoint
CREATE INDEX `publication_webhook_endpoints_publication_created_idx` ON `publicationWebhookEndpoints` (`publicationId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `publication_webhook_events_publication_occurred_idx` ON `publicationWebhookEvents` (`publicationId`,`occurredAt`);--> statement-breakpoint
CREATE INDEX `publication_webhook_events_type_occurred_idx` ON `publicationWebhookEvents` (`eventType`,`occurredAt`);