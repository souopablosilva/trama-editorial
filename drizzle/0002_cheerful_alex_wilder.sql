ALTER TABLE `contentItems` ADD `promptContent` longtext;--> statement-breakpoint
ALTER TABLE `contentItems` ADD `skillContent` longtext;--> statement-breakpoint
ALTER TABLE `contentItems` ADD `toolOptions` longtext;--> statement-breakpoint
ALTER TABLE `contentItems` ADD `tags` varchar(1000) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `contentItems` ADD `qaChecklist` longtext;