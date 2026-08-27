CREATE TABLE `accountInvitations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountId` int NOT NULL,
	`email` varchar(320) NOT NULL,
	`role` enum('owner','admin','member') NOT NULL,
	`tokenHash` varchar(128) NOT NULL,
	`invitedByUserId` int NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`acceptedAt` timestamp,
	`revokedAt` timestamp,
	`emailDeliveryId` varchar(160),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `accountInvitations_id` PRIMARY KEY(`id`),
	CONSTRAINT `accountInvitations_tokenHash_unique` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `passwordHash` varchar(255);--> statement-breakpoint
ALTER TABLE `users` ADD `emailVerifiedAt` timestamp;--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_email_unique` UNIQUE(`email`);--> statement-breakpoint
CREATE INDEX `account_invitations_account_email_idx` ON `accountInvitations` (`accountId`,`email`);--> statement-breakpoint
CREATE INDEX `account_invitations_token_expires_idx` ON `accountInvitations` (`tokenHash`,`expiresAt`);--> statement-breakpoint
CREATE INDEX `account_invitations_email_status_idx` ON `accountInvitations` (`email`,`acceptedAt`,`revokedAt`);