import { and, asc, count, desc, eq, gt, gte, inArray, isNotNull, isNull, like, lt, lte, or, sql } from "drizzle-orm";
import { createHash, randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/mysql2";
import {
  adminAuditEvents,
  contentItems,
  contentEvents,
  contentRelations,
  contentRevisions,
  contentTags,
  contentTemplates,
  audienceSegmentMembers,
  audienceSegments,
  accountAuditEvents,
  accountImpersonations,
  accountInvitations,
  accountLicenses,
  accountMembers,
  accounts,
  editorialNotes,
  editorialReviews,
  emailDeliveryEvents,
  emailRateLimitBuckets,
  emailSuppressions,
  emailVerificationTokens,
  ContentItem,
  InsertUser,
  learningPathItems,
  learningPaths,
  newsletterCampaignDeliveries,
  newsletterCampaigns,
  newsletterSubscribers,
  newsletterSubscriberPreferences,
  operationalAlertStates,
  publicationMembers,
  publicationAuthorProfiles,
  publicationAccessOffers,
  publicationApiKeys,
  publicationPaymentSubscriptions,
  publicationThemes,
  publicationThemeSettings,
  publicationWebhookDeliveries,
  publicationWebhookEndpoints,
  publicationWebhookEvents,
  passwordResetTokens,
  publications,
  paymentWebhookEvents,
  readerEntitlements,
  readerLibraryItems,
  routeSlugs,
  siteNavigationItems,
  teamInterestLeads,
  users,
} from "../drizzle/schema";
import { DEFAULT_NAVIGATION_ITEMS, type NavigationItemKey } from "../shared/navigation";
import { getPlanDefinition, type AccountPlan } from "../shared/plans";
import { getBuiltinTheme } from "../shared/builtinThemes";
import { themeManifestSchema, type ThemeManifest } from "../shared/themeManifest";
import { isPublicationWebhookEventType, type PublicationWebhookEventType } from "../shared/webhooks";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export function setDbForTesting(database: any | null) {
  _db = database;
}

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function consumeEmailRateLimitBucket(input: {
  action: string;
  scope: string;
  windowStartedAt: Date;
  expiresAt: Date;
  limit: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  if (!Number.isInteger(input.limit) || input.limit < 1) throw new Error("Limite de e-mail inválido.");
  return db.transaction(async tx => {
    await tx.insert(emailRateLimitBuckets).values({
      action: input.action,
      scope: input.scope,
      windowStartedAt: input.windowStartedAt,
      requestCount: 0,
      expiresAt: input.expiresAt,
    }).onDuplicateKeyUpdate({ set: { expiresAt: sql`${emailRateLimitBuckets.expiresAt}` } });
    const result = await tx.update(emailRateLimitBuckets).set({
      requestCount: sql`${emailRateLimitBuckets.requestCount} + 1`,
      expiresAt: input.expiresAt,
    }).where(and(
      eq(emailRateLimitBuckets.action, input.action),
      eq(emailRateLimitBuckets.scope, input.scope),
      eq(emailRateLimitBuckets.windowStartedAt, input.windowStartedAt),
      sql`${emailRateLimitBuckets.requestCount} < ${input.limit}`,
    ));
    const packet = Array.isArray(result) ? result[0] : result;
    return Number((packet as { affectedRows?: number }).affectedRows ?? 0) > 0;
  });
}

export async function isEmailRateLimitBucketAvailable(input: {
  action: string;
  scope: string;
  windowStartedAt: Date;
  limit: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const row = (await db.select({ requestCount: emailRateLimitBuckets.requestCount })
    .from(emailRateLimitBuckets)
    .where(and(
      eq(emailRateLimitBuckets.action, input.action),
      eq(emailRateLimitBuckets.scope, input.scope),
      eq(emailRateLimitBuckets.windowStartedAt, input.windowStartedAt),
    ))
    .limit(1))[0];
  return Number(row?.requestCount ?? 0) < input.limit;
}

export async function deleteExpiredEmailRateLimitBuckets(now = new Date()) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.delete(emailRateLimitBuckets).where(lte(emailRateLimitBuckets.expiresAt, now));
  const packet = Array.isArray(result) ? result[0] : result;
  return Number((packet as { affectedRows?: number }).affectedRows ?? 0);
}

export type EmailSuppressionReason = "bounce" | "complaint" | "suppressed" | "manual";

const normalizeStoredEmail = (email: string) => email.trim().toLowerCase();

export async function isEmailSuppressed(email: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const suppression = await db.select({ id: emailSuppressions.id })
    .from(emailSuppressions)
    .where(and(eq(emailSuppressions.email, normalizeStoredEmail(email)), eq(emailSuppressions.active, true)))
    .limit(1);
  return Boolean(suppression[0]);
}

export async function isNewsletterSubscriberActive(publicationId: number, subscriberId: number, email: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const subscriber = await db.select({ id: newsletterSubscribers.id })
    .from(newsletterSubscribers)
    .where(and(
      eq(newsletterSubscribers.id, subscriberId),
      eq(newsletterSubscribers.publicationId, publicationId),
      eq(newsletterSubscribers.email, normalizeStoredEmail(email)),
      eq(newsletterSubscribers.status, "active"),
      isNotNull(newsletterSubscribers.consentedAt),
    ))
    .limit(1);
  return Boolean(subscriber[0]);
}

export async function recordResendWebhookEvent(input: {
  webhookEventId: string;
  eventType: string;
  providerEmailId?: string | null;
  recipientEmail?: string | null;
  category?: string | null;
  detail?: string | null;
  linkUrl?: string | null;
  occurredAt: Date;
  suppression?: { email: string; active: boolean; reason: EmailSuppressionReason; sourceId?: string | null };
}) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  let accepted = false;
  try {
    await db.transaction(async tx => {
    const existingEvent = await tx.select({ id: emailDeliveryEvents.id }).from(emailDeliveryEvents).where(eq(emailDeliveryEvents.webhookEventId, input.webhookEventId)).limit(1);
    if (existingEvent[0]) return;
    const recipientEmail = input.recipientEmail ? normalizeStoredEmail(input.recipientEmail) : null;
    await tx.insert(emailDeliveryEvents).values({
      webhookEventId: input.webhookEventId,
      eventType: input.eventType,
      providerEmailId: input.providerEmailId ?? null,
      recipientEmail,
      category: input.category?.slice(0, 100) || null,
      detail: input.detail?.slice(0, 500) || null,
      linkUrl: input.linkUrl?.slice(0, 4000) || null,
      occurredAt: input.occurredAt,
    });
    accepted = true;

    if (!input.suppression) return;
    const email = normalizeStoredEmail(input.suppression.email);
    const current = await tx.select({ suppressedAt: emailSuppressions.suppressedAt, releasedAt: emailSuppressions.releasedAt }).from(emailSuppressions).where(eq(emailSuppressions.email, email)).limit(1);
    const currentEventAt = current[0]?.releasedAt ?? current[0]?.suppressedAt;
    if (currentEventAt && currentEventAt > input.occurredAt) return;
    await tx.insert(emailSuppressions).values({
      email,
      reason: input.suppression.reason,
      sourceId: input.suppression.sourceId ?? null,
      active: input.suppression.active,
      suppressedAt: input.occurredAt,
      releasedAt: input.suppression.active ? null : input.occurredAt,
    }).onDuplicateKeyUpdate({ set: {
      reason: input.suppression.reason,
      sourceId: input.suppression.sourceId ?? null,
      active: input.suppression.active,
      suppressedAt: input.suppression.active ? input.occurredAt : sql`${emailSuppressions.suppressedAt}`,
      releasedAt: input.suppression.active ? null : input.occurredAt,
    } });
    if (input.suppression.active) await tx.update(newsletterSubscribers).set({ status: "suppressed" }).where(eq(newsletterSubscribers.email, email));
    });
  } catch (error) {
    if ((error as { code?: string }).code === "ER_DUP_ENTRY") return { accepted: false };
    throw error;
  }
  return { accepted };
}

export async function getPlatformEmailDeliverySnapshot(days = 30) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const since = new Date();
  since.setDate(since.getDate() - days);
  const [events, eventCounts, suppressions, suppressionTotals] = await Promise.all([
    db.select().from(emailDeliveryEvents).orderBy(desc(emailDeliveryEvents.occurredAt)).limit(40),
    db.select({ eventType: emailDeliveryEvents.eventType, total: count(emailDeliveryEvents.id) }).from(emailDeliveryEvents).where(gte(emailDeliveryEvents.occurredAt, since)).groupBy(emailDeliveryEvents.eventType),
    db.select().from(emailSuppressions).where(eq(emailSuppressions.active, true)).orderBy(desc(emailSuppressions.updatedAt)).limit(40),
    db.select({ total: count(emailSuppressions.id) }).from(emailSuppressions).where(eq(emailSuppressions.active, true)),
  ]);
  return { periodStart: since.toISOString(), events, eventCounts, suppressions, activeSuppressionTotal: suppressionTotals[0]?.total ?? 0 };
}

export async function deleteExpiredEmailDeliveryEvents(now = new Date(), retentionDays = 90) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const cutoff = new Date(now.getTime() - retentionDays * 24 * 60 * 60 * 1000);
  const result = await db.delete(emailDeliveryEvents).where(lte(emailDeliveryEvents.occurredAt, cutoff));
  const packet = Array.isArray(result) ? result[0] : result;
  return Number((packet as { affectedRows?: number }).affectedRows ?? 0);
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });

  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return result[0];
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select().from(users).where(eq(users.email, email.trim().toLowerCase())).limit(1);
  return result[0];
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();
const hashInvitationToken = (token: string) => createHash("sha256").update(token).digest("hex");

export type PlatformRole = "admin" | "support" | "finance";

export async function createPlatformUser(input: { name: string; email: string; role: PlatformRole }) {
  const normalizedEmail = normalizeEmail(input.email);
  const name = input.name.trim();
  if (name.length < 2) throw new Error("Informe o nome completo da pessoa.");
  const existing = await getUserByEmail(normalizedEmail);
  if (existing) throw new Error("Já existe um usuário com este e-mail.");
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.insert(users).values({
    openId: `local-${randomBytes(20).toString("hex")}`,
    email: normalizedEmail,
    name,
    loginMethod: "password",
    role: input.role,
    lastSignedIn: new Date(),
  });
  const created = await getUserByEmail(normalizedEmail);
  if (!created) throw new Error("Não foi possível criar o usuário da plataforma.");
  return { id: created.id, name: created.name, email: created.email, role: created.role, activationPending: !created.passwordHash };
}
export async function getOrCreateLocalUser(email: string, name: string | null = null) {
  const normalizedEmail = normalizeEmail(email);
  const existing = await getUserByEmail(normalizedEmail);
  if (existing) return existing;
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");

  await db.insert(users).values({
    openId: `local-${randomBytes(20).toString("hex")}`,
    email: normalizedEmail,
    name,
    loginMethod: "password",
    lastSignedIn: new Date(),
  });
  const created = await getUserByEmail(normalizedEmail);
  if (!created) throw new Error("Não foi possível preparar a pessoa convidada.");
  return created;
}

const passwordResetDurationMs = 30 * 60 * 1000;

export async function createPasswordResetToken(email: string, language: "pt-BR" | "en-US", options?: { allowPasswordless?: boolean; durationMs?: number }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const user = await getUserByEmail(email);
  if (!user || !user.email) return undefined;
  if (!options?.allowPasswordless && !user.passwordHash) return undefined;

  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashInvitationToken(token);
  const expiresAt = new Date(Date.now() + (options?.durationMs ?? passwordResetDurationMs));
  const reset = await db.transaction(async tx => {
    await tx.update(passwordResetTokens).set({ usedAt: new Date() }).where(and(eq(passwordResetTokens.userId, user.id), isNull(passwordResetTokens.usedAt)));
    await tx.insert(passwordResetTokens).values({ userId: user.id, tokenHash, language, expiresAt });
    return (await tx.select().from(passwordResetTokens).where(eq(passwordResetTokens.tokenHash, tokenHash)).limit(1))[0];
  });
  if (!reset) throw new Error("Não foi possível criar o pedido de recuperação.");
  return { reset, token, user };
}

export async function getPasswordResetByToken(token: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const tokenHash = hashInvitationToken(token);
  const rows = await db.select({ reset: passwordResetTokens, user: users }).from(passwordResetTokens).innerJoin(users, eq(passwordResetTokens.userId, users.id)).where(eq(passwordResetTokens.tokenHash, tokenHash)).limit(1);
  const resolved = rows[0];
  if (!resolved || resolved.reset.usedAt || resolved.reset.expiresAt.getTime() < Date.now()) return undefined;
  return resolved;
}

export async function resetLocalUserPassword(token: string, passwordHash: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const tokenHash = hashInvitationToken(token);
  return db.transaction(async tx => {
    const rows = await tx.select({ reset: passwordResetTokens, user: users }).from(passwordResetTokens).innerJoin(users, eq(passwordResetTokens.userId, users.id)).where(eq(passwordResetTokens.tokenHash, tokenHash)).limit(1);
    const resolved = rows[0];
    if (!resolved || resolved.reset.usedAt || resolved.reset.expiresAt.getTime() < Date.now()) throw new Error("Este link de recuperação é inválido, já foi utilizado ou expirou.");
    const passwordChangedAt = new Date();
    const consumed = await tx.update(passwordResetTokens).set({ usedAt: passwordChangedAt }).where(and(eq(passwordResetTokens.id, resolved.reset.id), isNull(passwordResetTokens.usedAt), gt(passwordResetTokens.expiresAt, passwordChangedAt)));
    if (!consumed[0]?.affectedRows) throw new Error("Este link de recuperação é inválido, já foi utilizado ou expirou.");
    await tx.update(users).set({ passwordHash, passwordChangedAt, loginMethod: "password", emailVerifiedAt: passwordChangedAt, lastSignedIn: passwordChangedAt }).where(eq(users.id, resolved.user.id));
    const updated = (await tx.select().from(users).where(eq(users.id, resolved.user.id)).limit(1))[0];
    if (!updated) throw new Error("Não foi possível atualizar a senha.");
    return updated;
  });
}

export async function markPasswordResetDelivered(resetId: number, emailDeliveryId: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.update(passwordResetTokens).set({ emailDeliveryId }).where(eq(passwordResetTokens.id, resetId));
}

const emailVerificationDurationMs = 24 * 60 * 60 * 1000;

async function createEmailVerificationTokenInTransaction(tx: any, userId: number, language: "pt-BR" | "en-US") {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashInvitationToken(token);
  const expiresAt = new Date(Date.now() + emailVerificationDurationMs);
  await tx.update(emailVerificationTokens).set({ usedAt: new Date() }).where(and(eq(emailVerificationTokens.userId, userId), isNull(emailVerificationTokens.usedAt)));
  await tx.insert(emailVerificationTokens).values({ userId, tokenHash, language, expiresAt });
  const verification = (await tx.select().from(emailVerificationTokens).where(eq(emailVerificationTokens.tokenHash, tokenHash)).limit(1))[0];
  if (!verification) throw new Error("Não foi possível criar a verificação do e-mail.");
  return { verification, token };
}

export async function createFreeAccountSignup(input: { name: string; email: string; passwordHash: string; accountName: string; accountSlug: string; language: "pt-BR" | "en-US" }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const email = normalizeEmail(input.email);
  const accountSlug = input.accountSlug.trim().toLowerCase();
  assertRootSlugIsAvailable(accountSlug);
  const freePlan = getPlanDefinition("free");

  return db.transaction(async tx => {
    const [existingUser, existingRoute] = await Promise.all([
      tx.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1),
      tx.select({ id: routeSlugs.id }).from(routeSlugs).where(eq(routeSlugs.slug, accountSlug)).limit(1),
    ]);
    if (existingUser[0]) throw new Error("Já existe uma conta com este e-mail. Entre para continuar.");
    if (existingRoute[0]) throw new Error("Este endereço já pertence a uma conta ou publicação.");

    const now = new Date();
    await tx.insert(users).values({ openId: `local-${randomBytes(20).toString("hex")}`, email, name: input.name.trim(), loginMethod: "password", passwordHash: input.passwordHash, passwordChangedAt: now, lastSignedIn: now });
    const user = (await tx.select().from(users).where(eq(users.email, email)).limit(1))[0];
    if (!user) throw new Error("Não foi possível criar sua conta.");

    await tx.insert(accounts).values({ name: input.accountName.trim(), slug: accountSlug, ownerUserId: user.id, status: "active" });
    const account = (await tx.select().from(accounts).where(eq(accounts.slug, accountSlug)).limit(1))[0];
    if (!account) throw new Error("Não foi possível criar o portfólio editorial.");

    await tx.insert(accountMembers).values({ accountId: account.id, userId: user.id, role: "owner" });
    await tx.insert(accountLicenses).values({ accountId: account.id, plan: "free", status: "active", publicationLimit: freePlan.publicationLimit, seatLimit: freePlan.seatLimit });
    await tx.insert(routeSlugs).values({ slug: accountSlug, kind: "account", accountId: account.id });
    await tx.insert(accountAuditEvents).values({ accountId: account.id, actorUserId: user.id, action: "account.signup", entityType: "account", entityId: account.id, summary: "Conta criada pelo cadastro aberto no plano free." });
    const { verification, token } = await createEmailVerificationTokenInTransaction(tx, user.id, input.language);
    return { user, account, verification, token };
  });
}

export async function createEmailVerificationToken(userId: number, language: "pt-BR" | "en-US") {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const user = (await db.select().from(users).where(eq(users.id, userId)).limit(1))[0];
  if (!user || !user.email || user.emailVerifiedAt) return undefined;
  const result = await db.transaction(tx => createEmailVerificationTokenInTransaction(tx, user.id, language));
  return { ...result, user };
}

export async function getEmailVerificationByToken(token: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const tokenHash = hashInvitationToken(token);
  const rows = await db.select({ verification: emailVerificationTokens, user: users }).from(emailVerificationTokens).innerJoin(users, eq(emailVerificationTokens.userId, users.id)).where(eq(emailVerificationTokens.tokenHash, tokenHash)).limit(1);
  const resolved = rows[0];
  if (!resolved || resolved.verification.usedAt || resolved.verification.expiresAt.getTime() < Date.now() || resolved.user.emailVerifiedAt) return undefined;
  return resolved;
}

export async function verifyUserEmail(token: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const tokenHash = hashInvitationToken(token);
  return db.transaction(async tx => {
    const rows = await tx.select({ verification: emailVerificationTokens, user: users }).from(emailVerificationTokens).innerJoin(users, eq(emailVerificationTokens.userId, users.id)).where(eq(emailVerificationTokens.tokenHash, tokenHash)).limit(1);
    const resolved = rows[0];
    const verifiedAt = new Date();
    if (!resolved || resolved.verification.usedAt || resolved.verification.expiresAt.getTime() < verifiedAt.getTime() || resolved.user.emailVerifiedAt) throw new Error("Este link de verificação é inválido, já foi utilizado ou expirou.");
    const consumed = await tx.update(emailVerificationTokens).set({ usedAt: verifiedAt }).where(and(eq(emailVerificationTokens.id, resolved.verification.id), isNull(emailVerificationTokens.usedAt), gt(emailVerificationTokens.expiresAt, verifiedAt)));
    if (!consumed[0]?.affectedRows) throw new Error("Este link de verificação é inválido, já foi utilizado ou expirou.");
    await tx.update(users).set({ emailVerifiedAt: verifiedAt }).where(eq(users.id, resolved.user.id));
    const user = (await tx.select().from(users).where(eq(users.id, resolved.user.id)).limit(1))[0];
    if (!user) throw new Error("Não foi possível confirmar o e-mail.");
    return user;
  });
}

export async function markEmailVerificationDelivered(verificationId: number, emailDeliveryId: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.update(emailVerificationTokens).set({ emailDeliveryId }).where(eq(emailVerificationTokens.id, verificationId));
}

export async function createAccountInvitation(input: {
  accountId: number;
  email: string;
  role: AccountRole;
  invitedByUserId: number;
  expiresAt: Date;
}) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashInvitationToken(token);
  const email = normalizeEmail(input.email);

  const invitation = await db.transaction(async tx => {
    const existingRows = await tx.select().from(accountInvitations).where(and(eq(accountInvitations.accountId, input.accountId), eq(accountInvitations.email, email))).orderBy(desc(accountInvitations.createdAt));
    const existing = existingRows.find(item => !item.acceptedAt && !item.revokedAt);
    if (existing) {
      await tx.update(accountInvitations).set({ role: input.role, tokenHash, invitedByUserId: input.invitedByUserId, expiresAt: input.expiresAt, emailDeliveryId: null }).where(eq(accountInvitations.id, existing.id));
      return (await tx.select().from(accountInvitations).where(eq(accountInvitations.id, existing.id)).limit(1))[0];
    }
    await tx.insert(accountInvitations).values({ ...input, email, tokenHash });
    return (await tx.select().from(accountInvitations).where(eq(accountInvitations.tokenHash, tokenHash)).limit(1))[0];
  });
  if (!invitation) throw new Error("Não foi possível criar o convite.");
  return { invitation, token };
}

export async function getAccountInvitationByToken(token: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const tokenHash = hashInvitationToken(token);
  const rows = await db.select({ invitation: accountInvitations, account: accounts }).from(accountInvitations).innerJoin(accounts, eq(accountInvitations.accountId, accounts.id)).where(eq(accountInvitations.tokenHash, tokenHash)).limit(1);
  const resolved = rows[0];
  if (!resolved || resolved.invitation.acceptedAt || resolved.invitation.revokedAt || resolved.invitation.expiresAt.getTime() < Date.now()) return undefined;
  return resolved;
}

export async function acceptAccountInvitation(token: string, passwordHash: string, name: string) {
  const resolved = await getAccountInvitationByToken(token);
  if (!resolved) throw new Error("Este convite é inválido, já foi utilizado ou expirou.");
  const user = await getOrCreateLocalUser(resolved.invitation.email, name);
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.transaction(async tx => {
    const current = (await tx.select().from(accountInvitations).where(eq(accountInvitations.id, resolved.invitation.id)).limit(1))[0];
    if (!current || current.acceptedAt || current.revokedAt || current.expiresAt.getTime() < Date.now()) throw new Error("Este convite não está mais disponível.");
    const passwordChangedAt = new Date();
    await tx.update(users).set({ passwordHash, passwordChangedAt, loginMethod: "password", emailVerifiedAt: passwordChangedAt, name: name.trim(), lastSignedIn: passwordChangedAt }).where(eq(users.id, user.id));
    await tx.insert(accountMembers).values({ accountId: current.accountId, userId: user.id, role: current.role }).onDuplicateKeyUpdate({ set: { role: current.role } });
    if (current.role === "owner") await tx.update(accounts).set({ ownerUserId: user.id }).where(eq(accounts.id, current.accountId));
    await tx.update(accountInvitations).set({ acceptedAt: new Date() }).where(eq(accountInvitations.id, current.id));
    await tx.insert(accountAuditEvents).values({ accountId: current.accountId, actorUserId: user.id, action: "account.invitation_accept", entityType: "account_invitation", entityId: current.id, summary: `Convite aceito por ${current.email}.` });
    const acceptedUser = (await tx.select().from(users).where(eq(users.id, user.id)).limit(1))[0];
    const account = (await tx.select().from(accounts).where(eq(accounts.id, current.accountId)).limit(1))[0];
    if (!acceptedUser || !account) throw new Error("Não foi possível concluir o aceite do convite.");
    return { user: acceptedUser, account };
  });
}

export async function markAccountInvitationDelivered(invitationId: number, emailDeliveryId: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.update(accountInvitations).set({ emailDeliveryId }).where(eq(accountInvitations.id, invitationId));
}

export async function ensureLocalSuperAdmin(input: { email: string; name: string; passwordHash: string }) {
  const user = await getOrCreateLocalUser(input.email, input.name);
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const passwordChangedAt = new Date();
  await db.update(users).set({
    role: "admin",
    name: input.name,
    loginMethod: "password",
    emailVerifiedAt: user.emailVerifiedAt ?? passwordChangedAt,
    ...(user.passwordHash ? {} : { passwordHash: input.passwordHash, passwordChangedAt }),
  }).where(eq(users.id, user.id));
  return getUserById(user.id);
}

export async function recordLocalSignIn(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.update(users).set({ lastSignedIn: new Date() }).where(eq(users.id, userId));
}

export type PublicationRole = "owner" | "editor" | "author";
export type AccountRole = "owner" | "admin" | "member";
const RESERVED_ROOT_SLUGS = new Set(["admin", "api", "billing", "login", "logout", "create-account", "accept-invitation", "verify-email", "reset-password", "unsubscribe", "health", "404", "preview", "p", "assets", "favicon.ico"]);
export type PublicationInput = {
  name: string;
  slug: string;
  description: string;
  logoUrl?: string | null;
  coverImageUrl?: string | null;
  customDomain?: string | null;
  theme?: string | null;
};
export type AccountInput = { name: string; slug: string; plan?: AccountPlan; publicationLimit?: number; seatLimit?: number };
export type AccountLicenseInput = { plan: AccountPlan; status: "trial" | "active" | "past_due" | "suspended" | "canceled"; publicationLimit: number; seatLimit: number; currentPeriodEndsAt?: Date | null };
export type AccountStatus = "active" | "suspended" | "archived";
export const ACCOUNT_DELETION_GRACE_DAYS = 30;

