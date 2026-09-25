ALTER TABLE `routeSlugs` MODIFY COLUMN `slug` varchar(255) NOT NULL;--> statement-breakpoint
ALTER TABLE `accounts` ADD `deletionRequestedAt` timestamp;--> statement-breakpoint
ALTER TABLE `accounts` ADD `deletionScheduledFor` timestamp;--> statement-breakpoint
ALTER TABLE `accounts` ADD `deletionRequestedByUserId` int;--> statement-breakpoint
CREATE INDEX `accounts_deletion_scheduled_idx` ON `accounts` (`deletionScheduledFor`);