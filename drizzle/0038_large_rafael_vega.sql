CREATE TABLE `emailVerificationTokens` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`tokenHash` varchar(128) NOT NULL,
	`language` varchar(10) NOT NULL DEFAULT 'en-US',
	`expiresAt` timestamp NOT NULL,
	`usedAt` timestamp,
	`emailDeliveryId` varchar(160),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `emailVerificationTokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `emailVerificationTokens_tokenHash_unique` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
ALTER TABLE `accountLicenses` MODIFY COLUMN `plan` enum('free','starter','studio','enterprise') NOT NULL DEFAULT 'starter';--> statement-breakpoint
CREATE INDEX `email_verification_tokens_user_idx` ON `emailVerificationTokens` (`userId`);--> statement-breakpoint
CREATE INDEX `email_verification_tokens_expires_idx` ON `emailVerificationTokens` (`expiresAt`);