CREATE TABLE `accountLicenses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountId` int NOT NULL,
	`plan` enum('starter','studio','enterprise') NOT NULL DEFAULT 'starter',
	`status` enum('trial','active','past_due','suspended','canceled') NOT NULL DEFAULT 'trial',
	`publicationLimit` int NOT NULL DEFAULT 1,
	`seatLimit` int NOT NULL DEFAULT 3,
	`currentPeriodEndsAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `accountLicenses_id` PRIMARY KEY(`id`),
	CONSTRAINT `account_licenses_account_unique` UNIQUE(`accountId`)
);
--> statement-breakpoint
CREATE TABLE `accountMembers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountId` int NOT NULL,
	`userId` int NOT NULL,
	`role` enum('owner','admin','member') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `accountMembers_id` PRIMARY KEY(`id`),
	CONSTRAINT `account_members_account_user_unique` UNIQUE(`accountId`,`userId`)
);
--> statement-breakpoint
CREATE TABLE `accounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`slug` varchar(120) NOT NULL,
	`status` enum('active','suspended','archived') NOT NULL DEFAULT 'active',
	`ownerUserId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `accounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `accounts_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `routeSlugs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(120) NOT NULL,
	`kind` enum('account','publication') NOT NULL,
	`accountId` int,
	`publicationId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `routeSlugs_id` PRIMARY KEY(`id`),
	CONSTRAINT `routeSlugs_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
ALTER TABLE `publications` ADD `accountId` int;--> statement-breakpoint
INSERT INTO `accounts` (`name`, `slug`, `status`)
SELECT 'Conta inicial do Trama', 'trama-inicial', 'active'
WHERE NOT EXISTS (SELECT 1 FROM `accounts` WHERE `slug` = 'trama-inicial');--> statement-breakpoint
SET @trama_initial_account_id = (SELECT `id` FROM `accounts` WHERE `slug` = 'trama-inicial' LIMIT 1);--> statement-breakpoint
UPDATE `publications` SET `accountId` = @trama_initial_account_id WHERE `accountId` IS NULL;--> statement-breakpoint
CREATE INDEX `account_licenses_status_idx` ON `accountLicenses` (`status`);--> statement-breakpoint
CREATE INDEX `account_members_user_idx` ON `accountMembers` (`userId`);--> statement-breakpoint
CREATE INDEX `route_slugs_kind_account_idx` ON `routeSlugs` (`kind`,`accountId`);--> statement-breakpoint
CREATE INDEX `route_slugs_kind_publication_idx` ON `routeSlugs` (`kind`,`publicationId`);
