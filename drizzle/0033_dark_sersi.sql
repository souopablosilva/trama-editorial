ALTER TABLE `contentTags` ADD `publicationId` int;--> statement-breakpoint
UPDATE `contentItems` AS content_item
INNER JOIN `publications` AS publication ON publication.id = content_item.publicationId
SET content_item.tags = ''
WHERE publication.slug = 'o-cafe-que-te-dei';--> statement-breakpoint
UPDATE `contentTags` AS content_tag
INNER JOIN (
  SELECT accountId, MIN(id) AS publicationId
  FROM `publications`
  GROUP BY accountId
) AS primary_publication ON primary_publication.accountId = content_tag.accountId
SET content_tag.publicationId = primary_publication.publicationId;--> statement-breakpoint
ALTER TABLE `contentTags` MODIFY COLUMN `publicationId` int NOT NULL;--> statement-breakpoint
ALTER TABLE `contentTags` DROP INDEX `content_tags_account_name_unique`;--> statement-breakpoint
ALTER TABLE `contentTags` DROP INDEX `content_tags_account_slug_unique`;--> statement-breakpoint
DROP INDEX `content_tags_account_group_name_idx` ON `contentTags`;--> statement-breakpoint
ALTER TABLE `contentTags` ADD CONSTRAINT `content_tags_publication_name_unique` UNIQUE(`publicationId`,`name`);--> statement-breakpoint
ALTER TABLE `contentTags` ADD CONSTRAINT `content_tags_publication_slug_unique` UNIQUE(`publicationId`,`slug`);--> statement-breakpoint
CREATE INDEX `content_tags_publication_group_name_idx` ON `contentTags` (`publicationId`,`group`,`name`);--> statement-breakpoint
ALTER TABLE `contentTags` DROP COLUMN `accountId`;
