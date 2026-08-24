CREATE TABLE `readerLibraryItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`userId` int NOT NULL,
	`contentItemId` int NOT NULL,
	`status` enum('saved','completed') NOT NULL DEFAULT 'saved',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `readerLibraryItems_id` PRIMARY KEY(`id`),
	CONSTRAINT `reader_library_publication_user_content_unique` UNIQUE(`publicationId`,`userId`,`contentItemId`)
);
--> statement-breakpoint
CREATE INDEX `reader_library_user_publication_idx` ON `readerLibraryItems` (`userId`,`publicationId`);