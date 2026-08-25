CREATE TABLE `publicationAccessOffers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`createdByUserId` int NOT NULL,
	`level` enum('member','pro') NOT NULL,
	`name` varchar(120) NOT NULL,
	`summary` varchar(500) NOT NULL,
	`priceLabel` varchar(80) NOT NULL DEFAULT '',
	`benefits` longtext NOT NULL,
	`status` enum('draft','published') NOT NULL DEFAULT 'draft',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publicationAccessOffers_id` PRIMARY KEY(`id`),
	CONSTRAINT `publication_access_offers_publication_level_unique` UNIQUE(`publicationId`,`level`)
);
--> statement-breakpoint
CREATE INDEX `publication_access_offers_publication_status_updated_idx` ON `publicationAccessOffers` (`publicationId`,`status`,`updatedAt`);