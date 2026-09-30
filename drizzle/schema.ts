import { boolean, index, int, longtext, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Identificador interno de autenticação. Preserva usuários legados e novas contas locais. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }).unique(),
  loginMethod: varchar("loginMethod", { length: 64 }),
  passwordHash: varchar("passwordHash", { length: 255 }),
  passwordChangedAt: timestamp("passwordChangedAt"),
  emailVerifiedAt: timestamp("emailVerifiedAt"),
  role: mysqlEnum("role", ["user", "admin", "support", "finance"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** A customer account is the commercial and administrative umbrella for one or more independent publications. */
export const accounts = mysqlTable("accounts", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  status: mysqlEnum("status", ["active", "suspended", "archived"]).default("active").notNull(),
  ownerUserId: int("ownerUserId"),
  deletionRequestedAt: timestamp("deletionRequestedAt"),
  deletionScheduledFor: timestamp("deletionScheduledFor"),
  deletionRequestedByUserId: int("deletionRequestedByUserId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("accounts_deletion_scheduled_idx").on(table.deletionScheduledFor)]);

/** Account roles govern a customer's portfolio, license and team, separately from editorial publication roles. */
export const accountMembers = mysqlTable("accountMembers", {
  id: int("id").autoincrement().primaryKey(),
  accountId: int("accountId").notNull(),
  userId: int("userId").notNull(),
  role: mysqlEnum("role", ["owner", "admin", "member"]).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("account_members_account_user_unique").on(table.accountId, table.userId), index("account_members_user_idx").on(table.userId)]);

/** Convites de acesso são temporários, de uso único e nunca armazenam o token em texto puro. */
export const accountInvitations = mysqlTable("accountInvitations", {
  id: int("id").autoincrement().primaryKey(),
  accountId: int("accountId").notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  role: mysqlEnum("role", ["owner", "admin", "member"]).notNull(),
  tokenHash: varchar("tokenHash", { length: 128 }).notNull().unique(),
  invitedByUserId: int("invitedByUserId").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  acceptedAt: timestamp("acceptedAt"),
  revokedAt: timestamp("revokedAt"),
  emailDeliveryId: varchar("emailDeliveryId", { length: 160 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("account_invitations_account_email_idx").on(table.accountId, table.email), index("account_invitations_token_expires_idx").on(table.tokenHash, table.expiresAt), index("account_invitations_email_status_idx").on(table.email, table.acceptedAt, table.revokedAt)]);

/** Recuperação de senha: tokens opacos, de uso único e armazenados somente como hash. */
export const passwordResetTokens = mysqlTable("passwordResetTokens", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tokenHash: varchar("tokenHash", { length: 128 }).notNull().unique(),
  language: varchar("language", { length: 10 }).default("en-US").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  usedAt: timestamp("usedAt"),
  emailDeliveryId: varchar("emailDeliveryId", { length: 160 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("password_reset_tokens_user_idx").on(table.userId), index("password_reset_tokens_expires_idx").on(table.expiresAt)]);

/** Verificação do e-mail de cadastros abertos, com token opaco armazenado somente como hash. */
export const emailVerificationTokens = mysqlTable("emailVerificationTokens", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tokenHash: varchar("tokenHash", { length: 128 }).notNull().unique(),
  language: varchar("language", { length: 10 }).default("en-US").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  usedAt: timestamp("usedAt"),
  emailDeliveryId: varchar("emailDeliveryId", { length: 160 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("email_verification_tokens_user_idx").on(table.userId), index("email_verification_tokens_expires_idx").on(table.expiresAt)]);

/** Fixed-window quotas for transactional email triggers. Scope values are salted hashes, never raw emails or IP addresses. */
export const emailRateLimitBuckets = mysqlTable("emailRateLimitBuckets", {
  id: int("id").autoincrement().primaryKey(),
  action: varchar("action", { length: 80 }).notNull(),
  scope: varchar("scope", { length: 128 }).notNull(),
  windowStartedAt: timestamp("windowStartedAt").notNull(),
  requestCount: int("requestCount").default(1).notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [
  uniqueIndex("email_rate_limit_action_scope_window_unique").on(table.action, table.scope, table.windowStartedAt),
  index("email_rate_limit_expires_idx").on(table.expiresAt),
]);

/** Delivery events verified from the Resend webhook. The provider event id makes retries idempotent. */
export const emailDeliveryEvents = mysqlTable("emailDeliveryEvents", {
  id: int("id").autoincrement().primaryKey(),
  webhookEventId: varchar("webhookEventId", { length: 160 }).notNull().unique(),
  eventType: varchar("eventType", { length: 80 }).notNull(),
  providerEmailId: varchar("providerEmailId", { length: 160 }),
  recipientEmail: varchar("recipientEmail", { length: 320 }),
  category: varchar("category", { length: 100 }),
  detail: varchar("detail", { length: 500 }),
  linkUrl: text("linkUrl"),
  occurredAt: timestamp("occurredAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("email_delivery_events_type_occurred_idx").on(table.eventType, table.occurredAt), index("email_delivery_events_recipient_occurred_idx").on(table.recipientEmail, table.occurredAt), index("email_delivery_events_provider_occurred_idx").on(table.providerEmailId, table.occurredAt)]);

/** Global do-not-send registry synchronized from Resend bounce, complaint and suppression events. */
export const emailSuppressions = mysqlTable("emailSuppressions", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  reason: mysqlEnum("reason", ["bounce", "complaint", "suppressed", "manual"]).notNull(),
  sourceId: varchar("sourceId", { length: 160 }),
  active: boolean("active").default(true).notNull(),
  suppressedAt: timestamp("suppressedAt").notNull(),
  releasedAt: timestamp("releasedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("email_suppressions_active_updated_idx").on(table.active, table.updatedAt)]);

/** One administrative license per account. Payment providers can update it later without changing editorial ownership. */
export const accountLicenses = mysqlTable("accountLicenses", {
  id: int("id").autoincrement().primaryKey(),
  accountId: int("accountId").notNull(),
  plan: mysqlEnum("plan", ["free", "starter", "studio", "enterprise"]).default("starter").notNull(),
  status: mysqlEnum("status", ["trial", "active", "past_due", "suspended", "canceled"]).default("trial").notNull(),
  publicationLimit: int("publicationLimit").default(1).notNull(),
  seatLimit: int("seatLimit").default(3).notNull(),
  currentPeriodEndsAt: timestamp("currentPeriodEndsAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("account_licenses_account_unique").on(table.accountId), index("account_licenses_status_idx").on(table.status)]);

/** Immutable SaaS operations trail; summaries exclude credentials and editorial payloads. */
export const accountAuditEvents = mysqlTable("accountAuditEvents", {
  id: int("id").autoincrement().primaryKey(),
  accountId: int("accountId").notNull(),
  actorUserId: int("actorUserId").notNull(),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entityType", { length: 80 }).notNull(),
  entityId: int("entityId"),
  summary: varchar("summary", { length: 500 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("account_audit_events_account_created_idx").on(table.accountId, table.createdAt), index("account_audit_events_account_actor_created_idx").on(table.accountId, table.actorUserId, table.createdAt), index("account_audit_events_account_action_created_idx").on(table.accountId, table.action, table.createdAt)]);

/** Acesso de suporte auditado: uma superadmin opera dentro de uma conta apenas com impersonação ativa (endedAt nulo e startedAt dentro do TTL de 8h). */
export const accountImpersonations = mysqlTable("accountImpersonations", {
  id: int("id").autoincrement().primaryKey(),
  accountId: int("accountId").notNull(),
  actorUserId: int("actorUserId").notNull(),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  endedAt: timestamp("endedAt"),
}, (table) => [index("account_impersonations_account_actor_ended_idx").on(table.accountId, table.actorUserId, table.endedAt)]);

export type AccountImpersonation = typeof accountImpersonations.$inferSelect;

/** Global route reservation makes account and publication slugs unambiguous at the site root. */
export const routeSlugs = mysqlTable("routeSlugs", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  kind: mysqlEnum("kind", ["account", "publication"]).notNull(),
  accountId: int("accountId"),
  publicationId: int("publicationId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("route_slugs_kind_account_idx").on(table.kind, table.accountId), index("route_slugs_kind_publication_idx").on(table.kind, table.publicationId)]);

/** Independent publication/portal hosted by the shared editorial platform. */
export const publications = mysqlTable("publications", {
  id: int("id").autoincrement().primaryKey(),
  /** Every independent publication belongs to exactly one customer account. */
  accountId: int("accountId").notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull(),
  description: text("description").notNull(),
  logoUrl: varchar("logoUrl", { length: 1200 }),
  coverImageUrl: varchar("coverImageUrl", { length: 1200 }),
  customDomain: varchar("customDomain", { length: 255 }).unique(),
  theme: longtext("theme"),
  ownerUserId: int("ownerUserId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("publications_account_slug_unique").on(table.accountId, table.slug), index("publications_account_name_idx").on(table.accountId, table.name)]);

/** Contextual permissions: a person may play different roles in each publication. */
export const publicationMembers = mysqlTable("publicationMembers", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  userId: int("userId").notNull(),
  role: mysqlEnum("role", ["owner", "editor", "author"]).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("publication_members_publication_user_unique").on(table.publicationId, table.userId), index("publication_members_user_idx").on(table.userId)]);

/** Editorial profile may vary for the same author across independent publications. */
export const publicationAuthorProfiles = mysqlTable("publicationAuthorProfiles", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  userId: int("userId").notNull(),
  headline: varchar("headline", { length: 160 }),
  bio: text("bio"),
  avatarUrl: varchar("avatarUrl", { length: 1200 }),
  websiteUrl: varchar("websiteUrl", { length: 1200 }),
  socialUrl: varchar("socialUrl", { length: 1200 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("publication_author_profiles_publication_user_unique").on(table.publicationId, table.userId), index("publication_author_profiles_publication_updated_idx").on(table.publicationId, table.updatedAt)]);

/** Newsletter contacts captured from the public portal. */
export const newsletterSubscribers = mysqlTable("newsletterSubscribers", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  source: varchar("source", { length: 100 }).default("homepage").notNull(),
  status: mysqlEnum("status", ["active", "unsubscribed", "suppressed"]).default("active").notNull(),
  consentedAt: timestamp("consentedAt"),
  consentSource: varchar("consentSource", { length: 100 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [uniqueIndex("newsletter_subscribers_publication_email_unique").on(table.publicationId, table.email), index("newsletter_subscribers_publication_status_idx").on(table.publicationId, table.status)]);

export type NewsletterSubscriber = typeof newsletterSubscribers.$inferSelect;

/** Newsletter topics and desired cadence chosen by each subscriber within one publication. */
export const newsletterSubscriberPreferences = mysqlTable("newsletterSubscriberPreferences", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  subscriberId: int("subscriberId").notNull(),
  topic: varchar("topic", { length: 100 }).notNull(),
  frequency: mysqlEnum("frequency", ["weekly", "important", "all"]).default("weekly").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("newsletter_preferences_publication_subscriber_topic_unique").on(table.publicationId, table.subscriberId, table.topic), index("newsletter_preferences_publication_topic_idx").on(table.publicationId, table.topic)]);

/** Named editorial audience groups, always scoped to a single publication. */
export const audienceSegments = mysqlTable("audienceSegments", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("audience_segments_publication_name_unique").on(table.publicationId, table.name), index("audience_segments_publication_created_idx").on(table.publicationId, table.createdAt)]);

/** Explicit membership allows a subscriber to participate in segments from their own publication only. */
export const audienceSegmentMembers = mysqlTable("audienceSegmentMembers", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  segmentId: int("segmentId").notNull(),
  subscriberId: int("subscriberId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [uniqueIndex("audience_segment_members_publication_segment_subscriber_unique").on(table.publicationId, table.segmentId, table.subscriberId), index("audience_segment_members_publication_subscriber_idx").on(table.publicationId, table.subscriberId)]);

export type NewsletterSubscriberPreference = typeof newsletterSubscriberPreferences.$inferSelect;
export type AudienceSegment = typeof audienceSegments.$inferSelect;

/** Editorial newsletter draft owned by one publication and targeted to its active audience only. */
export const newsletterCampaigns = mysqlTable("newsletterCampaigns", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  createdByUserId: int("createdByUserId").notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  subject: varchar("subject", { length: 255 }).notNull(),
  previewText: varchar("previewText", { length: 500 }).default("").notNull(),
  body: longtext("body").notNull(),
  audienceType: mysqlEnum("audienceType", ["all_active", "segment"]).default("all_active").notNull(),
  segmentId: int("segmentId"),
  status: mysqlEnum("status", ["draft", "prepared", "queued", "sending", "sent", "partially_failed", "archived"]).default("draft").notNull(),
  preparedAt: timestamp("preparedAt"),
  queuedAt: timestamp("queuedAt"),
  lastProcessedAt: timestamp("lastProcessedAt"),
  sentAt: timestamp("sentAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("newsletter_campaigns_publication_status_updated_idx").on(table.publicationId, table.status, table.updatedAt), index("newsletter_campaigns_publication_segment_idx").on(table.publicationId, table.segmentId)]);

/** Immutable recipient snapshot with an idempotent provider-backed delivery lifecycle. */
export const newsletterCampaignDeliveries = mysqlTable("newsletterCampaignDeliveries", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  campaignId: int("campaignId").notNull(),
  subscriberId: int("subscriberId").notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  status: mysqlEnum("status", ["pending", "processing", "sent", "delivered", "failed", "skipped"]).default("pending").notNull(),
  providerEmailId: varchar("providerEmailId", { length: 160 }).unique(),
  attemptCount: int("attemptCount").default(0).notNull(),
  retryGeneration: int("retryGeneration").default(0).notNull(),
  lastAttemptAt: timestamp("lastAttemptAt"),
  lockedAt: timestamp("lockedAt"),
  providerStatusUpdatedAt: timestamp("providerStatusUpdatedAt"),
  firstOpenedAt: timestamp("firstOpenedAt"),
  lastOpenedAt: timestamp("lastOpenedAt"),
  openCount: int("openCount").default(0).notNull(),
  firstClickedAt: timestamp("firstClickedAt"),
  lastClickedAt: timestamp("lastClickedAt"),
  clickCount: int("clickCount").default(0).notNull(),
  failureReason: text("failureReason"),
  sentAt: timestamp("sentAt"),
  deliveredAt: timestamp("deliveredAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [uniqueIndex("newsletter_deliveries_publication_campaign_subscriber_unique").on(table.publicationId, table.campaignId, table.subscriberId), index("newsletter_deliveries_publication_campaign_status_idx").on(table.publicationId, table.campaignId, table.status), index("newsletter_deliveries_status_locked_idx").on(table.status, table.lockedAt), index("newsletter_deliveries_publication_subscriber_idx").on(table.publicationId, table.subscriberId)]);

export type NewsletterCampaign = typeof newsletterCampaigns.$inferSelect;

/** Contact requests from companies interested in a team offering. */
export const teamInterestLeads = mysqlTable("teamInterestLeads", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  company: varchar("company", { length: 180 }).notNull(),
  teamSize: varchar("teamSize", { length: 40 }).notNull(),
  challenge: text("challenge"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("team_interest_leads_publication_created_idx").on(table.publicationId, table.createdAt)]);

export type TeamInterestLead = typeof teamInterestLeads.$inferSelect;

/** Unified editorial content for public News, guides and workflows. */
export const contentItems = mysqlTable("contentItems", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  type: mysqlEnum("type", ["news", "guide", "workflow"]).notNull(),
  status: mysqlEnum("status", ["draft", "scheduled", "published", "archived"]).default("draft").notNull(),
  accessLevel: mysqlEnum("accessLevel", ["public", "member", "pro"]).default("public").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull(),
  summary: text("summary").notNull(),
  body: longtext("body").notNull(),
  richContent: longtext("richContent"),
  category: varchar("category", { length: 100 }).notNull(),
  tools: varchar("tools", { length: 500 }).notNull().default(""),
  level: varchar("level", { length: 50 }).notNull().default("Começando"),
  duration: varchar("duration", { length: 50 }).notNull().default("5 min"),
  artifact: varchar("artifact", { length: 160 }).notNull().default("Leitura"),
  promptContent: longtext("promptContent"),
  skillContent: longtext("skillContent"),
  toolOptions: longtext("toolOptions"),
  tags: varchar("tags", { length: 1000 }).notNull().default(""),
  qaChecklist: longtext("qaChecklist"),
  seoTitle: varchar("seoTitle", { length: 255 }),
  seoDescription: varchar("seoDescription", { length: 500 }),
  canonicalUrl: varchar("canonicalUrl", { length: 1200 }),
  socialTitle: varchar("socialTitle", { length: 255 }),
  socialDescription: varchar("socialDescription", { length: 500 }),
  socialImageUrl: varchar("socialImageUrl", { length: 1200 }),
  noIndex: boolean("noIndex").default(false).notNull(),
  featured: boolean("featured").default(false).notNull(),
  publishedAt: timestamp("publishedAt"),
  scheduledFor: timestamp("scheduledFor"),
  scheduleCronTaskUid: varchar("scheduleCronTaskUid", { length: 65 }),
  scheduleLastAttemptAt: timestamp("scheduleLastAttemptAt"),
  scheduleFailureCount: int("scheduleFailureCount").default(0).notNull(),
  scheduleLastError: varchar("scheduleLastError", { length: 500 }),
  authorUserId: int("authorUserId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("content_items_schedule_cron_task_uid_idx").on(table.scheduleCronTaskUid), index("content_items_publication_author_idx").on(table.publicationId, table.authorUserId), uniqueIndex("content_items_publication_slug_unique").on(table.publicationId, table.slug), index("content_items_publication_status_published_idx").on(table.publicationId, table.status, table.publishedAt), index("content_items_publication_status_scheduled_idx").on(table.publicationId, table.status, table.scheduledFor), index("content_items_status_scheduled_for_idx").on(table.status, table.scheduledFor)]);

export type ContentItem = typeof contentItems.$inferSelect;

/** Reader entitlement assigned within exactly one publication. */
export const readerEntitlements = mysqlTable("readerEntitlements", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  userId: int("userId").notNull(),
  level: mysqlEnum("level", ["member", "pro"]).notNull(),
  status: mysqlEnum("status", ["active", "revoked"]).default("active").notNull(),
  source: mysqlEnum("source", ["manual", "beta", "payment"]).default("manual").notNull(),
  expiresAt: timestamp("expiresAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("reader_entitlements_publication_user_source_unique").on(table.publicationId, table.userId, table.source), index("reader_entitlements_publication_status_level_idx").on(table.publicationId, table.status, table.level), index("reader_entitlements_user_idx").on(table.userId)]);

/** Access offer for one publication. Stripe price identifiers are configured by the owner. */
export const publicationAccessOffers = mysqlTable("publicationAccessOffers", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  createdByUserId: int("createdByUserId").notNull(),
  level: mysqlEnum("level", ["member", "pro"]).notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  summary: varchar("summary", { length: 500 }).notNull(),
  priceLabel: varchar("priceLabel", { length: 80 }).notNull().default(""),
  currency: varchar("currency", { length: 3 }).notNull().default("brl"),
  unitAmount: int("unitAmount"),
  billingPeriod: mysqlEnum("billingPeriod", ["monthly", "yearly"]),
  stripePriceId: varchar("stripePriceId", { length: 255 }),
  benefits: longtext("benefits").notNull(),
  status: mysqlEnum("status", ["draft", "published"]).default("draft").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("publication_access_offers_publication_level_unique").on(table.publicationId, table.level), index("publication_access_offers_publication_status_updated_idx").on(table.publicationId, table.status, table.updatedAt)]);

/** Stripe subscription state mirrored into one publication and one reader. */
export const publicationPaymentSubscriptions = mysqlTable("publicationPaymentSubscriptions", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  userId: int("userId").notNull(),
  accessOfferId: int("accessOfferId").notNull(),
  provider: mysqlEnum("provider", ["stripe"]).default("stripe").notNull(),
  providerCustomerId: varchar("providerCustomerId", { length: 255 }).notNull(),
  providerSubscriptionId: varchar("providerSubscriptionId", { length: 255 }).notNull(),
  level: mysqlEnum("level", ["member", "pro"]).notNull(),
  status: mysqlEnum("status", ["incomplete", "incomplete_expired", "trialing", "active", "past_due", "canceled", "unpaid", "paused"]).notNull(),
  currentPeriodEnd: timestamp("currentPeriodEnd"),
  cancelAtPeriodEnd: boolean("cancelAtPeriodEnd").default(false).notNull(),
  lastProviderEventAt: timestamp("lastProviderEventAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("publication_payment_subscriptions_provider_unique").on(table.providerSubscriptionId), index("publication_payment_subscriptions_publication_user_idx").on(table.publicationId, table.userId), index("publication_payment_subscriptions_publication_status_idx").on(table.publicationId, table.status), index("publication_payment_subscriptions_customer_idx").on(table.providerCustomerId)]);

/** Idempotency ledger for signed payment-provider webhooks. */
export const paymentWebhookEvents = mysqlTable("paymentWebhookEvents", {
  id: int("id").autoincrement().primaryKey(),
  provider: mysqlEnum("provider", ["stripe"]).default("stripe").notNull(),
  providerEventId: varchar("providerEventId", { length: 255 }).notNull(),
  eventType: varchar("eventType", { length: 160 }).notNull(),
  objectId: varchar("objectId", { length: 255 }),
  status: mysqlEnum("status", ["processing", "completed", "failed"]).default("processing").notNull(),
  attemptCount: int("attemptCount").default(0).notNull(),
  claimToken: varchar("claimToken", { length: 64 }),
  leaseExpiresAt: timestamp("leaseExpiresAt"),
  errorMessage: varchar("errorMessage", { length: 500 }),
  providerCreatedAt: timestamp("providerCreatedAt"),
  processedAt: timestamp("processedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("payment_webhook_events_provider_event_unique").on(table.provider, table.providerEventId), index("payment_webhook_events_status_created_idx").on(table.status, table.createdAt), index("payment_webhook_events_status_lease_idx").on(table.status, table.leaseExpiresAt)]);

/** Persistent state used to deduplicate external operational alerts across scheduler executions. */
export const operationalAlertStates = mysqlTable("operationalAlertStates", {
  id: int("id").autoincrement().primaryKey(),
  fingerprint: varchar("fingerprint", { length: 128 }).notNull().unique(),
  alertType: varchar("alertType", { length: 120 }).notNull(),
  state: mysqlEnum("state", ["firing", "resolved"]).notNull(),
  severity: mysqlEnum("severity", ["warning", "critical"]).notNull(),
  context: longtext("context").notNull(),
  lastObservedAt: timestamp("lastObservedAt").notNull(),
  incidentStartedAt: timestamp("incidentStartedAt"),
  lastSentAt: timestamp("lastSentAt"),
  claimToken: varchar("claimToken", { length: 64 }),
  lastError: varchar("lastError", { length: 500 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("operational_alert_states_state_observed_idx").on(table.state, table.lastObservedAt)]);

/** Immutable administrative trail. Details are intentionally concise and never include secrets or content bodies. */
export const adminAuditEvents = mysqlTable("adminAuditEvents", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  actorUserId: int("actorUserId").notNull(),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entityType", { length: 80 }).notNull(),
  entityId: int("entityId"),
  summary: varchar("summary", { length: 500 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("admin_audit_events_publication_created_idx").on(table.publicationId, table.createdAt), index("admin_audit_events_publication_actor_created_idx").on(table.publicationId, table.actorUserId, table.createdAt), index("admin_audit_events_publication_action_created_idx").on(table.publicationId, table.action, table.createdAt)]);

/** Publication-scoped credentials; only the prefix and SHA-256 digest are persisted. */
export const publicationApiKeys = mysqlTable("publicationApiKeys", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  createdByUserId: int("createdByUserId").notNull(),
  label: varchar("label", { length: 120 }).notNull(),
  keyPrefix: varchar("keyPrefix", { length: 32 }).notNull(),
  secretHash: varchar("secretHash", { length: 64 }).notNull(),
  status: mysqlEnum("status", ["active", "revoked"]).default("active").notNull(),
  expiresAt: timestamp("expiresAt"),
  lastUsedAt: timestamp("lastUsedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("publication_api_keys_publication_prefix_unique").on(table.publicationId, table.keyPrefix), index("publication_api_keys_publication_status_created_idx").on(table.publicationId, table.status, table.createdAt), index("publication_api_keys_publication_creator_created_idx").on(table.publicationId, table.createdByUserId, table.createdAt)]);

/** Outbound webhook destinations scoped to one publication. Secrets are derived from a server key and a rotatable salt. */
export const publicationWebhookEndpoints = mysqlTable("publicationWebhookEndpoints", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  createdByUserId: int("createdByUserId").notNull(),
  label: varchar("label", { length: 120 }).notNull(),
  url: varchar("url", { length: 1200 }).notNull(),
  subscribedEvents: longtext("subscribedEvents").notNull(),
  secretSalt: varchar("secretSalt", { length: 64 }).notNull(),
  status: mysqlEnum("status", ["active", "disabled"]).default("active").notNull(),
  lastDeliveryAt: timestamp("lastDeliveryAt"),
  lastFailureAt: timestamp("lastFailureAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("publication_webhook_endpoints_publication_status_idx").on(table.publicationId, table.status), index("publication_webhook_endpoints_publication_created_idx").on(table.publicationId, table.createdAt)]);

/** Immutable, publication-scoped integration events awaiting delivery to matching endpoints. */
export const publicationWebhookEvents = mysqlTable("publicationWebhookEvents", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  eventUid: varchar("eventUid", { length: 36 }).notNull(),
  eventType: varchar("eventType", { length: 100 }).notNull(),
  payload: longtext("payload").notNull(),
  occurredAt: timestamp("occurredAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [uniqueIndex("publication_webhook_events_uid_unique").on(table.eventUid), index("publication_webhook_events_publication_occurred_idx").on(table.publicationId, table.occurredAt), index("publication_webhook_events_type_occurred_idx").on(table.eventType, table.occurredAt)]);

/** Retryable delivery state. A unique event/endpoint pair prevents duplicate fan-out. */
export const publicationWebhookDeliveries = mysqlTable("publicationWebhookDeliveries", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  eventId: int("eventId").notNull(),
  endpointId: int("endpointId").notNull(),
  status: mysqlEnum("status", ["pending", "processing", "delivered", "failed", "skipped"]).default("pending").notNull(),
  attemptCount: int("attemptCount").default(0).notNull(),
  nextAttemptAt: timestamp("nextAttemptAt"),
  leaseExpiresAt: timestamp("leaseExpiresAt"),
  responseStatus: int("responseStatus"),
  errorMessage: varchar("errorMessage", { length: 500 }),
  lastAttemptAt: timestamp("lastAttemptAt"),
  deliveredAt: timestamp("deliveredAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("publication_webhook_deliveries_event_endpoint_unique").on(table.eventId, table.endpointId), index("publication_webhook_deliveries_status_next_idx").on(table.status, table.nextAttemptAt), index("publication_webhook_deliveries_publication_created_idx").on(table.publicationId, table.createdAt)]);

/** Anonymous editorial interaction event; no personal profile or IP address is persisted. */
export const contentEvents = mysqlTable("contentEvents", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  contentItemId: int("contentItemId").notNull(),
  eventType: mysqlEnum("eventType", ["view", "related_open", "library_save"]).notNull(),
  sessionKey: varchar("sessionKey", { length: 80 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("content_events_publication_content_type_created_idx").on(table.publicationId, table.contentItemId, table.eventType, table.createdAt), index("content_events_publication_type_created_idx").on(table.publicationId, table.eventType, table.createdAt)]);

/** Private saved-reading library; every record is explicitly constrained to one publication context. */
export const readerLibraryItems = mysqlTable("readerLibraryItems", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  userId: int("userId").notNull(),
  contentItemId: int("contentItemId").notNull(),
  status: mysqlEnum("status", ["saved", "reading", "completed"]).default("saved").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("reader_library_publication_user_content_unique").on(table.publicationId, table.userId, table.contentItemId), index("reader_library_user_publication_idx").on(table.userId, table.publicationId)]);

export type ReaderLibraryItem = typeof readerLibraryItems.$inferSelect;
export type PublicationWebhookEndpoint = typeof publicationWebhookEndpoints.$inferSelect;
export type PublicationWebhookEvent = typeof publicationWebhookEvents.$inferSelect;
export type PublicationWebhookDelivery = typeof publicationWebhookDeliveries.$inferSelect;

/** Immutable snapshots created whenever a publication member saves editorial content. */
export const contentRevisions = mysqlTable("contentRevisions", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  contentItemId: int("contentItemId").notNull(),
  version: int("version").notNull(),
  snapshot: longtext("snapshot").notNull(),
  changeNote: varchar("changeNote", { length: 500 }),
  authorUserId: int("authorUserId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [uniqueIndex("content_revisions_content_version_unique").on(table.contentItemId, table.version), index("content_revisions_publication_content_idx").on(table.publicationId, table.contentItemId)]);

/** Private editorial discussion that never enters the public content document. */
export const editorialNotes = mysqlTable("editorialNotes", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  contentItemId: int("contentItemId").notNull(),
  authorUserId: int("authorUserId").notNull(),
  message: text("message").notNull(),
  resolvedAt: timestamp("resolvedAt"),
  resolvedByUserId: int("resolvedByUserId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("editorial_notes_publication_content_idx").on(table.publicationId, table.contentItemId), index("editorial_notes_open_idx").on(table.contentItemId, table.resolvedAt)]);

/** Explicit handoff state between authors, editors and publication owners. */
export const editorialReviews = mysqlTable("editorialReviews", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  contentItemId: int("contentItemId").notNull(),
  status: mysqlEnum("status", ["needs_review", "changes_requested", "approved"]).default("needs_review").notNull(),
  requestedByUserId: int("requestedByUserId").notNull(),
  reviewerUserId: int("reviewerUserId"),
  feedback: text("feedback"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("editorial_reviews_content_unique").on(table.contentItemId), index("editorial_reviews_publication_status_idx").on(table.publicationId, table.status)]);

/** Reusable, publication-scoped starting points for recurring editorial formats. */
export const contentTemplates = mysqlTable("contentTemplates", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  description: text("description").notNull(),
  contentType: mysqlEnum("contentType", ["news", "guide", "workflow"]).default("guide").notNull(),
  snapshot: longtext("snapshot").notNull(),
  createdByUserId: int("createdByUserId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("content_templates_publication_title_unique").on(table.publicationId, table.title), index("content_templates_publication_idx").on(table.publicationId)]);

/** Curated learning journeys that connect News, guides and workflows by outcome. */
export const learningPaths = mysqlTable("learningPaths", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  slug: varchar("slug", { length: 180 }).notNull(),
  summary: text("summary").notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  level: varchar("level", { length: 50 }).notNull().default("Começando"),
  estimatedDuration: varchar("estimatedDuration", { length: 50 }).notNull().default("45 min"),
  coverImageUrl: varchar("coverImageUrl", { length: 1200 }),
  status: mysqlEnum("status", ["draft", "published"]).default("draft").notNull(),
  featured: boolean("featured").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("learning_paths_publication_slug_unique").on(table.publicationId, table.slug), index("learning_paths_publication_status_updated_idx").on(table.publicationId, table.status, table.updatedAt)]);

/** Ordered content modules belonging to a learning path. */
export const learningPathItems = mysqlTable("learningPathItems", {
  id: int("id").autoincrement().primaryKey(),
  learningPathId: int("learningPathId").notNull(),
  contentItemId: int("contentItemId").notNull(),
  sortOrder: int("sortOrder").notNull(),
  note: varchar("note", { length: 500 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("learning_path_items_path_order_idx").on(table.learningPathId, table.sortOrder), index("learning_path_items_content_idx").on(table.contentItemId)]);

/** Explicit editorial next-steps between individual content items. */
export const contentRelations = mysqlTable("contentRelations", {
  id: int("id").autoincrement().primaryKey(),
  sourceContentId: int("sourceContentId").notNull(),
  targetContentId: int("targetContentId").notNull(),
  relationType: mysqlEnum("relationType", ["next", "deepens", "implements"]).default("next").notNull(),
  sortOrder: int("sortOrder").notNull().default(10),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => [index("content_relations_source_order_idx").on(table.sourceContentId, table.sortOrder), index("content_relations_target_idx").on(table.targetContentId)]);

export type LearningPath = typeof learningPaths.$inferSelect;
export type LearningPathItem = typeof learningPathItems.$inferSelect;
export type ContentRelation = typeof contentRelations.$inferSelect;

/** Reusable editorial taxonomy isolated to one publication, with no inheritance between blogs. */
export const contentTags = mysqlTable("contentTags", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull(),
  group: varchar("group", { length: 80 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("content_tags_publication_name_unique").on(table.publicationId, table.name), uniqueIndex("content_tags_publication_slug_unique").on(table.publicationId, table.slug), index("content_tags_publication_group_name_idx").on(table.publicationId, table.group, table.name)]);

/** Configuração do menu público, controlada pelo backoffice. */
export const siteNavigationItems = mysqlTable("siteNavigationItems", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  key: varchar("key", { length: 50 }).notNull(),
  label: varchar("label", { length: 80 }).notNull(),
  href: varchar("href", { length: 255 }).notNull(),
  targetType: mysqlEnum("targetType", ["anchor", "route"]).notNull(),
  status: mysqlEnum("status", ["draft", "published"]).default("published").notNull(),
  visible: boolean("visible").default(true).notNull(),
  sortOrder: int("sortOrder").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("site_navigation_publication_key_unique").on(table.publicationId, table.key), index("site_navigation_publication_order_idx").on(table.publicationId, table.sortOrder)]);

/** Uploaded theme packages (zip) installed in one publication; re-upload of the same name overwrites the version. Built-in themes live only in code. */
export const publicationThemes = mysqlTable("publicationThemes", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  themeId: varchar("themeId", { length: 80 }).notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  version: varchar("version", { length: 40 }).notNull(),
  description: text("description"),
  manifest: longtext("manifest").notNull(),
  storageKey: varchar("storageKey", { length: 500 }),
  source: varchar("source", { length: 20 }).default("upload").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [uniqueIndex("publication_themes_publication_theme_unique").on(table.publicationId, table.themeId), index("publication_themes_publication_idx").on(table.publicationId)]);

/** Effective values for theme-declared custom settings, matched by key per (publication, theme). */
export const publicationThemeSettings = mysqlTable("publicationThemeSettings", {
  id: int("id").autoincrement().primaryKey(),
  publicationId: int("publicationId").notNull(),
  themeId: varchar("themeId", { length: 80 }).notNull(),
  key: varchar("key", { length: 120 }).notNull(),
  value: text("value").notNull(),
}, (table) => [uniqueIndex("publication_theme_settings_unique").on(table.publicationId, table.themeId, table.key)]);

export type PublicationTheme = typeof publicationThemes.$inferSelect;
export type PublicationThemeSetting = typeof publicationThemeSettings.$inferSelect;
export type ContentTag = typeof contentTags.$inferSelect;
export type SiteNavigationItem = typeof siteNavigationItems.$inferSelect;
export type Publication = typeof publications.$inferSelect;
export type PublicationMember = typeof publicationMembers.$inferSelect;
export type Account = typeof accounts.$inferSelect;
export type AccountMember = typeof accountMembers.$inferSelect;
export type AccountLicense = typeof accountLicenses.$inferSelect;
export type AccountAuditEvent = typeof accountAuditEvents.$inferSelect;
