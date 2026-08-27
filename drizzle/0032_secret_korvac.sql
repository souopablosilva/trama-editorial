ALTER TABLE `contentTags` ADD `accountId` int;--> statement-breakpoint
UPDATE `contentItems` AS content_item
INNER JOIN `publications` AS publication ON publication.id = content_item.publicationId
SET content_item.tags = ''
WHERE publication.slug = 'o-cafe-que-te-dei';--> statement-breakpoint
DELETE content_tag
FROM `contentTags` AS content_tag
INNER JOIN `publications` AS publication ON publication.id = content_tag.publicationId
WHERE publication.slug = 'o-cafe-que-te-dei';--> statement-breakpoint
UPDATE `contentTags` AS content_tag
INNER JOIN `publications` AS publication ON publication.id = content_tag.publicationId
SET content_tag.accountId = publication.accountId;--> statement-breakpoint
ALTER TABLE `contentTags` MODIFY COLUMN `accountId` int NOT NULL;--> statement-breakpoint
ALTER TABLE `contentTags` DROP INDEX `content_tags_publication_name_unique`;--> statement-breakpoint
ALTER TABLE `contentTags` DROP INDEX `content_tags_publication_slug_unique`;--> statement-breakpoint
DROP INDEX `content_tags_publication_group_name_idx` ON `contentTags`;--> statement-breakpoint
ALTER TABLE `contentTags` ADD CONSTRAINT `content_tags_account_name_unique` UNIQUE(`accountId`,`name`);--> statement-breakpoint
ALTER TABLE `contentTags` ADD CONSTRAINT `content_tags_account_slug_unique` UNIQUE(`accountId`,`slug`);--> statement-breakpoint
CREATE INDEX `content_tags_account_group_name_idx` ON `contentTags` (`accountId`,`group`,`name`);--> statement-breakpoint
ALTER TABLE `contentTags` DROP COLUMN `publicationId`;