function assertRootSlugIsAvailable(slug: string) {
  if (RESERVED_ROOT_SLUGS.has(slug.toLowerCase())) throw new Error("Este endereço é reservado pela plataforma.");
}

export async function getAccountBySlug(slug: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select().from(accounts).where(eq(accounts.slug, slug)).limit(1);
  return result[0];
}

export async function getAccountMembership(accountSlug: string, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select({ account: accounts, role: accountMembers.role }).from(accountMembers).innerJoin(accounts, eq(accountMembers.accountId, accounts.id)).where(and(eq(accounts.slug, accountSlug), eq(accountMembers.userId, userId))).limit(1);
  return result[0];
}

export async function resolveRootRoute(slug: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const route = await db.select().from(routeSlugs).where(and(eq(routeSlugs.slug, slug), eq(routeSlugs.kind, "account"))).limit(1);
  if (!route[0]) return undefined;
  if (route[0].kind === "account" && route[0].accountId) {
    const account = await db.select().from(accounts).where(eq(accounts.id, route[0].accountId)).limit(1);
    return account[0] ? { kind: "account" as const, account: account[0] } : undefined;
  }
  return undefined;
}

export async function listAccountPublications(accountId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select().from(publications).where(eq(publications.accountId, accountId)).orderBy(asc(publications.name));
}

export async function getAccountLicense(accountId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select().from(accountLicenses).where(eq(accountLicenses.accountId, accountId)).limit(1);
  return result[0];
}

export async function updateAccountStatus(accountId: number, status: AccountStatus, actorUserId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.transaction(async tx => {
    await tx.update(accounts).set({ status, deletionRequestedAt: null, deletionScheduledFor: null, deletionRequestedByUserId: null }).where(eq(accounts.id, accountId));
    const updated = await tx.select().from(accounts).where(eq(accounts.id, accountId)).limit(1);
    if (!updated[0]) throw new Error("Conta não encontrada.");
    await tx.insert(accountAuditEvents).values({ accountId, actorUserId, action: "account.status_update", entityType: "account", entityId: accountId, summary: `Status da conta alterado para ${status}.` });
    return updated[0];
  });
}

export async function requestAccountDeletion(accountSlug: string, actorUserId: number, confirmation: string, now = new Date()) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  if (confirmation.trim() !== accountSlug) throw new Error("Digite o endereço exato da conta para confirmar o encerramento.");
  return db.transaction(async tx => {
    const rows = await tx.select({ account: accounts, role: accountMembers.role })
      .from(accounts)
      .innerJoin(accountMembers, and(eq(accountMembers.accountId, accounts.id), eq(accountMembers.userId, actorUserId)))
      .where(eq(accounts.slug, accountSlug))
      .limit(1)
      .for("update");
    const resolved = rows[0];
    if (!resolved || resolved.role !== "owner") throw new Error("Somente uma proprietária pode encerrar esta conta.");
    if (resolved.account.deletionScheduledFor) return resolved.account;
    if (resolved.account.status !== "active") throw new Error("A conta precisa estar ativa para iniciar o encerramento.");
    const deletionScheduledFor = new Date(now.getTime() + ACCOUNT_DELETION_GRACE_DAYS * 24 * 60 * 60 * 1000);
    await tx.update(accounts).set({ status: "archived", deletionRequestedAt: now, deletionScheduledFor, deletionRequestedByUserId: actorUserId }).where(eq(accounts.id, resolved.account.id));
    await tx.insert(accountAuditEvents).values({ accountId: resolved.account.id, actorUserId, action: "account.deletion_requested", entityType: "account", entityId: resolved.account.id, summary: `Exclusão definitiva agendada para ${deletionScheduledFor.toISOString()}.` });
    const updated = await tx.select().from(accounts).where(eq(accounts.id, resolved.account.id)).limit(1);
    if (!updated[0]) throw new Error("Conta não encontrada.");
    return updated[0];
  });
}

export async function cancelAccountDeletion(accountSlug: string, actorUserId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.transaction(async tx => {
    const rows = await tx.select({ account: accounts, role: accountMembers.role })
      .from(accounts)
      .innerJoin(accountMembers, and(eq(accountMembers.accountId, accounts.id), eq(accountMembers.userId, actorUserId)))
      .where(eq(accounts.slug, accountSlug))
      .limit(1)
      .for("update");
    const resolved = rows[0];
    if (!resolved || resolved.role !== "owner") throw new Error("Somente uma proprietária pode cancelar o encerramento desta conta.");
    if (!resolved.account.deletionScheduledFor) throw new Error("Esta conta não possui exclusão agendada.");
    await tx.update(accounts).set({ status: "active", deletionRequestedAt: null, deletionScheduledFor: null, deletionRequestedByUserId: null }).where(eq(accounts.id, resolved.account.id));
    await tx.insert(accountAuditEvents).values({ accountId: resolved.account.id, actorUserId, action: "account.deletion_canceled", entityType: "account", entityId: resolved.account.id, summary: "Exclusão definitiva cancelada durante a janela de recuperação." });
    const updated = await tx.select().from(accounts).where(eq(accounts.id, resolved.account.id)).limit(1);
    if (!updated[0]) throw new Error("Conta não encontrada.");
    return updated[0];
  });
}

export async function listAccountsDueForDeletion(now = new Date(), limit = 20) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ id: accounts.id, slug: accounts.slug, deletionScheduledFor: accounts.deletionScheduledFor })
    .from(accounts)
    .where(and(eq(accounts.status, "archived"), isNotNull(accounts.deletionScheduledFor), lte(accounts.deletionScheduledFor, now)))
    .orderBy(asc(accounts.deletionScheduledFor), asc(accounts.id))
    .limit(Math.max(1, Math.min(100, limit)));
}

export async function prepareImmediateAccountDeletion(accountSlug: string, actorUserId: number, confirmation: string, now = new Date()) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  if (confirmation.trim() !== accountSlug) throw new Error("Digite o endereço exato da conta para confirmar a exclusão definitiva.");
  return db.transaction(async tx => {
    const resolved = (await tx.select().from(accounts).where(eq(accounts.slug, accountSlug)).limit(1).for("update"))[0];
    if (!resolved) throw new Error("Conta não encontrada.");
    if (resolved.deletionScheduledFor) return resolved;
    await tx.update(accounts).set({ status: "archived", deletionRequestedAt: now, deletionScheduledFor: now, deletionRequestedByUserId: actorUserId }).where(eq(accounts.id, resolved.id));
    await tx.insert(accountAuditEvents).values({ accountId: resolved.id, actorUserId, action: "account.permanent_deletion_requested", entityType: "account", entityId: resolved.id, summary: "Exclusão definitiva imediata solicitada pela operação da plataforma." });
    return (await tx.select().from(accounts).where(eq(accounts.id, resolved.id)).limit(1))[0];
  });
}

export async function listAccountStripeSubscriptionsForCancellation(accountId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ providerSubscriptionId: publicationPaymentSubscriptions.providerSubscriptionId })
    .from(publicationPaymentSubscriptions)
    .innerJoin(publications, eq(publications.id, publicationPaymentSubscriptions.publicationId))
    .where(and(eq(publications.accountId, accountId), inArray(publicationPaymentSubscriptions.status, ["incomplete", "trialing", "active", "past_due", "unpaid", "paused"])));
}

export async function purgeAccountData(accountId: number, now = new Date(), options: { force?: boolean } = {}) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.transaction(async tx => {
    const due = await tx.select({ id: accounts.id, slug: accounts.slug, deletionScheduledFor: accounts.deletionScheduledFor })
      .from(accounts)
      .where(options.force
        ? eq(accounts.id, accountId)
        : and(eq(accounts.id, accountId), eq(accounts.status, "archived"), isNotNull(accounts.deletionScheduledFor), lte(accounts.deletionScheduledFor, now)))
      .limit(1)
      .for("update");
    if (!due[0]) return { purged: false as const, reason: "not_due" as const };

    const publicationRows = await tx.select({ id: publications.id }).from(publications).where(eq(publications.accountId, accountId));
    const publicationIds = publicationRows.map(row => row.id);
    if (publicationIds.length) {
      const [pathRows, contentRows] = await Promise.all([
        tx.select({ id: learningPaths.id }).from(learningPaths).where(inArray(learningPaths.publicationId, publicationIds)),
        tx.select({ id: contentItems.id }).from(contentItems).where(inArray(contentItems.publicationId, publicationIds)),
      ]);
      const pathIds = pathRows.map(row => row.id);
      const contentIds = contentRows.map(row => row.id);
      if (pathIds.length) await tx.delete(learningPathItems).where(inArray(learningPathItems.learningPathId, pathIds));
      if (contentIds.length) await tx.delete(contentRelations).where(or(inArray(contentRelations.sourceContentId, contentIds), inArray(contentRelations.targetContentId, contentIds)));

      await tx.delete(publicationWebhookDeliveries).where(inArray(publicationWebhookDeliveries.publicationId, publicationIds));
      await tx.delete(publicationWebhookEvents).where(inArray(publicationWebhookEvents.publicationId, publicationIds));
      await tx.delete(publicationWebhookEndpoints).where(inArray(publicationWebhookEndpoints.publicationId, publicationIds));
      await tx.delete(publicationApiKeys).where(inArray(publicationApiKeys.publicationId, publicationIds));
      await tx.delete(newsletterCampaignDeliveries).where(inArray(newsletterCampaignDeliveries.publicationId, publicationIds));
      await tx.delete(newsletterCampaigns).where(inArray(newsletterCampaigns.publicationId, publicationIds));
      await tx.delete(audienceSegmentMembers).where(inArray(audienceSegmentMembers.publicationId, publicationIds));
      await tx.delete(audienceSegments).where(inArray(audienceSegments.publicationId, publicationIds));
      await tx.delete(newsletterSubscriberPreferences).where(inArray(newsletterSubscriberPreferences.publicationId, publicationIds));
      await tx.delete(newsletterSubscribers).where(inArray(newsletterSubscribers.publicationId, publicationIds));
      await tx.delete(teamInterestLeads).where(inArray(teamInterestLeads.publicationId, publicationIds));
      await tx.delete(readerLibraryItems).where(inArray(readerLibraryItems.publicationId, publicationIds));
      await tx.delete(readerEntitlements).where(inArray(readerEntitlements.publicationId, publicationIds));
      await tx.delete(publicationPaymentSubscriptions).where(inArray(publicationPaymentSubscriptions.publicationId, publicationIds));
      await tx.delete(publicationAccessOffers).where(inArray(publicationAccessOffers.publicationId, publicationIds));
      await tx.delete(contentEvents).where(inArray(contentEvents.publicationId, publicationIds));
      await tx.delete(contentRevisions).where(inArray(contentRevisions.publicationId, publicationIds));
      await tx.delete(editorialNotes).where(inArray(editorialNotes.publicationId, publicationIds));
      await tx.delete(editorialReviews).where(inArray(editorialReviews.publicationId, publicationIds));
      await tx.delete(contentTemplates).where(inArray(contentTemplates.publicationId, publicationIds));
      await tx.delete(learningPaths).where(inArray(learningPaths.publicationId, publicationIds));
      await tx.delete(contentTags).where(inArray(contentTags.publicationId, publicationIds));
      await tx.delete(siteNavigationItems).where(inArray(siteNavigationItems.publicationId, publicationIds));
      await tx.delete(adminAuditEvents).where(inArray(adminAuditEvents.publicationId, publicationIds));
      await tx.delete(publicationAuthorProfiles).where(inArray(publicationAuthorProfiles.publicationId, publicationIds));
      await tx.delete(publicationMembers).where(inArray(publicationMembers.publicationId, publicationIds));
      await tx.delete(contentItems).where(inArray(contentItems.publicationId, publicationIds));
      await tx.delete(routeSlugs).where(inArray(routeSlugs.publicationId, publicationIds));
      await tx.delete(publications).where(inArray(publications.id, publicationIds));
    }
    await tx.delete(accountInvitations).where(eq(accountInvitations.accountId, accountId));
    await tx.delete(accountImpersonations).where(eq(accountImpersonations.accountId, accountId));
    await tx.delete(accountLicenses).where(eq(accountLicenses.accountId, accountId));
    await tx.delete(accountAuditEvents).where(eq(accountAuditEvents.accountId, accountId));
    await tx.delete(accountMembers).where(eq(accountMembers.accountId, accountId));
    await tx.delete(routeSlugs).where(eq(routeSlugs.accountId, accountId));
    await tx.delete(accounts).where(eq(accounts.id, accountId));
    return { purged: true as const, accountId, publicationCount: publicationIds.length };
  });
}

export async function listAccountMembers(accountId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ member: accountMembers, user: { id: users.id, name: users.name, email: users.email } }).from(accountMembers).innerJoin(users, eq(accountMembers.userId, users.id)).where(eq(accountMembers.accountId, accountId)).orderBy(asc(users.name), asc(users.email));
}

export async function updateAccountLicense(accountId: number, input: AccountLicenseInput, actorUserId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const definition = getPlanDefinition(input.plan);
  const effectiveInput = input.plan === "free"
    ? { ...input, publicationLimit: definition.publicationLimit, seatLimit: definition.seatLimit }
    : input;
  return db.transaction(async tx => {
    const [account, publicationTotal, memberTotal] = await Promise.all([
      tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, accountId)).limit(1),
      tx.select({ total: count(publications.id) }).from(publications).where(eq(publications.accountId, accountId)),
      tx.select({ total: count(accountMembers.id) }).from(accountMembers).where(eq(accountMembers.accountId, accountId)),
    ]);
    if (!account[0]) throw new Error("Conta não encontrada.");
    if (effectiveInput.publicationLimit < Number(publicationTotal[0]?.total ?? 0)) throw new Error("O limite de publicações não pode ficar abaixo do portfólio atual.");
    if (effectiveInput.seatLimit < Number(memberTotal[0]?.total ?? 0)) throw new Error("O limite de assentos não pode ficar abaixo da equipe atual.");
    await tx.insert(accountLicenses).values({ accountId, ...effectiveInput }).onDuplicateKeyUpdate({ set: effectiveInput });
    const updated = await tx.select().from(accountLicenses).where(eq(accountLicenses.accountId, accountId)).limit(1);
    await tx.insert(accountAuditEvents).values({ accountId, actorUserId, action: "account.license_update", entityType: "account_license", entityId: updated[0]?.id ?? null, summary: `Licença atualizada para o plano ${effectiveInput.plan}, com ${effectiveInput.publicationLimit} publicação(ões) e ${effectiveInput.seatLimit} assento(s).` });
    return updated[0];
  });
}

export async function assignAccountMemberRole(accountId: number, email: string, role: AccountRole, actorUserId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const normalizedEmail = email.trim().toLowerCase();
  return db.transaction(async tx => {
    const [account, user, license, memberTotal] = await Promise.all([
      tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, accountId)).limit(1),
      tx.select({ id: users.id, name: users.name, email: users.email }).from(users).where(eq(users.email, normalizedEmail)).limit(1),
      tx.select().from(accountLicenses).where(eq(accountLicenses.accountId, accountId)).limit(1),
      tx.select({ total: count(accountMembers.id) }).from(accountMembers).where(eq(accountMembers.accountId, accountId)),
    ]);
    if (!account[0]) throw new Error("Conta não encontrada.");
    if (!user[0]) throw new Error("Nenhuma pessoa existente foi encontrada com este e-mail.");
    const existing = await tx.select().from(accountMembers).where(and(eq(accountMembers.accountId, accountId), eq(accountMembers.userId, user[0].id))).limit(1);
    if (existing[0]?.role === "owner" && role !== "owner") {
      const ownerTotal = await tx.select({ total: count(accountMembers.id) }).from(accountMembers).where(and(eq(accountMembers.accountId, accountId), eq(accountMembers.role, "owner")));
      if (Number(ownerTotal[0]?.total ?? 0) <= 1) throw new Error("A conta precisa manter ao menos uma proprietária.");
    }
    if (!existing[0] && license[0] && Number(memberTotal[0]?.total ?? 0) >= license[0].seatLimit) throw new Error("O limite de assentos desta licença foi atingido.");
    await tx.insert(accountMembers).values({ accountId, userId: user[0].id, role }).onDuplicateKeyUpdate({ set: { role } });
    await tx.insert(accountAuditEvents).values({ accountId, actorUserId, action: "account.member_role_assign", entityType: "account_member", entityId: user[0].id, summary: `Papel ${role} atribuído a ${user[0].email ?? user[0].name ?? `pessoa #${user[0].id}`}.` });
    return { user: user[0], role };
  });
}

export async function listAccountAuditEvents(accountId: number, limit = 80) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ event: accountAuditEvents, actor: { id: users.id, name: users.name, email: users.email } }).from(accountAuditEvents).innerJoin(users, eq(accountAuditEvents.actorUserId, users.id)).where(eq(accountAuditEvents.accountId, accountId)).orderBy(desc(accountAuditEvents.createdAt)).limit(Math.min(Math.max(limit, 1), 200));
}

/** Acesso de suporte às contas expira sozinho após 8h; não há cron, o TTL é avaliado em cada verificação. */
export const IMPERSONATION_TTL_MS = 8 * 60 * 60 * 1000;

function impersonationSince() {
  return new Date(Date.now() - IMPERSONATION_TTL_MS);
}

export async function getActiveAccountImpersonation(accountId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select().from(accountImpersonations)
    .where(and(eq(accountImpersonations.accountId, accountId), eq(accountImpersonations.actorUserId, userId), isNull(accountImpersonations.endedAt), gte(accountImpersonations.startedAt, impersonationSince())))
    .orderBy(desc(accountImpersonations.startedAt)).limit(1);
  return result[0];
}

export async function getActiveAccountImpersonationForAccountSlug(accountSlug: string, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select({ impersonation: accountImpersonations }).from(accountImpersonations)
    .innerJoin(accounts, eq(accountImpersonations.accountId, accounts.id))
    .where(and(eq(accounts.slug, accountSlug), eq(accountImpersonations.actorUserId, userId), isNull(accountImpersonations.endedAt), gte(accountImpersonations.startedAt, impersonationSince())))
    .orderBy(desc(accountImpersonations.startedAt)).limit(1);
  return result[0]?.impersonation;
}

export async function getActiveAccountImpersonationForPublicationSlug(publicationSlug: string, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select({ impersonation: accountImpersonations }).from(accountImpersonations)
    .innerJoin(publications, eq(accountImpersonations.accountId, publications.accountId))
    .where(and(eq(publications.slug, publicationSlug), eq(accountImpersonations.actorUserId, userId), isNull(accountImpersonations.endedAt), gte(accountImpersonations.startedAt, impersonationSince())))
    .orderBy(desc(accountImpersonations.startedAt)).limit(1);
  return result[0]?.impersonation;
}

export async function getActiveImpersonationForUser(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select({ impersonation: accountImpersonations, account: accounts }).from(accountImpersonations)
    .innerJoin(accounts, eq(accountImpersonations.accountId, accounts.id))
    .where(and(eq(accountImpersonations.actorUserId, userId), isNull(accountImpersonations.endedAt), gte(accountImpersonations.startedAt, impersonationSince())))
    .orderBy(desc(accountImpersonations.startedAt)).limit(1);
  return result[0];
}

export async function startAccountImpersonation({ accountId, actorUserId }: { accountId: number; actorUserId: number }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.transaction(async tx => {
    await tx.update(accountImpersonations).set({ endedAt: new Date() }).where(and(eq(accountImpersonations.actorUserId, actorUserId), isNull(accountImpersonations.endedAt)));
    await tx.insert(accountImpersonations).values({ accountId, actorUserId });
    await tx.insert(accountAuditEvents).values({ accountId, actorUserId, action: "account.impersonation.start", entityType: "account", entityId: accountId, summary: "Acessou a conta em modo de suporte." });
  });
}

export async function stopAccountImpersonation(actorUserId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.transaction(async tx => {
    const active = await tx.select({ impersonation: accountImpersonations, accountSlug: accounts.slug })
      .from(accountImpersonations)
      .innerJoin(accounts, eq(accountImpersonations.accountId, accounts.id))
      .where(and(eq(accountImpersonations.actorUserId, actorUserId), isNull(accountImpersonations.endedAt)));
    if (!active.length) return [] as string[];
    const endedAt = new Date();
    await tx.update(accountImpersonations).set({ endedAt }).where(and(eq(accountImpersonations.actorUserId, actorUserId), isNull(accountImpersonations.endedAt)));
    for (const row of active) {
      await tx.insert(accountAuditEvents).values({ accountId: row.impersonation.accountId, actorUserId, action: "account.impersonation.stop", entityType: "account", entityId: row.impersonation.accountId, summary: "Encerrou o acesso de suporte à conta." });
    }
    return active.map(row => row.accountSlug);
  });
}

export async function listPlatformAccountAuditEvents(limit = 50) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ event: accountAuditEvents, account: { id: accounts.id, name: accounts.name, slug: accounts.slug }, actor: { id: users.id, name: users.name, email: users.email } }).from(accountAuditEvents).innerJoin(accounts, eq(accountAuditEvents.accountId, accounts.id)).innerJoin(users, eq(accountAuditEvents.actorUserId, users.id)).orderBy(desc(accountAuditEvents.createdAt)).limit(Math.min(Math.max(limit, 1), 200));
}

async function getAccountOverviewRows(where?: ReturnType<typeof eq>) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const base = db.select({ account: accounts, license: accountLicenses, owner: { id: users.id, name: users.name, email: users.email } }).from(accounts).leftJoin(accountLicenses, eq(accountLicenses.accountId, accounts.id)).leftJoin(users, eq(accounts.ownerUserId, users.id));
  const rows = await (where ? base.where(where) : base).orderBy(asc(accounts.name));
  const publicationCounts = await db.select({ accountId: publications.accountId, total: count(publications.id) }).from(publications).groupBy(publications.accountId);
  const memberCounts = await db.select({ accountId: accountMembers.accountId, total: count(accountMembers.id) }).from(accountMembers).groupBy(accountMembers.accountId);
  const publicationsByAccount = new Map(publicationCounts.map(item => [item.accountId, Number(item.total)]));
  const membersByAccount = new Map(memberCounts.map(item => [item.accountId, Number(item.total)]));
  return rows.map(item => ({ ...item, publicationCount: publicationsByAccount.get(item.account.id) ?? 0, memberCount: membersByAccount.get(item.account.id) ?? 0 }));
}

export async function listPlatformAccounts() {
  return getAccountOverviewRows();
}

type PlatformTrendPoint = {
  date: string;
  accounts: number;
  publications: number;
  members: number;
};

function dateKey(value: Date) {
  return value.toISOString().slice(0, 10);
}

function platformTrendRange(days: number, now: Date) {
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  const points = new Map<string, PlatformTrendPoint>();
  for (let offset = 0; offset < days; offset += 1) {
    const point = new Date(start);
    point.setUTCDate(start.getUTCDate() + offset);
    const date = dateKey(point);
    points.set(date, { date, accounts: 0, publications: 0, members: 0 });
  }
  return { start, points };
}

