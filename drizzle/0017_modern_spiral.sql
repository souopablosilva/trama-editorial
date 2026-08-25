CREATE TABLE `audienceSegmentMembers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`segmentId` int NOT NULL,
	`subscriberId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audienceSegmentMembers_id` PRIMARY KEY(`id`),
	CONSTRAINT `audience_segment_members_publication_segment_subscriber_unique` UNIQUE(`publicationId`,`segmentId`,`subscriberId`)
);
--> statement-breakpoint
CREATE TABLE `audienceSegments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`name` varchar(120) NOT NULL,
	`description` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `audienceSegments_id` PRIMARY KEY(`id`),
	CONSTRAINT `audience_segments_publication_name_unique` UNIQUE(`publicationId`,`name`)
);
--> statement-breakpoint
CREATE TABLE `newsletterSubscriberPreferences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`subscriberId` int NOT NULL,
	`topic` varchar(100) NOT NULL,
	`frequency` enum('weekly','important','all') NOT NULL DEFAULT 'weekly',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `newsletterSubscriberPreferences_id` PRIMARY KEY(`id`),
	CONSTRAINT `newsletter_preferences_publication_subscriber_topic_unique` UNIQUE(`publicationId`,`subscriberId`,`topic`)
);
--> statement-breakpoint
CREATE INDEX `audience_segment_members_publication_subscriber_idx` ON `audienceSegmentMembers` (`publicationId`,`subscriberId`);--> statement-breakpoint
CREATE INDEX `audience_segments_publication_created_idx` ON `audienceSegments` (`publicationId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `newsletter_preferences_publication_topic_idx` ON `newsletterSubscriberPreferences` (`publicationId`,`topic`);