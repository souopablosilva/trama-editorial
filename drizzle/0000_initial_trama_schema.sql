CREATE TABLE `accountAuditEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountId` int NOT NULL,
	`actorUserId` int NOT NULL,
	`action` varchar(100) NOT NULL,
	`entityType` varchar(80) NOT NULL,
	`entityId` int,
	`summary` varchar(500) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `accountAuditEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `accountInvitations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountId` int NOT NULL,
	`email` varchar(320) NOT NULL,
	`role` enum('owner','admin','member') NOT NULL,
	`tokenHash` varchar(128) NOT NULL,
	`invitedByUserId` int NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`acceptedAt` timestamp,
	`revokedAt` timestamp,
	`emailDeliveryId` varchar(160),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `accountInvitations_id` PRIMARY KEY(`id`),
	CONSTRAINT `accountInvitations_tokenHash_unique` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
CREATE TABLE `accountLicenses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountId` int NOT NULL,
	`plan` enum('free','starter','studio','enterprise') NOT NULL DEFAULT 'starter',
	`status` enum('trial','active','past_due','suspended','canceled') NOT NULL DEFAULT 'trial',
	`publicationLimit` int NOT NULL DEFAULT 1,
	`seatLimit` int NOT NULL DEFAULT 3,
	`currentPeriodEndsAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `accountLicenses_id` PRIMARY KEY(`id`),
	CONSTRAINT `account_licenses_account_unique` UNIQUE(`accountId`)
);
--> statement-breakpoint
CREATE TABLE `accountMembers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountId` int NOT NULL,
	`userId` int NOT NULL,
	`role` enum('owner','admin','member') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `accountMembers_id` PRIMARY KEY(`id`),
	CONSTRAINT `account_members_account_user_unique` UNIQUE(`accountId`,`userId`)
);
--> statement-breakpoint
CREATE TABLE `accounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`slug` varchar(120) NOT NULL,
	`status` enum('active','suspended','archived') NOT NULL DEFAULT 'active',
	`ownerUserId` int,
	`deletionRequestedAt` timestamp,
	`deletionScheduledFor` timestamp,
	`deletionRequestedByUserId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `accounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `accounts_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `adminAuditEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`actorUserId` int NOT NULL,
	`action` varchar(100) NOT NULL,
	`entityType` varchar(80) NOT NULL,
	`entityId` int,
	`summary` varchar(500) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `adminAuditEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `audienceSegmentMembers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`segmentId` int NOT NULL,
	`subscriberId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audienceSegmentMembers_id` PRIMARY KEY(`id`),
	CONSTRAINT `audience_segment_members_publication_segment_subscriber_unique` UNIQUE(`publicationId`,`segmentId`,`subscriberId`)
);
--> statement-breakpoint
CREATE TABLE `audienceSegments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`name` varchar(120) NOT NULL,
	`description` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `audienceSegments_id` PRIMARY KEY(`id`),
	CONSTRAINT `audience_segments_publication_name_unique` UNIQUE(`publicationId`,`name`)
);
--> statement-breakpoint
CREATE TABLE `contentEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`contentItemId` int NOT NULL,
	`eventType` enum('view','related_open','library_save') NOT NULL,
	`sessionKey` varchar(80),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `contentEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `contentItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`type` enum('news','guide','workflow') NOT NULL,
	`status` enum('draft','scheduled','published','archived') NOT NULL DEFAULT 'draft',
	`accessLevel` enum('public','member','pro') NOT NULL DEFAULT 'public',
	`title` varchar(255) NOT NULL,
	`slug` varchar(255) NOT NULL,
	`summary` text NOT NULL,
	`body` longtext NOT NULL,
	`richContent` longtext,
	`category` varchar(100) NOT NULL,
	`tools` varchar(500) NOT NULL DEFAULT '',
	`level` varchar(50) NOT NULL DEFAULT 'Começando',
	`duration` varchar(50) NOT NULL DEFAULT '5 min',
	`artifact` varchar(160) NOT NULL DEFAULT 'Leitura',
	`promptContent` longtext,
	`skillContent` longtext,
	`toolOptions` longtext,
	`tags` varchar(1000) NOT NULL DEFAULT '',
	`qaChecklist` longtext,
	`seoTitle` varchar(255),
	`seoDescription` varchar(500),
	`canonicalUrl` varchar(1200),
	`socialTitle` varchar(255),
	`socialDescription` varchar(500),
	`socialImageUrl` varchar(1200),
	`noIndex` boolean NOT NULL DEFAULT false,
	`featured` boolean NOT NULL DEFAULT false,
	`publishedAt` timestamp,
	`scheduledFor` timestamp,
	`scheduleCronTaskUid` varchar(65),
	`scheduleLastAttemptAt` timestamp,
	`scheduleFailureCount` int NOT NULL DEFAULT 0,
	`scheduleLastError` varchar(500),
	`authorUserId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `contentItems_id` PRIMARY KEY(`id`),
	CONSTRAINT `content_items_publication_slug_unique` UNIQUE(`publicationId`,`slug`)
);
--> statement-breakpoint
CREATE TABLE `contentRelations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sourceContentId` int NOT NULL,
	`targetContentId` int NOT NULL,
	`relationType` enum('next','deepens','implements') NOT NULL DEFAULT 'next',
	`sortOrder` int NOT NULL DEFAULT 10,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `contentRelations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `contentRevisions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`contentItemId` int NOT NULL,
	`version` int NOT NULL,
	`snapshot` longtext NOT NULL,
	`changeNote` varchar(500),
	`authorUserId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `contentRevisions_id` PRIMARY KEY(`id`),
	CONSTRAINT `content_revisions_content_version_unique` UNIQUE(`contentItemId`,`version`)
);
--> statement-breakpoint
CREATE TABLE `contentTags` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`slug` varchar(120) NOT NULL,
	`group` varchar(80) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `contentTags_id` PRIMARY KEY(`id`),
	CONSTRAINT `content_tags_publication_name_unique` UNIQUE(`publicationId`,`name`),
	CONSTRAINT `content_tags_publication_slug_unique` UNIQUE(`publicationId`,`slug`)
);
--> statement-breakpoint
CREATE TABLE `contentTemplates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`title` varchar(160) NOT NULL,
	`description` text NOT NULL,
	`contentType` enum('news','guide','workflow') NOT NULL DEFAULT 'guide',
	`snapshot` longtext NOT NULL,
	`createdByUserId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `contentTemplates_id` PRIMARY KEY(`id`),
	CONSTRAINT `content_templates_publication_title_unique` UNIQUE(`publicationId`,`title`)
);
--> statement-breakpoint
CREATE TABLE `editorialNotes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`contentItemId` int NOT NULL,
	`authorUserId` int NOT NULL,
	`message` text NOT NULL,
	`resolvedAt` timestamp,
	`resolvedByUserId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `editorialNotes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `editorialReviews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`contentItemId` int NOT NULL,
	`status` enum('needs_review','changes_requested','approved') NOT NULL DEFAULT 'needs_review',
	`requestedByUserId` int NOT NULL,
	`reviewerUserId` int,
	`feedback` text,
	`reviewedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `editorialReviews_id` PRIMARY KEY(`id`),
	CONSTRAINT `editorial_reviews_content_unique` UNIQUE(`contentItemId`)
);
--> statement-breakpoint
CREATE TABLE `emailDeliveryEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`webhookEventId` varchar(160) NOT NULL,
	`eventType` varchar(80) NOT NULL,
	`providerEmailId` varchar(160),
	`recipientEmail` varchar(320),
	`category` varchar(100),
	`detail` varchar(500),
	`linkUrl` text,
	`occurredAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `emailDeliveryEvents_id` PRIMARY KEY(`id`),
	CONSTRAINT `emailDeliveryEvents_webhookEventId_unique` UNIQUE(`webhookEventId`)
);
--> statement-breakpoint
CREATE TABLE `emailRateLimitBuckets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`action` varchar(80) NOT NULL,
	`scope` varchar(128) NOT NULL,
	`windowStartedAt` timestamp NOT NULL,
	`requestCount` int NOT NULL DEFAULT 1,
	`expiresAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `emailRateLimitBuckets_id` PRIMARY KEY(`id`),
	CONSTRAINT `email_rate_limit_action_scope_window_unique` UNIQUE(`action`,`scope`,`windowStartedAt`)
);
--> statement-breakpoint
CREATE TABLE `emailSuppressions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`reason` enum('bounce','complaint','suppressed','manual') NOT NULL,
	`sourceId` varchar(160),
	`active` boolean NOT NULL DEFAULT true,
	`suppressedAt` timestamp NOT NULL,
	`releasedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `emailSuppressions_id` PRIMARY KEY(`id`),
	CONSTRAINT `emailSuppressions_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `emailVerificationTokens` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`tokenHash` varchar(128) NOT NULL,
	`language` varchar(10) NOT NULL DEFAULT 'en-US',
	`expiresAt` timestamp NOT NULL,
	`usedAt` timestamp,
	`emailDeliveryId` varchar(160),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `emailVerificationTokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `emailVerificationTokens_tokenHash_unique` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