export async function getPlatformOperationsSnapshot(days = 30, now = new Date()) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const boundedDays = Math.min(Math.max(days, 7), 90);
  const { start, points } = platformTrendRange(boundedDays, now);
  const [accountsOverview, accountRows, publicationRows, memberRows, invitationRows, scheduleRows, auditRows] = await Promise.all([
    listPlatformAccounts(),
    db.select({ createdAt: accounts.createdAt }).from(accounts).where(gte(accounts.createdAt, start)),
    db.select({ createdAt: publications.createdAt }).from(publications).where(gte(publications.createdAt, start)),
    db.select({ createdAt: accountMembers.createdAt }).from(accountMembers).where(gte(accountMembers.createdAt, start)),
    db.select({ accountId: accountInvitations.accountId, acceptedAt: accountInvitations.acceptedAt, revokedAt: accountInvitations.revokedAt, expiresAt: accountInvitations.expiresAt }).from(accountInvitations),
    db.select({
      content: {
        id: contentItems.id,
        title: contentItems.title,
        slug: contentItems.slug,
        type: contentItems.type,
        scheduledFor: contentItems.scheduledFor,
        taskUid: contentItems.scheduleCronTaskUid,
        lastAttemptAt: contentItems.scheduleLastAttemptAt,
        failureCount: contentItems.scheduleFailureCount,
        lastError: contentItems.scheduleLastError,
      },
      publication: { id: publications.id, name: publications.name, slug: publications.slug },
      account: { id: accounts.id, name: accounts.name, slug: accounts.slug },
    }).from(contentItems).innerJoin(publications, eq(contentItems.publicationId, publications.id)).innerJoin(accounts, eq(publications.accountId, accounts.id)).where(eq(contentItems.status, "scheduled")).orderBy(asc(contentItems.scheduledFor), asc(contentItems.id)).limit(200),
    db.select({ event: accountAuditEvents, account: { id: accounts.id, name: accounts.name, slug: accounts.slug } }).from(accountAuditEvents).innerJoin(accounts, eq(accountAuditEvents.accountId, accounts.id)).where(gte(accountAuditEvents.createdAt, start)).orderBy(desc(accountAuditEvents.createdAt)).limit(400),
  ]);

  const addTrend = (rows: Array<{ createdAt: Date }>, key: keyof Omit<PlatformTrendPoint, "date">) => {
    rows.forEach(({ createdAt }) => {
      const point = points.get(dateKey(createdAt));
      if (point) point[key] += 1;
    });
  };
  addTrend(accountRows, "accounts");
  addTrend(publicationRows, "publications");
  addTrend(memberRows, "members");

  const pendingInvitations = new Map<number, number>();
  invitationRows.forEach((invitation) => {
    if (!invitation.acceptedAt && !invitation.revokedAt && invitation.expiresAt.getTime() > now.getTime()) {
      pendingInvitations.set(invitation.accountId, (pendingInvitations.get(invitation.accountId) ?? 0) + 1);
    }
  });
  const schedulesByAccount = new Map<number, { upcoming: number; overdue: number; failed: number }>();
  const schedule = scheduleRows.map((row) => {
    const state = row.content.lastError ? "failed" as const : row.content.scheduledFor && row.content.scheduledFor.getTime() <= now.getTime() ? "overdue" as const : "upcoming" as const;
    const accountSchedule = schedulesByAccount.get(row.account.id) ?? { upcoming: 0, overdue: 0, failed: 0 };
    accountSchedule[state] += 1;
    schedulesByAccount.set(row.account.id, accountSchedule);
    return { ...row, state };
  });
  const latestActivity = new Map<number, Date>();
  auditRows.forEach(({ account, event }) => {
    if (!latestActivity.has(account.id)) latestActivity.set(account.id, event.createdAt);
  });
  const health = accountsOverview.map((item) => {
    const scheduleHealth = schedulesByAccount.get(item.account.id) ?? { upcoming: 0, overdue: 0, failed: 0 };
    const signals: Array<{ level: "attention" | "critical"; label: string }> = [];
    if (item.account.status !== "active") signals.push({ level: "critical", label: `Conta ${item.account.status}` });
    if (item.license && ["past_due", "suspended", "canceled"].includes(item.license.status)) signals.push({ level: item.license.status === "past_due" ? "attention" : "critical", label: `Licença ${item.license.status}` });
    if (item.license && item.publicationCount >= item.license.publicationLimit) signals.push({ level: "attention", label: "Limite de publicações atingido" });
    if (item.license && item.memberCount >= item.license.seatLimit) signals.push({ level: "attention", label: "Limite de assentos atingido" });
    if (scheduleHealth.failed) signals.push({ level: "critical", label: `${scheduleHealth.failed} falha(s) de agenda` });
    else if (scheduleHealth.overdue) signals.push({ level: "attention", label: `${scheduleHealth.overdue} publicação(ões) atrasada(s)` });
    if (pendingInvitations.get(item.account.id)) signals.push({ level: "attention", label: `${pendingInvitations.get(item.account.id)} convite(s) pendente(s)` });
    return {
      ...item,
      latestActivityAt: latestActivity.get(item.account.id) ?? null,
      pendingInvitations: pendingInvitations.get(item.account.id) ?? 0,
      schedule: scheduleHealth,
      health: signals.some((signal) => signal.level === "critical") ? "critical" as const : signals.length ? "attention" as const : "healthy" as const,
      signals,
    };
  });
  return {
    generatedAt: now,
    rangeDays: boundedDays,
    trends: Array.from(points.values()),
    health,
    schedule,
    scheduleSummary: schedule.reduce((summary, item) => ({ ...summary, [item.state]: summary[item.state] + 1 }), { upcoming: 0, overdue: 0, failed: 0 }),
  };
}

export async function listAccountsForUser(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const memberships = await db.select({ accountId: accountMembers.accountId, role: accountMembers.role }).from(accountMembers).where(eq(accountMembers.userId, userId));
  if (!memberships.length) return [];
  const overviews = await getAccountOverviewRows(inArray(accounts.id, memberships.map(item => item.accountId)));
  const roles = new Map(memberships.map(item => [item.accountId, item.role]));
  return overviews.map(item => ({ ...item, role: roles.get(item.account.id)! }));
}

export async function createAccount(input: AccountInput, ownerUserId: number, actorUserId = ownerUserId) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.transaction(async tx => {
    assertRootSlugIsAvailable(input.slug);
    const reserved = await tx.select({ id: routeSlugs.id }).from(routeSlugs).where(eq(routeSlugs.slug, input.slug)).limit(1);
    if (reserved[0]) throw new Error("Este endereço já pertence a uma conta ou publicação.");
    await tx.insert(accounts).values({ name: input.name, slug: input.slug, ownerUserId, status: "active" });
    const created = await tx.select().from(accounts).where(eq(accounts.slug, input.slug)).limit(1);
    if (!created[0]) throw new Error("Não foi possível criar a conta.");
    await tx.insert(accountMembers).values({ accountId: created[0].id, userId: ownerUserId, role: "owner" });
    const plan = input.plan ?? "starter";
    const definition = getPlanDefinition(plan);
    await tx.insert(accountLicenses).values({ accountId: created[0].id, plan, status: plan === "free" ? "active" : "trial", publicationLimit: plan === "free" ? definition.publicationLimit : input.publicationLimit ?? definition.publicationLimit, seatLimit: plan === "free" ? definition.seatLimit : input.seatLimit ?? definition.seatLimit });
    await tx.insert(routeSlugs).values({ slug: input.slug, kind: "account", accountId: created[0].id });
    await tx.insert(accountAuditEvents).values({ accountId: created[0].id, actorUserId, action: "account.create", entityType: "account", entityId: created[0].id, summary: `Conta criada com o plano ${plan}.` });
    return created[0];
  });
}

export async function getPublicationBySlug(slug: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const routed = await db.select({ publicationId: routeSlugs.publicationId }).from(routeSlugs).where(and(eq(routeSlugs.slug, slug), eq(routeSlugs.kind, "publication"))).limit(1);
  if (routed[0]?.publicationId) {
    const publication = await db.select({ publication: publications }).from(publications).innerJoin(accounts, eq(accounts.id, publications.accountId)).where(and(eq(publications.id, routed[0].publicationId), eq(accounts.status, "active"))).limit(1);
    return publication[0]?.publication;
  }
  const result = await db.select({ publication: publications }).from(publications).innerJoin(accounts, eq(accounts.id, publications.accountId)).where(and(eq(publications.slug, slug), eq(accounts.status, "active"))).limit(2);
  return result.length === 1 ? result[0].publication : undefined;
}

export function publicationRouteSlug(accountSlug: string, publicationSlug: string) {
  return `${accountSlug}--${publicationSlug}`;
}

export async function getPublicationByAccountAndSlug(accountSlug: string, publicationSlug: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select({ publication: publications, account: accounts }).from(publications).innerJoin(accounts, eq(publications.accountId, accounts.id)).where(and(eq(accounts.slug, accountSlug), eq(accounts.status, "active"), eq(publications.slug, publicationSlug))).limit(1);
  return result[0];
}

export async function getPublicationByCustomDomain(domain: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select({ publication: publications }).from(publications).innerJoin(accounts, eq(accounts.id, publications.accountId)).where(and(eq(publications.customDomain, domain), eq(accounts.status, "active"))).limit(1);
  return result[0]?.publication;
}

export async function listPublicationsForUser(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ publication: publications, role: publicationMembers.role })
    .from(publicationMembers)
    .innerJoin(publications, eq(publicationMembers.publicationId, publications.id))
    .where(eq(publicationMembers.userId, userId))
    .orderBy(asc(publications.name));
}

export async function getPublicationMembership(publicationSlug: string, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select({ publication: publications, role: publicationMembers.role })
    .from(publicationMembers)
    .innerJoin(publications, eq(publicationMembers.publicationId, publications.id))
    .where(and(eq(publications.slug, publicationSlug), eq(publicationMembers.userId, userId)))
    .limit(1);
  return result[0];
}

export async function listPublicationMembers(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ member: publicationMembers, user: { id: users.id, name: users.name, email: users.email } }).from(publicationMembers).innerJoin(users, eq(publicationMembers.userId, users.id)).where(eq(publicationMembers.publicationId, publicationId)).orderBy(asc(users.name), asc(users.email));
}

export async function assignPublicationMemberRole(publicationId: number, email: string, role: "owner" | "editor" | "author") {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const normalizedEmail = email.trim().toLowerCase();
  return db.transaction(async (tx) => {
    const user = await tx.select({ id: users.id, name: users.name, email: users.email }).from(users).where(eq(users.email, normalizedEmail)).limit(1);
    if (!user[0]) throw new Error("Nenhuma conta existente foi encontrada com este e-mail.");
    const existing = await tx.select().from(publicationMembers).where(and(eq(publicationMembers.publicationId, publicationId), eq(publicationMembers.userId, user[0].id))).limit(1);
    if (existing[0]?.role === "owner" && role !== "owner") {
      const owners = await tx.select({ id: publicationMembers.id }).from(publicationMembers).where(and(eq(publicationMembers.publicationId, publicationId), eq(publicationMembers.role, "owner")));
      if (owners.length <= 1) throw new Error("A publicação precisa manter ao menos uma proprietária.");
    }
    await tx.insert(publicationMembers).values({ publicationId, userId: user[0].id, role }).onDuplicateKeyUpdate({ set: { role } });
    return { user: user[0], role };
  });
}

export async function createPublication(input: PublicationInput, accountId: number, ownerUserId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.transaction(async tx => {
    const [account, license, existingPublication, publicationCount] = await Promise.all([
      tx.select().from(accounts).where(eq(accounts.id, accountId)).limit(1),
      tx.select().from(accountLicenses).where(eq(accountLicenses.accountId, accountId)).limit(1),
      tx.select({ id: publications.id }).from(publications).where(and(eq(publications.accountId, accountId), eq(publications.slug, input.slug))).limit(1),
      tx.select({ total: count(publications.id) }).from(publications).where(eq(publications.accountId, accountId)),
    ]);
    if (!account[0] || account[0].status !== "active") throw new Error("A conta selecionada não está ativa.");
    if (existingPublication[0]) throw new Error("Esta conta já possui uma publicação com esse endereço.");
    if (license[0] && Number(publicationCount[0]?.total ?? 0) >= license[0].publicationLimit) throw new Error("O limite de publicações desta licença foi atingido.");
    await tx.insert(publications).values({ ...input, accountId, logoUrl: input.logoUrl || null, coverImageUrl: input.coverImageUrl || null, customDomain: input.customDomain || null, theme: input.theme || null, ownerUserId });
    const publication = await tx.select().from(publications).where(and(eq(publications.accountId, accountId), eq(publications.slug, input.slug))).limit(1);
    if (!publication[0]) throw new Error("Não foi possível criar a publicação.");
    await tx.insert(publicationMembers).values({ publicationId: publication[0].id, userId: ownerUserId, role: "owner" });
    await tx.insert(siteNavigationItems).values(DEFAULT_NAVIGATION_ITEMS.map(item => ({ ...item, publicationId: publication[0].id })));
    await tx.insert(routeSlugs).values({ slug: publicationRouteSlug(account[0].slug, publication[0].slug), kind: "publication", publicationId: publication[0].id });
    return publication[0];
  });
}

export async function updatePublication(publicationId: number, input: PublicationInput) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.update(publications).set({ name: input.name, description: input.description, logoUrl: input.logoUrl || null, coverImageUrl: input.coverImageUrl || null, customDomain: input.customDomain || null, theme: input.theme || null }).where(eq(publications.id, publicationId));
  const updated = await db.select().from(publications).where(eq(publications.id, publicationId)).limit(1);
  return updated[0];
}

export async function createNewsletterSubscriber(publicationId: number, input: { email: string; source: string; consentSource: string }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const email = normalizeStoredEmail(input.email);
  if (await isEmailSuppressed(email)) return { status: "suppressed" as const, subscriberId: null };

  const existing = await db
    .select({ id: newsletterSubscribers.id, status: newsletterSubscribers.status })
    .from(newsletterSubscribers)
    .where(and(eq(newsletterSubscribers.publicationId, publicationId), eq(newsletterSubscribers.email, email)))
    .limit(1);

  if (existing.length > 0) {
    if (existing[0]?.status === "unsubscribed" || existing[0]?.status === "suppressed") {
      await db
        .update(newsletterSubscribers)
        .set({ status: "active", source: input.source, consentedAt: new Date(), consentSource: input.consentSource })
        .where(eq(newsletterSubscribers.id, existing[0].id));
      return { status: "reactivated" as const, subscriberId: existing[0].id };
    }
    await db.update(newsletterSubscribers).set({ consentedAt: new Date(), consentSource: input.consentSource }).where(eq(newsletterSubscribers.id, existing[0].id));
    return { status: "existing" as const, subscriberId: existing[0].id };
  }

  await db.insert(newsletterSubscribers).values({ publicationId, email, source: input.source, consentedAt: new Date(), consentSource: input.consentSource });
  const created = await db.select({ id: newsletterSubscribers.id }).from(newsletterSubscribers).where(and(eq(newsletterSubscribers.publicationId, publicationId), eq(newsletterSubscribers.email, email))).limit(1);
  if (!created[0]) throw new Error("Não foi possível registrar a inscrição.");
  return { status: "created" as const, subscriberId: created[0].id };
}

export async function createTeamInterestLead(publicationId: number, input: {
  name: string;
  email: string;
  company: string;
  teamSize: string;
  challenge?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");

  await db.insert(teamInterestLeads).values({
    ...input,
    publicationId,
    challenge: input.challenge || null,
  });

  return { success: true as const };
}

export async function createPublicationContentEvent(publicationId: number, contentItemId: number, eventType: "view" | "related_open" | "library_save", sessionKey?: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const content = await db.select({ id: contentItems.id }).from(contentItems).where(and(eq(contentItems.id, contentItemId), eq(contentItems.publicationId, publicationId), eq(contentItems.status, "published"))).limit(1);
  if (!content[0]) throw new Error("Conteúdo não encontrado nesta publicação.");
  await db.insert(contentEvents).values({ publicationId, contentItemId, eventType, sessionKey: sessionKey || null });
  return { success: true };
}

export async function getPublicationEditorialAnalytics(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const rows = await db.select({ contentItemId: contentEvents.contentItemId, eventType: contentEvents.eventType, eventCount: count(contentEvents.id) }).from(contentEvents).where(eq(contentEvents.publicationId, publicationId)).groupBy(contentEvents.contentItemId, contentEvents.eventType);
  const contentIds = Array.from(new Set(rows.map((row) => row.contentItemId)));
  const content = contentIds.length ? await db.select({ id: contentItems.id, title: contentItems.title, type: contentItems.type, slug: contentItems.slug }).from(contentItems).where(and(eq(contentItems.publicationId, publicationId), inArray(contentItems.id, contentIds))) : [];
  const contentById = new Map(content.map((item) => [item.id, item]));
  const totals = { views: 0, relatedOpens: 0, librarySaves: 0 };
  const metricsByContent = new Map<number, { views: number; relatedOpens: number; librarySaves: number }>();
  for (const row of rows) {
    const metric = metricsByContent.get(row.contentItemId) ?? { views: 0, relatedOpens: 0, librarySaves: 0 };
    const eventCount = Number(row.eventCount);
    if (row.eventType === "view") { metric.views += eventCount; totals.views += eventCount; }
    if (row.eventType === "related_open") { metric.relatedOpens += eventCount; totals.relatedOpens += eventCount; }
    if (row.eventType === "library_save") { metric.librarySaves += eventCount; totals.librarySaves += eventCount; }
    metricsByContent.set(row.contentItemId, metric);
  }
  const topContent = Array.from(metricsByContent.entries()).map(([contentItemId, metrics]) => ({ content: contentById.get(contentItemId), ...metrics, actionCount: metrics.relatedOpens + metrics.librarySaves, actionRate: metrics.views ? Number(((metrics.relatedOpens + metrics.librarySaves) / metrics.views).toFixed(4)) : 0, librarySaveRate: metrics.views ? Number((metrics.librarySaves / metrics.views).toFixed(4)) : 0 })).filter((entry): entry is { content: { id: number; title: string; type: "news" | "guide" | "workflow"; slug: string }; views: number; relatedOpens: number; librarySaves: number; actionCount: number; actionRate: number; librarySaveRate: number } => Boolean(entry.content)).sort((left, right) => right.actionCount - left.actionCount || right.views - left.views || right.librarySaves - left.librarySaves).slice(0, 24);
  const paths = await db.select({ id: learningPaths.id, title: learningPaths.title, slug: learningPaths.slug, status: learningPaths.status }).from(learningPaths).where(eq(learningPaths.publicationId, publicationId));
  const pathIds = paths.map((path) => path.id);
  const pathItems = pathIds.length ? await db.select({ learningPathId: learningPathItems.learningPathId, contentItemId: learningPathItems.contentItemId }).from(learningPathItems).innerJoin(contentItems, eq(learningPathItems.contentItemId, contentItems.id)).where(and(inArray(learningPathItems.learningPathId, pathIds), eq(contentItems.publicationId, publicationId))) : [];
  const contentIdsByPath = new Map<number, number[]>();
  for (const pathItem of pathItems) contentIdsByPath.set(pathItem.learningPathId, [...(contentIdsByPath.get(pathItem.learningPathId) ?? []), pathItem.contentItemId]);
  const pathMetrics = paths.map((path) => {
    const uniqueContentIds = Array.from(new Set(contentIdsByPath.get(path.id) ?? []));
    const metrics = uniqueContentIds.reduce((current, contentItemId) => {
      const contentMetrics = metricsByContent.get(contentItemId) ?? { views: 0, relatedOpens: 0, librarySaves: 0 };
      return { views: current.views + contentMetrics.views, relatedOpens: current.relatedOpens + contentMetrics.relatedOpens, librarySaves: current.librarySaves + contentMetrics.librarySaves };
    }, { views: 0, relatedOpens: 0, librarySaves: 0 });
    const actionCount = metrics.relatedOpens + metrics.librarySaves;
    return { path, contentCount: uniqueContentIds.length, ...metrics, actionCount, actionRate: metrics.views ? Number((actionCount / metrics.views).toFixed(4)) : 0 };
  }).sort((left, right) => right.actionCount - left.actionCount || right.views - left.views || right.contentCount - left.contentCount).slice(0, 24);
  const actionCount = totals.relatedOpens + totals.librarySaves;
  return { totals, funnel: { viewEvents: totals.views, relatedOpenEvents: totals.relatedOpens, librarySaveEvents: totals.librarySaves, actionEvents: actionCount, actionRate: totals.views ? Number((actionCount / totals.views).toFixed(4)) : 0, librarySaveRate: totals.views ? Number((totals.librarySaves / totals.views).toFixed(4)) : 0 }, topContent, pathMetrics };
}

export type ContentInput = {
  type: "news" | "guide" | "workflow";
  status: "draft" | "scheduled" | "published" | "archived";
  accessLevel: "public" | "member" | "pro";
  title: string;
  slug: string;
  summary: string;
  body: string;
  richContent: string;
  category: string;
  tools: string;
  level: string;
  duration: string;
  artifact: string;
  promptContent: string;
  skillContent: string;
  toolOptions: string;
  tags: string;
  qaChecklist: string;
  featured: boolean;
  scheduledFor?: Date | null;
};

export type LearningPathInput = {
  title: string;
  slug: string;
  summary: string;
  category: string;
  level: string;
  estimatedDuration: string;
  coverImageUrl?: string | null;
  status: "draft" | "published";
  featured: boolean;
  items: Array<{ contentItemId: number; note?: string | null }>;
};

export type ContentRelationInput = {
  sourceContentId: number;
  targets: Array<{ targetContentId: number; relationType: "next" | "deepens" | "implements" }>;
};

function tagSlug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function parseContentTags(value: string) {
  const seen = new Set<string>();
  return value.split(",").map((tag) => tag.trim().replace(/\s+/g, " ")).filter((tag) => {
    const key = tag.toLocaleLowerCase("pt-BR");
    if (!tag || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function listContentTags() {
  return [] as Array<typeof contentTags.$inferSelect>;
}

export async function createContentTag(input: { name: string; group: string }) {
  void input;
  throw new Error("Use o catálogo contextual da publicação selecionada.");
}

export async function serializeCatalogTags(value: string) {
  const requested = parseContentTags(value);
  if (!requested.length) return "";
  const catalog = await listContentTags();
  const known = new Map(catalog.map((tag) => [tag.name.toLocaleLowerCase("pt-BR"), tag.name]));
  const unknown = requested.find((tag) => !known.has(tag.toLocaleLowerCase("pt-BR")));
  if (unknown) throw new Error(`A tag “${unknown}” não pertence ao catálogo.`);
  return requested.map((tag) => known.get(tag.toLocaleLowerCase("pt-BR"))!).join(", ");
}

export async function listPublicationContentTags(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select().from(contentTags).where(eq(contentTags.publicationId, publicationId)).orderBy(asc(contentTags.group), asc(contentTags.name));
}

export async function createPublicationContentTag(publicationId: number, input: { name: string; group: string }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const name = input.name.trim().replace(/\s+/g, " ");
  const slug = tagSlug(name);
  const existing = await db.select({ id: contentTags.id }).from(contentTags).where(and(eq(contentTags.publicationId, publicationId), or(eq(contentTags.name, name), eq(contentTags.slug, slug)))).limit(1);
  if (existing.length) throw new Error("Esta tag já existe no catálogo deste blog.");
  await db.insert(contentTags).values({ publicationId, name, slug, group: input.group.trim() });
  return { success: true as const };
}

export async function serializePublicationCatalogTags(publicationId: number, value: string) {
  const requested = parseContentTags(value);
  if (!requested.length) return "";
  const catalog = await listPublicationContentTags(publicationId);
  const known = new Map(catalog.map((tag) => [tag.name.toLocaleLowerCase("pt-BR"), tag.name]));
  const unknown = requested.find((tag) => !known.has(tag.toLocaleLowerCase("pt-BR")));
  if (unknown) throw new Error(`A tag “${unknown}” não pertence ao catálogo deste blog.`);
  return requested.map((tag) => known.get(tag.toLocaleLowerCase("pt-BR"))!).join(", ");
}

export async function listPublishedContent(type?: ContentInput["type"], category?: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");

  const conditions = [eq(contentItems.status, "published")];
  if (type) conditions.push(eq(contentItems.type, type));
  if (category) conditions.push(eq(contentItems.category, category));
  const where = and(...conditions);
  return db.select().from(contentItems).where(where).orderBy(desc(contentItems.featured), desc(contentItems.publishedAt));
}

export async function getPublishedContentBySlug(slug: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db
    .select()
    .from(contentItems)
    .where(and(eq(contentItems.slug, slug), eq(contentItems.status, "published")))
    .limit(1);
  return result[0];
}

export async function listPublicationContent(publicationId: number, type?: ContentInput["type"], category?: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const conditions = [eq(contentItems.publicationId, publicationId), eq(contentItems.status, "published"), eq(contentItems.accessLevel, "public")];
  if (type) conditions.push(eq(contentItems.type, type));
  if (category) conditions.push(eq(contentItems.category, category));
  return db.select().from(contentItems).where(and(...conditions)).orderBy(desc(contentItems.featured), desc(contentItems.publishedAt));
}

export async function getPublicationTagArchive(publicationId: number, tagSlug: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const tag = await db.select().from(contentTags).where(and(eq(contentTags.publicationId, publicationId), eq(contentTags.slug, tagSlug))).limit(1);
  if (!tag[0]) return undefined;
  const target = tag[0].name.toLocaleLowerCase("pt-BR");
  const content = (await listPublicationContent(publicationId)).filter((item) => parseContentTags(item.tags).some((name) => name.toLocaleLowerCase("pt-BR") === target));
  return { tag: tag[0], content };
}

async function canReaderAccessContent(publicationId: number, userId: number | undefined, accessLevel: "public" | "member" | "pro", isSystemAdmin = false) {
  if (accessLevel === "public") return true;
  if (accessLevel === "member") return Boolean(userId || isSystemAdmin);
  if (!userId && !isSystemAdmin) return false;
  if (isSystemAdmin) return true;
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const entitlement = await db.select({ id: readerEntitlements.id }).from(readerEntitlements).where(and(eq(readerEntitlements.publicationId, publicationId), eq(readerEntitlements.userId, userId!), eq(readerEntitlements.status, "active"), eq(readerEntitlements.level, "pro"), or(isNull(readerEntitlements.expiresAt), gt(readerEntitlements.expiresAt, new Date())))).limit(1);
  return Boolean(entitlement[0]);
}

export async function getPublicationContentBySlug(publicationId: number, slug: string, userId?: number, isSystemAdmin = false) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select().from(contentItems).where(and(eq(contentItems.publicationId, publicationId), eq(contentItems.slug, slug), eq(contentItems.status, "published"))).limit(1);
  if (!result[0]) return undefined;
  return (await canReaderAccessContent(publicationId, userId, result[0].accessLevel, isSystemAdmin)) ? result[0] : undefined;
}

export async function getPublicationContentAccessPreview(publicationId: number, slug: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select({ title: contentItems.title, summary: contentItems.summary, slug: contentItems.slug, accessLevel: contentItems.accessLevel }).from(contentItems).where(and(eq(contentItems.publicationId, publicationId), eq(contentItems.slug, slug), eq(contentItems.status, "published"))).limit(1);
  return result[0];
}

export async function listPublicationDiscoverableContent(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select().from(contentItems).where(and(eq(contentItems.publicationId, publicationId), eq(contentItems.status, "published"), eq(contentItems.accessLevel, "public"), eq(contentItems.noIndex, false))).orderBy(desc(contentItems.publishedAt));
}

export async function listReaderLibraryItems(publicationId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ library: readerLibraryItems, content: contentItems }).from(readerLibraryItems).innerJoin(contentItems, eq(readerLibraryItems.contentItemId, contentItems.id)).where(and(eq(readerLibraryItems.publicationId, publicationId), eq(readerLibraryItems.userId, userId), eq(contentItems.publicationId, publicationId))).orderBy(desc(readerLibraryItems.updatedAt));
}

export async function updateReaderLibraryItemStatus(publicationId: number, userId: number, contentItemId: number, status: "saved" | "reading" | "completed") {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.update(readerLibraryItems).set({ status }).where(and(eq(readerLibraryItems.publicationId, publicationId), eq(readerLibraryItems.userId, userId), eq(readerLibraryItems.contentItemId, contentItemId)));
  if (!result[0]?.affectedRows) throw new Error("Este item não pertence à sua biblioteca nesta publicação.");
  return { success: true as const, status };
}

export async function listPublicationApiKeys(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ id: publicationApiKeys.id, label: publicationApiKeys.label, keyPrefix: publicationApiKeys.keyPrefix, status: publicationApiKeys.status, expiresAt: publicationApiKeys.expiresAt, lastUsedAt: publicationApiKeys.lastUsedAt, createdAt: publicationApiKeys.createdAt, createdByUserId: publicationApiKeys.createdByUserId }).from(publicationApiKeys).where(eq(publicationApiKeys.publicationId, publicationId)).orderBy(desc(publicationApiKeys.createdAt));
}

