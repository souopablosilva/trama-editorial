ALTER TABLE `contentItems` ADD `seoTitle` varchar(255);--> statement-breakpoint
ALTER TABLE `contentItems` ADD `seoDescription` varchar(500);--> statement-breakpoint
ALTER TABLE `contentItems` ADD `canonicalUrl` varchar(1200);--> statement-breakpoint
ALTER TABLE `contentItems` ADD `socialTitle` varchar(255);--> statement-breakpoint
ALTER TABLE `contentItems` ADD `socialDescription` varchar(500);--> statement-breakpoint
ALTER TABLE `contentItems` ADD `socialImageUrl` varchar(1200);--> statement-breakpoint
ALTER TABLE `contentItems` ADD `noIndex` boolean DEFAULT false NOT NULL;