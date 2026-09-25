CREATE TABLE `emailDeliveryEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`webhookEventId` varchar(160) NOT NULL,
	`eventType` varchar(80) NOT NULL,
	`providerEmailId` varchar(160),
	`recipientEmail` varchar(320),
	`category` varchar(100),
	`detail` varchar(500),
	`occurredAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `emailDeliveryEvents_id` PRIMARY KEY(`id`),
	CONSTRAINT `emailDeliveryEvents_webhookEventId_unique` UNIQUE(`webhookEventId`)
);
--> statement-breakpoint
CREATE TABLE `emailSuppressions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`reason` enum('bounce','complaint','suppressed','manual') NOT NULL,
	`sourceId` varchar(160),
	`active` boolean NOT NULL DEFAULT true,
	`suppressedAt` timestamp NOT NULL,
	`releasedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `emailSuppressions_id` PRIMARY KEY(`id`),
	CONSTRAINT `emailSuppressions_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
ALTER TABLE `newsletterSubscribers` MODIFY COLUMN `status` enum('active','unsubscribed','suppressed') NOT NULL DEFAULT 'active';--> statement-breakpoint
CREATE INDEX `email_delivery_events_type_occurred_idx` ON `emailDeliveryEvents` (`eventType`,`occurredAt`);--> statement-breakpoint
CREATE INDEX `email_delivery_events_recipient_occurred_idx` ON `emailDeliveryEvents` (`recipientEmail`,`occurredAt`);--> statement-breakpoint
CREATE INDEX `email_suppressions_active_updated_idx` ON `emailSuppressions` (`active`,`updatedAt`);