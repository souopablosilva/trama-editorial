CREATE TABLE `accountImpersonations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountId` int NOT NULL,
	`actorUserId` int NOT NULL,
	`startedAt` timestamp NOT NULL DEFAULT (now()),
	`endedAt` timestamp,
	CONSTRAINT `accountImpersonations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `account_impersonations_account_actor_ended_idx` ON `accountImpersonations` (`accountId`,`actorUserId`,`endedAt`);