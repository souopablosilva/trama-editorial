CREATE TABLE `emailRateLimitBuckets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`action` varchar(80) NOT NULL,
	`scope` varchar(128) NOT NULL,
	`windowStartedAt` timestamp NOT NULL,
	`requestCount` int NOT NULL DEFAULT 1,
	`expiresAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `emailRateLimitBuckets_id` PRIMARY KEY(`id`),
	CONSTRAINT `email_rate_limit_action_scope_window_unique` UNIQUE(`action`,`scope`,`windowStartedAt`)
);
--> statement-breakpoint
CREATE INDEX `email_rate_limit_expires_idx` ON `emailRateLimitBuckets` (`expiresAt`);