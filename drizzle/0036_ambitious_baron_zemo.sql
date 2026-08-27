ALTER TABLE `contentItems` ADD `scheduleLastAttemptAt` timestamp;--> statement-breakpoint
ALTER TABLE `contentItems` ADD `scheduleFailureCount` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `contentItems` ADD `scheduleLastError` varchar(500);
