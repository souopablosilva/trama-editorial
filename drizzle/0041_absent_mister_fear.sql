ALTER TABLE `newsletterCampaignDeliveries` MODIFY COLUMN `status` enum('pending','processing','sent','delivered','failed','skipped') NOT NULL DEFAULT 'pending';--> statement-breakpoint
ALTER TABLE `newsletterCampaigns` MODIFY COLUMN `status` enum('draft','prepared','queued','sending','sent','partially_failed','archived') NOT NULL DEFAULT 'draft';--> statement-breakpoint
ALTER TABLE `newsletterCampaignDeliveries` ADD `providerEmailId` varchar(160);--> statement-breakpoint
ALTER TABLE `newsletterCampaignDeliveries` ADD `attemptCount` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `newsletterCampaignDeliveries` ADD `retryGeneration` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `newsletterCampaignDeliveries` ADD `lastAttemptAt` timestamp;--> statement-breakpoint
ALTER TABLE `newsletterCampaignDeliveries` ADD `lockedAt` timestamp;--> statement-breakpoint
ALTER TABLE `newsletterCampaignDeliveries` ADD `providerStatusUpdatedAt` timestamp;--> statement-breakpoint
ALTER TABLE `newsletterCampaignDeliveries` ADD `sentAt` timestamp;--> statement-breakpoint
ALTER TABLE `newsletterCampaigns` ADD `preparedAt` timestamp;--> statement-breakpoint
ALTER TABLE `newsletterCampaigns` ADD `lastProcessedAt` timestamp;--> statement-breakpoint
ALTER TABLE `newsletterCampaignDeliveries` ADD CONSTRAINT `newsletterCampaignDeliveries_providerEmailId_unique` UNIQUE(`providerEmailId`);--> statement-breakpoint
CREATE INDEX `newsletter_deliveries_status_locked_idx` ON `newsletterCampaignDeliveries` (`status`,`lockedAt`);--> statement-breakpoint

CREATE INDEX `email_delivery_events_provider_occurred_idx` ON `emailDeliveryEvents` (`providerEmailId`,`occurredAt`);
