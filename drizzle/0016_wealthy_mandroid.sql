DROP INDEX `content_items_publication_status_idx` ON `contentItems`;--> statement-breakpoint
DROP INDEX `content_tags_publication_idx` ON `contentTags`;--> statement-breakpoint
DROP INDEX `learning_paths_publication_status_idx` ON `learningPaths`;--> statement-breakpoint
DROP INDEX `newsletter_subscribers_publication_idx` ON `newsletterSubscribers`;--> statement-breakpoint
DROP INDEX `team_interest_leads_publication_idx` ON `teamInterestLeads`;--> statement-breakpoint
ALTER TABLE `contentItems` MODIFY COLUMN `publicationId` int NOT NULL;--> statement-breakpoint
ALTER TABLE `contentTags` MODIFY COLUMN `publicationId` int NOT NULL;--> statement-breakpoint
ALTER TABLE `learningPaths` MODIFY COLUMN `publicationId` int NOT NULL;--> statement-breakpoint
ALTER TABLE `newsletterSubscribers` MODIFY COLUMN `publicationId` int NOT NULL;--> statement-breakpoint
ALTER TABLE `siteNavigationItems` MODIFY COLUMN `publicationId` int NOT NULL;--> statement-breakpoint
ALTER TABLE `teamInterestLeads` MODIFY COLUMN `publicationId` int NOT NULL;--> statement-breakpoint
CREATE INDEX `content_items_publication_status_published_idx` ON `contentItems` (`publicationId`,`status`,`publishedAt`);--> statement-breakpoint
CREATE INDEX `content_items_publication_status_scheduled_idx` ON `contentItems` (`publicationId`,`status`,`scheduledFor`);--> statement-breakpoint
CREATE INDEX `content_tags_publication_group_name_idx` ON `contentTags` (`publicationId`,`group`,`name`);--> statement-breakpoint
CREATE INDEX `learning_paths_publication_status_updated_idx` ON `learningPaths` (`publicationId`,`status`,`updatedAt`);--> statement-breakpoint
CREATE INDEX `newsletter_subscribers_publication_status_idx` ON `newsletterSubscribers` (`publicationId`,`status`);--> statement-breakpoint
CREATE INDEX `team_interest_leads_publication_created_idx` ON `teamInterestLeads` (`publicationId`,`createdAt`);