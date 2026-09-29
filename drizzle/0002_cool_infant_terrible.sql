CREATE TABLE `publicationThemeSettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`themeId` varchar(80) NOT NULL,
	`key` varchar(120) NOT NULL,
	`value` text NOT NULL,
	CONSTRAINT `publicationThemeSettings_id` PRIMARY KEY(`id`),
	CONSTRAINT `publication_theme_settings_unique` UNIQUE(`publicationId`,`themeId`,`key`)
);
--> statement-breakpoint
CREATE TABLE `publicationThemes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`themeId` varchar(80) NOT NULL,
	`name` varchar(160) NOT NULL,
	`version` varchar(40) NOT NULL,
	`description` text,
	`manifest` longtext NOT NULL,
	`storageKey` varchar(500),
	`source` varchar(20) NOT NULL DEFAULT 'upload',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publicationThemes_id` PRIMARY KEY(`id`),
	CONSTRAINT `publication_themes_publication_theme_unique` UNIQUE(`publicationId`,`themeId`)
);
--> statement-breakpoint
CREATE INDEX `publication_themes_publication_idx` ON `publicationThemes` (`publicationId`);