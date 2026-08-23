CREATE TABLE `contentTags` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`slug` varchar(120) NOT NULL,
	`group` varchar(80) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `contentTags_id` PRIMARY KEY(`id`),
	CONSTRAINT `contentTags_name_unique` UNIQUE(`name`),
	CONSTRAINT `contentTags_slug_unique` UNIQUE(`slug`)
);
