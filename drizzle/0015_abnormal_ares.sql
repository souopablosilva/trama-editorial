ALTER TABLE `contentItems` ADD `authorUserId` int;--> statement-breakpoint
CREATE INDEX `content_items_publication_author_idx` ON `contentItems` (`publicationId`,`authorUserId`);