ALTER TABLE `contentItems` MODIFY COLUMN `status` enum('draft','scheduled','published','archived') NOT NULL DEFAULT 'draft';--> statement-breakpoint
ALTER TABLE `contentItems` ADD `scheduledFor` timestamp;--> statement-breakpoint
ALTER TABLE `contentItems` ADD `scheduleCronTaskUid` varchar(65);--> statement-breakpoint
CREATE INDEX `content_items_schedule_cron_task_uid_idx` ON `contentItems` (`scheduleCronTaskUid`);