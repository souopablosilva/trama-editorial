ALTER TABLE `publications` ADD `customDomain` varchar(255);--> statement-breakpoint
ALTER TABLE `publications` ADD CONSTRAINT `publications_customDomain_unique` UNIQUE(`customDomain`);