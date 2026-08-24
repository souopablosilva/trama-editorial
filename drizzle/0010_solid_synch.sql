CREATE TABLE `contentRevisions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`contentItemId` int NOT NULL,
	`version` int NOT NULL,
	`snapshot` longtext NOT NULL,
	`changeNote` varchar(500),
	`authorUserId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `contentRevisions_id` PRIMARY KEY(`id`),
	CONSTRAINT `content_revisions_content_version_unique` UNIQUE(`contentItemId`,`version`)
);
--> statement-breakpoint
CREATE TABLE `editorialNotes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`contentItemId` int NOT NULL,
	`authorUserId` int NOT NULL,
	`message` text NOT NULL,
	`resolvedAt` timestamp,
	`resolvedByUserId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `editorialNotes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `editorialReviews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`contentItemId` int NOT NULL,
	`status` enum('needs_review','changes_requested','approved') NOT NULL DEFAULT 'needs_review',
	`requestedByUserId` int NOT NULL,
	`reviewerUserId` int,
	`feedback` text,
	`reviewedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `editorialReviews_id` PRIMARY KEY(`id`),
	CONSTRAINT `editorial_reviews_content_unique` UNIQUE(`contentItemId`)
);
--> statement-breakpoint
CREATE INDEX `content_revisions_publication_content_idx` ON `contentRevisions` (`publicationId`,`contentItemId`);--> statement-breakpoint
CREATE INDEX `editorial_notes_publication_content_idx` ON `editorialNotes` (`publicationId`,`contentItemId`);--> statement-breakpoint
CREATE INDEX `editorial_notes_open_idx` ON `editorialNotes` (`contentItemId`,`resolvedAt`);--> statement-breakpoint
CREATE INDEX `editorial_reviews_publication_status_idx` ON `editorialReviews` (`publicationId`,`status`);