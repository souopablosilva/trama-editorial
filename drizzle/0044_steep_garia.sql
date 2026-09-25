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
ALTER TABLE `readerEntitlements` DROP INDEX `reader_entitlements_publication_user_unique`;--> statement-breakpoint
ALTER TABLE `publicationAccessOffers` ADD `currency` varchar(3) DEFAULT 'brl' NOT NULL;--> statement-breakpoint
ALTER TABLE `publicationAccessOffers` ADD `unitAmount` int;--> statement-breakpoint
ALTER TABLE `publicationAccessOffers` ADD `billingPeriod` enum('monthly','yearly');--> statement-breakpoint
ALTER TABLE `publicationAccessOffers` ADD `stripePriceId` varchar(255);--> statement-breakpoint
ALTER TABLE `readerEntitlements` ADD CONSTRAINT `reader_entitlements_publication_user_source_unique` UNIQUE(`publicationId`,`userId`,`source`);--> statement-breakpoint
CREATE INDEX `operational_alert_states_state_observed_idx` ON `operationalAlertStates` (`state`,`lastObservedAt`);--> statement-breakpoint
CREATE INDEX `payment_webhook_events_status_created_idx` ON `paymentWebhookEvents` (`status`,`createdAt`);--> statement-breakpoint
CREATE INDEX `payment_webhook_events_status_lease_idx` ON `paymentWebhookEvents` (`status`,`leaseExpiresAt`);--> statement-breakpoint
CREATE INDEX `publication_payment_subscriptions_publication_user_idx` ON `publicationPaymentSubscriptions` (`publicationId`,`userId`);--> statement-breakpoint
CREATE INDEX `publication_payment_subscriptions_publication_status_idx` ON `publicationPaymentSubscriptions` (`publicationId`,`status`);--> statement-breakpoint
CREATE INDEX `publication_payment_subscriptions_customer_idx` ON `publicationPaymentSubscriptions` (`providerCustomerId`);