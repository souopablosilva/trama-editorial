ALTER TABLE `publications` DROP INDEX `publications_slug_unique`;--> statement-breakpoint
ALTER TABLE `publications` ADD CONSTRAINT `publications_account_slug_unique` UNIQUE(`accountId`,`slug`);--> statement-breakpoint
CREATE INDEX `publications_account_name_idx` ON `publications` (`accountId`,`name`);