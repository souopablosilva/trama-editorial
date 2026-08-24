CREATE TABLE `contentRelations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sourceContentId` int NOT NULL,
	`targetContentId` int NOT NULL,
	`relationType` enum('next','deepens','implements') NOT NULL DEFAULT 'next',
	`sortOrder` int NOT NULL DEFAULT 10,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `contentRelations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `learningPathItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`learningPathId` int NOT NULL,
	`contentItemId` int NOT NULL,
	`sortOrder` int NOT NULL,
	`note` varchar(500),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `learningPathItems_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `learningPaths` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(180) NOT NULL,
	`slug` varchar(180) NOT NULL,
	`summary` text NOT NULL,
	`category` varchar(100) NOT NULL,
	`level` varchar(50) NOT NULL DEFAULT 'Começando',
	`estimatedDuration` varchar(50) NOT NULL DEFAULT '45 min',
	`coverImageUrl` varchar(1200),
	`status` enum('draft','published') NOT NULL DEFAULT 'draft',
	`featured` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `learningPaths_id` PRIMARY KEY(`id`),
	CONSTRAINT `learningPaths_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE INDEX `content_relations_source_order_idx` ON `contentRelations` (`sourceContentId`,`sortOrder`);--> statement-breakpoint
CREATE INDEX `content_relations_target_idx` ON `contentRelations` (`targetContentId`);--> statement-breakpoint
CREATE INDEX `learning_path_items_path_order_idx` ON `learningPathItems` (`learningPathId`,`sortOrder`);--> statement-breakpoint
CREATE INDEX `learning_path_items_content_idx` ON `learningPathItems` (`contentItemId`);