export async function createPublicationApiKey(publicationId: number, createdByUserId: number, input: { label: string; expiresAt?: Date | null }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const entropy = randomBytes(24).toString("base64url");
  const secret = `trama_pk_${entropy}`;
  const keyPrefix = secret.slice(0, 22);
  const secretHash = createHash("sha256").update(secret).digest("hex");
  await db.insert(publicationApiKeys).values({ publicationId, createdByUserId, label: input.label, keyPrefix, secretHash, expiresAt: input.expiresAt ?? null });
  const created = await db.select({ id: publicationApiKeys.id, label: publicationApiKeys.label, keyPrefix: publicationApiKeys.keyPrefix, status: publicationApiKeys.status, expiresAt: publicationApiKeys.expiresAt, createdAt: publicationApiKeys.createdAt }).from(publicationApiKeys).where(and(eq(publicationApiKeys.publicationId, publicationId), eq(publicationApiKeys.keyPrefix, keyPrefix))).limit(1);
  return { apiKey: created[0], secret };
}

export async function revokePublicationApiKey(publicationId: number, keyId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.update(publicationApiKeys).set({ status: "revoked" }).where(and(eq(publicationApiKeys.id, keyId), eq(publicationApiKeys.publicationId, publicationId), eq(publicationApiKeys.status, "active")));
  if (!result[0]?.affectedRows) throw new Error("A chave não existe nesta publicação ou já foi revogada.");
  return { success: true as const };
}

export async function validatePublicationApiKey(secret: string, now = new Date()) {
  if (!secret.startsWith("trama_pk_") || secret.length < 32 || secret.length > 120) return null;
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const secretHash = createHash("sha256").update(secret).digest("hex");
  const matches = await db.select({ id: publicationApiKeys.id, publicationId: publicationApiKeys.publicationId, expiresAt: publicationApiKeys.expiresAt }).from(publicationApiKeys).where(and(eq(publicationApiKeys.secretHash, secretHash), eq(publicationApiKeys.status, "active"))).limit(1);
  const apiKey = matches[0];
  if (!apiKey || (apiKey.expiresAt && apiKey.expiresAt.getTime() <= now.getTime())) return null;
  await db.update(publicationApiKeys).set({ lastUsedAt: now }).where(and(eq(publicationApiKeys.id, apiKey.id), eq(publicationApiKeys.publicationId, apiKey.publicationId), eq(publicationApiKeys.status, "active")));
  return { id: apiKey.id, publicationId: apiKey.publicationId };
}

function parseWebhookSubscriptions(value: string) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item): item is PublicationWebhookEventType => typeof item === "string" && isPublicationWebhookEventType(item)) : [];
  } catch {
    return [];
  }
}

export async function listPublicationWebhookEndpoints(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const endpoints = await db.select({
    id: publicationWebhookEndpoints.id,
    label: publicationWebhookEndpoints.label,
    url: publicationWebhookEndpoints.url,
    subscribedEvents: publicationWebhookEndpoints.subscribedEvents,
    status: publicationWebhookEndpoints.status,
    lastDeliveryAt: publicationWebhookEndpoints.lastDeliveryAt,
    lastFailureAt: publicationWebhookEndpoints.lastFailureAt,
    createdAt: publicationWebhookEndpoints.createdAt,
  }).from(publicationWebhookEndpoints).where(eq(publicationWebhookEndpoints.publicationId, publicationId)).orderBy(desc(publicationWebhookEndpoints.createdAt));
  return endpoints.map((endpoint) => ({ ...endpoint, subscribedEvents: parseWebhookSubscriptions(endpoint.subscribedEvents) }));
}

export async function createPublicationWebhookEndpoint(publicationId: number, createdByUserId: number, input: { label: string; url: string; subscribedEvents: PublicationWebhookEventType[] }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const secretSalt = randomBytes(24).toString("base64url");
  await db.insert(publicationWebhookEndpoints).values({ publicationId, createdByUserId, label: input.label, url: input.url, subscribedEvents: JSON.stringify(input.subscribedEvents), secretSalt });
  const created = await db.select({ id: publicationWebhookEndpoints.id, label: publicationWebhookEndpoints.label, url: publicationWebhookEndpoints.url, status: publicationWebhookEndpoints.status, createdAt: publicationWebhookEndpoints.createdAt }).from(publicationWebhookEndpoints).where(and(eq(publicationWebhookEndpoints.publicationId, publicationId), eq(publicationWebhookEndpoints.secretSalt, secretSalt))).limit(1);
  if (!created[0]) throw new Error("Não foi possível criar o endpoint de webhook.");
  return { endpoint: created[0], secretSalt };
}

export async function rotatePublicationWebhookSecret(publicationId: number, endpointId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const secretSalt = randomBytes(24).toString("base64url");
  const result = await db.update(publicationWebhookEndpoints).set({ secretSalt }).where(and(eq(publicationWebhookEndpoints.id, endpointId), eq(publicationWebhookEndpoints.publicationId, publicationId), eq(publicationWebhookEndpoints.status, "active")));
  if (!result[0]?.affectedRows) throw new Error("O endpoint não existe nesta publicação ou está desativado.");
  return { endpointId, secretSalt };
}

export async function disablePublicationWebhookEndpoint(publicationId: number, endpointId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.transaction(async (tx) => {
    const result = await tx.update(publicationWebhookEndpoints).set({ status: "disabled" }).where(and(eq(publicationWebhookEndpoints.id, endpointId), eq(publicationWebhookEndpoints.publicationId, publicationId), eq(publicationWebhookEndpoints.status, "active")));
    if (!result[0]?.affectedRows) throw new Error("O endpoint não existe nesta publicação ou já está desativado.");
    await tx.update(publicationWebhookDeliveries).set({ status: "skipped", errorMessage: "Endpoint desativado antes da entrega.", leaseExpiresAt: null }).where(and(eq(publicationWebhookDeliveries.endpointId, endpointId), eq(publicationWebhookDeliveries.publicationId, publicationId), inArray(publicationWebhookDeliveries.status, ["pending", "processing"])));
    return { success: true as const };
  });
}

export async function listPublicationWebhookDeliveries(publicationId: number, limit = 50) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({
    id: publicationWebhookDeliveries.id,
    eventType: publicationWebhookEvents.eventType,
    endpointLabel: publicationWebhookEndpoints.label,
    status: publicationWebhookDeliveries.status,
    attemptCount: publicationWebhookDeliveries.attemptCount,
    responseStatus: publicationWebhookDeliveries.responseStatus,
    errorMessage: publicationWebhookDeliveries.errorMessage,
    lastAttemptAt: publicationWebhookDeliveries.lastAttemptAt,
    deliveredAt: publicationWebhookDeliveries.deliveredAt,
    createdAt: publicationWebhookDeliveries.createdAt,
  }).from(publicationWebhookDeliveries)
    .innerJoin(publicationWebhookEvents, eq(publicationWebhookEvents.id, publicationWebhookDeliveries.eventId))
    .innerJoin(publicationWebhookEndpoints, eq(publicationWebhookEndpoints.id, publicationWebhookDeliveries.endpointId))
    .where(eq(publicationWebhookDeliveries.publicationId, publicationId))
    .orderBy(desc(publicationWebhookDeliveries.createdAt))
    .limit(Math.min(100, Math.max(1, limit)));
}

export async function enqueuePublicationWebhookEvent(input: { publicationId: number; eventType: PublicationWebhookEventType; payload: Record<string, unknown>; occurredAt?: Date }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const eventUid = randomBytes(18).toString("hex");
  const occurredAt = input.occurredAt ?? new Date();
  let deliveryCount = 0;
  await db.transaction(async (tx) => {
    const endpoints = await tx.select({ id: publicationWebhookEndpoints.id, subscribedEvents: publicationWebhookEndpoints.subscribedEvents }).from(publicationWebhookEndpoints).where(and(eq(publicationWebhookEndpoints.publicationId, input.publicationId), eq(publicationWebhookEndpoints.status, "active")));
    const matchingEndpoints = endpoints.filter((endpoint) => parseWebhookSubscriptions(endpoint.subscribedEvents).includes(input.eventType));
    await tx.insert(publicationWebhookEvents).values({ publicationId: input.publicationId, eventUid, eventType: input.eventType, payload: JSON.stringify(input.payload), occurredAt });
    if (!matchingEndpoints.length) return;
    const event = await tx.select({ id: publicationWebhookEvents.id }).from(publicationWebhookEvents).where(eq(publicationWebhookEvents.eventUid, eventUid)).limit(1);
    if (!event[0]) throw new Error("Não foi possível registrar o evento de webhook.");
    await tx.insert(publicationWebhookDeliveries).values(matchingEndpoints.map((endpoint) => ({ publicationId: input.publicationId, eventId: event[0].id, endpointId: endpoint.id, status: "pending" as const, nextAttemptAt: occurredAt })));
    deliveryCount = matchingEndpoints.length;
  });
  return { eventUid, deliveryCount };
}

export type PublicationWebhookDeliveryCandidate = { id: number; publicationId: number; eventId: number; endpointId: number };

export async function listDispatchablePublicationWebhookDeliveries(now = new Date(), limit = 20, maxAttempts = 5) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ id: publicationWebhookDeliveries.id, publicationId: publicationWebhookDeliveries.publicationId, eventId: publicationWebhookDeliveries.eventId, endpointId: publicationWebhookDeliveries.endpointId }).from(publicationWebhookDeliveries)
    .innerJoin(publicationWebhookEndpoints, eq(publicationWebhookEndpoints.id, publicationWebhookDeliveries.endpointId))
    .innerJoin(publications, eq(publications.id, publicationWebhookDeliveries.publicationId))
    .innerJoin(accounts, eq(accounts.id, publications.accountId))
    .where(and(
      eq(accounts.status, "active"),
      eq(publicationWebhookEndpoints.status, "active"),
      lt(publicationWebhookDeliveries.attemptCount, maxAttempts),
      or(
        and(eq(publicationWebhookDeliveries.status, "pending"), or(isNull(publicationWebhookDeliveries.nextAttemptAt), lte(publicationWebhookDeliveries.nextAttemptAt, now))),
        and(eq(publicationWebhookDeliveries.status, "processing"), lte(publicationWebhookDeliveries.leaseExpiresAt, now)),
      ),
    )).orderBy(asc(publicationWebhookDeliveries.nextAttemptAt), asc(publicationWebhookDeliveries.id)).limit(limit);
}

export async function claimPublicationWebhookDelivery(candidate: PublicationWebhookDeliveryCandidate, now = new Date(), maxAttempts = 5, leaseMs = 120000) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const leaseExpiresAt = new Date(now.getTime() + leaseMs);
  return db.transaction(async (tx) => {
    const account = await tx.select({ status: accounts.status }).from(publications).innerJoin(accounts, eq(accounts.id, publications.accountId)).where(eq(publications.id, candidate.publicationId)).limit(1);
    if (account[0]?.status !== "active") return null;
    const claimed = await tx.update(publicationWebhookDeliveries).set({ status: "processing", attemptCount: sql`${publicationWebhookDeliveries.attemptCount} + 1`, lastAttemptAt: now, leaseExpiresAt, errorMessage: null }).where(and(
      eq(publicationWebhookDeliveries.id, candidate.id),
      eq(publicationWebhookDeliveries.publicationId, candidate.publicationId),
      lt(publicationWebhookDeliveries.attemptCount, maxAttempts),
      or(
        and(eq(publicationWebhookDeliveries.status, "pending"), or(isNull(publicationWebhookDeliveries.nextAttemptAt), lte(publicationWebhookDeliveries.nextAttemptAt, now))),
        and(eq(publicationWebhookDeliveries.status, "processing"), lte(publicationWebhookDeliveries.leaseExpiresAt, now)),
      ),
    ));
    if (!claimed[0]?.affectedRows) return null;
    const delivery = await tx.select({
      id: publicationWebhookDeliveries.id,
      publicationId: publicationWebhookDeliveries.publicationId,
      attemptCount: publicationWebhookDeliveries.attemptCount,
      eventUid: publicationWebhookEvents.eventUid,
      eventType: publicationWebhookEvents.eventType,
      payload: publicationWebhookEvents.payload,
      occurredAt: publicationWebhookEvents.occurredAt,
      endpointId: publicationWebhookEndpoints.id,
      endpointUrl: publicationWebhookEndpoints.url,
      secretSalt: publicationWebhookEndpoints.secretSalt,
      endpointStatus: publicationWebhookEndpoints.status,
    }).from(publicationWebhookDeliveries)
      .innerJoin(publicationWebhookEvents, eq(publicationWebhookEvents.id, publicationWebhookDeliveries.eventId))
      .innerJoin(publicationWebhookEndpoints, eq(publicationWebhookEndpoints.id, publicationWebhookDeliveries.endpointId))
      .where(and(eq(publicationWebhookDeliveries.id, candidate.id), eq(publicationWebhookEvents.publicationId, candidate.publicationId), eq(publicationWebhookEndpoints.publicationId, candidate.publicationId))).limit(1);
    return delivery[0] ?? null;
  });
}

export async function completePublicationWebhookDelivery(input: { deliveryId: number; publicationId: number; endpointId: number; delivered: boolean; retry: boolean; responseStatus?: number | null; errorMessage?: string | null; nextAttemptAt?: Date | null; now?: Date }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const now = input.now ?? new Date();
  const status = input.delivered ? "delivered" : input.retry ? "pending" : "failed";
  await db.transaction(async (tx) => {
    await tx.update(publicationWebhookDeliveries).set({ status, responseStatus: input.responseStatus ?? null, errorMessage: input.errorMessage?.slice(0, 500) ?? null, nextAttemptAt: input.retry ? input.nextAttemptAt ?? now : null, leaseExpiresAt: null, deliveredAt: input.delivered ? now : null }).where(and(eq(publicationWebhookDeliveries.id, input.deliveryId), eq(publicationWebhookDeliveries.publicationId, input.publicationId), eq(publicationWebhookDeliveries.status, "processing")));
    await tx.update(publicationWebhookEndpoints).set(input.delivered ? { lastDeliveryAt: now } : { lastFailureAt: now }).where(and(eq(publicationWebhookEndpoints.id, input.endpointId), eq(publicationWebhookEndpoints.publicationId, input.publicationId)));
  });
  return { status };
}

export async function deleteExpiredPublicationWebhookEvents(cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)) {
  const db = await getDb();
  if (!db) return 0;
  const expired = await db.select({ id: publicationWebhookEvents.id }).from(publicationWebhookEvents).where(lt(publicationWebhookEvents.occurredAt, cutoff)).limit(1000);
  if (!expired.length) return 0;
  const candidateIds = expired.map((event) => event.id);
  const unfinished = await db.select({ eventId: publicationWebhookDeliveries.eventId }).from(publicationWebhookDeliveries).where(and(inArray(publicationWebhookDeliveries.eventId, candidateIds), inArray(publicationWebhookDeliveries.status, ["pending", "processing"])));
  const unfinishedIds = new Set(unfinished.map((delivery) => delivery.eventId));
  const ids = candidateIds.filter((id) => !unfinishedIds.has(id));
  if (!ids.length) return 0;
  await db.transaction(async (tx) => {
    await tx.delete(publicationWebhookDeliveries).where(inArray(publicationWebhookDeliveries.eventId, ids));
    await tx.delete(publicationWebhookEvents).where(inArray(publicationWebhookEvents.id, ids));
  });
  return ids.length;
}

export async function listPublicationReaderEntitlements(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ entitlement: readerEntitlements, user: { id: users.id, name: users.name, email: users.email } }).from(readerEntitlements).innerJoin(users, eq(readerEntitlements.userId, users.id)).where(eq(readerEntitlements.publicationId, publicationId)).orderBy(desc(readerEntitlements.updatedAt));
}

export async function getReaderPublicationEntitlement(publicationId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select({ level: readerEntitlements.level, status: readerEntitlements.status, source: readerEntitlements.source, expiresAt: readerEntitlements.expiresAt, updatedAt: readerEntitlements.updatedAt }).from(readerEntitlements).where(and(eq(readerEntitlements.publicationId, publicationId), eq(readerEntitlements.userId, userId))).orderBy(desc(readerEntitlements.updatedAt));
  const now = Date.now();
  const active = result.filter((entitlement) => entitlement.status === "active" && (!entitlement.expiresAt || entitlement.expiresAt.getTime() > now));
  return active.find((entitlement) => entitlement.level === "pro") ?? active[0] ?? result[0] ?? null;
}

export async function setPublicationReaderEntitlement(publicationId: number, userId: number, input: { level: "member" | "pro"; status: "active" | "revoked"; source: "manual" | "beta"; expiresAt?: Date | null }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const user = await db.select({ id: users.id }).from(users).where(eq(users.id, userId)).limit(1);
  if (!user[0]) throw new Error("Leitor não encontrado.");
  await db.insert(readerEntitlements).values({ publicationId, userId, level: input.level, status: input.status, source: input.source, expiresAt: input.expiresAt ?? null }).onDuplicateKeyUpdate({ set: { level: input.level, status: input.status, source: input.source, expiresAt: input.expiresAt ?? null } });
  const entitlement = await db.select().from(readerEntitlements).where(and(eq(readerEntitlements.publicationId, publicationId), eq(readerEntitlements.userId, userId), eq(readerEntitlements.source, input.source))).limit(1);
  if (!entitlement[0]) throw new Error("Não foi possível salvar o acesso do leitor.");
  return entitlement[0];
}

export type PublicationAccessOfferInput = { level: "member" | "pro"; name: string; summary: string; priceLabel?: string; currency?: string; unitAmount?: number | null; billingPeriod?: "monthly" | "yearly" | null; stripePriceId?: string | null; benefits: string[]; status: "draft" | "published" };

function parseAccessOfferBenefits(raw: string) {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function serializeAccessOffer(offer: typeof publicationAccessOffers.$inferSelect) {
  return { ...offer, benefits: parseAccessOfferBenefits(offer.benefits) };
}

export async function listPublicationAccessOffers(publicationId: number, publishedOnly = false) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const conditions = [eq(publicationAccessOffers.publicationId, publicationId)];
  if (publishedOnly) conditions.push(eq(publicationAccessOffers.status, "published"));
  const offers = await db.select().from(publicationAccessOffers).where(and(...conditions)).orderBy(asc(publicationAccessOffers.level));
  return offers.map(serializeAccessOffer);
}

export async function upsertPublicationAccessOffer(publicationId: number, createdByUserId: number, input: PublicationAccessOfferInput) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const benefits = Array.from(new Set(input.benefits.map((benefit) => benefit.trim()).filter(Boolean))).slice(0, 16);
  const billing = { currency: (input.currency ?? "brl").trim().toLowerCase(), unitAmount: input.unitAmount ?? null, billingPeriod: input.billingPeriod ?? null, stripePriceId: input.stripePriceId?.trim() || null };
  await db.insert(publicationAccessOffers).values({ publicationId, createdByUserId, level: input.level, name: input.name.trim(), summary: input.summary.trim(), priceLabel: input.priceLabel?.trim() ?? "", ...billing, benefits: JSON.stringify(benefits), status: input.status }).onDuplicateKeyUpdate({ set: { name: input.name.trim(), summary: input.summary.trim(), priceLabel: input.priceLabel?.trim() ?? "", ...billing, benefits: JSON.stringify(benefits), status: input.status } });
  const saved = await db.select().from(publicationAccessOffers).where(and(eq(publicationAccessOffers.publicationId, publicationId), eq(publicationAccessOffers.level, input.level))).limit(1);
  if (!saved[0]) throw new Error("Não foi possível salvar a oferta desta publicação.");
  return serializeAccessOffer(saved[0]);
}

export async function getPublicationAccessOffer(publicationId: number, offerId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const offer = await db.select().from(publicationAccessOffers).where(and(eq(publicationAccessOffers.publicationId, publicationId), eq(publicationAccessOffers.id, offerId))).limit(1);
  return offer[0] ? serializeAccessOffer(offer[0]) : null;
}

export async function getPublicationPaymentSubscription(publicationId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const rows = await db.select().from(publicationPaymentSubscriptions).where(and(eq(publicationPaymentSubscriptions.publicationId, publicationId), eq(publicationPaymentSubscriptions.userId, userId))).orderBy(sql`CASE WHEN ${publicationPaymentSubscriptions.status} IN ('active', 'trialing', 'past_due') THEN 0 ELSE 1 END`, desc(publicationPaymentSubscriptions.updatedAt)).limit(1);
  return rows[0] ?? null;
}

export async function listPublicationPaymentSubscriptions(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ subscription: publicationPaymentSubscriptions, user: { id: users.id, name: users.name, email: users.email }, offer: { id: publicationAccessOffers.id, name: publicationAccessOffers.name, level: publicationAccessOffers.level } })
    .from(publicationPaymentSubscriptions)
    .innerJoin(users, eq(publicationPaymentSubscriptions.userId, users.id))
    .innerJoin(publicationAccessOffers, eq(publicationPaymentSubscriptions.accessOfferId, publicationAccessOffers.id))
    .where(eq(publicationPaymentSubscriptions.publicationId, publicationId))
    .orderBy(desc(publicationPaymentSubscriptions.updatedAt));
}

export async function applyStripeSubscriptionState(input: {
  publicationId: number;
  userId: number;
  accessOfferId: number;
  providerCustomerId: string;
  providerSubscriptionId: string;
  level: "member" | "pro";
  status: "incomplete" | "incomplete_expired" | "trialing" | "active" | "past_due" | "canceled" | "unpaid" | "paused";
  currentPeriodEnd?: Date | null;
  cancelAtPeriodEnd?: boolean;
  providerEventAt: Date;
}) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.transaction(async tx => {
    const offer = await tx.select({ id: publicationAccessOffers.id }).from(publicationAccessOffers).where(and(eq(publicationAccessOffers.id, input.accessOfferId), eq(publicationAccessOffers.publicationId, input.publicationId), eq(publicationAccessOffers.level, input.level))).limit(1);
    const user = await tx.select({ id: users.id }).from(users).where(eq(users.id, input.userId)).limit(1);
    if (!offer[0] || !user[0]) throw new Error("A assinatura não corresponde a uma oferta e leitora válidas do Trama.");
    const existing = await tx.select({ id: publicationPaymentSubscriptions.id, publicationId: publicationPaymentSubscriptions.publicationId, userId: publicationPaymentSubscriptions.userId, accessOfferId: publicationPaymentSubscriptions.accessOfferId, providerCustomerId: publicationPaymentSubscriptions.providerCustomerId, level: publicationPaymentSubscriptions.level, lastProviderEventAt: publicationPaymentSubscriptions.lastProviderEventAt }).from(publicationPaymentSubscriptions).where(eq(publicationPaymentSubscriptions.providerSubscriptionId, input.providerSubscriptionId)).limit(1);
    if (existing[0] && (existing[0].publicationId !== input.publicationId || existing[0].userId !== input.userId || existing[0].accessOfferId !== input.accessOfferId || existing[0].providerCustomerId !== input.providerCustomerId || existing[0].level !== input.level)) {
      throw new Error("A identidade desta assinatura Stripe diverge do vínculo original no Trama.");
    }
    if (existing[0]?.lastProviderEventAt && existing[0].lastProviderEventAt.getTime() > input.providerEventAt.getTime()) return { applied: false };
    const values = { publicationId: input.publicationId, userId: input.userId, accessOfferId: input.accessOfferId, provider: "stripe" as const, providerCustomerId: input.providerCustomerId, providerSubscriptionId: input.providerSubscriptionId, level: input.level, status: input.status, currentPeriodEnd: input.currentPeriodEnd ?? null, cancelAtPeriodEnd: input.cancelAtPeriodEnd ?? false, lastProviderEventAt: input.providerEventAt };
    await tx.insert(publicationPaymentSubscriptions).values(values).onDuplicateKeyUpdate({ set: { status: values.status, currentPeriodEnd: values.currentPeriodEnd, cancelAtPeriodEnd: values.cancelAtPeriodEnd, lastProviderEventAt: values.lastProviderEventAt } });
    const activeSubscriptions = await tx.select({ level: publicationPaymentSubscriptions.level, currentPeriodEnd: publicationPaymentSubscriptions.currentPeriodEnd }).from(publicationPaymentSubscriptions).where(and(eq(publicationPaymentSubscriptions.publicationId, input.publicationId), eq(publicationPaymentSubscriptions.userId, input.userId), inArray(publicationPaymentSubscriptions.status, ["active", "trialing"])));
    const active = activeSubscriptions.length > 0;
    const effectiveLevel = activeSubscriptions.some(subscription => subscription.level === "pro") ? "pro" as const : "member" as const;
    const expiresAt = activeSubscriptions.reduce<Date | null>((latest, subscription) => !subscription.currentPeriodEnd || (latest && latest >= subscription.currentPeriodEnd) ? latest : subscription.currentPeriodEnd, null);
    await tx.insert(readerEntitlements).values({ publicationId: input.publicationId, userId: input.userId, level: effectiveLevel, status: active ? "active" : "revoked", source: "payment", expiresAt: active ? expiresAt : null }).onDuplicateKeyUpdate({ set: { level: effectiveLevel, status: active ? "active" : "revoked", expiresAt: active ? expiresAt : null } });
    return { applied: true, active };
  });
}

