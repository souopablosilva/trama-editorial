ALTER TABLE `emailDeliveryEvents` ADD `linkUrl` text;--> statement-breakpoint
ALTER TABLE `newsletterCampaignDeliveries` ADD `firstOpenedAt` timestamp;--> statement-breakpoint
ALTER TABLE `newsletterCampaignDeliveries` ADD `lastOpenedAt` timestamp;--> statement-breakpoint
ALTER TABLE `newsletterCampaignDeliveries` ADD `openCount` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `newsletterCampaignDeliveries` ADD `firstClickedAt` timestamp;--> statement-breakpoint
ALTER TABLE `newsletterCampaignDeliveries` ADD `lastClickedAt` timestamp;--> statement-breakpoint
ALTER TABLE `newsletterCampaignDeliveries` ADD `clickCount` int DEFAULT 0 NOT NULL;