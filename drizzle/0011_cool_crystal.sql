CREATE TABLE `contentTemplates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`title` varchar(160) NOT NULL,
	`description` text NOT NULL,
	`contentType` enum('news','guide','workflow') NOT NULL DEFAULT 'guide',
	`snapshot` longtext NOT NULL,
	`createdByUserId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `contentTemplates_id` PRIMARY KEY(`id`),
	CONSTRAINT `content_templates_publication_title_unique` UNIQUE(`publicationId`,`title`)
);
--> statement-breakpoint
CREATE INDEX `content_templates_publication_idx` ON `contentTemplates` (`publicationId`);