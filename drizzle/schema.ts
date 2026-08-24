import { boolean, index, int, longtext, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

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
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** Newsletter contacts captured from the public portal. */
export const newsletterSubscribers = mysqlTable("newsletterSubscribers", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  source: varchar("source", { length: 100 }).default("homepage").notNull(),
  status: mysqlEnum("status", ["active", "unsubscribed"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type NewsletterSubscriber = typeof newsletterSubscribers.$inferSelect;

/** Contact requests from companies interested in a team offering. */
export const teamInterestLeads = mysqlTable("teamInterestLeads", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  company: varchar("company", { length: 180 }).notNull(),
  teamSize: varchar("teamSize", { length: 40 }).notNull(),
  challenge: text("challenge"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type TeamInterestLead = typeof teamInterestLeads.$inferSelect;

/** Unified editorial content for public News, guides and workflows. */
export const contentItems = mysqlTable("contentItems", {
  id: int("id").autoincrement().primaryKey(),
  type: mysqlEnum("type", ["news", "guide", "workflow"]).notNull(),
  status: mysqlEnum("status", ["draft", "scheduled", "published", "archived"]).default("draft").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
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
  featured: boolean("featured").default(false).notNull(),
  publishedAt: timestamp("publishedAt"),
  scheduledFor: timestamp("scheduledFor"),
  scheduleCronTaskUid: varchar("scheduleCronTaskUid", { length: 65 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => [index("content_items_schedule_cron_task_uid_idx").on(table.scheduleCronTaskUid)]);

export type ContentItem = typeof contentItems.$inferSelect;

/** Reusable editorial taxonomy used by authors when classifying content. */
export const contentTags = mysqlTable("contentTags", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  group: varchar("group", { length: 80 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Configuração do menu público, controlada pelo backoffice. */
export const siteNavigationItems = mysqlTable("siteNavigationItems", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 50 }).notNull().unique(),
  label: varchar("label", { length: 80 }).notNull(),
  href: varchar("href", { length: 255 }).notNull(),
  targetType: mysqlEnum("targetType", ["anchor", "route"]).notNull(),
  status: mysqlEnum("status", ["draft", "published"]).default("published").notNull(),
  visible: boolean("visible").default(true).notNull(),
  sortOrder: int("sortOrder").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ContentTag = typeof contentTags.$inferSelect;
export type SiteNavigationItem = typeof siteNavigationItems.$inferSelect;
