CREATE TABLE `publicationApiKeys` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`createdByUserId` int NOT NULL,
	`label` varchar(120) NOT NULL,
	`keyPrefix` varchar(32) NOT NULL,
	`secretHash` varchar(64) NOT NULL,
	`status` enum('active','revoked') NOT NULL DEFAULT 'active',
	`expiresAt` timestamp,
	`lastUsedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publicationApiKeys_id` PRIMARY KEY(`id`),
	CONSTRAINT `publication_api_keys_publication_prefix_unique` UNIQUE(`publicationId`,`keyPrefix`)
);
--> statement-breakpoint
CREATE INDEX `publication_api_keys_publication_status_created_idx` ON `publicationApiKeys` (`publicationId`,`status`,`createdAt`);--> statement-breakpoint
CREATE INDEX `publication_api_keys_publication_creator_created_idx` ON `publicationApiKeys` (`publicationId`,`createdByUserId`,`createdAt`);