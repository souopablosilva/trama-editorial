CREATE TABLE `contentEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`contentItemId` int NOT NULL,
	`eventType` enum('view','related_open','library_save') NOT NULL,
	`sessionKey` varchar(80),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `contentEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `content_events_publication_content_type_created_idx` ON `contentEvents` (`publicationId`,`contentItemId`,`eventType`,`createdAt`);--> statement-breakpoint
CREATE INDEX `content_events_publication_type_created_idx` ON `contentEvents` (`publicationId`,`eventType`,`createdAt`);