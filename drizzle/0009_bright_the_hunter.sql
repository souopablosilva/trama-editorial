CREATE TABLE `publicationMembers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`userId` int NOT NULL,
	`role` enum('owner','editor','author') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publicationMembers_id` PRIMARY KEY(`id`),
	CONSTRAINT `publication_members_publication_user_unique` UNIQUE(`publicationId`,`userId`)
);
--> statement-breakpoint
CREATE TABLE `publications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`slug` varchar(120) NOT NULL,
	`description` text NOT NULL,
	`logoUrl` varchar(1200),
	`coverImageUrl` varchar(1200),
	`theme` longtext,
	`ownerUserId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publications_id` PRIMARY KEY(`id`),
	CONSTRAINT `publications_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
ALTER TABLE `contentItems` DROP INDEX `contentItems_slug_unique`;--> statement-breakpoint
ALTER TABLE `contentTags` DROP INDEX `contentTags_name_unique`;--> statement-breakpoint
ALTER TABLE `contentTags` DROP INDEX `contentTags_slug_unique`;--> statement-breakpoint
ALTER TABLE `learningPaths` DROP INDEX `learningPaths_slug_unique`;--> statement-breakpoint
ALTER TABLE `newsletterSubscribers` DROP INDEX `newsletterSubscribers_email_unique`;--> statement-breakpoint
ALTER TABLE `siteNavigationItems` DROP INDEX `siteNavigationItems_key_unique`;--> statement-breakpoint
ALTER TABLE `contentItems` ADD `publicationId` int;--> statement-breakpoint
ALTER TABLE `contentTags` ADD `publicationId` int;--> statement-breakpoint
ALTER TABLE `learningPaths` ADD `publicationId` int;--> statement-breakpoint
ALTER TABLE `newsletterSubscribers` ADD `publicationId` int;--> statement-breakpoint
ALTER TABLE `siteNavigationItems` ADD `publicationId` int;--> statement-breakpoint
ALTER TABLE `teamInterestLeads` ADD `publicationId` int;--> statement-breakpoint
ALTER TABLE `contentItems` ADD CONSTRAINT `content_items_publication_slug_unique` UNIQUE(`publicationId`,`slug`);--> statement-breakpoint
ALTER TABLE `contentTags` ADD CONSTRAINT `content_tags_publication_name_unique` UNIQUE(`publicationId`,`name`);--> statement-breakpoint
ALTER TABLE `contentTags` ADD CONSTRAINT `content_tags_publication_slug_unique` UNIQUE(`publicationId`,`slug`);--> statement-breakpoint
ALTER TABLE `learningPaths` ADD CONSTRAINT `learning_paths_publication_slug_unique` UNIQUE(`publicationId`,`slug`);--> statement-breakpoint
ALTER TABLE `newsletterSubscribers` ADD CONSTRAINT `newsletter_subscribers_publication_email_unique` UNIQUE(`publicationId`,`email`);--> statement-breakpoint
ALTER TABLE `siteNavigationItems` ADD CONSTRAINT `site_navigation_publication_key_unique` UNIQUE(`publicationId`,`key`);--> statement-breakpoint
CREATE INDEX `publication_members_user_idx` ON `publicationMembers` (`userId`);--> statement-breakpoint
CREATE INDEX `content_items_publication_status_idx` ON `contentItems` (`publicationId`,`status`);--> statement-breakpoint
CREATE INDEX `content_tags_publication_idx` ON `contentTags` (`publicationId`);--> statement-breakpoint
CREATE INDEX `learning_paths_publication_status_idx` ON `learningPaths` (`publicationId`,`status`);--> statement-breakpoint
CREATE INDEX `newsletter_subscribers_publication_idx` ON `newsletterSubscribers` (`publicationId`);--> statement-breakpoint
CREATE INDEX `site_navigation_publication_order_idx` ON `siteNavigationItems` (`publicationId`,`sortOrder`);--> statement-breakpoint
CREATE INDEX `team_interest_leads_publication_idx` ON `teamInterestLeads` (`publicationId`);