export async function beginPaymentWebhookEvent(input: { providerEventId: string; eventType: string; objectId?: string | null; providerCreatedAt?: Date | null; now?: Date; leaseMs?: number }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const now = input.now ?? new Date();
  const claimToken = randomBytes(24).toString("hex");
  const leaseExpiresAt = new Date(now.getTime() + (input.leaseMs ?? 5 * 60 * 1000));
  return db.transaction(async tx => {
    await tx.insert(paymentWebhookEvents).values({ provider: "stripe", providerEventId: input.providerEventId, eventType: input.eventType, objectId: input.objectId ?? null, status: "processing", attemptCount: 1, claimToken, leaseExpiresAt, providerCreatedAt: input.providerCreatedAt ?? null }).onDuplicateKeyUpdate({ set: { providerEventId: sql`${paymentWebhookEvents.providerEventId}` } });
    const current = await tx.select({ claimToken: paymentWebhookEvents.claimToken }).from(paymentWebhookEvents).where(and(eq(paymentWebhookEvents.provider, "stripe"), eq(paymentWebhookEvents.providerEventId, input.providerEventId))).limit(1);
    if (current[0]?.claimToken === claimToken) return { claimToken };
    const claimed = await tx.update(paymentWebhookEvents).set({ status: "processing", attemptCount: sql`${paymentWebhookEvents.attemptCount} + 1`, claimToken, leaseExpiresAt, processedAt: null, errorMessage: null }).where(and(eq(paymentWebhookEvents.provider, "stripe"), eq(paymentWebhookEvents.providerEventId, input.providerEventId), or(eq(paymentWebhookEvents.status, "failed"), and(eq(paymentWebhookEvents.status, "processing"), lte(paymentWebhookEvents.leaseExpiresAt, now)))));
    const claimedPacket = Array.isArray(claimed) ? claimed[0] : claimed;
    return Number((claimedPacket as { affectedRows?: number }).affectedRows ?? 0) > 0 ? { claimToken } : null;
  });
}

export async function completePaymentWebhookEvent(providerEventId: string, claimToken: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.update(paymentWebhookEvents).set({ status: "completed", processedAt: new Date(), claimToken: null, leaseExpiresAt: null, errorMessage: null }).where(and(eq(paymentWebhookEvents.provider, "stripe"), eq(paymentWebhookEvents.providerEventId, providerEventId), eq(paymentWebhookEvents.status, "processing"), eq(paymentWebhookEvents.claimToken, claimToken)));
}

export async function failPaymentWebhookEvent(providerEventId: string, claimToken: string, errorMessage: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.update(paymentWebhookEvents).set({ status: "failed", claimToken: null, leaseExpiresAt: null, errorMessage: errorMessage.slice(0, 500) }).where(and(eq(paymentWebhookEvents.provider, "stripe"), eq(paymentWebhookEvents.providerEventId, providerEventId), eq(paymentWebhookEvents.status, "processing"), eq(paymentWebhookEvents.claimToken, claimToken)));
}

export async function deleteOldPaymentWebhookEvents(retainSince: Date) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.delete(paymentWebhookEvents).where(and(eq(paymentWebhookEvents.status, "completed"), lt(paymentWebhookEvents.createdAt, retainSince)));
  const packet = Array.isArray(result) ? result[0] : result;
  return Number((packet as { affectedRows?: number }).affectedRows ?? 0);
}

export async function checkDatabaseHealth() {
  const db = await getDb();
  if (!db) return { ok: false, error: "database_not_configured" as const };
  try {
    await db.execute(sql`SELECT 1`);
    return { ok: true as const };
  } catch {
    return { ok: false as const, error: "database_unavailable" as const };
  }
}

export async function claimOperationalAlertDelivery(input: { fingerprint: string; alertType: string; state: "firing" | "resolved"; severity: "warning" | "critical"; context: Record<string, unknown>; now?: Date; repeatAfterMs?: number; retryAfterMs?: number }) {
  const db = await getDb();
  if (!db) return null;
  const now = input.now ?? new Date();
  const repeatCutoff = new Date(now.getTime() - (input.repeatAfterMs ?? 60 * 60 * 1000));
  const retryCutoff = new Date(now.getTime() - (input.retryAfterMs ?? 5 * 60 * 1000));
  const context = JSON.stringify(input.context).slice(0, 20_000);
  const claimToken = randomBytes(24).toString("hex");
  return db.transaction(async tx => {
    await tx.insert(operationalAlertStates).values({ fingerprint: input.fingerprint, alertType: input.alertType, state: input.state, severity: input.severity, context, lastObservedAt: now, incidentStartedAt: input.state === "firing" ? now : null, lastSentAt: input.state === "firing" ? now : null, claimToken: input.state === "firing" ? claimToken : null }).onDuplicateKeyUpdate({ set: { fingerprint: sql`${operationalAlertStates.fingerprint}` } });
    const existing = await tx.select({ state: operationalAlertStates.state, incidentStartedAt: operationalAlertStates.incidentStartedAt, lastObservedAt: operationalAlertStates.lastObservedAt, lastSentAt: operationalAlertStates.lastSentAt, lastError: operationalAlertStates.lastError, claimToken: operationalAlertStates.claimToken }).from(operationalAlertStates).where(eq(operationalAlertStates.fingerprint, input.fingerprint)).limit(1);
    if (existing[0]?.claimToken === claimToken) return { claimToken, incidentStartedAt: now };
    await tx.update(operationalAlertStates).set({ context, lastObservedAt: now }).where(eq(operationalAlertStates.fingerprint, input.fingerprint));
    if (!existing[0] || (existing[0].state === "resolved" && input.state === "resolved")) return null;
    const incidentStartedAt = existing[0].state === "resolved" && input.state === "firing" ? now : existing[0].incidentStartedAt ?? existing[0].lastObservedAt;
    const shouldRetry = and(isNotNull(operationalAlertStates.lastError), lte(operationalAlertStates.lastSentAt, retryCutoff));
    const claimed = await tx.update(operationalAlertStates).set({ state: input.state, severity: input.severity, context, lastObservedAt: now, incidentStartedAt, lastSentAt: now, claimToken, lastError: null }).where(and(
      eq(operationalAlertStates.fingerprint, input.fingerprint),
      or(
        sql`${operationalAlertStates.state} <> ${input.state}`,
        and(eq(operationalAlertStates.state, "firing"), or(isNull(operationalAlertStates.lastSentAt), lte(operationalAlertStates.lastSentAt, repeatCutoff), shouldRetry)),
      ),
    ));
    const packet = Array.isArray(claimed) ? claimed[0] : claimed;
    return Number((packet as { affectedRows?: number }).affectedRows ?? 0) > 0 ? { claimToken, incidentStartedAt } : null;
  });
}

export async function recordOperationalAlertFailure(fingerprint: string, claimToken: string, error: string) {
  const db = await getDb();
  if (!db) return;
  await db.update(operationalAlertStates).set({ claimToken: null, lastError: error.slice(0, 500) }).where(and(eq(operationalAlertStates.fingerprint, fingerprint), eq(operationalAlertStates.claimToken, claimToken)));
}

export async function recordOperationalAlertSuccess(fingerprint: string, claimToken: string) {
  const db = await getDb();
  if (!db) return;
  await db.update(operationalAlertStates).set({ claimToken: null, lastError: null }).where(and(eq(operationalAlertStates.fingerprint, fingerprint), eq(operationalAlertStates.claimToken, claimToken)));
}

export async function deleteExpiredAuthenticationArtifacts(now = new Date()) {
  const db = await getDb();
  if (!db) return { invitations: 0, passwordResets: 0, emailVerifications: 0 };
  const [invitationResult, resetResult, verificationResult] = await Promise.all([
    db.delete(accountInvitations).where(and(lt(accountInvitations.expiresAt, now), or(isNotNull(accountInvitations.acceptedAt), isNotNull(accountInvitations.revokedAt), lt(accountInvitations.expiresAt, new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000))))),
    db.delete(passwordResetTokens).where(or(isNotNull(passwordResetTokens.usedAt), lt(passwordResetTokens.expiresAt, now))),
    db.delete(emailVerificationTokens).where(or(isNotNull(emailVerificationTokens.usedAt), lt(emailVerificationTokens.expiresAt, now))),
  ]);
  const affected = (result: unknown) => Number(((Array.isArray(result) ? result[0] : result) as { affectedRows?: number }).affectedRows ?? 0);
  return { invitations: affected(invitationResult), passwordResets: affected(resetResult), emailVerifications: affected(verificationResult) };
}

export async function createPublicationAdminAuditEvent(input: { publicationId: number; actorUserId: number; action: string; entityType: string; entityId?: number | null; summary: string }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.insert(adminAuditEvents).values({ ...input, entityId: input.entityId ?? null, action: input.action.slice(0, 100), entityType: input.entityType.slice(0, 80), summary: input.summary.slice(0, 500) });
  return { id: Number(result[0].insertId) };
}

export async function listPublicationAdminAuditEvents(publicationId: number, limit = 80) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ event: adminAuditEvents, actor: { id: users.id, name: users.name, email: users.email } }).from(adminAuditEvents).innerJoin(users, eq(adminAuditEvents.actorUserId, users.id)).where(eq(adminAuditEvents.publicationId, publicationId)).orderBy(desc(adminAuditEvents.createdAt)).limit(Math.min(Math.max(limit, 1), 200));
}

export async function getPublicationHealthSummary(publicationId: number) {
  const [content, subscribers, campaigns, auditEvents] = await Promise.all([
    listPublicationContentForAdmin(publicationId),
    listPublicationNewsletterSubscribers(publicationId),
    listPublicationNewsletterCampaigns(publicationId),
    listPublicationAdminAuditEvents(publicationId, 1),
  ]);
  const publishedCount = content.filter((item) => item.status === "published").length;
  const scheduledCount = content.filter((item) => item.status === "scheduled").length;
  const draftCount = content.filter((item) => item.status === "draft").length;
  const activeSubscriberCount = subscribers.filter((subscriber) => subscriber.status === "active").length;
  const preparedRecipientCount = campaigns.filter(campaign => campaign.status === "prepared").reduce((total, campaign) => total + campaign.recipientCount, 0);
  const pendingDeliveryCount = campaigns.filter(campaign => campaign.status === "queued" || campaign.status === "sending").reduce((total, campaign) => total + campaign.pendingCount + campaign.processingCount, 0);
  const failedDeliveryCount = campaigns.reduce((total, campaign) => total + campaign.failedCount, 0);
  const alerts = [
    ...(publishedCount === 0 ? [{ level: "attention" as const, code: "no_published_content", title: "Nenhum conteúdo publicado", detail: "Esta publicação ainda não possui conteúdo público." }] : []),
    ...(scheduledCount > 0 ? [{ level: "info" as const, code: "scheduled_content", title: `${scheduledCount} conteúdo(s) agendado(s)`, detail: "Acompanhe a agenda editorial para confirmar as tarefas." }] : []),
    ...(preparedRecipientCount > 0 ? [{ level: "info" as const, code: "newsletter_confirmation_required", title: `${preparedRecipientCount} destinatário(s) aguardando confirmação`, detail: "Revise a audiência preparada e confirme o envio da campanha." }] : []),
    ...(pendingDeliveryCount > 0 ? [{ level: "info" as const, code: "pending_newsletter_delivery", title: `${pendingDeliveryCount} destinatário(s) em processamento`, detail: "O worker continuará a entrega em lotes idempotentes." }] : []),
    ...(failedDeliveryCount > 0 ? [{ level: "attention" as const, code: "failed_newsletter_delivery", title: `${failedDeliveryCount} entrega(s) com falha`, detail: "Revise o motivo e reenfileire as falhas quando estiver pronta." }] : []),
  ];
  return { status: alerts.some((alert) => alert.level === "attention") ? "attention" as const : "healthy" as const, content: { total: content.length, published: publishedCount, drafts: draftCount, scheduled: scheduledCount }, audience: { activeSubscribers: activeSubscriberCount, campaignDrafts: campaigns.length, pendingDeliveries: pendingDeliveryCount }, lastAuditAt: auditEvents[0]?.event.createdAt ?? null, alerts };
}

export async function exportPublicationEditorialData(publication: { id: number; name: string; slug: string; description: string; logoUrl?: string | null; coverImageUrl?: string | null; theme?: string | null }) {
  const [contentIndex, templates, tags, navigation, paths] = await Promise.all([
    listPublicationContentForAdmin(publication.id),
    listPublicationTemplates(publication.id),
    listPublicationContentTags(publication.id),
    listPublicationNavigationItems(publication.id),
    listPublicationLearningPathsForAdmin(publication.id),
  ]);
  const content = (await Promise.all(contentIndex.map((item) => getPublicationContentForAdmin(publication.id, item.id)))).filter((item): item is NonNullable<typeof item> => Boolean(item));
  const contentSlugById = new Map(content.map((item) => [item.id, item.slug]));
  const relations = await Promise.all(content.map(async (item) => ({ sourceContentSlug: item.slug, targets: (await listPublicationContentRelationsForAdmin(publication.id, item.id)).flatMap((relation) => {
    const targetContentSlug = contentSlugById.get(relation.targetContentId);
    return targetContentSlug ? [{ relationType: relation.relationType, targetContentSlug }] : [];
  }) })));
  return {
    format: "trama-editorial-export/v1",
    exportedAt: new Date().toISOString(),
    publication: { name: publication.name, slug: publication.slug, description: publication.description, logoUrl: publication.logoUrl ?? null, coverImageUrl: publication.coverImageUrl ?? null, theme: publication.theme ?? null },
    content: content.map(({ id: _id, publicationId: _publicationId, authorUserId: _authorUserId, publishedAt: _publishedAt, createdAt: _createdAt, updatedAt: _updatedAt, scheduleCronTaskUid: _scheduleCronTaskUid, ...item }) => item),
    templates: templates.map(({ id: _id, publicationId: _publicationId, createdByUserId: _createdByUserId, createdAt: _createdAt, updatedAt: _updatedAt, ...template }) => template),
    tags: tags.map(({ id: _id, publicationId: _publicationId, createdAt: _createdAt, updatedAt: _updatedAt, ...tag }) => tag),
    navigation: navigation.map(({ id: _id, publicationId: _publicationId, ...item }) => item),
    paths: paths.map(({ id: _id, publicationId: _publicationId, createdAt: _createdAt, updatedAt: _updatedAt, items, ...path }) => ({
      ...path,
      items: items.map(({ id: _itemId, learningPathId: _learningPathId, contentItemId: _contentItemId, sortOrder: _sortOrder, createdAt: _itemCreatedAt, content: pathContent, note }) => ({ contentSlug: pathContent.slug, note: note ?? null })),
    })),
    relations,
  };
}

export async function saveReaderLibraryItem(publicationId: number, userId: number, contentItemId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const content = await db.select({ id: contentItems.id, accessLevel: contentItems.accessLevel }).from(contentItems).where(and(eq(contentItems.id, contentItemId), eq(contentItems.publicationId, publicationId), eq(contentItems.status, "published"))).limit(1);
  if (!content[0]) throw new Error("Este conteúdo não está disponível nesta publicação.");
  if (!(await canReaderAccessContent(publicationId, userId, content[0].accessLevel))) throw new Error("Este conteúdo exige acesso Pro nesta publicação.");
  await db.insert(readerLibraryItems).values({ publicationId, userId, contentItemId }).onDuplicateKeyUpdate({ set: { status: "saved" } });
  return { success: true as const };
}

export async function searchPublicationContent(publicationId: number, query: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const term = `%${query.trim().slice(0, 120)}%`;
  if (!query.trim()) return listPublicationContent(publicationId);
  return db.select().from(contentItems).where(and(eq(contentItems.publicationId, publicationId), eq(contentItems.status, "published"), eq(contentItems.accessLevel, "public"), or(like(contentItems.title, term), like(contentItems.summary, term), like(contentItems.body, term), like(contentItems.tags, term), like(contentItems.category, term))!)).orderBy(desc(contentItems.featured), desc(contentItems.publishedAt)).limit(30);
}

export async function listPublicationRelatedContent(publicationId: number, sourceContentId: number, limit = 4) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const source = await db.select().from(contentItems).where(and(eq(contentItems.id, sourceContentId), eq(contentItems.publicationId, publicationId), eq(contentItems.status, "published"))).limit(1);
  if (!source[0]) return [];
  const explicit = await db.select({ content: contentItems }).from(contentRelations).innerJoin(contentItems, eq(contentRelations.targetContentId, contentItems.id)).where(and(eq(contentRelations.sourceContentId, sourceContentId), eq(contentItems.publicationId, publicationId), eq(contentItems.status, "published"))).orderBy(asc(contentRelations.sortOrder)).limit(limit);
  if (explicit.length) return explicit.map(({ content }) => content);
  const candidates = await db.select().from(contentItems).where(and(eq(contentItems.publicationId, publicationId), eq(contentItems.status, "published"))).orderBy(desc(contentItems.featured), desc(contentItems.publishedAt)).limit(40);
  const sourceTags = new Set(source[0].tags.split(",").map(tag => tag.trim().toLocaleLowerCase("pt-BR")).filter(Boolean));
  return candidates.filter(candidate => candidate.id !== sourceContentId && (candidate.category === source[0].category || candidate.tags.split(",").some(tag => sourceTags.has(tag.trim().toLocaleLowerCase("pt-BR"))))).slice(0, limit);
}

export async function listPublishedWorkflows(filters?: { category?: string; query?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");

  const conditions = [eq(contentItems.status, "published"), eq(contentItems.type, "workflow")];
  if (filters?.category) conditions.push(eq(contentItems.category, filters.category));
  if (filters?.query) {
    const search = `%${filters.query}%`;
    conditions.push(or(like(contentItems.title, search), like(contentItems.summary, search), like(contentItems.tags, search))!);
  }

  return db
    .select({
      id: contentItems.id,
      type: contentItems.type,
      title: contentItems.title,
      slug: contentItems.slug,
      summary: contentItems.summary,
      category: contentItems.category,
      tools: contentItems.tools,
      level: contentItems.level,
      duration: contentItems.duration,
      artifact: contentItems.artifact,
      tags: contentItems.tags,
      featured: contentItems.featured,
      publishedAt: contentItems.publishedAt,
    })
    .from(contentItems)
    .where(and(...conditions))
    .orderBy(desc(contentItems.featured), desc(contentItems.publishedAt));
}

async function enrichLearningPaths(paths: Array<typeof learningPaths.$inferSelect>, publishedOnly: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return Promise.all(paths.map(async (path) => {
    const conditions = [eq(learningPathItems.learningPathId, path.id)];
    if (publishedOnly) conditions.push(eq(contentItems.status, "published"));
    const modules = await db
      .select({ item: learningPathItems, content: contentItems })
      .from(learningPathItems)
      .innerJoin(contentItems, eq(learningPathItems.contentItemId, contentItems.id))
      .where(and(...conditions))
      .orderBy(asc(learningPathItems.sortOrder));
    return { ...path, items: modules.map(({ item, content }) => ({ ...item, content })) };
  }));
}

export async function listPublishedLearningPaths() {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const paths = await db.select().from(learningPaths).where(eq(learningPaths.status, "published")).orderBy(desc(learningPaths.featured), desc(learningPaths.updatedAt));
  return enrichLearningPaths(paths, true);
}

export async function getPublishedLearningPathBySlug(slug: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const paths = await db.select().from(learningPaths).where(and(eq(learningPaths.slug, slug), eq(learningPaths.status, "published"))).limit(1);
  if (!paths[0]) return undefined;
  return (await enrichLearningPaths(paths, true))[0];
}

export async function listPublicationLearningPaths(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const paths = await db.select().from(learningPaths).where(and(eq(learningPaths.publicationId, publicationId), eq(learningPaths.status, "published"))).orderBy(desc(learningPaths.featured), desc(learningPaths.updatedAt));
  return enrichLearningPaths(paths, true);
}

export async function getPublicationLearningPathBySlug(publicationId: number, slug: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const paths = await db.select().from(learningPaths).where(and(eq(learningPaths.publicationId, publicationId), eq(learningPaths.slug, slug), eq(learningPaths.status, "published"))).limit(1);
  if (!paths[0]) return undefined;
  return (await enrichLearningPaths(paths, true))[0];
}

export async function getReaderLearningPathProgress(publicationId: number, userId: number, slug: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const paths = await db.select({ id: learningPaths.id }).from(learningPaths).where(and(eq(learningPaths.publicationId, publicationId), eq(learningPaths.slug, slug), eq(learningPaths.status, "published"))).limit(1);
  if (!paths[0]) return null;
  const items = await db.select({ contentItemId: learningPathItems.contentItemId }).from(learningPathItems).innerJoin(contentItems, eq(learningPathItems.contentItemId, contentItems.id)).where(and(eq(learningPathItems.learningPathId, paths[0].id), eq(contentItems.publicationId, publicationId), eq(contentItems.status, "published")));
  const contentIds = Array.from(new Set(items.map((item) => item.contentItemId)));
  const library = contentIds.length ? await db.select({ contentItemId: readerLibraryItems.contentItemId, status: readerLibraryItems.status }).from(readerLibraryItems).where(and(eq(readerLibraryItems.publicationId, publicationId), eq(readerLibraryItems.userId, userId), inArray(readerLibraryItems.contentItemId, contentIds))) : [];
  const statusByContentId = Object.fromEntries(library.map((item) => [item.contentItemId, item.status]));
  const saved = library.filter((item) => item.status === "saved").length;
  const reading = library.filter((item) => item.status === "reading").length;
  const completed = library.filter((item) => item.status === "completed").length;
  return { totalItems: contentIds.length, saved, reading, completed, completionRate: contentIds.length ? Number((completed / contentIds.length).toFixed(4)) : 0, statusByContentId };
}

export async function listLearningPathsForAdmin() {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const paths = await db.select().from(learningPaths).orderBy(desc(learningPaths.updatedAt));
  return enrichLearningPaths(paths, false);
}

export async function listPublishedContentRelations(sourceContentId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ relation: contentRelations, content: contentItems })
    .from(contentRelations)
    .innerJoin(contentItems, eq(contentRelations.targetContentId, contentItems.id))
    .where(and(eq(contentRelations.sourceContentId, sourceContentId), eq(contentItems.status, "published")))
    .orderBy(asc(contentRelations.sortOrder));
}

export async function listContentRelationsForAdmin(sourceContentId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select().from(contentRelations).where(eq(contentRelations.sourceContentId, sourceContentId)).orderBy(asc(contentRelations.sortOrder));
}

export async function createLearningPath(input: LearningPathInput) {
  void input;
  throw new Error("Use a curadoria contextual da publicação selecionada.");
}

export async function updateLearningPath(id: number, input: LearningPathInput) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.update(learningPaths).set({ title: input.title, slug: input.slug, summary: input.summary, category: input.category, level: input.level, estimatedDuration: input.estimatedDuration, coverImageUrl: input.coverImageUrl || null, status: input.status, featured: input.featured }).where(eq(learningPaths.id, id));
  await db.delete(learningPathItems).where(eq(learningPathItems.learningPathId, id));
  if (input.items.length) await db.insert(learningPathItems).values(input.items.map((item, index) => ({ learningPathId: id, contentItemId: item.contentItemId, sortOrder: (index + 1) * 10, note: item.note || null })));
  return { success: true as const };
}

export async function archiveLearningPath(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.update(learningPaths).set({ status: "draft" }).where(eq(learningPaths.id, id));
  return { success: true as const };
}

export async function listPublicationLearningPathsForAdmin(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const paths = await db.select().from(learningPaths).where(eq(learningPaths.publicationId, publicationId)).orderBy(desc(learningPaths.updatedAt));
  return enrichLearningPaths(paths, false);
}

export async function createPublicationLearningPath(publicationId: number, input: LearningPathInput) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await assertPublicationContentOwnership(publicationId, input.items.map((item) => item.contentItemId));
  await db.insert(learningPaths).values({ publicationId, title: input.title, slug: input.slug, summary: input.summary, category: input.category, level: input.level, estimatedDuration: input.estimatedDuration, coverImageUrl: input.coverImageUrl || null, status: input.status, featured: input.featured });
  const created = await db.select({ id: learningPaths.id }).from(learningPaths).where(and(eq(learningPaths.publicationId, publicationId), eq(learningPaths.slug, input.slug))).limit(1);
  const id = created[0]?.id;
  if (!id) throw new Error("Não foi possível criar a trilha.");
  if (input.items.length) await db.insert(learningPathItems).values(input.items.map((item, index) => ({ learningPathId: id, contentItemId: item.contentItemId, sortOrder: (index + 1) * 10, note: item.note || null })));
  return { success: true as const, id };
}