CREATE TABLE `learningPathItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`learningPathId` int NOT NULL,
	`contentItemId` int NOT NULL,
	`sortOrder` int NOT NULL,
	`note` varchar(500),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `learningPathItems_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `learningPaths` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`title` varchar(180) NOT NULL,
	`slug` varchar(180) NOT NULL,
	`summary` text NOT NULL,
	`category` varchar(100) NOT NULL,
	`level` varchar(50) NOT NULL DEFAULT 'Começando',
	`estimatedDuration` varchar(50) NOT NULL DEFAULT '45 min',
	`coverImageUrl` varchar(1200),
	`status` enum('draft','published') NOT NULL DEFAULT 'draft',
	`featured` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `learningPaths_id` PRIMARY KEY(`id`),
	CONSTRAINT `learning_paths_publication_slug_unique` UNIQUE(`publicationId`,`slug`)
);
--> statement-breakpoint
CREATE TABLE `newsletterCampaignDeliveries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`campaignId` int NOT NULL,
	`subscriberId` int NOT NULL,
	`email` varchar(320) NOT NULL,
	`status` enum('pending','processing','sent','delivered','failed','skipped') NOT NULL DEFAULT 'pending',
	`providerEmailId` varchar(160),
	`attemptCount` int NOT NULL DEFAULT 0,
	`retryGeneration` int NOT NULL DEFAULT 0,
	`lastAttemptAt` timestamp,
	`lockedAt` timestamp,
	`providerStatusUpdatedAt` timestamp,
	`firstOpenedAt` timestamp,
	`lastOpenedAt` timestamp,
	`openCount` int NOT NULL DEFAULT 0,
	`firstClickedAt` timestamp,
	`lastClickedAt` timestamp,
	`clickCount` int NOT NULL DEFAULT 0,
	`failureReason` text,
	`sentAt` timestamp,
	`deliveredAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `newsletterCampaignDeliveries_id` PRIMARY KEY(`id`),
	CONSTRAINT `newsletterCampaignDeliveries_providerEmailId_unique` UNIQUE(`providerEmailId`),
	CONSTRAINT `newsletter_deliveries_publication_campaign_subscriber_unique` UNIQUE(`publicationId`,`campaignId`,`subscriberId`)
);
--> statement-breakpoint
CREATE TABLE `newsletterCampaigns` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`createdByUserId` int NOT NULL,
	`title` varchar(160) NOT NULL,
	`subject` varchar(255) NOT NULL,
	`previewText` varchar(500) NOT NULL DEFAULT '',
	`body` longtext NOT NULL,
	`audienceType` enum('all_active','segment') NOT NULL DEFAULT 'all_active',
	`segmentId` int,
	`status` enum('draft','prepared','queued','sending','sent','partially_failed','archived') NOT NULL DEFAULT 'draft',
	`preparedAt` timestamp,
	`queuedAt` timestamp,
	`lastProcessedAt` timestamp,
	`sentAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `newsletterCampaigns_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `newsletterSubscriberPreferences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`subscriberId` int NOT NULL,
	`topic` varchar(100) NOT NULL,
	`frequency` enum('weekly','important','all') NOT NULL DEFAULT 'weekly',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `newsletterSubscriberPreferences_id` PRIMARY KEY(`id`),
	CONSTRAINT `newsletter_preferences_publication_subscriber_topic_unique` UNIQUE(`publicationId`,`subscriberId`,`topic`)
);
--> statement-breakpoint
CREATE TABLE `newsletterSubscribers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`email` varchar(320) NOT NULL,
	`source` varchar(100) NOT NULL DEFAULT 'homepage',
	`status` enum('active','unsubscribed','suppressed') NOT NULL DEFAULT 'active',
	`consentedAt` timestamp,
	`consentSource` varchar(100),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `newsletterSubscribers_id` PRIMARY KEY(`id`),
	CONSTRAINT `newsletter_subscribers_publication_email_unique` UNIQUE(`publicationId`,`email`)
);
--> statement-breakpoint
CREATE TABLE `operationalAlertStates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fingerprint` varchar(128) NOT NULL,
	`alertType` varchar(120) NOT NULL,
	`state` enum('firing','resolved') NOT NULL,
	`severity` enum('warning','critical') NOT NULL,
	`context` longtext NOT NULL,
	`lastObservedAt` timestamp NOT NULL,
	`incidentStartedAt` timestamp,
	`lastSentAt` timestamp,
	`claimToken` varchar(64),
	`lastError` varchar(500),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `operationalAlertStates_id` PRIMARY KEY(`id`),
	CONSTRAINT `operationalAlertStates_fingerprint_unique` UNIQUE(`fingerprint`)
);
--> statement-breakpoint
CREATE TABLE `passwordResetTokens` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`tokenHash` varchar(128) NOT NULL,
	`language` varchar(10) NOT NULL DEFAULT 'en-US',
	`expiresAt` timestamp NOT NULL,
	`usedAt` timestamp,
	`emailDeliveryId` varchar(160),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `passwordResetTokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `passwordResetTokens_tokenHash_unique` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
CREATE TABLE `paymentWebhookEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`provider` enum('stripe') NOT NULL DEFAULT 'stripe',
	`providerEventId` varchar(255) NOT NULL,
	`eventType` varchar(160) NOT NULL,
	`objectId` varchar(255),
	`status` enum('processing','completed','failed') NOT NULL DEFAULT 'processing',
	`attemptCount` int NOT NULL DEFAULT 0,
	`claimToken` varchar(64),
	`leaseExpiresAt` timestamp,
	`errorMessage` varchar(500),
	`providerCreatedAt` timestamp,
	`processedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `paymentWebhookEvents_id` PRIMARY KEY(`id`),
	CONSTRAINT `payment_webhook_events_provider_event_unique` UNIQUE(`provider`,`providerEventId`)
);
--> statement-breakpoint
CREATE TABLE `publicationAccessOffers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`createdByUserId` int NOT NULL,
	`level` enum('member','pro') NOT NULL,
	`name` varchar(120) NOT NULL,
	`summary` varchar(500) NOT NULL,
	`priceLabel` varchar(80) NOT NULL DEFAULT '',
	`currency` varchar(3) NOT NULL DEFAULT 'brl',
	`unitAmount` int,
	`billingPeriod` enum('monthly','yearly'),
	`stripePriceId` varchar(255),
	`benefits` longtext NOT NULL,
	`status` enum('draft','published') NOT NULL DEFAULT 'draft',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publicationAccessOffers_id` PRIMARY KEY(`id`),
	CONSTRAINT `publication_access_offers_publication_level_unique` UNIQUE(`publicationId`,`level`)
);
--> statement-breakpoint
CREATE TABLE `publicationApiKeys` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`createdByUserId` int NOT NULL,
	`label` varchar(120) NOT NULL,
	`keyPrefix` varchar(32) NOT NULL,
	`secretHash` varchar(64) NOT NULL,
	`status` enum('active','revoked') NOT NULL DEFAULT 'active',
	`expiresAt` timestamp,
	`lastUsedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publicationApiKeys_id` PRIMARY KEY(`id`),
	CONSTRAINT `publication_api_keys_publication_prefix_unique` UNIQUE(`publicationId`,`keyPrefix`)
);
--> statement-breakpoint
CREATE TABLE `publicationAuthorProfiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`userId` int NOT NULL,
	`headline` varchar(160),
	`bio` text,
	`avatarUrl` varchar(1200),
	`websiteUrl` varchar(1200),
	`socialUrl` varchar(1200),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publicationAuthorProfiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `publication_author_profiles_publication_user_unique` UNIQUE(`publicationId`,`userId`)
);
--> statement-breakpoint
CREATE TABLE `publicationMembers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`userId` int NOT NULL,
	`role` enum('owner','editor','author') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publicationMembers_id` PRIMARY KEY(`id`),
	CONSTRAINT `publication_members_publication_user_unique` UNIQUE(`publicationId`,`userId`)
);
--> statement-breakpoint
CREATE TABLE `publicationPaymentSubscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`userId` int NOT NULL,
	`accessOfferId` int NOT NULL,
	`provider` enum('stripe') NOT NULL DEFAULT 'stripe',
	`providerCustomerId` varchar(255) NOT NULL,
	`providerSubscriptionId` varchar(255) NOT NULL,
	`level` enum('member','pro') NOT NULL,
	`status` enum('incomplete','incomplete_expired','trialing','active','past_due','canceled','unpaid','paused') NOT NULL,
	`currentPeriodEnd` timestamp,
	`cancelAtPeriodEnd` boolean NOT NULL DEFAULT false,
	`lastProviderEventAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publicationPaymentSubscriptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `publication_payment_subscriptions_provider_unique` UNIQUE(`providerSubscriptionId`)
);
--> statement-breakpoint
CREATE TABLE `publicationWebhookDeliveries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`eventId` int NOT NULL,
	`endpointId` int NOT NULL,
	`status` enum('pending','processing','delivered','failed','skipped') NOT NULL DEFAULT 'pending',
	`attemptCount` int NOT NULL DEFAULT 0,
	`nextAttemptAt` timestamp,
	`leaseExpiresAt` timestamp,
	`responseStatus` int,
	`errorMessage` varchar(500),
	`lastAttemptAt` timestamp,
	`deliveredAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publicationWebhookDeliveries_id` PRIMARY KEY(`id`),
	CONSTRAINT `publication_webhook_deliveries_event_endpoint_unique` UNIQUE(`eventId`,`endpointId`)
);
--> statement-breakpoint
CREATE TABLE `publicationWebhookEndpoints` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`createdByUserId` int NOT NULL,
	`label` varchar(120) NOT NULL,
	`url` varchar(1200) NOT NULL,
	`subscribedEvents` longtext NOT NULL,
	`secretSalt` varchar(64) NOT NULL,
	`status` enum('active','disabled') NOT NULL DEFAULT 'active',
	`lastDeliveryAt` timestamp,
	`lastFailureAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publicationWebhookEndpoints_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `publicationWebhookEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`eventUid` varchar(36) NOT NULL,
	`eventType` varchar(100) NOT NULL,
	`payload` longtext NOT NULL,
	`occurredAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `publicationWebhookEvents_id` PRIMARY KEY(`id`),
	CONSTRAINT `publication_webhook_events_uid_unique` UNIQUE(`eventUid`)
);
--> statement-breakpoint
CREATE TABLE `publications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`accountId` int NOT NULL,
	`name` varchar(160) NOT NULL,
	`slug` varchar(120) NOT NULL,
	`description` text NOT NULL,
	`logoUrl` varchar(1200),
	`coverImageUrl` varchar(1200),
	`customDomain` varchar(255),
	`theme` longtext,
	`ownerUserId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `publications_id` PRIMARY KEY(`id`),
	CONSTRAINT `publications_customDomain_unique` UNIQUE(`customDomain`),
	CONSTRAINT `publications_account_slug_unique` UNIQUE(`accountId`,`slug`)
);
--> statement-breakpoint
CREATE TABLE `readerEntitlements` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`userId` int NOT NULL,
	`level` enum('member','pro') NOT NULL,
	`status` enum('active','revoked') NOT NULL DEFAULT 'active',
	`source` enum('manual','beta','payment') NOT NULL DEFAULT 'manual',
	`expiresAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `readerEntitlements_id` PRIMARY KEY(`id`),
	CONSTRAINT `reader_entitlements_publication_user_source_unique` UNIQUE(`publicationId`,`userId`,`source`)
);
--> statement-breakpoint
CREATE TABLE `readerLibraryItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`userId` int NOT NULL,
	`contentItemId` int NOT NULL,
	`status` enum('saved','reading','completed') NOT NULL DEFAULT 'saved',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `readerLibraryItems_id` PRIMARY KEY(`id`),
	CONSTRAINT `reader_library_publication_user_content_unique` UNIQUE(`publicationId`,`userId`,`contentItemId`)
);
--> statement-breakpoint
CREATE TABLE `routeSlugs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(255) NOT NULL,
	`kind` enum('account','publication') NOT NULL,
	`accountId` int,
	`publicationId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `routeSlugs_id` PRIMARY KEY(`id`),
	CONSTRAINT `routeSlugs_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `siteNavigationItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`key` varchar(50) NOT NULL,
	`label` varchar(80) NOT NULL,
	`href` varchar(255) NOT NULL,
	`targetType` enum('anchor','route') NOT NULL,
	`status` enum('draft','published') NOT NULL DEFAULT 'published',
	`visible` boolean NOT NULL DEFAULT true,
	`sortOrder` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `siteNavigationItems_id` PRIMARY KEY(`id`),
	CONSTRAINT `site_navigation_publication_key_unique` UNIQUE(`publicationId`,`key`)
);
--> statement-breakpoint
CREATE TABLE `teamInterestLeads` (
	`id` int AUTO_INCREMENT NOT NULL,
	`publicationId` int NOT NULL,
	`name` varchar(160) NOT NULL,
	`email` varchar(320) NOT NULL,
	`company` varchar(180) NOT NULL,
	`teamSize` varchar(40) NOT NULL,
	`challenge` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `teamInterestLeads_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`passwordHash` varchar(255),
	`passwordChangedAt` timestamp,
	`emailVerifiedAt` timestamp,
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE INDEX `account_audit_events_account_created_idx` ON `accountAuditEvents` (`accountId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `account_audit_events_account_actor_created_idx` ON `accountAuditEvents` (`accountId`,`actorUserId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `account_audit_events_account_action_created_idx` ON `accountAuditEvents` (`accountId`,`action`,`createdAt`);--> statement-breakpoint
CREATE INDEX `account_invitations_account_email_idx` ON `accountInvitations` (`accountId`,`email`);--> statement-breakpoint
CREATE INDEX `account_invitations_token_expires_idx` ON `accountInvitations` (`tokenHash`,`expiresAt`);--> statement-breakpoint
CREATE INDEX `account_invitations_email_status_idx` ON `accountInvitations` (`email`,`acceptedAt`,`revokedAt`);--> statement-breakpoint
CREATE INDEX `account_licenses_status_idx` ON `accountLicenses` (`status`);--> statement-breakpoint
CREATE INDEX `account_members_user_idx` ON `accountMembers` (`userId`);--> statement-breakpoint
CREATE INDEX `accounts_deletion_scheduled_idx` ON `accounts` (`deletionScheduledFor`);--> statement-breakpoint
CREATE INDEX `admin_audit_events_publication_created_idx` ON `adminAuditEvents` (`publicationId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `admin_audit_events_publication_actor_created_idx` ON `adminAuditEvents` (`publicationId`,`actorUserId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `admin_audit_events_publication_action_created_idx` ON `adminAuditEvents` (`publicationId`,`action`,`createdAt`);--> statement-breakpoint
CREATE INDEX `audience_segment_members_publication_subscriber_idx` ON `audienceSegmentMembers` (`publicationId`,`subscriberId`);--> statement-breakpoint
CREATE INDEX `audience_segments_publication_created_idx` ON `audienceSegments` (`publicationId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `content_events_publication_content_type_created_idx` ON `contentEvents` (`publicationId`,`contentItemId`,`eventType`,`createdAt`);--> statement-breakpoint
CREATE INDEX `content_events_publication_type_created_idx` ON `contentEvents` (`publicationId`,`eventType`,`createdAt`);--> statement-breakpoint
CREATE INDEX `content_items_schedule_cron_task_uid_idx` ON `contentItems` (`scheduleCronTaskUid`);--> statement-breakpoint
CREATE INDEX `content_items_publication_author_idx` ON `contentItems` (`publicationId`,`authorUserId`);--> statement-breakpoint
CREATE INDEX `content_items_publication_status_published_idx` ON `contentItems` (`publicationId`,`status`,`publishedAt`);--> statement-breakpoint
CREATE INDEX `content_items_publication_status_scheduled_idx` ON `contentItems` (`publicationId`,`status`,`scheduledFor`);--> statement-breakpoint
CREATE INDEX `content_items_status_scheduled_for_idx` ON `contentItems` (`status`,`scheduledFor`);--> statement-breakpoint
CREATE INDEX `content_relations_source_order_idx` ON `contentRelations` (`sourceContentId`,`sortOrder`);--> statement-breakpoint
CREATE INDEX `content_relations_target_idx` ON `contentRelations` (`targetContentId`);--> statement-breakpoint
CREATE INDEX `content_revisions_publication_content_idx` ON `contentRevisions` (`publicationId`,`contentItemId`);--> statement-breakpoint
CREATE INDEX `content_tags_publication_group_name_idx` ON `contentTags` (`publicationId`,`group`,`name`);--> statement-breakpoint
CREATE INDEX `content_templates_publication_idx` ON `contentTemplates` (`publicationId`);--> statement-breakpoint
CREATE INDEX `editorial_notes_publication_content_idx` ON `editorialNotes` (`publicationId`,`contentItemId`);--> statement-breakpoint
CREATE INDEX `editorial_notes_open_idx` ON `editorialNotes` (`contentItemId`,`resolvedAt`);--> statement-breakpoint
CREATE INDEX `editorial_reviews_publication_status_idx` ON `editorialReviews` (`publicationId`,`status`);--> statement-breakpoint
CREATE INDEX `email_delivery_events_type_occurred_idx` ON `emailDeliveryEvents` (`eventType`,`occurredAt`);--> statement-breakpoint
CREATE INDEX `email_delivery_events_recipient_occurred_idx` ON `emailDeliveryEvents` (`recipientEmail`,`occurredAt`);--> statement-breakpoint
CREATE INDEX `email_delivery_events_provider_occurred_idx` ON `emailDeliveryEvents` (`providerEmailId`,`occurredAt`);--> statement-breakpoint
CREATE INDEX `email_rate_limit_expires_idx` ON `emailRateLimitBuckets` (`expiresAt`);--> statement-breakpoint
CREATE INDEX `email_suppressions_active_updated_idx` ON `emailSuppressions` (`active`,`updatedAt`);--> statement-breakpoint
CREATE INDEX `email_verification_tokens_user_idx` ON `emailVerificationTokens` (`userId`);--> statement-breakpoint
CREATE INDEX `email_verification_tokens_expires_idx` ON `emailVerificationTokens` (`expiresAt`);--> statement-breakpoint
CREATE INDEX `learning_path_items_path_order_idx` ON `learningPathItems` (`learningPathId`,`sortOrder`);--> statement-breakpoint
CREATE INDEX `learning_path_items_content_idx` ON `learningPathItems` (`contentItemId`);--> statement-breakpoint
CREATE INDEX `learning_paths_publication_status_updated_idx` ON `learningPaths` (`publicationId`,`status`,`updatedAt`);--> statement-breakpoint
CREATE INDEX `newsletter_deliveries_publication_campaign_status_idx` ON `newsletterCampaignDeliveries` (`publicationId`,`campaignId`,`status`);--> statement-breakpoint
CREATE INDEX `newsletter_deliveries_status_locked_idx` ON `newsletterCampaignDeliveries` (`status`,`lockedAt`);--> statement-breakpoint
CREATE INDEX `newsletter_deliveries_publication_subscriber_idx` ON `newsletterCampaignDeliveries` (`publicationId`,`subscriberId`);--> statement-breakpoint
CREATE INDEX `newsletter_campaigns_publication_status_updated_idx` ON `newsletterCampaigns` (`publicationId`,`status`,`updatedAt`);--> statement-breakpoint
CREATE INDEX `newsletter_campaigns_publication_segment_idx` ON `newsletterCampaigns` (`publicationId`,`segmentId`);--> statement-breakpoint
CREATE INDEX `newsletter_preferences_publication_topic_idx` ON `newsletterSubscriberPreferences` (`publicationId`,`topic`);--> statement-breakpoint
CREATE INDEX `newsletter_subscribers_publication_status_idx` ON `newsletterSubscribers` (`publicationId`,`status`);--> statement-breakpoint
CREATE INDEX `operational_alert_states_state_observed_idx` ON `operationalAlertStates` (`state`,`lastObservedAt`);--> statement-breakpoint
CREATE INDEX `password_reset_tokens_user_idx` ON `passwordResetTokens` (`userId`);--> statement-breakpoint
CREATE INDEX `password_reset_tokens_expires_idx` ON `passwordResetTokens` (`expiresAt`);--> statement-breakpoint
CREATE INDEX `payment_webhook_events_status_created_idx` ON `paymentWebhookEvents` (`status`,`createdAt`);--> statement-breakpoint
CREATE INDEX `payment_webhook_events_status_lease_idx` ON `paymentWebhookEvents` (`status`,`leaseExpiresAt`);--> statement-breakpoint
CREATE INDEX `publication_access_offers_publication_status_updated_idx` ON `publicationAccessOffers` (`publicationId`,`status`,`updatedAt`);--> statement-breakpoint
CREATE INDEX `publication_api_keys_publication_status_created_idx` ON `publicationApiKeys` (`publicationId`,`status`,`createdAt`);--> statement-breakpoint
CREATE INDEX `publication_api_keys_publication_creator_created_idx` ON `publicationApiKeys` (`publicationId`,`createdByUserId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `publication_author_profiles_publication_updated_idx` ON `publicationAuthorProfiles` (`publicationId`,`updatedAt`);--> statement-breakpoint
CREATE INDEX `publication_members_user_idx` ON `publicationMembers` (`userId`);--> statement-breakpoint
CREATE INDEX `publication_payment_subscriptions_publication_user_idx` ON `publicationPaymentSubscriptions` (`publicationId`,`userId`);--> statement-breakpoint
CREATE INDEX `publication_payment_subscriptions_publication_status_idx` ON `publicationPaymentSubscriptions` (`publicationId`,`status`);--> statement-breakpoint
CREATE INDEX `publication_payment_subscriptions_customer_idx` ON `publicationPaymentSubscriptions` (`providerCustomerId`);--> statement-breakpoint
CREATE INDEX `publication_webhook_deliveries_status_next_idx` ON `publicationWebhookDeliveries` (`status`,`nextAttemptAt`);--> statement-breakpoint
CREATE INDEX `publication_webhook_deliveries_publication_created_idx` ON `publicationWebhookDeliveries` (`publicationId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `publication_webhook_endpoints_publication_status_idx` ON `publicationWebhookEndpoints` (`publicationId`,`status`);--> statement-breakpoint
CREATE INDEX `publication_webhook_endpoints_publication_created_idx` ON `publicationWebhookEndpoints` (`publicationId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `publication_webhook_events_publication_occurred_idx` ON `publicationWebhookEvents` (`publicationId`,`occurredAt`);--> statement-breakpoint
CREATE INDEX `publication_webhook_events_type_occurred_idx` ON `publicationWebhookEvents` (`eventType`,`occurredAt`);--> statement-breakpoint
CREATE INDEX `publications_account_name_idx` ON `publications` (`accountId`,`name`);--> statement-breakpoint
CREATE INDEX `reader_entitlements_publication_status_level_idx` ON `readerEntitlements` (`publicationId`,`status`,`level`);--> statement-breakpoint
CREATE INDEX `reader_entitlements_user_idx` ON `readerEntitlements` (`userId`);--> statement-breakpoint
CREATE INDEX `reader_library_user_publication_idx` ON `readerLibraryItems` (`userId`,`publicationId`);--> statement-breakpoint
CREATE INDEX `route_slugs_kind_account_idx` ON `routeSlugs` (`kind`,`accountId`);--> statement-breakpoint
CREATE INDEX `route_slugs_kind_publication_idx` ON `routeSlugs` (`kind`,`publicationId`);--> statement-breakpoint
CREATE INDEX `site_navigation_publication_order_idx` ON `siteNavigationItems` (`publicationId`,`sortOrder`);--> statement-breakpoint
CREATE INDEX `team_interest_leads_publication_created_idx` ON `teamInterestLeads` (`publicationId`,`createdAt`);