CREATE TABLE `siteNavigationItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(50) NOT NULL,
	`label` varchar(80) NOT NULL,
	`href` varchar(255) NOT NULL,
	`targetType` enum('anchor','route') NOT NULL,
	`visible` boolean NOT NULL DEFAULT true,
	`sortOrder` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `siteNavigationItems_id` PRIMARY KEY(`id`),
	CONSTRAINT `siteNavigationItems_key_unique` UNIQUE(`key`)
);