export function buildPublicationLearningPathDuplicateInput(source: { title: string; slug: string; summary: string; category: string; level: string; estimatedDuration: string; coverImageUrl: string | null }, items: Array<{ contentItemId: number; note: string | null }>, suffix: string) : LearningPathInput {
  return {
    title: `${source.title} (cópia)`,
    slug: `${source.slug}-copia-${suffix}`.slice(0, 255),
    summary: source.summary,
    category: source.category,
    level: source.level,
    estimatedDuration: source.estimatedDuration,
    coverImageUrl: source.coverImageUrl,
    status: "draft",
    featured: false,
    items: items.map(item => ({ contentItemId: item.contentItemId, note: item.note })),
  };
}

export async function duplicatePublicationLearningPath(publicationId: number, id: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const source = await db.select().from(learningPaths).where(and(eq(learningPaths.id, id), eq(learningPaths.publicationId, publicationId))).limit(1);
  if (!source[0]) throw new Error("Trilha não encontrada nesta publicação.");
  const items = await db.select().from(learningPathItems).where(eq(learningPathItems.learningPathId, id)).orderBy(asc(learningPathItems.sortOrder));
  return createPublicationLearningPath(publicationId, buildPublicationLearningPathDuplicateInput(source[0], items, Date.now().toString(36)));
}

export async function archivePublicationLearningPath(publicationId: number, id: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.update(learningPaths).set({ status: "draft" }).where(and(eq(learningPaths.id, id), eq(learningPaths.publicationId, publicationId)));
  return { success: true as const };
}

async function assertPublicationContentOwnership(publicationId: number, contentIds: number[]) {
  const uniqueContentIds = Array.from(new Set(contentIds));
  if (!uniqueContentIds.length) return;
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const content = await db.select({ id: contentItems.id }).from(contentItems).where(eq(contentItems.publicationId, publicationId));
  const ownedIds = new Set(content.map((item) => item.id));
  if (uniqueContentIds.some((contentId) => !ownedIds.has(contentId))) throw new Error("Todos os conteúdos precisam pertencer a esta publicação.");
}

export async function updatePublicationLearningPath(publicationId: number, id: number, input: LearningPathInput) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await assertPublicationContentOwnership(publicationId, input.items.map((item) => item.contentItemId));
  const existing = await db.select({ id: learningPaths.id }).from(learningPaths).where(and(eq(learningPaths.id, id), eq(learningPaths.publicationId, publicationId))).limit(1);
  if (!existing[0]) throw new Error("Trilha não encontrada nesta publicação.");
  await db.update(learningPaths).set({ title: input.title, slug: input.slug, summary: input.summary, category: input.category, level: input.level, estimatedDuration: input.estimatedDuration, coverImageUrl: input.coverImageUrl || null, status: input.status, featured: input.featured }).where(and(eq(learningPaths.id, id), eq(learningPaths.publicationId, publicationId)));
  await db.delete(learningPathItems).where(eq(learningPathItems.learningPathId, id));
  if (input.items.length) await db.insert(learningPathItems).values(input.items.map((item, index) => ({ learningPathId: id, contentItemId: item.contentItemId, sortOrder: (index + 1) * 10, note: item.note || null })));
  return { success: true as const };
}

export async function listPublicationContentRelationsForAdmin(publicationId: number, sourceContentId: number) {
  await assertPublicationContentOwnership(publicationId, [sourceContentId]);
  return listContentRelationsForAdmin(sourceContentId);
}

export async function replacePublicationContentRelations(publicationId: number, input: ContentRelationInput) {
  await assertPublicationContentOwnership(publicationId, [input.sourceContentId, ...input.targets.map((target) => target.targetContentId)]);
  return replaceContentRelations(input);
}

export async function replaceContentRelations(input: ContentRelationInput) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.delete(contentRelations).where(eq(contentRelations.sourceContentId, input.sourceContentId));
  if (input.targets.length) await db.insert(contentRelations).values(input.targets.map((target, index) => ({ sourceContentId: input.sourceContentId, targetContentId: target.targetContentId, relationType: target.relationType, sortOrder: (index + 1) * 10 })));
  return { success: true as const };
}

export async function listContentForAdmin() {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select().from(contentItems).orderBy(desc(contentItems.updatedAt));
}

export async function listPublicationContentForAdmin(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ id: contentItems.id, type: contentItems.type, status: contentItems.status, title: contentItems.title, slug: contentItems.slug, summary: contentItems.summary, scheduledFor: contentItems.scheduledFor, updatedAt: contentItems.updatedAt }).from(contentItems).where(eq(contentItems.publicationId, publicationId)).orderBy(desc(contentItems.updatedAt));
}

export async function getPublicationContentForIntegration(publicationId: number, slug: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select().from(contentItems).where(and(eq(contentItems.publicationId, publicationId), eq(contentItems.slug, slug))).limit(1);
  const content = result[0];
  if (!content) return null;
  const { scheduleCronTaskUid: _taskUid, authorUserId: _authorUserId, ...portableContent } = content;
  return portableContent;
}

export async function createPublicationContentItem(publicationId: number, authorUserId: number, input: ContentInput) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.insert(contentItems).values({
    ...input,
    publicationId,
    authorUserId,
    publishedAt: input.status === "published" ? new Date() : null,
    scheduledFor: input.status === "scheduled" ? input.scheduledFor ?? null : null,
  });
  const created = await db.select({ id: contentItems.id }).from(contentItems).where(and(eq(contentItems.publicationId, publicationId), eq(contentItems.slug, input.slug))).limit(1);
  return { success: true as const, id: created[0]?.id };
}

export async function previewPublicationContentImport(publicationId: number, items: Array<Pick<ContentInput, "slug" | "title">>) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const slugs = Array.from(new Set(items.map((item) => item.slug)));
  if (slugs.length !== items.length) throw new Error("O pacote contém slugs de conteúdo duplicados.");
  const existing = slugs.length ? await db.select({ slug: contentItems.slug, title: contentItems.title }).from(contentItems).where(and(eq(contentItems.publicationId, publicationId), inArray(contentItems.slug, slugs))) : [];
  return { incomingCount: items.length, newCount: items.length - existing.length, conflicts: existing };
}

export type EditorialTemplateImport = {
  title: string;
  description: string;
  contentType: "news" | "guide" | "workflow";
  snapshot: string;
};

export type EditorialTagImport = {
  name: string;
  group: string;
};

export type EditorialPathImport = {
  title: string;
  slug: string;
  summary: string;
  category: string;
  level: string;
  estimatedDuration: string;
  coverImageUrl: string | null;
  items: Array<{ contentSlug: string; note: string | null }>;
};

export type EditorialNavigationImport = {
  key: string;
  label: string;
  href: string;
  targetType: "anchor" | "route";
  status: "draft" | "published";
  sortOrder: number;
};

export type EditorialRelationImport = {
  sourceContentSlug: string;
  targets: Array<{ relationType: "next" | "deepens" | "implements"; targetContentSlug: string }>;
};

export type EditorialImportPackage = {
  content: ContentInput[];
  templates: EditorialTemplateImport[];
  tags: EditorialTagImport[];
  paths?: EditorialPathImport[];
  navigation?: EditorialNavigationImport[];
  relations?: EditorialRelationImport[];
};

const normalizeImportedTemplateTitle = (title: string) => title.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");

function assertDistinctImportedTemplateTitles(templates: EditorialTemplateImport[]) {
  const normalizedTitles = templates.map((template) => normalizeImportedTemplateTitle(template.title));
  if (new Set(normalizedTitles).size !== normalizedTitles.length) throw new Error("O pacote contém títulos de template duplicados.");
}

const normalizeImportedTagName = (name: string) => name.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");

function assertDistinctImportedTags(tags: EditorialTagImport[]) {
  const normalizedNames = tags.map((tag) => normalizeImportedTagName(tag.name));
  const slugs = tags.map((tag) => tagSlug(tag.name));
  if (new Set(normalizedNames).size !== normalizedNames.length || new Set(slugs).size !== slugs.length) throw new Error("O pacote contém nomes ou slugs de tag duplicados.");
}

function assertDistinctImportedPaths(paths: EditorialPathImport[]) {
  const slugs = paths.map((path) => path.slug);
  if (new Set(slugs).size !== slugs.length) throw new Error("O pacote contém slugs de trilha duplicados.");
}

function assertDistinctImportedNavigation(navigation: EditorialNavigationImport[]) {
  const keys = navigation.map((item) => item.key);
  if (new Set(keys).size !== keys.length) throw new Error("O pacote contém chaves de navegação duplicadas.");
}

function flattenImportedRelations(relations: EditorialRelationImport[]) {
  return relations.flatMap((relation) => relation.targets.map((target, index) => ({
    sourceContentSlug: relation.sourceContentSlug,
    targetContentSlug: target.targetContentSlug,
    relationType: target.relationType,
    sortOrder: (index + 1) * 10,
  })));
}

function assertDistinctImportedRelations(relations: EditorialRelationImport[]) {
  const flattened = flattenImportedRelations(relations);
  const keys = flattened.map((relation) => `${relation.sourceContentSlug}\u0000${relation.targetContentSlug}\u0000${relation.relationType}`);
  if (new Set(keys).size !== keys.length) throw new Error("O pacote contém relações editoriais duplicadas.");
}

export async function previewPublicationEditorialImport(publicationId: number, packageData: EditorialImportPackage) {
  const slugs = Array.from(new Set(packageData.content.map((item) => item.slug)));
  if (slugs.length !== packageData.content.length) throw new Error("O pacote contém slugs de conteúdo duplicados.");
  assertDistinctImportedTemplateTitles(packageData.templates);
  assertDistinctImportedTags(packageData.tags);
  const paths = packageData.paths ?? [];
  const navigation = packageData.navigation ?? [];
  const relations = packageData.relations ?? [];
  assertDistinctImportedPaths(paths);
  assertDistinctImportedNavigation(navigation);
  assertDistinctImportedRelations(relations);
  const pathContentSlugs = Array.from(new Set(paths.flatMap((path) => path.items.map((item) => item.contentSlug))));
  const pathSlugs = paths.map((path) => path.slug);
  const flattenedRelations = flattenImportedRelations(relations);
  const relationContentSlugs = Array.from(new Set(flattenedRelations.flatMap((relation) => [relation.sourceContentSlug, relation.targetContentSlug])));
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const [existingContent, existingTemplates, existingTags, pathContents, existingPaths, existingNavigation, relationContents] = await Promise.all([
    slugs.length ? db.select({ slug: contentItems.slug, title: contentItems.title }).from(contentItems).where(and(eq(contentItems.publicationId, publicationId), inArray(contentItems.slug, slugs))) : [],
    db.select({ title: contentTemplates.title }).from(contentTemplates).where(eq(contentTemplates.publicationId, publicationId)),
    db.select({ name: contentTags.name, slug: contentTags.slug }).from(contentTags).where(eq(contentTags.publicationId, publicationId)),
    pathContentSlugs.length ? db.select({ slug: contentItems.slug }).from(contentItems).where(and(eq(contentItems.publicationId, publicationId), inArray(contentItems.slug, pathContentSlugs))) : [],
    pathSlugs.length ? db.select({ slug: learningPaths.slug, title: learningPaths.title }).from(learningPaths).where(and(eq(learningPaths.publicationId, publicationId), inArray(learningPaths.slug, pathSlugs))) : [],
    db.select({ key: siteNavigationItems.key }).from(siteNavigationItems).where(eq(siteNavigationItems.publicationId, publicationId)),
    relationContentSlugs.length ? db.select({ id: contentItems.id, slug: contentItems.slug }).from(contentItems).where(and(eq(contentItems.publicationId, publicationId), inArray(contentItems.slug, relationContentSlugs))) : [],
  ]);
  const currentTemplateTitles = new Set(existingTemplates.map((template) => normalizeImportedTemplateTitle(template.title)));
  const templateConflicts = packageData.templates.filter((template) => currentTemplateTitles.has(normalizeImportedTemplateTitle(template.title))).map((template) => ({ title: template.title }));
  const currentTagNames = new Set(existingTags.map((tag) => normalizeImportedTagName(tag.name)));
  const currentTagSlugs = new Set(existingTags.map((tag) => tag.slug));
  const tagConflicts = packageData.tags.filter((tag) => currentTagNames.has(normalizeImportedTagName(tag.name)) || currentTagSlugs.has(tagSlug(tag.name))).map((tag) => ({ name: tag.name, slug: tagSlug(tag.name) }));
  const availablePathContentSlugs = new Set([...pathContents.map((item) => item.slug), ...packageData.content.map((item) => item.slug)]);
  const pathMissingContent = Array.from(new Set(pathContentSlugs.filter((slug) => !availablePathContentSlugs.has(slug))));
  const currentNavigationKeys = new Set(existingNavigation.map((item) => item.key));
  const navigationConflicts = navigation.filter((item) => currentNavigationKeys.has(item.key)).map((item) => ({ key: item.key, label: item.label }));
  const availableRelationContentSlugs = new Set([...relationContents.map((item) => item.slug), ...packageData.content.map((item) => item.slug)]);
  const relationMissingContent = Array.from(new Set(relationContentSlugs.filter((slug) => !availableRelationContentSlugs.has(slug))));
  const relationContentIdBySlug = new Map(relationContents.map((item) => [item.slug, item.id]));
  const sourceContentIds = Array.from(new Set(flattenedRelations.flatMap((relation) => {
    const id = relationContentIdBySlug.get(relation.sourceContentSlug);
    return id ? [id] : [];
  })));
  const existingRelations = sourceContentIds.length ? await db.select({ sourceContentId: contentRelations.sourceContentId, targetContentId: contentRelations.targetContentId, relationType: contentRelations.relationType }).from(contentRelations).where(inArray(contentRelations.sourceContentId, sourceContentIds)) : [];
  const existingRelationKeys = new Set(existingRelations.map((relation) => `${relation.sourceContentId}\u0000${relation.targetContentId}\u0000${relation.relationType}`));
  const relationConflicts = flattenedRelations.filter((relation) => {
    const sourceContentId = relationContentIdBySlug.get(relation.sourceContentSlug);
    const targetContentId = relationContentIdBySlug.get(relation.targetContentSlug);
    return sourceContentId && targetContentId && existingRelationKeys.has(`${sourceContentId}\u0000${targetContentId}\u0000${relation.relationType}`);
  });
  return {
    incomingCount: packageData.content.length,
    newCount: packageData.content.length - existingContent.length,
    conflicts: existingContent,
    incomingTemplates: packageData.templates.length,
    newTemplates: packageData.templates.length - templateConflicts.length,
    templateConflicts,
    incomingTags: packageData.tags.length,
    newTags: packageData.tags.length - tagConflicts.length,
    tagConflicts,
    incomingPaths: paths.length,
    newPaths: paths.length - existingPaths.length,
    pathConflicts: existingPaths,
    pathMissingContent,
    incomingNavigation: navigation.length,
    newNavigation: navigation.length - navigationConflicts.length,
    navigationConflicts,
    incomingRelations: flattenedRelations.length,
    newRelations: flattenedRelations.length - relationConflicts.length,
    relationConflicts: relationConflicts.map((relation) => ({ sourceContentSlug: relation.sourceContentSlug, targetContentSlug: relation.targetContentSlug, relationType: relation.relationType })),
    relationMissingContent,
  };
}

export async function importPublicationContentAsDraft(publicationId: number, authorUserId: number, items: ContentInput[]) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.transaction(async (tx) => {
    const slugs = items.map((item) => item.slug);
    if (new Set(slugs).size !== slugs.length) throw new Error("O pacote contém slugs de conteúdo duplicados.");
    const conflicts = slugs.length ? await tx.select({ slug: contentItems.slug }).from(contentItems).where(and(eq(contentItems.publicationId, publicationId), inArray(contentItems.slug, slugs))) : [];
    if (conflicts.length) throw new Error(`Existem ${conflicts.length} slug(s) que já pertencem a esta publicação.`);
    if (items.length) await tx.insert(contentItems).values(items.map((item) => ({ ...item, publicationId, authorUserId, status: "draft" as const, scheduledFor: null, publishedAt: null })));
  });
  return { importedCount: items.length, status: "draft" as const };
}

export async function importPublicationEditorialPackage(publicationId: number, authorUserId: number, packageData: EditorialImportPackage) {
  const slugs = packageData.content.map((item) => item.slug);
  if (new Set(slugs).size !== slugs.length) throw new Error("O pacote contém slugs de conteúdo duplicados.");
  assertDistinctImportedTemplateTitles(packageData.templates);
  assertDistinctImportedTags(packageData.tags);
  const paths = packageData.paths ?? [];
  const navigation = packageData.navigation ?? [];
  const relations = packageData.relations ?? [];
  assertDistinctImportedPaths(paths);
  assertDistinctImportedNavigation(navigation);
  assertDistinctImportedRelations(relations);
  const pathContentSlugs = Array.from(new Set(paths.flatMap((path) => path.items.map((item) => item.contentSlug))));
  const pathSlugs = paths.map((path) => path.slug);
  const flattenedRelations = flattenImportedRelations(relations);
  const relationContentSlugs = Array.from(new Set(flattenedRelations.flatMap((relation) => [relation.sourceContentSlug, relation.targetContentSlug])));
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  let importedNavigationCount = 0;
  let importedRelationCount = 0;
  await db.transaction(async (tx) => {
    const [contentConflicts, currentTemplates, currentTags, pathContents, pathConflicts, currentNavigation, relationContents] = await Promise.all([
      slugs.length ? tx.select({ slug: contentItems.slug }).from(contentItems).where(and(eq(contentItems.publicationId, publicationId), inArray(contentItems.slug, slugs))) : [],
      tx.select({ title: contentTemplates.title }).from(contentTemplates).where(eq(contentTemplates.publicationId, publicationId)),
      tx.select({ name: contentTags.name, slug: contentTags.slug }).from(contentTags).where(eq(contentTags.publicationId, publicationId)),
      pathContentSlugs.length ? tx.select({ slug: contentItems.slug }).from(contentItems).where(and(eq(contentItems.publicationId, publicationId), inArray(contentItems.slug, pathContentSlugs))) : [],
      pathSlugs.length ? tx.select({ slug: learningPaths.slug }).from(learningPaths).where(and(eq(learningPaths.publicationId, publicationId), inArray(learningPaths.slug, pathSlugs))) : [],
      tx.select({ key: siteNavigationItems.key, sortOrder: siteNavigationItems.sortOrder }).from(siteNavigationItems).where(eq(siteNavigationItems.publicationId, publicationId)),
      relationContentSlugs.length ? tx.select({ slug: contentItems.slug }).from(contentItems).where(and(eq(contentItems.publicationId, publicationId), inArray(contentItems.slug, relationContentSlugs))) : [],
    ]);
    if (contentConflicts.length) throw new Error(`Existem ${contentConflicts.length} slug(s) que já pertencem a esta publicação.`);
    const currentTemplateTitles = new Set(currentTemplates.map((template) => normalizeImportedTemplateTitle(template.title)));
    const templateConflicts = packageData.templates.filter((template) => currentTemplateTitles.has(normalizeImportedTemplateTitle(template.title)));
    if (templateConflicts.length) throw new Error(`Existem ${templateConflicts.length} template(s) que já pertencem a esta publicação.`);
    const currentTagNames = new Set(currentTags.map((tag) => normalizeImportedTagName(tag.name)));
    const currentTagSlugs = new Set(currentTags.map((tag) => tag.slug));
    const tagConflicts = packageData.tags.filter((tag) => currentTagNames.has(normalizeImportedTagName(tag.name)) || currentTagSlugs.has(tagSlug(tag.name)));
    if (tagConflicts.length) throw new Error(`Existem ${tagConflicts.length} tag(s) que já pertencem a esta publicação.`);
    if (pathConflicts.length) throw new Error(`Existem ${pathConflicts.length} trilha(s) que já pertencem a esta publicação.`);
    const availablePathContentSlugs = new Set([...pathContents.map((item) => item.slug), ...packageData.content.map((item) => item.slug)]);
    const missingPathContent = Array.from(new Set(pathContentSlugs.filter((slug) => !availablePathContentSlugs.has(slug))));
    if (missingPathContent.length) throw new Error(`Existem ${missingPathContent.length} conteúdo(s) de trilha ausente(s) nesta publicação.`);
    const availableRelationContentSlugs = new Set([...relationContents.map((item) => item.slug), ...packageData.content.map((item) => item.slug)]);
    const missingRelationContent = Array.from(new Set(relationContentSlugs.filter((slug) => !availableRelationContentSlugs.has(slug))));
    if (missingRelationContent.length) throw new Error(`Existem ${missingRelationContent.length} conteúdo(s) de relação editorial ausente(s) nesta publicação.`);
    if (packageData.content.length) await tx.insert(contentItems).values(packageData.content.map((item) => ({ ...item, publicationId, authorUserId, status: "draft" as const, scheduledFor: null, publishedAt: null })));
    if (packageData.templates.length) await tx.insert(contentTemplates).values(packageData.templates.map((template) => ({ ...template, publicationId, createdByUserId: authorUserId })));
    if (packageData.tags.length) await tx.insert(contentTags).values(packageData.tags.map((tag) => ({ publicationId, name: tag.name.trim().replace(/\s+/g, " "), slug: tagSlug(tag.name), group: tag.group.trim().replace(/\s+/g, " ") })));
    if (paths.length) {
      await tx.insert(learningPaths).values(paths.map((path) => ({ publicationId, title: path.title, slug: path.slug, summary: path.summary, category: path.category, level: path.level, estimatedDuration: path.estimatedDuration, coverImageUrl: path.coverImageUrl, status: "draft" as const, featured: false })));
      const [createdPaths, resolvedContent] = await Promise.all([
        tx.select({ id: learningPaths.id, slug: learningPaths.slug }).from(learningPaths).where(and(eq(learningPaths.publicationId, publicationId), inArray(learningPaths.slug, pathSlugs))),
        pathContentSlugs.length ? tx.select({ id: contentItems.id, slug: contentItems.slug }).from(contentItems).where(and(eq(contentItems.publicationId, publicationId), inArray(contentItems.slug, pathContentSlugs))) : [],
      ]);
      const pathIdBySlug = new Map(createdPaths.map((path) => [path.slug, path.id]));
      const contentIdBySlug = new Map(resolvedContent.map((item) => [item.slug, item.id]));
      const importedItems = paths.flatMap((path) => path.items.map((item, index) => ({ learningPathId: pathIdBySlug.get(path.slug)!, contentItemId: contentIdBySlug.get(item.contentSlug)!, sortOrder: (index + 1) * 10, note: item.note })));
      if (importedItems.length) await tx.insert(learningPathItems).values(importedItems);
    }
    const currentNavigationKeys = new Set(currentNavigation.map((item) => item.key));
    const importedNavigation = navigation.filter((item) => !currentNavigationKeys.has(item.key));
    importedNavigationCount = importedNavigation.length;
    if (importedNavigation.length) {
      const lastSortOrder = currentNavigation.reduce((highest, item) => Math.max(highest, item.sortOrder), 0);
      const orderedNavigation = [...importedNavigation].sort((left, right) => left.sortOrder - right.sortOrder);
      await tx.insert(siteNavigationItems).values(orderedNavigation.map((item, index) => ({
        publicationId,
        key: item.key,
        label: item.label,
        href: item.href,
        targetType: item.targetType,
        status: "draft" as const,
        visible: false,
        sortOrder: lastSortOrder + (index + 1) * 10,
      })));
    }
    if (flattenedRelations.length) {
      const resolvedContent = await tx.select({ id: contentItems.id, slug: contentItems.slug }).from(contentItems).where(and(eq(contentItems.publicationId, publicationId), inArray(contentItems.slug, relationContentSlugs)));
      const contentIdBySlug = new Map(resolvedContent.map((item) => [item.slug, item.id]));
      const sourceContentIds = Array.from(new Set(flattenedRelations.map((relation) => contentIdBySlug.get(relation.sourceContentSlug)!)));
      const existingRelations = await tx.select({ sourceContentId: contentRelations.sourceContentId, targetContentId: contentRelations.targetContentId, relationType: contentRelations.relationType }).from(contentRelations).where(inArray(contentRelations.sourceContentId, sourceContentIds));
      const existingRelationKeys = new Set(existingRelations.map((relation) => `${relation.sourceContentId}\u0000${relation.targetContentId}\u0000${relation.relationType}`));
      const importedRelations = flattenedRelations.flatMap((relation) => {
        const sourceContentId = contentIdBySlug.get(relation.sourceContentSlug)!;
        const targetContentId = contentIdBySlug.get(relation.targetContentSlug)!;
        const key = `${sourceContentId}\u0000${targetContentId}\u0000${relation.relationType}`;
        return existingRelationKeys.has(key) ? [] : [{ sourceContentId, targetContentId, relationType: relation.relationType, sortOrder: relation.sortOrder }];
      });
      importedRelationCount = importedRelations.length;
      if (importedRelations.length) await tx.insert(contentRelations).values(importedRelations);
    }
  });
  return {
    importedCount: packageData.content.length,
    importedTemplateCount: packageData.templates.length,
    importedTagCount: packageData.tags.length,
    importedPathCount: paths.length,
    importedNavigationCount,
    importedRelationCount,
    status: "draft" as const,
  };
}

