CREATE TABLE `publicationAuthorProfiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`userId` int NOT NULL,
	`headline` varchar(160),
	`bio` text,
	`avatarUrl` varchar(1200),
	`websiteUrl` varchar(1200),
	`socialUrl` varchar(1200),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publicationAuthorProfiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `publication_author_profiles_publication_user_unique` UNIQUE(`publicationId`,`userId`)
);
--> statement-breakpoint
CREATE INDEX `publication_author_profiles_publication_updated_idx` ON `publicationAuthorProfiles` (`publicationId`,`updatedAt`);