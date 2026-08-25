CREATE TABLE `newsletterCampaignDeliveries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`campaignId` int NOT NULL,
	`subscriberId` int NOT NULL,
	`email` varchar(320) NOT NULL,
	`status` enum('pending','sent','failed','skipped') NOT NULL DEFAULT 'pending',
	`failureReason` text,
	`deliveredAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `newsletterCampaignDeliveries_id` PRIMARY KEY(`id`),
	CONSTRAINT `newsletter_deliveries_publication_campaign_subscriber_unique` UNIQUE(`publicationId`,`campaignId`,`subscriberId`)
);
--> statement-breakpoint
CREATE TABLE `newsletterCampaigns` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`createdByUserId` int NOT NULL,
	`title` varchar(160) NOT NULL,
	`subject` varchar(255) NOT NULL,
	`previewText` varchar(500) NOT NULL DEFAULT '',
	`body` longtext NOT NULL,
	`audienceType` enum('all_active','segment') NOT NULL DEFAULT 'all_active',
	`segmentId` int,
	`status` enum('draft','queued','sent','archived') NOT NULL DEFAULT 'draft',
	`queuedAt` timestamp,
	`sentAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `newsletterCampaigns_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `newsletter_deliveries_publication_campaign_status_idx` ON `newsletterCampaignDeliveries` (`publicationId`,`campaignId`,`status`);--> statement-breakpoint
CREATE INDEX `newsletter_deliveries_publication_subscriber_idx` ON `newsletterCampaignDeliveries` (`publicationId`,`subscriberId`);--> statement-breakpoint
CREATE INDEX `newsletter_campaigns_publication_status_updated_idx` ON `newsletterCampaigns` (`publicationId`,`status`,`updatedAt`);--> statement-breakpoint
CREATE INDEX `newsletter_campaigns_publication_segment_idx` ON `newsletterCampaigns` (`publicationId`,`segmentId`);