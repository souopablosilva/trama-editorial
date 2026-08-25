CREATE TABLE `readerEntitlements` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`userId` int NOT NULL,
	`level` enum('member','pro') NOT NULL,
	`status` enum('active','revoked') NOT NULL DEFAULT 'active',
	`source` enum('manual','beta','payment') NOT NULL DEFAULT 'manual',
	`expiresAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `readerEntitlements_id` PRIMARY KEY(`id`),
	CONSTRAINT `reader_entitlements_publication_user_unique` UNIQUE(`publicationId`,`userId`)
);
--> statement-breakpoint
ALTER TABLE `contentItems` ADD `accessLevel` enum('public','member','pro') DEFAULT 'public' NOT NULL;--> statement-breakpoint
CREATE INDEX `reader_entitlements_publication_status_level_idx` ON `readerEntitlements` (`publicationId`,`status`,`level`);--> statement-breakpoint
CREATE INDEX `reader_entitlements_user_idx` ON `readerEntitlements` (`userId`);