export async function getPublicationAuthor(publicationId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const author = await db.select({ id: users.id, name: users.name, role: publicationMembers.role, headline: publicationAuthorProfiles.headline, bio: publicationAuthorProfiles.bio, avatarUrl: publicationAuthorProfiles.avatarUrl, websiteUrl: publicationAuthorProfiles.websiteUrl, socialUrl: publicationAuthorProfiles.socialUrl }).from(users).innerJoin(publicationMembers, and(eq(publicationMembers.userId, users.id), eq(publicationMembers.publicationId, publicationId))).leftJoin(publicationAuthorProfiles, and(eq(publicationAuthorProfiles.userId, users.id), eq(publicationAuthorProfiles.publicationId, publicationId))).where(eq(users.id, userId)).limit(1);
  return author[0];
}

export async function listPublicationAuthorProfiles(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select({ userId: users.id, name: users.name, email: users.email, role: publicationMembers.role, headline: publicationAuthorProfiles.headline, bio: publicationAuthorProfiles.bio, avatarUrl: publicationAuthorProfiles.avatarUrl, websiteUrl: publicationAuthorProfiles.websiteUrl, socialUrl: publicationAuthorProfiles.socialUrl }).from(publicationMembers).innerJoin(users, eq(users.id, publicationMembers.userId)).leftJoin(publicationAuthorProfiles, and(eq(publicationAuthorProfiles.publicationId, publicationId), eq(publicationAuthorProfiles.userId, users.id))).where(eq(publicationMembers.publicationId, publicationId)).orderBy(asc(users.name), asc(users.email));
}

export async function upsertPublicationAuthorProfile(publicationId: number, userId: number, input: { headline?: string | null; bio?: string | null; avatarUrl?: string | null; websiteUrl?: string | null; socialUrl?: string | null }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const member = await db.select({ id: publicationMembers.id }).from(publicationMembers).where(and(eq(publicationMembers.publicationId, publicationId), eq(publicationMembers.userId, userId))).limit(1);
  if (!member[0]) throw new Error("A autora precisa pertencer a esta publicação.");
  await db.insert(publicationAuthorProfiles).values({ publicationId, userId, ...input }).onDuplicateKeyUpdate({ set: input });
  return getPublicationAuthor(publicationId, userId);
}

export async function getPublicationAuthorArchive(publicationId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const [author, content] = await Promise.all([
    getPublicationAuthor(publicationId, userId),
    db.select().from(contentItems).where(and(eq(contentItems.publicationId, publicationId), eq(contentItems.authorUserId, userId), eq(contentItems.status, "published"), eq(contentItems.accessLevel, "public"))).orderBy(desc(contentItems.publishedAt)),
  ]);
  return author ? { author, content } : undefined;
}

export async function getPublicationContentForAdmin(publicationId: number, contentId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select().from(contentItems).where(and(eq(contentItems.id, contentId), eq(contentItems.publicationId, publicationId))).limit(1);
  return result[0];
}

export async function listContentRevisions(publicationId: number, contentItemId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select().from(contentRevisions).where(and(eq(contentRevisions.publicationId, publicationId), eq(contentRevisions.contentItemId, contentItemId))).orderBy(desc(contentRevisions.version));
}

export async function createContentRevision(input: { publicationId: number; contentItemId: number; snapshot: string; authorUserId: number; changeNote?: string | null }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const latest = await db.select({ version: contentRevisions.version }).from(contentRevisions).where(and(eq(contentRevisions.publicationId, input.publicationId), eq(contentRevisions.contentItemId, input.contentItemId))).orderBy(desc(contentRevisions.version)).limit(1);
  const version = (latest[0]?.version ?? 0) + 1;
  await db.insert(contentRevisions).values({ ...input, version, changeNote: input.changeNote || null });
  return { success: true as const, version };
}

export async function restoreContentRevision(publicationId: number, contentItemId: number, revisionId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const revision = await db.select().from(contentRevisions).where(and(eq(contentRevisions.id, revisionId), eq(contentRevisions.publicationId, publicationId), eq(contentRevisions.contentItemId, contentItemId))).limit(1);
  if (!revision[0]) throw new Error("Versão não encontrada nesta publicação.");
  let snapshot: Record<string, unknown>;
  try { snapshot = JSON.parse(revision[0].snapshot) as Record<string, unknown>; } catch { throw new Error("Esta versão não pode ser restaurada."); }
  const allowed = ["type", "status", "title", "slug", "summary", "body", "richContent", "category", "tools", "level", "duration", "artifact", "promptContent", "skillContent", "toolOptions", "tags", "qaChecklist", "featured", "publishedAt", "scheduledFor"];
  const updateSet = Object.fromEntries(allowed.filter(key => key in snapshot).map(key => [key, snapshot[key]]));
  await db.update(contentItems).set(updateSet).where(and(eq(contentItems.id, contentItemId), eq(contentItems.publicationId, publicationId)));
  return { success: true as const };
}

export async function listEditorialNotes(publicationId: number, contentItemId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select().from(editorialNotes).where(and(eq(editorialNotes.publicationId, publicationId), eq(editorialNotes.contentItemId, contentItemId))).orderBy(desc(editorialNotes.createdAt));
}

export async function createEditorialNote(input: { publicationId: number; contentItemId: number; authorUserId: number; message: string }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.insert(editorialNotes).values(input);
  return { success: true as const };
}

export async function updateEditorialReview(input: { publicationId: number; contentItemId: number; status: "needs_review" | "changes_requested" | "approved"; requestedByUserId: number; reviewerUserId?: number | null; feedback?: string | null; reviewedAt?: Date | null }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const existing = await db.select({ id: editorialReviews.id }).from(editorialReviews).where(eq(editorialReviews.contentItemId, input.contentItemId)).limit(1);
  if (existing[0]) await db.update(editorialReviews).set({ status: input.status, reviewerUserId: input.reviewerUserId ?? null, feedback: input.feedback ?? null, reviewedAt: input.reviewedAt ?? null }).where(eq(editorialReviews.id, existing[0].id));
  else await db.insert(editorialReviews).values(input);
  return { success: true as const };
}

export async function getEditorialReview(publicationId: number, contentItemId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const review = await db.select().from(editorialReviews).where(and(eq(editorialReviews.publicationId, publicationId), eq(editorialReviews.contentItemId, contentItemId))).limit(1);
  return review[0];
}

export async function listPublicationTemplates(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select().from(contentTemplates).where(eq(contentTemplates.publicationId, publicationId)).orderBy(desc(contentTemplates.updatedAt));
}

export async function createPublicationTemplate(input: { publicationId: number; title: string; description: string; contentType: "news" | "guide" | "workflow"; snapshot: string; createdByUserId: number }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.insert(contentTemplates).values(input);
  return { success: true as const };
}

export async function updatePublicationContentItem(publicationId: number, contentId: number, input: ContentInput) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const current = await getPublicationContentForAdmin(publicationId, contentId);
  if (!current) throw new Error("Conteúdo não encontrado nesta publicação.");
  await db.update(contentItems).set({
    ...input,
    publishedAt: input.status === "published" ? current.publishedAt ?? new Date() : current.publishedAt,
    scheduledFor: input.status === "scheduled" ? input.scheduledFor : null,
    scheduleCronTaskUid: input.status === "scheduled" ? current.scheduleCronTaskUid : null,
  }).where(and(eq(contentItems.id, contentId), eq(contentItems.publicationId, publicationId)));
  return { success: true as const };
}

export async function createContentItem(input: ContentInput) {
  void input;
  throw new Error("Use a criação contextual da publicação selecionada.");
}

export async function updateContentItem(id: number, input: ContentInput) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const current = await db.select().from(contentItems).where(eq(contentItems.id, id)).limit(1);
  if (!current[0]) throw new Error("Conteúdo não encontrado.");

  await db
    .update(contentItems)
    .set({
      ...input,
      publishedAt: input.status === "published" ? current[0].publishedAt ?? new Date() : current[0].publishedAt,
      scheduledFor: input.status === "scheduled" ? input.scheduledFor : null,
      scheduleCronTaskUid: input.status === "scheduled" ? current[0].scheduleCronTaskUid : null,
    })
    .where(eq(contentItems.id, id));
  return { success: true as const };
}

export async function archiveContentItem(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.update(contentItems).set({ status: "archived", scheduledFor: null, scheduleCronTaskUid: null }).where(eq(contentItems.id, id));
  return { success: true as const };
}

export async function archivePublicationContentItem(publicationId: number, contentId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.update(contentItems).set({ status: "archived", scheduledFor: null, scheduleCronTaskUid: null }).where(and(eq(contentItems.id, contentId), eq(contentItems.publicationId, publicationId)));
  return { success: true as const };
}

export async function setContentScheduleTask(id: number, taskUid: string | null) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.update(contentItems).set({ scheduleCronTaskUid: taskUid, scheduleLastAttemptAt: null, scheduleFailureCount: 0, scheduleLastError: null }).where(eq(contentItems.id, id));
}

export async function recordScheduledContentAttempt(taskUid: string, now = new Date()) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.update(contentItems).set({ scheduleLastAttemptAt: now }).where(and(eq(contentItems.scheduleCronTaskUid, taskUid), eq(contentItems.status, "scheduled")));
}

export async function recordScheduledContentFailure(taskUid: string, error: unknown, now = new Date()) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const message = error instanceof Error ? error.message : "Falha desconhecida ao executar a agenda.";
  await db.update(contentItems).set({ scheduleLastAttemptAt: now, scheduleFailureCount: sql`${contentItems.scheduleFailureCount} + 1`, scheduleLastError: message.slice(0, 500) }).where(and(eq(contentItems.scheduleCronTaskUid, taskUid), eq(contentItems.status, "scheduled")));
}

export async function listDueScheduledContent(now = new Date(), limit = 100) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db
    .select({ id: contentItems.id, taskUid: contentItems.scheduleCronTaskUid, scheduledFor: contentItems.scheduledFor })
    .from(contentItems)
    .innerJoin(publications, eq(publications.id, contentItems.publicationId))
    .innerJoin(accounts, eq(accounts.id, publications.accountId))
    .where(and(eq(accounts.status, "active"), eq(contentItems.status, "scheduled"), lte(contentItems.scheduledFor, now), isNotNull(contentItems.scheduleCronTaskUid)))
    .orderBy(asc(contentItems.scheduledFor), asc(contentItems.id))
    .limit(limit);
}

export async function getContentSchedule(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const content = await db.select().from(contentItems).where(eq(contentItems.id, id)).limit(1);
  return content[0];
}

export async function publishScheduledContentByTaskUid(taskUid: string, now = new Date()) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const pending = await db.select().from(contentItems).where(and(eq(contentItems.scheduleCronTaskUid, taskUid), eq(contentItems.status, "scheduled"))).limit(1);
  const content = pending[0];
  if (!content) return { published: false as const, skipped: "orphan" as const };
  if (!content.scheduledFor || content.scheduledFor.getTime() > now.getTime()) return { published: false as const, skipped: "too_early" as const };

  const result = await db.update(contentItems).set({ status: "published", publishedAt: now, scheduledFor: null, scheduleCronTaskUid: null, scheduleLastError: null }).where(and(eq(contentItems.id, content.id), eq(contentItems.scheduleCronTaskUid, taskUid), eq(contentItems.status, "scheduled"), lte(contentItems.scheduledFor, now)));
  if (!result[0]?.affectedRows) return { published: false as const, skipped: "already_processed" as const };
  return { published: true as const, contentId: content.id };
}

export async function listTeamInterestLeads() {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select().from(teamInterestLeads).orderBy(desc(teamInterestLeads.createdAt));
}

export async function listNewsletterSubscribers() {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.createdAt));
}

export async function listPublicationTeamInterestLeads(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select().from(teamInterestLeads).where(eq(teamInterestLeads.publicationId, publicationId)).orderBy(desc(teamInterestLeads.createdAt));
}

export async function listPublicationNewsletterSubscribers(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select().from(newsletterSubscribers).where(eq(newsletterSubscribers.publicationId, publicationId)).orderBy(desc(newsletterSubscribers.createdAt));
}

export async function listPublicationAudienceSegments(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const [segments, members] = await Promise.all([
    db.select().from(audienceSegments).where(eq(audienceSegments.publicationId, publicationId)).orderBy(desc(audienceSegments.createdAt)),
    db.select({ segmentId: audienceSegmentMembers.segmentId, subscriberId: audienceSegmentMembers.subscriberId }).from(audienceSegmentMembers).where(eq(audienceSegmentMembers.publicationId, publicationId)),
  ]);
  const membersBySegment = new Map<number, number[]>();
  for (const member of members) membersBySegment.set(member.segmentId, [...(membersBySegment.get(member.segmentId) ?? []), member.subscriberId]);
  return segments.map((segment) => ({ ...segment, memberCount: membersBySegment.get(segment.id)?.length ?? 0, subscriberIds: membersBySegment.get(segment.id) ?? [] }));
}

export async function createPublicationAudienceSegment(publicationId: number, input: { name: string; description?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.insert(audienceSegments).values({ publicationId, name: input.name, description: input.description?.trim() || null });
  const created = await db.select().from(audienceSegments).where(and(eq(audienceSegments.publicationId, publicationId), eq(audienceSegments.name, input.name))).limit(1);
  if (!created[0]) throw new Error("Não foi possível criar o segmento.");
  return { ...created[0], memberCount: 0, subscriberIds: [] };
}

export async function replacePublicationAudienceSegmentMembers(publicationId: number, segmentId: number, subscriberIds: number[]) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.transaction(async (tx) => {
    const segment = await tx.select({ id: audienceSegments.id }).from(audienceSegments).where(and(eq(audienceSegments.id, segmentId), eq(audienceSegments.publicationId, publicationId))).limit(1);
    if (!segment[0]) throw new Error("Segmento não encontrado nesta publicação.");
    if (subscriberIds.length) {
      const subscribers = await tx.select({ id: newsletterSubscribers.id }).from(newsletterSubscribers).where(and(eq(newsletterSubscribers.publicationId, publicationId), inArray(newsletterSubscribers.id, subscriberIds)));
      if (subscribers.length !== subscriberIds.length) throw new Error("Um ou mais assinantes não pertencem a esta publicação.");
    }
    await tx.delete(audienceSegmentMembers).where(and(eq(audienceSegmentMembers.publicationId, publicationId), eq(audienceSegmentMembers.segmentId, segmentId)));
    if (subscriberIds.length) await tx.insert(audienceSegmentMembers).values(subscriberIds.map((subscriberId) => ({ publicationId, segmentId, subscriberId })));
  });
  return listPublicationAudienceSegments(publicationId);
}

export async function listPublicationNewsletterSubscriberPreferences(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select().from(newsletterSubscriberPreferences).where(eq(newsletterSubscriberPreferences.publicationId, publicationId)).orderBy(asc(newsletterSubscriberPreferences.topic));
}

export async function replacePublicationNewsletterSubscriberPreferences(publicationId: number, subscriberId: number, preferences: Array<{ topic: string; frequency: "weekly" | "important" | "all" }>) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.transaction(async (tx) => {
    const subscriber = await tx.select({ id: newsletterSubscribers.id }).from(newsletterSubscribers).where(and(eq(newsletterSubscribers.id, subscriberId), eq(newsletterSubscribers.publicationId, publicationId))).limit(1);
    if (!subscriber[0]) throw new Error("Assinante não encontrado nesta publicação.");
    await tx.delete(newsletterSubscriberPreferences).where(and(eq(newsletterSubscriberPreferences.publicationId, publicationId), eq(newsletterSubscriberPreferences.subscriberId, subscriberId)));
    if (preferences.length) await tx.insert(newsletterSubscriberPreferences).values(preferences.map((preference) => ({ publicationId, subscriberId, ...preference })));
  });
  return listPublicationNewsletterSubscriberPreferences(publicationId);
}

export async function getReaderNewsletterPreferences(publicationId: number, email: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const subscriber = await db.select({ id: newsletterSubscribers.id, email: newsletterSubscribers.email, status: newsletterSubscribers.status, consentedAt: newsletterSubscribers.consentedAt }).from(newsletterSubscribers).where(and(eq(newsletterSubscribers.publicationId, publicationId), eq(newsletterSubscribers.email, email))).limit(1);
  if (!subscriber[0]) return { subscriber: null, preferences: [] as Array<{ topic: string; frequency: "weekly" | "important" | "all" }> };
  const preferences = await db.select({ topic: newsletterSubscriberPreferences.topic, frequency: newsletterSubscriberPreferences.frequency }).from(newsletterSubscriberPreferences).where(and(eq(newsletterSubscriberPreferences.publicationId, publicationId), eq(newsletterSubscriberPreferences.subscriberId, subscriber[0].id))).orderBy(asc(newsletterSubscriberPreferences.topic));
  return { subscriber: subscriber[0], preferences };
}

export async function replaceReaderNewsletterPreferences(publicationId: number, email: string, preferences: Array<{ topic: string; frequency: "weekly" | "important" | "all" }>) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.transaction(async (tx) => {
    const subscriber = await tx.select({ id: newsletterSubscribers.id }).from(newsletterSubscribers).where(and(eq(newsletterSubscribers.publicationId, publicationId), eq(newsletterSubscribers.email, email))).limit(1);
    if (!subscriber[0]) throw new Error("Você ainda não está inscrito na newsletter desta publicação.");
    await tx.delete(newsletterSubscriberPreferences).where(and(eq(newsletterSubscriberPreferences.publicationId, publicationId), eq(newsletterSubscriberPreferences.subscriberId, subscriber[0].id)));
    if (preferences.length) await tx.insert(newsletterSubscriberPreferences).values(preferences.map((preference) => ({ publicationId, subscriberId: subscriber[0].id, ...preference })));
  });
  return getReaderNewsletterPreferences(publicationId, email);
}

export type NewsletterCampaignInput = {
  title: string;
  subject: string;
  previewText?: string;
  body: string;
  audienceType: "all_active" | "segment";
  segmentId?: number | null;
};

export async function listPublicationNewsletterCampaigns(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const [campaigns, deliveries] = await Promise.all([
    db.select().from(newsletterCampaigns).where(eq(newsletterCampaigns.publicationId, publicationId)).orderBy(desc(newsletterCampaigns.updatedAt)),
    db.select({ campaignId: newsletterCampaignDeliveries.campaignId, status: newsletterCampaignDeliveries.status, sentAt: newsletterCampaignDeliveries.sentAt, deliveredAt: newsletterCampaignDeliveries.deliveredAt, firstOpenedAt: newsletterCampaignDeliveries.firstOpenedAt, openCount: newsletterCampaignDeliveries.openCount, firstClickedAt: newsletterCampaignDeliveries.firstClickedAt, clickCount: newsletterCampaignDeliveries.clickCount }).from(newsletterCampaignDeliveries).where(eq(newsletterCampaignDeliveries.publicationId, publicationId)),
  ]);
  const emptyCounts = () => ({ recipientCount: 0, pendingCount: 0, processingCount: 0, sentCount: 0, deliveredCount: 0, failedCount: 0, skippedCount: 0, acceptedRecipientCount: 0, deliveredRecipientCount: 0, uniqueOpenedCount: 0, openEventCount: 0, uniqueClickedCount: 0, clickEventCount: 0 });
  const deliveryCounts = new Map<number, ReturnType<typeof emptyCounts>>();
  for (const delivery of deliveries) {
    const count = deliveryCounts.get(delivery.campaignId) ?? emptyCounts();
    count.recipientCount += 1;
    if (delivery.status === "pending") count.pendingCount += 1;
    if (delivery.status === "processing") count.processingCount += 1;
    if (delivery.status === "sent") count.sentCount += 1;
    if (delivery.status === "delivered") count.deliveredCount += 1;
    if (delivery.status === "failed") count.failedCount += 1;
    if (delivery.status === "skipped") count.skippedCount += 1;
    if (delivery.sentAt) count.acceptedRecipientCount += 1;
    if (delivery.deliveredAt) count.deliveredRecipientCount += 1;
    if (delivery.firstOpenedAt) count.uniqueOpenedCount += 1;
    count.openEventCount += delivery.openCount;
    if (delivery.firstClickedAt) count.uniqueClickedCount += 1;
    count.clickEventCount += delivery.clickCount;
    deliveryCounts.set(delivery.campaignId, count);
  }
  return campaigns.map((campaign) => {
    const counts = deliveryCounts.get(campaign.id) ?? emptyCounts();
    const engagementDenominator = Math.max(counts.deliveredRecipientCount, counts.acceptedRecipientCount, counts.uniqueOpenedCount, counts.uniqueClickedCount);
    return { ...campaign, ...counts, uniqueOpenRate: engagementDenominator ? counts.uniqueOpenedCount / engagementDenominator : 0, uniqueClickRate: engagementDenominator ? counts.uniqueClickedCount / engagementDenominator : 0 };
  });
}

export async function getPublicationAudienceReport(publicationId: number) {
  const [subscribers, preferences, segments, campaigns] = await Promise.all([
    listPublicationNewsletterSubscribers(publicationId),
    listPublicationNewsletterSubscriberPreferences(publicationId),
    listPublicationAudienceSegments(publicationId),
    listPublicationNewsletterCampaigns(publicationId),
  ]);
  const since = new Date();
  since.setDate(since.getDate() - 30);
  const active = subscribers.filter((subscriber) => subscriber.status === "active");
  const interests = new Map<string, number>();
  for (const preference of preferences) interests.set(preference.topic, (interests.get(preference.topic) ?? 0) + 1);
  const campaignsByStatus = new Map<string, number>();
  for (const campaign of campaigns) campaignsByStatus.set(campaign.status, (campaignsByStatus.get(campaign.status) ?? 0) + 1);
  const campaignEngagement = {
    acceptedRecipients: campaigns.reduce((total, campaign) => total + campaign.acceptedRecipientCount, 0),
    deliveredRecipients: campaigns.reduce((total, campaign) => total + campaign.deliveredRecipientCount, 0),
    uniqueOpenedRecipients: campaigns.reduce((total, campaign) => total + campaign.uniqueOpenedCount, 0),
    openEvents: campaigns.reduce((total, campaign) => total + campaign.openEventCount, 0),
    uniqueClickedRecipients: campaigns.reduce((total, campaign) => total + campaign.uniqueClickedCount, 0),
    clickEvents: campaigns.reduce((total, campaign) => total + campaign.clickEventCount, 0),
  };
  const engagementDenominator = Math.max(campaignEngagement.deliveredRecipients, campaignEngagement.acceptedRecipients, campaignEngagement.uniqueOpenedRecipients, campaignEngagement.uniqueClickedRecipients);
  return {
    periodStart: since.toISOString(),
    totals: { subscribers: subscribers.length, activeSubscribers: active.length, newSubscribersLast30Days: subscribers.filter((subscriber) => subscriber.createdAt >= since).length, consentedSubscribers: subscribers.filter((subscriber) => Boolean(subscriber.consentedAt)).length, unsubscribedSubscribers: subscribers.filter((subscriber) => subscriber.status === "unsubscribed").length },
    interests: Array.from(interests.entries()).map(([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic, "pt-BR")),
    segments: segments.map((segment) => ({ id: segment.id, name: segment.name, memberCount: segment.memberCount })).sort((a, b) => b.memberCount - a.memberCount || a.name.localeCompare(b.name, "pt-BR")),
    campaigns: {
      total: campaigns.length,
      byStatus: Array.from(campaignsByStatus.entries()).map(([status, count]) => ({ status, count })),
      recipientsPrepared: campaigns.reduce((total, campaign) => total + campaign.recipientCount, 0),
      pendingDeliveries: campaigns.reduce((total, campaign) => total + campaign.pendingCount + campaign.processingCount, 0),
      acceptedDeliveries: campaigns.reduce((total, campaign) => total + campaign.sentCount + campaign.deliveredCount, 0),
      deliveredDeliveries: campaigns.reduce((total, campaign) => total + campaign.deliveredCount, 0),
      failedDeliveries: campaigns.reduce((total, campaign) => total + campaign.failedCount, 0),
      skippedDeliveries: campaigns.reduce((total, campaign) => total + campaign.skippedCount, 0),
      ...campaignEngagement,
      uniqueOpenRate: engagementDenominator ? campaignEngagement.uniqueOpenedRecipients / engagementDenominator : 0,
      uniqueClickRate: engagementDenominator ? campaignEngagement.uniqueClickedRecipients / engagementDenominator : 0,
    },
  };
}

export async function createPublicationNewsletterCampaign(publicationId: number, createdByUserId: number, input: NewsletterCampaignInput) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const segmentId = input.audienceType === "segment" ? input.segmentId ?? null : null;
  if (input.audienceType === "segment") {
    if (!segmentId) throw new Error("Selecione um segmento desta publicação.");
    const segment = await db.select({ id: audienceSegments.id }).from(audienceSegments).where(and(eq(audienceSegments.id, segmentId), eq(audienceSegments.publicationId, publicationId))).limit(1);
    if (!segment[0]) throw new Error("Segmento não encontrado nesta publicação.");
  }
  await db.insert(newsletterCampaigns).values({ publicationId, createdByUserId, title: input.title, subject: input.subject, previewText: input.previewText ?? "", body: input.body, audienceType: input.audienceType, segmentId });
  const created = await db.select().from(newsletterCampaigns).where(and(eq(newsletterCampaigns.publicationId, publicationId), eq(newsletterCampaigns.title, input.title))).orderBy(desc(newsletterCampaigns.createdAt)).limit(1);
  if (!created[0]) throw new Error("Não foi possível criar a campanha.");
  return { ...created[0], recipientCount: 0, pendingCount: 0 };
}

export async function updatePublicationNewsletterCampaign(publicationId: number, campaignId: number, input: NewsletterCampaignInput) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const segmentId = input.audienceType === "segment" ? input.segmentId ?? null : null;
  if (input.audienceType === "segment") {
    if (!segmentId) throw new Error("Selecione um segmento desta publicação.");
    const segment = await db.select({ id: audienceSegments.id }).from(audienceSegments).where(and(eq(audienceSegments.id, segmentId), eq(audienceSegments.publicationId, publicationId))).limit(1);
    if (!segment[0]) throw new Error("Segmento não encontrado nesta publicação.");
  }
  const result = await db.update(newsletterCampaigns).set({ title: input.title, subject: input.subject, previewText: input.previewText ?? "", body: input.body, audienceType: input.audienceType, segmentId }).where(and(eq(newsletterCampaigns.id, campaignId), eq(newsletterCampaigns.publicationId, publicationId), eq(newsletterCampaigns.status, "draft")));
  if (!result[0]?.affectedRows) throw new Error("A campanha não existe nesta publicação ou não está mais em rascunho.");
  return { success: true as const };
}

export async function archivePublicationNewsletterCampaign(publicationId: number, campaignId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.update(newsletterCampaigns).set({ status: "archived" }).where(and(eq(newsletterCampaigns.id, campaignId), eq(newsletterCampaigns.publicationId, publicationId), eq(newsletterCampaigns.status, "draft")));
  if (!result[0]?.affectedRows) throw new Error("Somente rascunhos desta publicação podem ser arquivados.");
  return { success: true as const };
}

export async function preparePublicationNewsletterCampaignRecipients(publicationId: number, campaignId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  let preparedCount = 0;
  await db.transaction(async (tx) => {
    const campaign = await tx.select().from(newsletterCampaigns).where(and(eq(newsletterCampaigns.id, campaignId), eq(newsletterCampaigns.publicationId, publicationId))).limit(1);
    const selectedCampaign = campaign[0];
    if (!selectedCampaign) throw new Error("Campanha não encontrada nesta publicação.");
    if (selectedCampaign.status !== "draft") throw new Error("A fila só pode ser preparada para uma campanha em rascunho.");
    let subscribers: Array<{ id: number; email: string }> = [];
    if (selectedCampaign.audienceType === "all_active") {
      subscribers = await tx.select({ id: newsletterSubscribers.id, email: newsletterSubscribers.email }).from(newsletterSubscribers).where(and(eq(newsletterSubscribers.publicationId, publicationId), eq(newsletterSubscribers.status, "active"), isNotNull(newsletterSubscribers.consentedAt)));
    } else {
      if (!selectedCampaign.segmentId) throw new Error("A campanha não possui um segmento válido.");
      const segment = await tx.select({ id: audienceSegments.id }).from(audienceSegments).where(and(eq(audienceSegments.id, selectedCampaign.segmentId), eq(audienceSegments.publicationId, publicationId))).limit(1);
      if (!segment[0]) throw new Error("Segmento não encontrado nesta publicação.");
      const members = await tx.select({ subscriberId: audienceSegmentMembers.subscriberId }).from(audienceSegmentMembers).where(and(eq(audienceSegmentMembers.publicationId, publicationId), eq(audienceSegmentMembers.segmentId, selectedCampaign.segmentId)));
      if (members.length) subscribers = await tx.select({ id: newsletterSubscribers.id, email: newsletterSubscribers.email }).from(newsletterSubscribers).where(and(eq(newsletterSubscribers.publicationId, publicationId), eq(newsletterSubscribers.status, "active"), isNotNull(newsletterSubscribers.consentedAt), inArray(newsletterSubscribers.id, members.map((member) => member.subscriberId))));
    }
    if (!subscribers.length) throw new Error("Não há assinantes ativos nesta audiência.");
    await tx.insert(newsletterCampaignDeliveries).values(subscribers.map((subscriber) => ({ publicationId, campaignId, subscriberId: subscriber.id, email: subscriber.email, status: "pending" as const })));
    await tx.update(newsletterCampaigns).set({ status: "prepared", preparedAt: new Date() }).where(and(eq(newsletterCampaigns.id, campaignId), eq(newsletterCampaigns.publicationId, publicationId), eq(newsletterCampaigns.status, "draft")));
    preparedCount = subscribers.length;
  });
  return { campaignId, preparedCount };
}

export async function queuePublicationNewsletterCampaign(publicationId: number, campaignId: number, now = new Date()) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.update(newsletterCampaigns).set({ status: "queued", queuedAt: now }).where(and(
    eq(newsletterCampaigns.id, campaignId),
    eq(newsletterCampaigns.publicationId, publicationId),
    eq(newsletterCampaigns.status, "prepared"),
  ));
  if (!result[0]?.affectedRows) throw new Error("A campanha não está preparada para envio nesta publicação.");
  return { campaignId, queuedAt: now };
}

export async function resetPublicationNewsletterCampaignPreparation(publicationId: number, campaignId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.transaction(async tx => {
    const result = await tx.update(newsletterCampaigns).set({ status: "draft", preparedAt: null }).where(and(
      eq(newsletterCampaigns.id, campaignId),
      eq(newsletterCampaigns.publicationId, publicationId),
      eq(newsletterCampaigns.status, "prepared"),
    ));
    if (!result[0]?.affectedRows) throw new Error("A campanha não está aguardando confirmação nesta publicação.");
    await tx.delete(newsletterCampaignDeliveries).where(and(
      eq(newsletterCampaignDeliveries.publicationId, publicationId),
      eq(newsletterCampaignDeliveries.campaignId, campaignId),
    ));
    return { campaignId, status: "draft" as const };
  });
}

export async function retryPublicationNewsletterCampaignFailures(publicationId: number, campaignId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.transaction(async tx => {
    const campaign = await tx.select({ id: newsletterCampaigns.id }).from(newsletterCampaigns).where(and(
      eq(newsletterCampaigns.id, campaignId),
      eq(newsletterCampaigns.publicationId, publicationId),
      eq(newsletterCampaigns.status, "partially_failed"),
    )).limit(1);
    if (!campaign[0]) throw new Error("A campanha não possui falhas que possam ser reenfileiradas.");
    const result = await tx.update(newsletterCampaignDeliveries).set({
      status: "pending",
      providerEmailId: null,
      attemptCount: 0,
      retryGeneration: sql`${newsletterCampaignDeliveries.retryGeneration} + 1`,
      failureReason: null,
      lastAttemptAt: null,
      lockedAt: null,
      providerStatusUpdatedAt: null,
      sentAt: null,
      deliveredAt: null,
    }).where(and(
      eq(newsletterCampaignDeliveries.publicationId, publicationId),
      eq(newsletterCampaignDeliveries.campaignId, campaignId),
      eq(newsletterCampaignDeliveries.status, "failed"),
    ));
    const retryCount = Number(result[0]?.affectedRows ?? 0);
    if (!retryCount) throw new Error("A campanha não possui entregas com falha para reenfileirar.");
    await tx.update(newsletterCampaigns).set({ status: "queued", sentAt: null }).where(and(
      eq(newsletterCampaigns.id, campaignId),
      eq(newsletterCampaigns.publicationId, publicationId),
      eq(newsletterCampaigns.status, "partially_failed"),
    ));
    return { campaignId, retryCount };
  });
}

export async function listPublicationNewsletterCampaignRecipients(publicationId: number, campaignId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const campaign = await db.select({ id: newsletterCampaigns.id, title: newsletterCampaigns.title, status: newsletterCampaigns.status }).from(newsletterCampaigns).where(and(eq(newsletterCampaigns.id, campaignId), eq(newsletterCampaigns.publicationId, publicationId))).limit(1);
  if (!campaign[0]) throw new Error("Campanha não encontrada nesta publicação.");
  const recipients = await db.select({ email: newsletterCampaignDeliveries.email, status: newsletterCampaignDeliveries.status, createdAt: newsletterCampaignDeliveries.createdAt }).from(newsletterCampaignDeliveries).where(and(eq(newsletterCampaignDeliveries.publicationId, publicationId), eq(newsletterCampaignDeliveries.campaignId, campaignId)));
  return { campaign: campaign[0], recipients };
}

export type NewsletterDeliveryCandidate = {
  id: number;
  publicationId: number;
  campaignId: number;
  subscriberId: number;
  email: string;
  retryGeneration: number;
};

export async function listDispatchableNewsletterDeliveries(now = new Date(), limit = 20, maxAttempts = 3, leaseMs = 15 * 60 * 1000) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const staleBefore = new Date(now.getTime() - leaseMs);
  return db.select({
    id: newsletterCampaignDeliveries.id,
    publicationId: newsletterCampaignDeliveries.publicationId,
    campaignId: newsletterCampaignDeliveries.campaignId,
    subscriberId: newsletterCampaignDeliveries.subscriberId,
    email: newsletterCampaignDeliveries.email,
    retryGeneration: newsletterCampaignDeliveries.retryGeneration,
  }).from(newsletterCampaignDeliveries)
    .innerJoin(newsletterCampaigns, and(
      eq(newsletterCampaigns.id, newsletterCampaignDeliveries.campaignId),
      eq(newsletterCampaigns.publicationId, newsletterCampaignDeliveries.publicationId),
    ))
    .innerJoin(publications, eq(publications.id, newsletterCampaignDeliveries.publicationId))
    .innerJoin(accounts, eq(accounts.id, publications.accountId))
    .where(and(
      eq(accounts.status, "active"),
      inArray(newsletterCampaigns.status, ["queued", "sending"]),
      or(
        and(eq(newsletterCampaignDeliveries.status, "pending"), lt(newsletterCampaignDeliveries.attemptCount, maxAttempts)),
        and(eq(newsletterCampaignDeliveries.status, "processing"), or(isNull(newsletterCampaignDeliveries.lockedAt), lte(newsletterCampaignDeliveries.lockedAt, staleBefore))),
      ),
    ))
    .orderBy(asc(newsletterCampaigns.queuedAt), asc(newsletterCampaignDeliveries.id))
    .limit(limit);
}

export async function claimNewsletterDelivery(candidate: NewsletterDeliveryCandidate, now = new Date(), maxAttempts = 3, leaseMs = 15 * 60 * 1000) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const staleBefore = new Date(now.getTime() - leaseMs);
  return db.transaction(async tx => {
    const account = await tx.select({ status: accounts.status }).from(publications).innerJoin(accounts, eq(accounts.id, publications.accountId)).where(eq(publications.id, candidate.publicationId)).limit(1);
    if (account[0]?.status !== "active") return null;
    const claimed = await tx.update(newsletterCampaignDeliveries).set({
      status: "processing",
      attemptCount: sql`case when ${newsletterCampaignDeliveries.status} = 'pending' then ${newsletterCampaignDeliveries.attemptCount} + 1 else ${newsletterCampaignDeliveries.attemptCount} end`,
      lastAttemptAt: sql`case when ${newsletterCampaignDeliveries.status} = 'pending' then ${now} else ${newsletterCampaignDeliveries.lastAttemptAt} end`,
      lockedAt: now,
      failureReason: null,
    }).where(and(
      eq(newsletterCampaignDeliveries.id, candidate.id),
      eq(newsletterCampaignDeliveries.publicationId, candidate.publicationId),
      eq(newsletterCampaignDeliveries.campaignId, candidate.campaignId),
      or(
        and(eq(newsletterCampaignDeliveries.status, "pending"), lt(newsletterCampaignDeliveries.attemptCount, maxAttempts)),
        and(eq(newsletterCampaignDeliveries.status, "processing"), or(isNull(newsletterCampaignDeliveries.lockedAt), lte(newsletterCampaignDeliveries.lockedAt, staleBefore))),
      ),
    ));
    if (!claimed[0]?.affectedRows) return null;
    await tx.update(newsletterCampaigns).set({ status: "sending", lastProcessedAt: now }).where(and(
      eq(newsletterCampaigns.id, candidate.campaignId),
      eq(newsletterCampaigns.publicationId, candidate.publicationId),
      inArray(newsletterCampaigns.status, ["queued", "sending"]),
    ));
    const delivery = await tx.select({
      id: newsletterCampaignDeliveries.id,
      publicationId: newsletterCampaignDeliveries.publicationId,
      campaignId: newsletterCampaignDeliveries.campaignId,
      subscriberId: newsletterCampaignDeliveries.subscriberId,
      email: newsletterCampaignDeliveries.email,
      attemptCount: newsletterCampaignDeliveries.attemptCount,
      retryGeneration: newsletterCampaignDeliveries.retryGeneration,
      lastAttemptAt: newsletterCampaignDeliveries.lastAttemptAt,
      campaignTitle: newsletterCampaigns.title,
      subject: newsletterCampaigns.subject,
      previewText: newsletterCampaigns.previewText,
      body: newsletterCampaigns.body,
      publicationName: publications.name,
      publicationSlug: publications.slug,
      accountSlug: accounts.slug,
    }).from(newsletterCampaignDeliveries)
      .innerJoin(newsletterCampaigns, and(eq(newsletterCampaigns.id, newsletterCampaignDeliveries.campaignId), eq(newsletterCampaigns.publicationId, newsletterCampaignDeliveries.publicationId)))
      .innerJoin(publications, eq(publications.id, newsletterCampaignDeliveries.publicationId))
      .innerJoin(accounts, eq(accounts.id, publications.accountId))
      .where(eq(newsletterCampaignDeliveries.id, candidate.id))
      .limit(1);
    return delivery[0] ?? null;
  });
}

export async function completeNewsletterDelivery(input: {
  deliveryId: number;
  status: "pending" | "sent" | "failed" | "skipped";
  providerEmailId?: string | null;
  failureReason?: string | null;
  now?: Date;
}) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const now = input.now ?? new Date();
  const result = await db.update(newsletterCampaignDeliveries).set({
    status: input.status,
    providerEmailId: input.providerEmailId ?? null,
    failureReason: input.failureReason?.slice(0, 2000) || null,
    lockedAt: null,
    sentAt: input.status === "sent" ? now : null,
    providerStatusUpdatedAt: null,
  }).where(and(eq(newsletterCampaignDeliveries.id, input.deliveryId), eq(newsletterCampaignDeliveries.status, "processing")));
  const updated = Boolean(result[0]?.affectedRows);
  if (updated && input.providerEmailId) {
    const earlyEvents = await db.select({ eventType: emailDeliveryEvents.eventType, occurredAt: emailDeliveryEvents.occurredAt, detail: emailDeliveryEvents.detail, linkUrl: emailDeliveryEvents.linkUrl })
      .from(emailDeliveryEvents)
      .where(eq(emailDeliveryEvents.providerEmailId, input.providerEmailId))
      .orderBy(asc(emailDeliveryEvents.occurredAt));
    for (const event of earlyEvents) await recordNewsletterDeliveryProviderEvent({ providerEmailId: input.providerEmailId, eventType: event.eventType, occurredAt: event.occurredAt, detail: event.detail, linkUrl: event.linkUrl });
  }
  return updated;
}

export async function reconcileNewsletterCampaignStatus(campaignId: number, now = new Date()) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const deliveries = await db.select({ status: newsletterCampaignDeliveries.status }).from(newsletterCampaignDeliveries).where(eq(newsletterCampaignDeliveries.campaignId, campaignId));
  const pending = deliveries.filter(delivery => delivery.status === "pending" || delivery.status === "processing").length;
  const failed = deliveries.filter(delivery => delivery.status === "failed").length;
  const nextStatus = pending ? "sending" : failed ? "partially_failed" : "sent";
  await db.update(newsletterCampaigns).set({
    status: nextStatus,
    lastProcessedAt: now,
    sentAt: pending ? null : now,
  }).where(and(eq(newsletterCampaigns.id, campaignId), inArray(newsletterCampaigns.status, ["queued", "sending", "sent", "partially_failed"])));
  return { status: nextStatus, pending, failed, total: deliveries.length };
}

export async function recordNewsletterDeliveryProviderEvent(input: { providerEmailId: string; eventType: string; occurredAt: Date; detail?: string | null; linkUrl?: string | null }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const delivery = await db.select({ id: newsletterCampaignDeliveries.id, campaignId: newsletterCampaignDeliveries.campaignId, providerStatusUpdatedAt: newsletterCampaignDeliveries.providerStatusUpdatedAt }).from(newsletterCampaignDeliveries).where(eq(newsletterCampaignDeliveries.providerEmailId, input.providerEmailId)).limit(1);
  if (!delivery[0]) return { matched: false as const };
  if (input.eventType === "email.opened") {
    await db.update(newsletterCampaignDeliveries).set({
      openCount: sql`${newsletterCampaignDeliveries.openCount} + 1`,
      firstOpenedAt: sql`coalesce(least(${newsletterCampaignDeliveries.firstOpenedAt}, ${input.occurredAt}), ${input.occurredAt})`,
      lastOpenedAt: sql`coalesce(greatest(${newsletterCampaignDeliveries.lastOpenedAt}, ${input.occurredAt}), ${input.occurredAt})`,
    }).where(eq(newsletterCampaignDeliveries.id, delivery[0].id));
    return { matched: true as const, status: "opened" as const };
  }
  if (input.eventType === "email.clicked") {
    await db.update(newsletterCampaignDeliveries).set({
      clickCount: sql`${newsletterCampaignDeliveries.clickCount} + 1`,
      firstClickedAt: sql`coalesce(least(${newsletterCampaignDeliveries.firstClickedAt}, ${input.occurredAt}), ${input.occurredAt})`,
      lastClickedAt: sql`coalesce(greatest(${newsletterCampaignDeliveries.lastClickedAt}, ${input.occurredAt}), ${input.occurredAt})`,
    }).where(eq(newsletterCampaignDeliveries.id, delivery[0].id));
    return { matched: true as const, status: "clicked" as const, linkUrl: input.linkUrl ?? null };
  }
  if (delivery[0].providerStatusUpdatedAt && delivery[0].providerStatusUpdatedAt > input.occurredAt) return { matched: true as const, ignored: "out_of_order" as const };
  const status = input.eventType === "email.delivered" ? "delivered"
    : input.eventType === "email.sent" ? "sent"
      : input.eventType === "email.suppressed" ? "skipped"
        : ["email.failed", "email.bounced", "email.complained"].includes(input.eventType) ? "failed"
          : null;
  if (!status) return { matched: true as const, ignored: "untracked_event" as const };
  await db.update(newsletterCampaignDeliveries).set({
    status,
    providerStatusUpdatedAt: input.occurredAt,
    deliveredAt: status === "delivered" ? input.occurredAt : undefined,
    failureReason: status === "failed" || status === "skipped" ? input.detail?.slice(0, 2000) || input.eventType : null,
  }).where(eq(newsletterCampaignDeliveries.id, delivery[0].id));
  await reconcileNewsletterCampaignStatus(delivery[0].campaignId, input.occurredAt);
  return { matched: true as const, status };
}

export async function unsubscribePublicationNewsletterSubscriber(input: { publicationId: number; subscriberId: number; email: string }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.update(newsletterSubscribers).set({ status: "unsubscribed" }).where(and(
    eq(newsletterSubscribers.id, input.subscriberId),
    eq(newsletterSubscribers.publicationId, input.publicationId),
    eq(newsletterSubscribers.email, normalizeStoredEmail(input.email)),
    eq(newsletterSubscribers.status, "active"),
  ));
  return { unsubscribed: Boolean(result[0]?.affectedRows) };
}

export async function listPublicNavigationItems() {
  return [] as Array<typeof siteNavigationItems.$inferSelect>;
}

export async function listPublicationNavigationItems(publicationId: number, includeDrafts = false) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const existing = await db.select().from(siteNavigationItems).where(eq(siteNavigationItems.publicationId, publicationId));
  if (!existing.length) await db.insert(siteNavigationItems).values(DEFAULT_NAVIGATION_ITEMS.map(item => ({ ...item, publicationId })));
  const criteria = includeDrafts ? eq(siteNavigationItems.publicationId, publicationId) : and(eq(siteNavigationItems.publicationId, publicationId), eq(siteNavigationItems.status, "published"));
  return db.select().from(siteNavigationItems).where(criteria).orderBy(asc(siteNavigationItems.sortOrder));
}

export async function updatePublicationNavigationItems(publicationId: number, input: Array<{ key: string; status: "draft" | "published"; sortOrder: number }>) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await listPublicationNavigationItems(publicationId, true);
  await Promise.all(input.map(item => db.update(siteNavigationItems).set({ status: item.status, visible: item.status === "published", sortOrder: item.sortOrder }).where(and(eq(siteNavigationItems.publicationId, publicationId), eq(siteNavigationItems.key, item.key)))));
  return { success: true as const };
}

export async function listNavigationItemsForAdmin() {
  return [] as Array<typeof siteNavigationItems.$inferSelect>;
}

export async function updateNavigationItems(input: Array<{ key: NavigationItemKey; status: "draft" | "published"; sortOrder: number }>) {
  void input;
  return { success: true as const };
}

export async function listPublicationThemes(publicationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  return db.select().from(publicationThemes).where(eq(publicationThemes.publicationId, publicationId)).orderBy(asc(publicationThemes.name));
}

export async function getPublicationTheme(publicationId: number, themeId: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const result = await db.select().from(publicationThemes).where(and(eq(publicationThemes.publicationId, publicationId), eq(publicationThemes.themeId, themeId))).limit(1);
  return result[0];
}

export async function upsertPublicationTheme(publicationId: number, input: { themeId: string; name: string; version: string; description?: string | null; manifest: string; storageKey?: string | null; source?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.insert(publicationThemes).values({ publicationId, themeId: input.themeId, name: input.name, version: input.version, description: input.description ?? null, manifest: input.manifest, storageKey: input.storageKey ?? null, source: input.source ?? "upload" }).onDuplicateKeyUpdate({ set: { name: input.name, version: input.version, description: input.description ?? null, manifest: input.manifest, storageKey: input.storageKey ?? null } });
  const saved = await getPublicationTheme(publicationId, input.themeId);
  if (!saved) throw new Error("Não foi possível salvar o tema.");
  return saved;
}

export async function deletePublicationTheme(publicationId: number, themeId: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const existing = await getPublicationTheme(publicationId, themeId);
  if (!existing) return null;
  await db.delete(publicationThemes).where(and(eq(publicationThemes.publicationId, publicationId), eq(publicationThemes.themeId, themeId)));
  return existing;
}

export async function getThemeSettings(publicationId: number, themeId: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const rows = await db.select().from(publicationThemeSettings).where(and(eq(publicationThemeSettings.publicationId, publicationId), eq(publicationThemeSettings.themeId, themeId)));
  return Object.fromEntries(rows.map(row => [row.key, row.value]));
}

export async function saveThemeSettings(publicationId: number, themeId: string, values: Record<string, string>) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await Promise.all(Object.entries(values).map(([key, value]) => db.insert(publicationThemeSettings).values({ publicationId, themeId, key, value }).onDuplicateKeyUpdate({ set: { value } })));
  return getThemeSettings(publicationId, themeId);
}

export async function deleteThemeSettings(publicationId: number, themeId: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.delete(publicationThemeSettings).where(and(eq(publicationThemeSettings.publicationId, publicationId), eq(publicationThemeSettings.themeId, themeId)));
}

export async function setPublicationActiveTheme(publicationId: number, theme: { themeId: string; version: string } | null) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  await db.update(publications).set({ theme: theme ? JSON.stringify({ themeId: theme.themeId, version: theme.version }) : null }).where(eq(publications.id, publicationId));
}

export type ActivePublicationTheme = {
  themeId: string;
  version: string;
  source: "builtin" | "upload";
  manifest: ThemeManifest;
  settings: Record<string, string>;
} | null;

function parseStoredManifest(raw: string): ThemeManifest | null {
  try {
    const parsed = themeManifestSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Resolve o tema ativo da publicação: embutido ou instalado, com defaults do manifest mesclados aos valores salvos. */
export async function getActiveTheme(publicationId: number): Promise<ActivePublicationTheme> {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível no momento.");
  const publication = await db.select({ theme: publications.theme }).from(publications).where(eq(publications.id, publicationId)).limit(1);
  const raw = publication[0]?.theme;
  if (!raw) return null;
  let parsed: { themeId?: unknown; version?: unknown };
  try {
    parsed = JSON.parse(raw) as { themeId?: unknown; version?: unknown };
  } catch {
    return null;
  }
  const themeId = typeof parsed.themeId === "string" ? parsed.themeId : "";
  if (!themeId) return null;

  let source: "builtin" | "upload";
  let manifest: ThemeManifest | null = null;
  let version: string | null = null;
  const builtin = getBuiltinTheme(themeId);
  if (builtin) {
    source = "builtin";
    manifest = builtin.manifest;
    version = builtin.manifest.version;
  } else {
    const row = await getPublicationTheme(publicationId, themeId);
    if (!row) return null;
    source = "upload";
    manifest = parseStoredManifest(row.manifest);
    version = row.version;
  }
  if (!manifest || !version) return null;

  const saved = await getThemeSettings(publicationId, themeId);
  const settings: Record<string, string> = {};
  for (const def of manifest.trama?.settings ?? []) {
    const stored = saved[def.key];
    settings[def.key] = stored ?? String(def.default ?? "");
  }
  return { themeId, version, source, manifest, settings };
}
