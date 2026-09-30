import { randomUUID } from "node:crypto";
import { COOKIE_NAME } from "@shared/const";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { ACCOUNT_PLANS } from "../shared/plans";
import { PUBLICATION_WEBHOOK_EVENT_TYPES, type PublicationWebhookEventType } from "../shared/webhooks";
import {
  archiveContentItem,
  archiveLearningPath,
  archivePublicationLearningPath,
  archivePublicationContentItem,
  createContentItem,
  createPublicationContentItem,
  createPublicationTemplate,
  createContentRevision,
  createEditorialNote,
  createContentTag,
  createAccount,
  createAccountInvitation,
  assignAccountMemberRole,
  createPublicationContentTag,
  createPublication,
  createPublicationAudienceSegment,
  createPublicationAdminAuditEvent,
  createPublicationNewsletterCampaign,
  updatePublicationNewsletterCampaign,
  archivePublicationNewsletterCampaign,
  createPublicationContentEvent,
  createLearningPath,
  createPublicationLearningPath,
  duplicatePublicationLearningPath,
  createNewsletterSubscriber,
  createTeamInterestLead,
  getContentSchedule,
  getEditorialReview,
  getPublicationAuthor,
  getPublicationByCustomDomain,
  getPublicationBySlug,
  getPublicationByAccountAndSlug,
  getAccountBySlug,
  getAccountInvitationByToken,
  getAccountLicense,
  listAccountAuditEvents,
  getUserByEmail,
  getOrCreateLocalUser,
  getAccountMembership,
  getActiveAccountImpersonation,
  getActiveAccountImpersonationForAccountSlug,
  getActiveAccountImpersonationForPublicationSlug,
  getActiveImpersonationForUser,
  startAccountImpersonation,
  stopAccountImpersonation,
  resolveRootRoute,
  getPublicationMembership,
  getPublicationContentBySlug,
  getPublicationContentAccessPreview,
  getPublicationTagArchive,
  getPublicationContentForAdmin,
  listContentRevisions,
  listEditorialNotes,
  getPublicationLearningPathBySlug,
  getReaderLearningPathProgress,
  getPublishedLearningPathBySlug,
  getPublishedContentBySlug,
  listContentForAdmin,
  listPublicationContent,
  listPublicationContentForAdmin,
  listPublicationAdminAuditEvents,
  listPublicationNewsletterSubscribers,
  listPublicationNewsletterSubscriberPreferences,
  listPublicationAudienceSegments,
  listPublicationNewsletterCampaigns,
  listPublicationNewsletterCampaignRecipients,
  listPublicationReaderEntitlements,
  listPublicationAccessOffers,
  getReaderPublicationEntitlement,
  getPublicationEditorialAnalytics,
  getPublicationAudienceReport,
  exportPublicationEditorialData,
  getPublicationHealthSummary,
  getPlatformOperationsSnapshot,
  getPlatformEmailDeliverySnapshot,
  getReaderNewsletterPreferences,
  listPublicationTemplates,
  listPublicationThemes,
  getPublicationTheme,
  getActiveTheme,
  getThemeSettings,
  saveThemeSettings,
  setPublicationActiveTheme,
  upsertPublicationTheme,
  deletePublicationTheme,
  restoreContentRevision,
  listPublicationNavigationItems,
  listPublicationLearningPaths,
  listPublicationsForUser,
  listContentRelationsForAdmin,
  listContentTags,
  listPublicationContentTags,
  listNavigationItemsForAdmin,
  listLearningPathsForAdmin,
  listPublicationLearningPathsForAdmin,
  listPublicationContentRelationsForAdmin,
  listNewsletterSubscribers,
  listPublicNavigationItems,
  listPublishedContent,
  listPublishedContentRelations,
  listPublishedLearningPaths,
  listPublishedWorkflows,
  listPublicationRelatedContent,
  listPublicationTeamInterestLeads,
  listReaderLibraryItems,
  listTeamInterestLeads,
  searchPublicationContent,
  saveReaderLibraryItem,
  updateReaderLibraryItemStatus,
  upsertPublicationAccessOffer,
  serializeCatalogTags,
  serializePublicationCatalogTags,
  setContentScheduleTask,
  setPublicationReaderEntitlement,
  replaceContentRelations,
  replacePublicationContentRelations,
  replacePublicationAudienceSegmentMembers,
  replacePublicationNewsletterSubscriberPreferences,
  replaceReaderNewsletterPreferences,
  preparePublicationNewsletterCampaignRecipients,
  queuePublicationNewsletterCampaign,
  resetPublicationNewsletterCampaignPreparation,
  retryPublicationNewsletterCampaignFailures,
  updateContentItem,
  updatePublicationNavigationItems,
  updatePublication,
  updatePublicationContentItem,
  updateEditorialReview,
  updateLearningPath,
  updatePublicationLearningPath,
  updateNavigationItems,
  assignPublicationMemberRole,
  listPublicationMembers,
  previewPublicationEditorialImport,
  importPublicationEditorialPackage,
  getPublicationAuthorArchive,
  listPublicationAuthorProfiles,
  listAccountPublications,
  listAccountMembers,
  listAccountsForUser,
  listPlatformAccountAuditEvents,
  listPlatformAccounts,
  createPlatformUser,
  updateAccountLicense,
  updateAccountStatus,
  requestAccountDeletion,
  cancelAccountDeletion,
  prepareImmediateAccountDeletion,
  listAccountStripeSubscriptionsForCancellation,
  purgeAccountData,
  acceptAccountInvitation,
  markAccountInvitationDelivered,
  upsertPublicationAuthorProfile,
  listPublicationApiKeys,
  createPublicationApiKey,
  revokePublicationApiKey,
  listPublicationWebhookEndpoints,
  listPublicationWebhookDeliveries,
  createPublicationWebhookEndpoint,
  rotatePublicationWebhookSecret,
  disablePublicationWebhookEndpoint,
  enqueuePublicationWebhookEvent,
  createPasswordResetToken,
  getPasswordResetByToken,
  markPasswordResetDelivered,
  resetLocalUserPassword,
  createFreeAccountSignup,
  createEmailVerificationToken,
  getEmailVerificationByToken,
  verifyUserEmail,
  markEmailVerificationDelivered,
  getPublicationPaymentSubscription,
  listPublicationPaymentSubscriptions,
} from "./db";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { createLocalSessionToken, hashPassword, verifyPassword } from "./localAuth";
import { sendAccountAccessGrantedEmail, sendAccountInvitationEmail, sendEmailVerificationEmail, sendPasswordResetEmail } from "./invitationEmail";
import { consumeTransactionalEmailQuota, getRequestIp, type TransactionalEmailAction } from "./emailAbuseProtection";
import { isNewsletterDeliveryConfigured } from "./newsletterDelivery";
import { assertVerifiedForExternalDelivery, assertVerifiedForPublishing, getPublicationPlanAccess, requireAccountCapability, requirePublicationCapability } from "./planAccess";
import { storageDelete, storagePut } from "./storage";
import { assertThemeZipSize, inspectThemeZip } from "./themeValidation";
import { BUILTIN_THEMES, getBuiltinTheme } from "../shared/builtinThemes";
import { themeManifestSchema, type ThemeManifest } from "../shared/themeManifest";
import { verifyTurnstileRequest } from "./turnstile";
import { assertSafePublicationWebhookUrl, derivePublicationWebhookSecret, publicationWebhooksConfigured } from "./publicationWebhooks";
import { cancelStripeSubscriptions, createStripeCheckoutSession, createStripeCustomerPortalSession, stripeBillingStatus } from "./stripeBilling";

const emailSchema = z.string().trim().toLowerCase().email("Informe um e-mail válido.");
const publicationSlugSchema = z.string().trim().min(1).max(255);
const accountSlugSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use apenas letras, números e hífens no endereço da conta.").max(120);
const newsletterPreferenceSchema = z.object({
  topic: z.string().trim().min(2).max(100),
  frequency: z.enum(["weekly", "important", "all"]),
});
const audienceSegmentSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional(),
});
const passwordSchema = z.string().min(12, "A senha precisa ter ao menos 12 caracteres.").max(256);
const challengeTokenSchema = z.string().trim().min(1).max(2048).optional();
const appLanguageSchema = z.enum(["pt-BR", "en-US"]).default("en-US");
const sessionDurationMs = 14 * 24 * 60 * 60 * 1000;

async function canDispatchTransactionalEmail(req: Parameters<typeof getRequestIp>[0], action: TransactionalEmailAction, recipientEmail: string) {
  return consumeTransactionalEmailQuota({ action, recipientEmail, requestIp: getRequestIp(req) });
}

async function emitPublicationWebhook(publicationId: number, eventType: PublicationWebhookEventType, payload: Record<string, unknown>) {
  try {
    await enqueuePublicationWebhookEvent({ publicationId, eventType, payload });
  } catch (error) {
    console.error("[publication-webhook] Não foi possível persistir o evento", { publicationId, eventType, error });
  }
}

function tooManyEmailRequests(): never {
  throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas solicitações. Aguarde antes de tentar novamente." });
}

async function waitForPasswordResetResponseFloor(startedAt: number) {
  const minimumDurationMs = process.env.NODE_ENV === "production" ? 800 : 0;
  const remaining = minimumDurationMs - (Date.now() - startedAt);
  if (remaining > 0) await new Promise(resolve => setTimeout(resolve, remaining));
}

async function deliverAccountInvitation(input: {
  account: { id: number; name: string };
  email: string;
  role: "owner" | "admin" | "member";
  actorUserId: number;
}) {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const { invitation, token } = await createAccountInvitation({
    accountId: input.account.id,
    email: input.email,
    role: input.role,
    invitedByUserId: input.actorUserId,
    expiresAt,
  });
  const delivery = await sendAccountInvitationEmail({
    invitationId: invitation.id,
    token,
    recipientEmail: invitation.email,
    accountName: input.account.name,
    expiresAt,
  });
  if (delivery.status === "sent") await markAccountInvitationDelivered(invitation.id, delivery.id);
  return { kind: "invitation" as const, status: delivery.status };
}

async function deliverEmailVerification(input: { verification: { id: number; expiresAt: Date }; token: string; recipientEmail: string; language: "pt-BR" | "en-US" }) {
  const delivery = await sendEmailVerificationEmail({ verificationId: input.verification.id, token: input.token, recipientEmail: input.recipientEmail, expiresAt: input.verification.expiresAt, language: input.language });
  if (delivery.status === "sent") await markEmailVerificationDelivered(input.verification.id, delivery.id);
  return { status: delivery.status } as const;
}
const newsletterCampaignSchema = z.object({
  title: z.string().trim().min(3).max(160),
  subject: z.string().trim().min(3).max(255),
  previewText: z.string().trim().max(500).optional(),
  body: z.string().trim().min(12).max(200000),
  audienceType: z.enum(["all_active", "segment"]),
  segmentId: z.number().int().positive().nullable().optional(),
}).superRefine((campaign, ctx) => {
  if (campaign.audienceType === "segment" && !campaign.segmentId) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["segmentId"], message: "Selecione um segmento para esta campanha." });
  if (campaign.audienceType === "all_active" && campaign.segmentId) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["segmentId"], message: "Campanhas para todos os assinantes não recebem segmento." });
});
const contentTypeSchema = z.enum(["news", "guide", "workflow"]);
const contentStatusSchema = z.enum(["draft", "scheduled", "published", "archived"]);
const contentAccessLevelSchema = z.enum(["public", "member", "pro"]);
const publicationAuthorProfileSchema = z.object({
  userId: z.number().int().positive(),
  headline: z.string().trim().max(160).nullable().optional(),
  bio: z.string().trim().max(4000).nullable().optional(),
  avatarUrl: z.string().trim().url().max(1200).nullable().optional(),
  websiteUrl: z.string().trim().url().max(1200).nullable().optional(),
  socialUrl: z.string().trim().url().max(1200).nullable().optional(),
});
const readerEntitlementSchema = z.object({ userId: z.number().int().positive(), level: z.enum(["member", "pro"]), status: z.enum(["active", "revoked"]), source: z.enum(["manual", "beta"]), expiresAt: z.string().datetime().nullable().optional() });
const contentInputSchema = z.object({
  type: contentTypeSchema,
  status: contentStatusSchema,
  accessLevel: contentAccessLevelSchema.default("public"),
  title: z.string().trim().min(4, "Use um título com pelo menos 4 caracteres.").max(255),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use apenas letras, números e hífens no slug.").max(255),
  summary: z.string().trim().min(12, "Escreva um resumo mais completo.").max(5000),
  body: z.string().trim().min(12, "Escreva o conteúdo principal.").max(50000),
  richContent: z.string().max(300000).default(""),
  category: z.string().trim().min(2).max(100),
  tools: z.string().trim().max(500),
  level: z.string().trim().min(2).max(50),
  duration: z.string().trim().min(2).max(50),
  artifact: z.string().trim().min(2).max(160),
  promptContent: z.string().max(100000).default(""),
  skillContent: z.string().max(100000).default(""),
  toolOptions: z.string().max(50000).default(""),
  tags: z.string().max(1000).default(""),
  qaChecklist: z.string().max(50000).default(""),
  seoTitle: z.string().trim().max(255).nullable().default(null),
  seoDescription: z.string().trim().max(500).nullable().default(null),
  canonicalUrl: z.string().url().max(1200).nullable().default(null),
  socialTitle: z.string().trim().max(255).nullable().default(null),
  socialDescription: z.string().trim().max(500).nullable().default(null),
  socialImageUrl: z.string().url().max(1200).nullable().default(null),
  noIndex: z.boolean().default(false),
  featured: z.boolean(),
  scheduledFor: z.string().datetime().nullable().default(null),
}).superRefine((input, context) => {
  if (input.status !== "scheduled") return;
  if (!input.scheduledFor) {
    context.addIssue({ code: "custom", path: ["scheduledFor"], message: "Defina a data e o horário da publicação automática." });
    return;
  }
  if (new Date(input.scheduledFor).getTime() < Date.now() + 60_000) context.addIssue({ code: "custom", path: ["scheduledFor"], message: "O agendamento precisa estar pelo menos um minuto no futuro." });
});
const editorialTemplateImportSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000),
  contentType: contentTypeSchema,
  snapshot: z.string().min(2).max(250000),
});
const editorialTagImportSchema = z.object({
  name: z.string().trim().min(2).max(100),
  group: z.string().trim().min(2).max(80),
});
const editorialPathImportSchema = z.object({
  title: z.string().trim().min(4).max(180),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180),
  summary: z.string().trim().min(12).max(5000),
  category: z.string().trim().min(2).max(100),
  level: z.string().trim().min(2).max(50),
  estimatedDuration: z.string().trim().min(2).max(50),
  coverImageUrl: z.string().url().max(1200).nullable().default(null),
  items: z.array(z.object({ contentSlug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180), note: z.string().trim().max(500).nullable().default(null) })).max(60),
});
const editorialNavigationImportSchema = z.object({
  key: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/).max(50),
  label: z.string().trim().min(1).max(80),
  href: z.string().trim().min(1).max(255),
  targetType: z.enum(["anchor", "route"]),
  status: z.enum(["draft", "published"]).default("draft"),
  sortOrder: z.number().int().min(0).max(9999),
});
const editorialRelationImportSchema = z.object({
  sourceContentSlug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180),
  targets: z.array(z.object({
    relationType: z.enum(["next", "deepens", "implements"]),
    targetContentSlug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180),
  })).max(40),
});
const editorialImportEnvelopeSchema = z.object({
  format: z.literal("trama-editorial-export/v1"),
  content: z.array(z.unknown()).max(200),
  templates: z.array(z.unknown()).max(100).optional().default([]),
  tags: z.array(z.unknown()).max(300).optional().default([]),
  paths: z.array(z.unknown()).max(100).optional().default([]),
  navigation: z.array(z.unknown()).max(50).optional().default([]),
  relations: z.array(z.unknown()).max(400).optional().default([]),
}).superRefine((envelope, context) => {
  if (!envelope.content.length && !envelope.templates.length && !envelope.tags.length && !envelope.paths.length && !envelope.navigation.length && !envelope.relations.length) context.addIssue({ code: z.ZodIssueCode.custom, message: "O pacote editorial não possui conteúdo, templates, tags, trilhas, navegação ou relações para importar." });
});
const parseEditorialImport = (packageJson: string) => {
  let raw: unknown;
  try { raw = JSON.parse(packageJson); } catch { throw new Error("O arquivo não contém um JSON válido."); }
  const envelope = editorialImportEnvelopeSchema.safeParse(raw);
  if (!envelope.success) throw new Error("O arquivo não segue o formato editorial exportável do Trama.");
  const content = envelope.data.content.map((item, index) => {
    const parsed = contentInputSchema.safeParse({ ...(typeof item === "object" && item ? item : {}), status: "draft", scheduledFor: null });
    if (!parsed.success) throw new Error(`Conteúdo ${index + 1} inválido: ${parsed.error.issues[0]?.message ?? "verifique os campos."}`);
    return { ...parsed.data, scheduledFor: null };
  });
  const templates = envelope.data.templates.map((item, index) => {
    const parsed = editorialTemplateImportSchema.safeParse(typeof item === "object" && item ? item : {});
    if (!parsed.success) throw new Error(`Template ${index + 1} inválido: ${parsed.error.issues[0]?.message ?? "verifique os campos."}`);
    return parsed.data;
  });
  const tags = envelope.data.tags.map((item, index) => {
    const parsed = editorialTagImportSchema.safeParse(typeof item === "object" && item ? item : {});
    if (!parsed.success) throw new Error(`Tag ${index + 1} inválida: ${parsed.error.issues[0]?.message ?? "verifique os campos."}`);
    return parsed.data;
  });
  const paths = envelope.data.paths.map((item, index) => {
    const parsed = editorialPathImportSchema.safeParse(typeof item === "object" && item ? item : {});
    if (!parsed.success) throw new Error(`Trilha ${index + 1} inválida: ${parsed.error.issues[0]?.message ?? "verifique os campos."}`);
    return parsed.data;
  });
  const navigation = envelope.data.navigation.map((item, index) => {
    const parsed = editorialNavigationImportSchema.safeParse(typeof item === "object" && item ? item : {});
    if (!parsed.success) throw new Error(`Item de navegação ${index + 1} inválido: ${parsed.error.issues[0]?.message ?? "verifique os campos."}`);
    return parsed.data;
  });
  const relations = envelope.data.relations.map((item, index) => {
    const parsed = editorialRelationImportSchema.safeParse(typeof item === "object" && item ? item : {});
    if (!parsed.success) throw new Error(`Relação editorial ${index + 1} inválida: ${parsed.error.issues[0]?.message ?? "verifique os campos."}`);
    return parsed.data;
  });
  return { content, templates, tags, paths, navigation, relations };
};
const navigationItemKeySchema = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/).max(50);
const navigationUpdateSchema = z.array(z.object({
  key: navigationItemKeySchema,
  status: z.enum(["draft", "published"]),
  sortOrder: z.number().int().min(0).max(999),
})).min(1).max(50).superRefine((items, context) => {
  if (new Set(items.map((item) => item.key)).size !== items.length) context.addIssue({ code: "custom", message: "Cada item de navegação precisa aparecer uma única vez." });
  if (new Set(items.map((item) => item.sortOrder)).size !== items.length) context.addIssue({ code: "custom", message: "Cada item de navegação precisa ter uma posição única." });
});
const editorImageSchema = z.object({
  fileName: z.string().trim().min(1).max(180),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]),
  dataBase64: z.string().min(1).max(16_000_000),
});
const publicationInputSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(120),
  description: z.string().trim().min(12).max(5000),
  logoUrl: z.string().url().max(1200).nullable().default(null),
  coverImageUrl: z.string().url().max(1200).nullable().default(null),
  customDomain: z.string().trim().toLowerCase().regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/, "Informe um domínio válido sem protocolo.").max(255).nullable().default(null),
  theme: z.string().max(20_000).nullable().default(null),
});
const learningPathSchema = z.object({
  title: z.string().trim().min(4).max(180),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180),
  summary: z.string().trim().min(12).max(5000),
  category: z.string().trim().min(2).max(100),
  level: z.string().trim().min(2).max(50),
  estimatedDuration: z.string().trim().min(2).max(50),
  coverImageUrl: z.string().url().max(1200).nullable().default(null),
  status: z.enum(["draft", "published"]),
  featured: z.boolean(),
  items: z.array(z.object({ contentItemId: z.number().int().positive(), note: z.string().trim().max(500).nullable().default(null) })).max(60).superRefine((items, context) => {
    if (new Set(items.map((item) => item.contentItemId)).size !== items.length) context.addIssue({ code: "custom", message: "Um conteúdo só pode aparecer uma vez na mesma trilha." });
  }),
});
const contentRelationsSchema = z.object({
  sourceContentId: z.number().int().positive(),
  targets: z.array(z.object({ targetContentId: z.number().int().positive(), relationType: z.enum(["next", "deepens", "implements"]) })).max(12),
}).superRefine((input, context) => {
  if (input.targets.some((target) => target.targetContentId === input.sourceContentId)) context.addIssue({ code: "custom", message: "Um conteúdo não pode apontar para si mesmo." });
  if (new Set(input.targets.map((target) => target.targetContentId)).size !== input.targets.length) context.addIssue({ code: "custom", message: "Cada próximo passo precisa ser único." });
});

type EditorialInput = z.infer<typeof contentInputSchema>;

async function prepareEditorialInput(input: EditorialInput) {
  const { scheduledFor, ...content } = input;
  return { ...content, ...(scheduledFor ? { scheduledFor: new Date(scheduledFor) } : {}), tags: await serializeCatalogTags(input.tags) };
}

async function preparePublicationEditorialInput(publicationId: number, input: EditorialInput) {
  const { scheduledFor, ...content } = input;
  return { ...content, ...(scheduledFor ? { scheduledFor: new Date(scheduledFor) } : {}), tags: await serializePublicationCatalogTags(publicationId, input.tags) };
}

async function requireEditorialCapabilities(user: { emailVerifiedAt: Date | null; loginMethod?: string | null }, publicationSlug: string, input: EditorialInput) {
  assertVerifiedForPublishing(user, input.status);
  if (input.status === "scheduled") await requirePublicationCapability(publicationSlug, "scheduling");
  if (input.accessLevel !== "public") await requirePublicationCapability(publicationSlug, "proAccess");
}

type GuardUser = { id: number; role: string };

async function requirePublicationRole(user: GuardUser, publicationSlug: string, allowed: Array<"owner" | "editor" | "author">) {
  const membership = await getPublicationMembership(publicationSlug, user.id);
  if (membership && allowed.includes(membership.role)) return { ...membership, impersonated: false as const };
  if (user.role === "admin" && (allowed.includes("editor") || allowed.includes("author"))) {
    const impersonation = await getActiveAccountImpersonationForPublicationSlug(publicationSlug, user.id);
    if (impersonation) return { publication: null, role: "admin" as const, impersonated: true as const };
  }
  throw new Error("Você não tem permissão para operar esta publicação.");
}

async function requireAccountRole(user: GuardUser, accountSlug: string, allowed: Array<"owner" | "admin" | "member">) {
  const membership = await getAccountMembership(accountSlug, user.id);
  if (membership && allowed.includes(membership.role)) return { ...membership, impersonated: false as const };
  if (user.role === "admin" && allowed.includes("admin")) {
    const impersonation = await getActiveAccountImpersonationForAccountSlug(accountSlug, user.id);
    if (impersonation) return { account: null, role: "admin" as const, impersonated: true as const };
  }
  throw new Error("Você não tem permissão para operar esta conta.");
}

const THEME_SETTING_HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function persistedThemeWarnings(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as { warnings?: unknown };
    return Array.isArray(parsed?.warnings) ? parsed.warnings.filter((warning): warning is string => typeof warning === "string") : [];
  } catch {
    return [];
  }
}

function parseInstalledManifest(raw: string): ThemeManifest | null {
  try {
    const parsed = themeManifestSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Valida valores enviados contra as chaves declaradas no manifest do tema ativo. */
function validateThemeSettingValues(manifest: ThemeManifest, values: Record<string, string>) {
  const defs = manifest.trama?.settings ?? [];
  const validated: Record<string, string> = {};
  for (const [key, value] of Object.entries(values)) {
    const def = defs.find(entry => entry.key === key);
    if (!def) throw new Error(`O tema não declara o campo "${key}".`);
    if (def.type === "boolean") {
      if (value !== "true" && value !== "false") throw new Error(`O campo "${def.label}" precisa ser verdadeiro ou falso.`);
    } else if (def.type === "color") {
      if (!THEME_SETTING_HEX.test(value)) throw new Error(`O campo "${def.label}" precisa ser uma cor hexadecimal (#RRGGBB).`);
    } else {
      if (value.length > (def.maxLen ?? 500)) throw new Error(`O campo "${def.label}" excede o tamanho máximo permitido.`);
      if (def.type === "select" && def.options && !def.options.includes(value)) throw new Error(`O valor de "${def.label}" não está entre as opções do tema.`);
    }
    validated[key] = value;
  }
  return validated;
}

async function createPublicationSchedule(contentId: number, scheduledFor: Date, cookieHeader: string | undefined) {
  void cookieHeader;
  const taskUid = `local-${contentId}-${scheduledFor.getTime()}-${randomUUID()}`;
  await setContentScheduleTask(contentId, taskUid);
  return { taskUid, isEnable: true, nextExecutionAt: scheduledFor.toISOString() };
}

async function cancelPublicationSchedule(contentId: number, taskUid: string | null, cookieHeader: string | undefined) {
  if (!taskUid) return;
  void cookieHeader;
  await setContentScheduleTask(contentId, null);
}

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(async ({ ctx }) => {
      if (!ctx.user) return null;
      const activeImpersonation = ctx.user.role === "admin" ? await getActiveImpersonationForUser(ctx.user.id) : undefined;
      return {
        ...ctx.user,
        activeImpersonation: activeImpersonation ? { accountSlug: activeImpersonation.account.slug, accountName: activeImpersonation.account.name, startedAt: activeImpersonation.impersonation.startedAt } : null,
      };
    }),
    signup: publicProcedure.input(z.object({
      name: z.string().trim().min(2).max(160),
      email: emailSchema,
      password: passwordSchema,
      accountName: z.string().trim().min(2).max(160),
      accountSlug: accountSlugSchema,
      language: appLanguageSchema,
      challengeToken: challengeTokenSchema,
    })).mutation(async ({ ctx, input }) => {
      await verifyTurnstileRequest(ctx.req, input.challengeToken, "signup");
      if (!await canDispatchTransactionalEmail(ctx.req, "signup", input.email)) tooManyEmailRequests();
      const { challengeToken: _challengeToken, ...signupInput } = input;
      const created = await createFreeAccountSignup({ ...signupInput, passwordHash: await hashPassword(input.password) });
      let verificationDelivery: { status: string } = { status: "failed" };
      try {
        verificationDelivery = await deliverEmailVerification({ verification: created.verification, token: created.token, recipientEmail: created.user.email!, language: input.language });
      } catch (error) {
        console.error("[Auth] Email verification delivery failed", error);
      }
      const token = await createLocalSessionToken(created.user);
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: sessionDurationMs });
      return { user: created.user, account: created.account, verificationDelivery };
    }),
    login: publicProcedure.input(z.object({ email: emailSchema, password: passwordSchema, scope: z.enum(["account", "platform"]).default("account") })).mutation(async ({ ctx, input }) => {
      const user = await getUserByEmail(input.email);
      if (!user || !await verifyPassword(input.password, user.passwordHash)) throw new Error("E-mail ou senha inválidos.");
      if (input.scope === "platform" && user.role !== "admin") throw new Error("Estas credenciais não têm acesso à administração da plataforma.");
      const token = await createLocalSessionToken(user);
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: sessionDurationMs });
      return { user };
    }),
    emailVerification: publicProcedure.input(z.object({ token: z.string().trim().min(32).max(256) })).query(async ({ input }) => {
      const resolved = await getEmailVerificationByToken(input.token);
      return resolved ? { email: resolved.user.email, expiresAt: resolved.verification.expiresAt } : undefined;
    }),
    verifyEmail: publicProcedure.input(z.object({ token: z.string().trim().min(32).max(256) })).mutation(async ({ ctx, input }) => {
      const user = await verifyUserEmail(input.token);
      const userAccounts = await listAccountsForUser(user.id);
      const sessionToken = await createLocalSessionToken(user);
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: sessionDurationMs });
      return { user, accountSlug: userAccounts[0]?.account.slug ?? null };
    }),
    resendEmailVerification: protectedProcedure.input(z.object({ language: appLanguageSchema })).mutation(async ({ ctx, input }) => {
      if (!ctx.user.email || !await canDispatchTransactionalEmail(ctx.req, "email-verification", ctx.user.email)) return { accepted: true, status: "rate_limited" } as const;
      const created = await createEmailVerificationToken(ctx.user.id, input.language);
      if (!created) return { accepted: true, status: "already_verified" } as const;
      const delivery = await deliverEmailVerification({ verification: created.verification, token: created.token, recipientEmail: created.user.email!, language: input.language });
      return { accepted: true, status: delivery.status } as const;
    }),
    requestPasswordReset: publicProcedure.input(z.object({ email: emailSchema, language: appLanguageSchema, challengeToken: challengeTokenSchema })).mutation(async ({ ctx, input }) => {
      const startedAt = Date.now();
      try {
        await verifyTurnstileRequest(ctx.req, input.challengeToken, "password-reset");
        if (!await canDispatchTransactionalEmail(ctx.req, "password-reset", input.email)) return { accepted: true } as const;
        const created = await createPasswordResetToken(input.email, input.language, { allowPasswordless: true });
        if (!created) return { accepted: true } as const;
        try {
          const delivery = await sendPasswordResetEmail({ resetId: created.reset.id, token: created.token, recipientEmail: created.user.email!, expiresAt: created.reset.expiresAt, language: input.language, firstPassword: !created.user.passwordHash });
          if (delivery.status === "sent") await markPasswordResetDelivered(created.reset.id, delivery.id);
          if (delivery.status === "failed") console.error("[Auth] Password reset email failed", delivery.message);
        } catch (error) {
          console.error("[Auth] Password reset email delivery failed", error);
        }
        return { accepted: true } as const;
      } finally {
        await waitForPasswordResetResponseFloor(startedAt);
      }
    }),
    passwordReset: publicProcedure.input(z.object({ token: z.string().trim().min(32).max(256) })).query(async ({ input }) => {
      const resolved = await getPasswordResetByToken(input.token);
      if (!resolved) return undefined;
      return { email: resolved.user.email, expiresAt: resolved.reset.expiresAt };
    }),
    resetPassword: publicProcedure.input(z.object({ token: z.string().trim().min(32).max(256), password: passwordSchema })).mutation(async ({ ctx, input }) => {
      const user = await resetLocalUserPassword(input.token, await hashPassword(input.password));
      const sessionToken = await createLocalSessionToken(user);
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: sessionDurationMs });
      return { user };
    }),
    invitation: publicProcedure.input(z.object({ token: z.string().trim().min(32).max(256) })).query(async ({ input }) => {
      const resolved = await getAccountInvitationByToken(input.token);
      if (!resolved) return undefined;
      return { email: resolved.invitation.email, accountName: resolved.account.name, accountSlug: resolved.account.slug, expiresAt: resolved.invitation.expiresAt };
    }),
    acceptInvitation: publicProcedure.input(z.object({ token: z.string().trim().min(32).max(256), name: z.string().trim().min(2).max(160), password: passwordSchema })).mutation(async ({ ctx, input }) => {
      const accepted = await acceptAccountInvitation(input.token, await hashPassword(input.password), input.name);
      const sessionToken = await createLocalSessionToken(accepted.user);
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: sessionDurationMs });
      return { user: accepted.user, accountSlug: accepted.account.slug };
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),
  platform: router({
    createUser: adminProcedure.input(z.object({ name: z.string().trim().min(2).max(160), email: emailSchema, role: z.enum(["admin", "support", "finance"]) })).mutation(async ({ ctx, input }) => {
      const created = await createPlatformUser(input);
      let activationDelivery: { status: string } | undefined;
      if (created.activationPending) {
        if (!await canDispatchTransactionalEmail(ctx.req, "password-reset", input.email)) tooManyEmailRequests();
        const activation = await createPasswordResetToken(input.email, "pt-BR", { allowPasswordless: true, durationMs: 7 * 24 * 60 * 60 * 1000 });
        if (activation) {
          try {
            const delivery = await sendPasswordResetEmail({ resetId: activation.reset.id, token: activation.token, recipientEmail: input.email, expiresAt: activation.reset.expiresAt, language: "pt-BR", firstPassword: true });
            if (delivery.status === "sent") await markPasswordResetDelivered(activation.reset.id, delivery.id);
            activationDelivery = { status: delivery.status };
          } catch (error) {
            console.error("[Platform] Falha ao entregar o email de ativação", error);
            activationDelivery = { status: "failed" };
          }
        }
      }
      return { ...created, activationDelivery };
    }),
    accounts: adminProcedure.query(() => listPlatformAccounts()),
    auditEvents: adminProcedure.query(() => listPlatformAccountAuditEvents(40)),
    emailDelivery: adminProcedure
      .input(z.object({ days: z.union([z.literal(7), z.literal(30), z.literal(90)]).default(30) }).optional())
      .query(({ input }) => getPlatformEmailDeliverySnapshot(input?.days ?? 30)),
    operationsSnapshot: adminProcedure
      .input(z.object({ days: z.union([z.literal(7), z.literal(30), z.literal(90)]).default(30) }).optional())
      .query(({ input }) => getPlatformOperationsSnapshot(input?.days ?? 30)),
  }),
  accounts: router({
    mine: protectedProcedure.query(({ ctx }) => listAccountsForUser(ctx.user.id)),
    getBySlug: protectedProcedure.input(z.object({ accountSlug: accountSlugSchema })).query(async ({ ctx, input }) => {
      const account = await getAccountBySlug(input.accountSlug);
      if (!account) return undefined;
      const membership = await getAccountMembership(input.accountSlug, ctx.user.id);
      const activeImpersonation = ctx.user.role === "admin" ? await getActiveAccountImpersonation(account.id, ctx.user.id) : undefined;
      const impersonating = Boolean(activeImpersonation);
      if (!membership && !impersonating) throw new Error("Você não tem acesso a esta conta.");
      const effectiveRole = membership?.role ?? (impersonating ? "admin" : null);
      const license = await getAccountLicense(account.id);
      const licenseAllowsOperation = !license || (license.status !== "suspended" && license.status !== "canceled");
      const isOperational = account.status === "active" && licenseAllowsOperation;
      const canManageMembers = effectiveRole === "owner" || effectiveRole === "admin";
      const loadWorkspaceData = isOperational || impersonating;
      const [publications, members, auditEvents] = await Promise.all([loadWorkspaceData ? listAccountPublications(account.id) : Promise.resolve([]), loadWorkspaceData && canManageMembers ? listAccountMembers(account.id) : Promise.resolve([]), loadWorkspaceData && canManageMembers ? listAccountAuditEvents(account.id, 40) : Promise.resolve([])]);
      const operationalBlock = !isOperational ? (account.status !== "active" ? "account_status" : "license_status") : null;
      return { account, role: effectiveRole, license, publications, members, auditEvents, isOperational, operationalBlock, impersonating };
    }),
    impersonate: adminProcedure.input(z.object({ accountSlug: accountSlugSchema })).mutation(async ({ ctx, input }) => {
      const account = await getAccountBySlug(input.accountSlug);
      if (!account) throw new Error("Conta não encontrada.");
      await startAccountImpersonation({ accountId: account.id, actorUserId: ctx.user.id });
      return { accountSlug: account.slug };
    }),
    stopImpersonation: adminProcedure.mutation(async ({ ctx }) => {
      const accountSlugs = await stopAccountImpersonation(ctx.user.id);
      return { accountSlugs };
    }),
    create: adminProcedure.input(z.object({ name: z.string().trim().min(2).max(160), slug: accountSlugSchema, ownerEmail: emailSchema.optional(), plan: z.enum(ACCOUNT_PLANS).optional(), publicationLimit: z.number().int().min(1).max(1000).optional(), seatLimit: z.number().int().min(1).max(10000).optional() })).mutation(async ({ ctx, input }) => {
      const { ownerEmail, ...accountInput } = input;
      if (ownerEmail && !await canDispatchTransactionalEmail(ctx.req, "account-invitation", ownerEmail)) tooManyEmailRequests();
      const owner = ownerEmail ? (await getUserByEmail(ownerEmail) ?? await getOrCreateLocalUser(ownerEmail)) : ctx.user;
      const account = await createAccount(accountInput, owner.id, ctx.user.id);
      const invitationDelivery = ownerEmail
        ? owner.passwordHash
          ? { kind: "access_granted" as const, status: (await sendAccountAccessGrantedEmail({ accountId: account.id, recipientEmail: ownerEmail, accountName: account.name, role: "owner" })).status }
          : await deliverAccountInvitation({ account, email: ownerEmail, role: "owner", actorUserId: ctx.user.id })
        : undefined;
      return { ...account, invitationDelivery };
    }),
    updateLicense: adminProcedure.input(z.object({ accountSlug: accountSlugSchema, license: z.object({ plan: z.enum(ACCOUNT_PLANS), status: z.enum(["trial", "active", "past_due", "suspended", "canceled"]), publicationLimit: z.number().int().min(1).max(1000), seatLimit: z.number().int().min(1).max(10000), currentPeriodEndsAt: z.string().datetime().nullable().optional() }) })).mutation(async ({ ctx, input }) => {
      const account = await getAccountBySlug(input.accountSlug);
      if (!account) throw new Error("Conta não encontrada.");
      return updateAccountLicense(account.id, { ...input.license, currentPeriodEndsAt: input.license.currentPeriodEndsAt ? new Date(input.license.currentPeriodEndsAt) : null }, ctx.user.id);
    }),
    updateStatus: adminProcedure.input(z.object({ accountSlug: accountSlugSchema, status: z.enum(["active", "suspended", "archived"]) })).mutation(async ({ ctx, input }) => {
      const account = await getAccountBySlug(input.accountSlug);
      if (!account) throw new Error("Conta não encontrada.");
      return updateAccountStatus(account.id, input.status, ctx.user.id);
    }),
    deletePermanently: adminProcedure.input(z.object({ accountSlug: accountSlugSchema, confirmation: z.string().trim().min(1).max(120) })).mutation(async ({ ctx, input }) => {
      const prepared = await prepareImmediateAccountDeletion(input.accountSlug, ctx.user.id, input.confirmation);
      if (!prepared) throw new Error("Conta não encontrada.");
      const subscriptions = await listAccountStripeSubscriptionsForCancellation(prepared.id);
      await cancelStripeSubscriptions(subscriptions.map(item => item.providerSubscriptionId));
      return purgeAccountData(prepared.id, new Date(), { force: true });
    }),
    requestDeletion: protectedProcedure.input(z.object({ accountSlug: accountSlugSchema, confirmation: z.string().trim().min(1).max(120) })).mutation(async ({ ctx, input }) => {
      await requireAccountRole(ctx.user, input.accountSlug, ["owner"]);
      return requestAccountDeletion(input.accountSlug, ctx.user.id, input.confirmation);
    }),
    cancelDeletion: protectedProcedure.input(z.object({ accountSlug: accountSlugSchema })).mutation(async ({ ctx, input }) => {
      await requireAccountRole(ctx.user, input.accountSlug, ["owner"]);
      return cancelAccountDeletion(input.accountSlug, ctx.user.id);
    }),
    assignMemberRole: protectedProcedure.input(z.object({ accountSlug: accountSlugSchema, email: emailSchema, role: z.enum(["owner", "admin", "member"]) })).mutation(async ({ ctx, input }) => {
      const account = await getAccountBySlug(input.accountSlug);
      if (!account) throw new Error("Conta não encontrada.");
      const membership = await requireAccountRole(ctx.user, input.accountSlug, ["owner", "admin"]);
      if (input.role === "owner" && membership.role !== "owner") throw new Error("Somente uma proprietária pode atribuir a propriedade da conta.");
      if (!membership.impersonated && account.status !== "active") throw new Error("Esta conta está suspensa ou arquivada e não pode alterar sua equipe.");
      if (!membership.impersonated) await requireAccountCapability(account.id, "team");
      const license = await getAccountLicense(account.id);
      if (!membership.impersonated && (license?.status === "suspended" || license?.status === "canceled")) throw new Error("A licença desta conta está suspensa ou cancelada e não permite alterar a equipe.");
      const existingUser = await getUserByEmail(input.email);
      const members = await listAccountMembers(account.id);
      const memberAlreadyExists = existingUser ? members.some(({ user }) => user.id === existingUser.id) : false;
      if (!memberAlreadyExists && license && members.length >= license.seatLimit) throw new Error(`O limite de ${license.seatLimit} assento(s) desta licença foi atingido.`);
      if (!await canDispatchTransactionalEmail(ctx.req, "account-invitation", input.email)) tooManyEmailRequests();
      const member = existingUser ?? await getOrCreateLocalUser(input.email);
      const assignment = await assignAccountMemberRole(account.id, input.email, input.role, ctx.user.id);
      const invitationDelivery = member.passwordHash
        ? { kind: "access_granted" as const, status: (await sendAccountAccessGrantedEmail({ accountId: account.id, recipientEmail: input.email, accountName: account.name, role: input.role })).status }
        : await deliverAccountInvitation({ account, email: input.email, role: input.role, actorUserId: ctx.user.id });
      return { ...assignment, invitationDelivery };
    }),
  }),
  routes: router({
    resolveRoot: publicProcedure.input(z.object({ slug: z.string().trim().toLowerCase().min(1).max(120) })).query(({ input }) => resolveRootRoute(input.slug)),
    resolvePublication: publicProcedure.input(z.object({ accountSlug: accountSlugSchema, publicationSlug: publicationSlugSchema })).query(async ({ input }) => {
      const resolved = await getPublicationByAccountAndSlug(input.accountSlug, input.publicationSlug);
      return resolved ? { account: resolved.account, publication: resolved.publication } : undefined;
    }),
  }),
  newsletter: router({
    subscribe: publicProcedure
      .input(z.object({
        publicationSlug: publicationSlugSchema,
        email: emailSchema,
        source: z.string().trim().min(1).max(100).default("homepage"),
        consent: z.literal(true, { message: "É necessário consentir para receber a newsletter." }),
        interests: z.array(z.string().trim().min(2).max(100)).max(12).superRefine((interests, ctx) => {
          const normalized = interests.map((interest) => interest.toLocaleLowerCase("pt-BR"));
          if (new Set(normalized).size !== normalized.length) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Interesses duplicados não são permitidos." });
        }).default([]),
        frequency: z.enum(["weekly", "important", "all"]).default("weekly"),
      }))
      .mutation(async ({ input }) => {
        const publication = await getPublicationBySlug(input.publicationSlug);
        if (!publication) throw new Error("Publicação não encontrada.");
        const subscription = await createNewsletterSubscriber(publication.id, { email: input.email, source: input.source, consentSource: input.source });
        if (subscription.status === "suppressed" || !subscription.subscriberId) return { status: "suppressed" as const };
        await replacePublicationNewsletterSubscriberPreferences(publication.id, subscription.subscriberId, input.interests.map((topic) => ({ topic, frequency: input.frequency })));
        return { status: subscription.status };
      }),
  }),
  teams: router({
    requestContact: publicProcedure
      .input(
        z.object({
          publicationSlug: publicationSlugSchema,
          name: z.string().trim().min(2, "Informe seu nome.").max(160),
          email: emailSchema,
          company: z.string().trim().min(2, "Informe a empresa.").max(180),
          teamSize: z.string().trim().min(1, "Selecione o tamanho do time.").max(40),
          challenge: z.string().trim().max(1500).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const publication = await getPublicationBySlug(input.publicationSlug);
        if (!publication) throw new Error("Publicação não encontrada.");
        const { publicationSlug: _publicationSlug, ...lead } = input;
        return createTeamInterestLead(publication.id, lead);
      }),
  }),
  themes: router({
    list: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const access = await getPublicationPlanAccess(input.publicationSlug);
      const [uploads, active] = await Promise.all([listPublicationThemes(publication.id), getActiveTheme(publication.id)]);
      return {
        activeThemeId: active?.themeId ?? null,
        active: active
          ? { themeId: active.themeId, version: active.version, source: active.source, colors: active.manifest.trama?.colors ?? null, settings: active.settings, settingDefs: active.manifest.trama?.settings ?? [] }
          : null,
        canUpload: Boolean(access.definition.capabilities.customTheme),
        canActivate: Boolean(access.definition.capabilities.presetThemes),
        themes: [
          ...BUILTIN_THEMES.map(builtin => ({
            themeId: builtin.themeId,
            name: builtin.manifest.name,
            version: builtin.manifest.version,
            description: builtin.manifest.description ?? null,
            source: "builtin" as const,
            active: active?.themeId === builtin.themeId,
            warnings: [] as string[],
            installedAt: null as Date | null,
            colors: builtin.manifest.trama?.colors ?? null,
            settingDefs: builtin.manifest.trama?.settings ?? [],
          })),
          ...uploads.map(row => {
            const installed = parseInstalledManifest(row.manifest);
            return {
              themeId: row.themeId,
              name: row.name,
              version: row.version,
              description: row.description,
              source: "upload" as const,
              active: active?.themeId === row.themeId,
              warnings: persistedThemeWarnings(row.manifest),
              installedAt: row.createdAt,
              colors: installed?.trama?.colors ?? null,
              settingDefs: installed?.trama?.settings ?? [],
            };
          }),
        ],
      };
    }),
    upload: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, fileName: z.string().trim().min(1).max(255), fileBase64: z.string().min(1) })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "customTheme");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      if (!/\.zip$/i.test(input.fileName)) throw new Error("Envie um tema compactado em .zip.");
      const bytes = Buffer.from(input.fileBase64, "base64");
      assertThemeZipSize(bytes.length);
      const inspection = inspectThemeZip(new Uint8Array(bytes));
      const safeVersion = inspection.manifest.version.replace(/[^0-9A-Za-z.+-]/g, "-");
      const stored = await storagePut(`publications/${publication.id}/themes/${inspection.themeId}/${safeVersion}.zip`, bytes, "application/zip");
      const row = await upsertPublicationTheme(publication.id, { themeId: inspection.themeId, name: inspection.manifest.name, version: inspection.manifest.version, description: inspection.manifest.description ?? null, manifest: JSON.stringify({ ...inspection.manifest, warnings: inspection.warnings }), storageKey: stored.key });
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "theme.upload", entityType: "theme", entityId: row.id, summary: `Tema ${inspection.manifest.name} ${inspection.manifest.version} enviado.` });
      return { themeId: row.themeId, name: row.name, version: row.version, warnings: inspection.warnings };
    }),
    activate: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, themeId: z.string().trim().min(1).max(80) })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "presetThemes");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const builtin = getBuiltinTheme(input.themeId);
      const row = builtin ? null : await getPublicationTheme(publication.id, input.themeId);
      if (!builtin && !row) throw new Error("Tema não encontrado nesta publicação.");
      const manifest = builtin ? builtin.manifest : parseInstalledManifest(row!.manifest);
      if (!manifest) throw new Error("O tema instalado está corrompido; envie-o novamente.");
      const version = builtin ? builtin.manifest.version : row!.version;
      await setPublicationActiveTheme(publication.id, { themeId: input.themeId, version });
      const saved = await getThemeSettings(publication.id, input.themeId);
      const defaults: Record<string, string> = {};
      for (const def of manifest.trama?.settings ?? []) {
        if (!(def.key in saved)) defaults[def.key] = String(def.default ?? "");
      }
      if (Object.keys(defaults).length) await saveThemeSettings(publication.id, input.themeId, defaults);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "publication.theme.activate", entityType: "theme", entityId: null, summary: `Tema ${manifest.name} ${version} ativado.` });
      return { themeId: input.themeId, version };
    }),
    remove: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, themeId: z.string().trim().min(1).max(80) })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      if (getBuiltinTheme(input.themeId)) throw new Error("Temas padrão do Trama não podem ser excluídos.");
      const row = await getPublicationTheme(publication.id, input.themeId);
      if (!row) throw new Error("Tema não encontrado nesta publicação.");
      await deletePublicationTheme(publication.id, input.themeId);
      if (row.storageKey) await storageDelete(row.storageKey);
      const active = await getActiveTheme(publication.id);
      let activeThemeId = active?.themeId ?? null;
      if (activeThemeId === input.themeId) {
        const fallback = getBuiltinTheme("trama-default");
        await setPublicationActiveTheme(publication.id, { themeId: "trama-default", version: fallback?.manifest.version ?? "1.0.0" });
        activeThemeId = "trama-default";
      }
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "theme.remove", entityType: "theme", entityId: row.id, summary: `Tema ${row.name} excluído da publicação.` });
      return { removed: true as const, activeThemeId };
    }),
    saveSettings: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, themeId: z.string().trim().min(1).max(80), values: z.record(z.string().trim().min(1).max(120), z.string().max(2000)) })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const active = await getActiveTheme(publication.id);
      if (!active || active.themeId !== input.themeId) throw new Error("Este tema não é o tema ativo desta publicação.");
      const validated = validateThemeSettingValues(active.manifest, input.values);
      const settings = await saveThemeSettings(publication.id, input.themeId, validated);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "theme.settings.save", entityType: "theme", entityId: null, summary: `Configurações do tema ${active.manifest.name} atualizadas.` });
      return { settings };
    }),
    activeFor: publicProcedure.input(z.object({ slug: publicationSlugSchema })).query(async ({ input }) => {
      const publication = await getPublicationBySlug(input.slug);
      if (!publication) return null;
      const active = await getActiveTheme(publication.id);
      if (!active) return null;
      return { themeId: active.themeId, version: active.version, source: active.source, colors: active.manifest.trama?.colors ?? null, settings: active.settings };
    }),
  }),
  publications: router({
    getBySlug: publicProcedure.input(z.object({ slug: publicationSlugSchema })).query(({ input }) => getPublicationBySlug(input.slug)),
    getByDomain: publicProcedure.input(z.object({ domain: z.string().trim().toLowerCase().regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/).max(255) })).query(({ input }) => getPublicationByCustomDomain(input.domain)),
    content: publicProcedure.input(z.object({ publicationSlug: publicationSlugSchema, type: contentTypeSchema.optional(), category: z.string().trim().max(100).optional() })).query(async ({ input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationContent(publication.id, input.type, input.category) : [];
    }),
    contentBySlug: publicProcedure.input(z.object({ publicationSlug: z.string().trim().min(1).max(255), slug: z.string().trim().min(1).max(255) })).query(async ({ ctx, input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) return undefined;
      const canSeeMemberContent = ctx.user ? Boolean(await getPublicationMembership(input.publicationSlug, ctx.user.id)) || Boolean(await getActiveAccountImpersonationForPublicationSlug(input.publicationSlug, ctx.user.id)) : false;
      const content = await getPublicationContentBySlug(publication.id, input.slug, ctx.user?.id, canSeeMemberContent);
      const author = content?.authorUserId ? await getPublicationAuthor(publication.id, content.authorUserId) : undefined;
      return content ? { ...content, author: author ?? null } : undefined;
    }),
    contentAccessPreview: publicProcedure.input(z.object({ publicationSlug: z.string().trim().min(1).max(255), slug: z.string().trim().min(1).max(255) })).query(async ({ input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? getPublicationContentAccessPreview(publication.id, input.slug) : undefined;
    }),
    tagArchive: publicProcedure.input(z.object({ publicationSlug: publicationSlugSchema, tagSlug: z.string().trim().min(1).max(120) })).query(async ({ input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? getPublicationTagArchive(publication.id, input.tagSlug) : undefined;
    }),
    authorArchive: publicProcedure.input(z.object({ publicationSlug: publicationSlugSchema, authorUserId: z.number().int().positive() })).query(async ({ input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? getPublicationAuthorArchive(publication.id, input.authorUserId) : undefined;
    }),
    search: publicProcedure.input(z.object({ publicationSlug: publicationSlugSchema, query: z.string().trim().max(120).default("") })).query(async ({ input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? searchPublicationContent(publication.id, input.query) : [];
    }),
    relatedContent: publicProcedure.input(z.object({ publicationSlug: publicationSlugSchema, contentId: z.number().int().positive() })).query(async ({ input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationRelatedContent(publication.id, input.contentId) : [];
    }),
    trackContentEvent: publicProcedure.input(z.object({ publicationSlug: publicationSlugSchema, contentId: z.number().int().positive(), eventType: z.enum(["view", "related_open", "library_save"]), sessionKey: z.string().trim().regex(/^[A-Za-z0-9_-]+$/).max(80).optional() })).mutation(async ({ input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return createPublicationContentEvent(publication.id, input.contentId, input.eventType, input.sessionKey);
    }),
    library: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listReaderLibraryItems(publication.id, ctx.user.id) : [];
    }),
    readerAccess: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? getReaderPublicationEntitlement(publication.id, ctx.user.id) : null;
    }),
    billingStatus: publicProcedure.query(() => stripeBillingStatus()),
    readerSubscription: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? getPublicationPaymentSubscription(publication.id, ctx.user.id) : null;
    }),
    createCheckoutSession: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, offerId: z.number().int().positive(), returnPath: z.string().min(1).max(500) })).mutation(async ({ ctx, input }) => {
      await requirePublicationCapability(input.publicationSlug, "proAccess");
      return createStripeCheckoutSession({ ...input, userId: ctx.user.id });
    }),
    createBillingPortalSession: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, returnPath: z.string().min(1).max(500) })).mutation(async ({ ctx, input }) => {
      return createStripeCustomerPortalSession({ ...input, userId: ctx.user.id });
    }),
    accessOffers: publicProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationAccessOffers(publication.id, true) : [];
    }),
    adminAccessOffers: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "proAccess");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationAccessOffers(publication.id) : [];
    }),
    upsertAccessOffer: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, offer: z.object({ level: z.enum(["member", "pro"]), name: z.string().trim().min(2).max(120), summary: z.string().trim().min(10).max(500), priceLabel: z.string().trim().max(80).optional(), currency: z.string().trim().length(3).default("brl"), unitAmount: z.number().int().positive().nullable().optional(), billingPeriod: z.enum(["monthly", "yearly"]).nullable().optional(), stripePriceId: z.string().trim().regex(/^price_[A-Za-z0-9]+$/).nullable().optional(), benefits: z.array(z.string().trim().min(2).max(200)).min(1).max(16), status: z.enum(["draft", "published"]) }) })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "proAccess");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const offer = await upsertPublicationAccessOffer(publication.id, ctx.user.id, input.offer);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "access_offer.upsert", entityType: "access_offer", entityId: offer.id, summary: `Oferta ${offer.level} ${offer.status === "published" ? "publicada" : "salva como rascunho"}.` });
      return offer;
    }),
    paymentSubscriptions: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "proAccess");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationPaymentSubscriptions(publication.id) : [];
    }),
    readerLearningPathProgress: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, slug: z.string().trim().min(1).max(180) })).query(async ({ ctx, input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? getReaderLearningPathProgress(publication.id, ctx.user.id, input.slug) : null;
    }),
    saveToLibrary: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, contentId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return saveReaderLibraryItem(publication.id, ctx.user.id, input.contentId);
    }),
    updateLibraryStatus: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, contentId: z.number().int().positive(), status: z.enum(["saved", "reading", "completed"]) })).mutation(async ({ ctx, input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return updateReaderLibraryItemStatus(publication.id, ctx.user.id, input.contentId, input.status);
    }),
    readerNewsletterPreferences: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      if (!ctx.user.email) throw new Error("Sua conta não possui um e-mail para identificar preferências de newsletter.");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? getReaderNewsletterPreferences(publication.id, ctx.user.email) : { subscriber: null, preferences: [] };
    }),
    replaceReaderNewsletterPreferences: protectedProcedure.input(z.object({
      publicationSlug: publicationSlugSchema,
      preferences: z.array(newsletterPreferenceSchema).max(30).superRefine((preferences, ctx) => {
        const topics = preferences.map((preference) => preference.topic.toLocaleLowerCase("pt-BR"));
        if (new Set(topics).size !== topics.length) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Tópicos duplicados não são permitidos." });
      }),
    })).mutation(async ({ ctx, input }) => {
      if (!ctx.user.email) throw new Error("Sua conta não possui um e-mail para identificar preferências de newsletter.");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return replaceReaderNewsletterPreferences(publication.id, ctx.user.email, input.preferences);
    }),
    readerEntitlements: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "proAccess");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationReaderEntitlements(publication.id) : [];
    }),
    setReaderEntitlement: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, entitlement: readerEntitlementSchema })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "proAccess");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const { userId, ...entitlement } = input.entitlement;
      const result = await setPublicationReaderEntitlement(publication.id, userId, { ...entitlement, expiresAt: entitlement.expiresAt ? new Date(entitlement.expiresAt) : null });
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "reader_entitlement.set", entityType: "reader_entitlement", entityId: result.id, summary: `Acesso ${result.level} ${result.status} para leitor #${userId}.` });
      return result;
    }),
    learningPaths: publicProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationLearningPaths(publication.id) : [];
    }),
    learningPathBySlug: publicProcedure.input(z.object({ publicationSlug: publicationSlugSchema, slug: z.string().trim().min(1).max(180) })).query(async ({ input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? getPublicationLearningPathBySlug(publication.id, input.slug) : undefined;
    }),
    adminLearningPaths: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationLearningPathsForAdmin(publication.id) : [];
    }),
    createLearningPath: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, path: learningPathSchema })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return createPublicationLearningPath(publication.id, input.path);
    }),
    duplicateLearningPath: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return duplicatePublicationLearningPath(publication.id, input.id);
    }),
    updateLearningPath: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, id: z.number().int().positive(), path: learningPathSchema })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return updatePublicationLearningPath(publication.id, input.id, input.path);
    }),
    archiveLearningPath: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return archivePublicationLearningPath(publication.id, input.id);
    }),
    relations: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, sourceContentId: z.number().int().positive() })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return listPublicationContentRelationsForAdmin(publication.id, input.sourceContentId);
    }),
    replaceRelations: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, relations: contentRelationsSchema })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return replacePublicationContentRelations(publication.id, input.relations);
    }),
    mine: protectedProcedure.query(({ ctx }) => listPublicationsForUser(ctx.user.id)),
    planAccess: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      const access = await getPublicationPlanAccess(input.publicationSlug);
      return {
        publication: { id: access.publication.id, name: access.publication.name, slug: access.publication.slug },
        plan: access.plan,
        planName: access.definition.name,
        capabilities: access.definition.capabilities,
        emailVerified: ctx.user.loginMethod !== "password" || Boolean(ctx.user.emailVerifiedAt),
      };
    }),
    teamMembers: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "team");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationMembers(publication.id) : [];
    }),
    assignTeamRole: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, email: z.string().trim().toLowerCase().email().max(320), role: z.enum(["owner", "editor", "author"]) })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "team");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const member = await assignPublicationMemberRole(publication.id, input.email, input.role);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "publication_member.role_assign", entityType: "publication_member", entityId: member.user.id, summary: `Papel ${input.role} atribuído a ${member.user.email}.` });
      await emitPublicationWebhook(publication.id, "team.member.updated", { userId: member.user.id, role: input.role });
      return member;
    }),
    authorProfiles: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationAuthorProfiles(publication.id) : [];
    }),
    upsertAuthorProfile: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, profile: publicationAuthorProfileSchema })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      if (input.profile.userId !== ctx.user.id) await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const profile = await upsertPublicationAuthorProfile(publication.id, input.profile.userId, input.profile);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "author_profile.update", entityType: "author_profile", entityId: input.profile.userId, summary: `Perfil editorial atualizado para ${profile?.name ?? "autora"}.` });
      return profile;
    }),
    create: protectedProcedure.input(z.object({ accountSlug: accountSlugSchema, publication: publicationInputSchema })).mutation(async ({ ctx, input }) => {
      const account = await getAccountBySlug(input.accountSlug);
      if (!account) throw new Error("Conta não encontrada.");
      if (account.status !== "active") throw new Error("Esta conta está suspensa ou arquivada e não pode criar novas publicações.");
      const license = await getAccountLicense(account.id);
      if (license?.status === "suspended" || license?.status === "canceled") throw new Error("A licença desta conta está suspensa ou cancelada e não permite criar novas publicações.");
      await requireAccountRole(ctx.user, input.accountSlug, ["owner", "admin"]);
      const publicationCount = (await listAccountPublications(account.id)).length;
      if (license && publicationCount >= license.publicationLimit) throw new Error(`O limite de ${license.publicationLimit} publicação(ões) desta licença foi atingido.`);
      return createPublication(input.publication, account.id, ctx.user.id);
    }),
    update: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, publication: publicationInputSchema.omit({ slug: true }) })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      if (input.publication.customDomain && input.publication.customDomain !== publication.customDomain) await requirePublicationCapability(input.publicationSlug, "customDomain");
      if (input.publication.theme !== publication.theme && input.publication.theme) {
        let preset: unknown;
        try { preset = (JSON.parse(input.publication.theme) as { preset?: unknown }).preset; } catch { preset = undefined; }
        if (preset === "custom") await requirePublicationCapability(input.publicationSlug, "customTheme");
      }
      const updated = await updatePublication(publication.id, { ...input.publication, slug: publication.slug });
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "publication.update", entityType: "publication", entityId: publication.id, summary: `Configurações atualizadas para ${updated.name}.` });
      await emitPublicationWebhook(publication.id, "publication.updated", { id: updated.id, name: updated.name, slug: updated.slug, customDomain: updated.customDomain, theme: updated.theme });
      return updated;
    }),
    adminContent: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) return [];
      return listPublicationContentForAdmin(publication.id);
    }),
    scheduleTasks: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      await requirePublicationCapability(input.publicationSlug, "scheduling");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) return [];
      const scheduledContent = (await listPublicationContentForAdmin(publication.id)).filter((content) => content.status === "scheduled");
      return Promise.all(scheduledContent.map(async (content) => {
        const schedule = await getContentSchedule(content.id);
        return {
          contentId: content.id,
          title: content.title,
          scheduledFor: content.scheduledFor,
          taskUid: schedule?.scheduleCronTaskUid ?? null,
          inspectionAvailable: true,
          taskState: schedule?.scheduleCronTaskUid ? "active" : "missing",
          nextExecutionAt: content.scheduledFor?.toISOString() ?? null,
        };
      }));
    }),
    adminAudience: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "newsletter");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) return { teamLeads: [], subscribers: [], segments: [], preferences: [] };
      const [teamLeads, subscribers, segments, preferences] = await Promise.all([
        listPublicationTeamInterestLeads(publication.id),
        listPublicationNewsletterSubscribers(publication.id),
        listPublicationAudienceSegments(publication.id),
        listPublicationNewsletterSubscriberPreferences(publication.id),
      ]);
      return { teamLeads, subscribers, segments, preferences };
    }),
    audienceReport: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "newsletter");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? getPublicationAudienceReport(publication.id) : { periodStart: new Date().toISOString(), totals: { subscribers: 0, activeSubscribers: 0, newSubscribersLast30Days: 0, consentedSubscribers: 0, unsubscribedSubscribers: 0 }, interests: [], segments: [], campaigns: { total: 0, byStatus: [], recipientsPrepared: 0, pendingDeliveries: 0, acceptedDeliveries: 0, deliveredDeliveries: 0, failedDeliveries: 0, skippedDeliveries: 0, acceptedRecipients: 0, deliveredRecipients: 0, uniqueOpenedRecipients: 0, openEvents: 0, uniqueClickedRecipients: 0, clickEvents: 0, uniqueOpenRate: 0, uniqueClickRate: 0 } };
    }),
    editorialAnalytics: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      await requirePublicationCapability(input.publicationSlug, "advancedAnalytics");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? getPublicationEditorialAnalytics(publication.id) : { totals: { views: 0, relatedOpens: 0, librarySaves: 0 }, funnel: { viewEvents: 0, relatedOpenEvents: 0, librarySaveEvents: 0, actionEvents: 0, actionRate: 0, librarySaveRate: 0 }, topContent: [], pathMetrics: [] };
    }),
    healthSummary: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      await requirePublicationCapability(input.publicationSlug, "advancedOperations");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? getPublicationHealthSummary(publication.id) : { status: "attention" as const, content: { total: 0, published: 0, drafts: 0, scheduled: 0 }, audience: { activeSubscribers: 0, campaignDrafts: 0, pendingDeliveries: 0 }, lastAuditAt: null, alerts: [] };
    }),
    exportEditorialData: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "portability");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return exportPublicationEditorialData(publication);
    }),
    previewEditorialImport: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, packageJson: z.string().min(20).max(3_000_000) })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "portability");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return previewPublicationEditorialImport(publication.id, parseEditorialImport(input.packageJson));
    }),
    applyEditorialImport: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, packageJson: z.string().min(20).max(3_000_000) })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "portability");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const packageData = parseEditorialImport(input.packageJson);
      const result = await importPublicationEditorialPackage(publication.id, ctx.user.id, packageData);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "editorial_import.apply", entityType: "editorial_package", entityId: null, summary: `${result.importedCount} conteúdo(s) importado(s) como rascunho, ${result.importedTemplateCount} template(s), ${result.importedTagCount} tag(s) e ${result.importedPathCount} trilha(s) criada(s).` });
      return result;
    }),
    apiKeys: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "integrations");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationApiKeys(publication.id) : [];
    }),
    createApiKey: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, label: z.string().trim().min(2).max(120), expiresAt: z.string().datetime().nullable().optional() })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "integrations");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
      if (expiresAt && expiresAt.getTime() <= Date.now()) throw new Error("A expiração precisa estar no futuro.");
      const result = await createPublicationApiKey(publication.id, ctx.user.id, { label: input.label, expiresAt });
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "api_key.create", entityType: "api_key", entityId: result.apiKey?.id ?? null, summary: `Chave de integração criada: ${input.label} (${result.apiKey?.keyPrefix ?? "prefixo indisponível"}).` });
      return result;
    }),
    revokeApiKey: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, keyId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "integrations");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const result = await revokePublicationApiKey(publication.id, input.keyId);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "api_key.revoke", entityType: "api_key", entityId: input.keyId, summary: "Chave de integração revogada." });
      return result;
    }),
    webhookEndpoints: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "integrations");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationWebhookEndpoints(publication.id) : [];
    }),
    webhookDeliveries: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, limit: z.number().int().min(1).max(100).optional() })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "integrations");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationWebhookDeliveries(publication.id, input.limit) : [];
    }),
    createWebhookEndpoint: protectedProcedure.input(z.object({
      publicationSlug: publicationSlugSchema,
      label: z.string().trim().min(2).max(120),
      url: z.string().trim().url().max(1200),
      subscribedEvents: z.array(z.enum(PUBLICATION_WEBHOOK_EVENT_TYPES)).min(1).max(PUBLICATION_WEBHOOK_EVENT_TYPES.length),
    })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "integrations");
      if (!publicationWebhooksConfigured()) throw new Error("A assinatura de webhooks não está configurada neste ambiente.");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const url = await assertSafePublicationWebhookUrl(input.url);
      const result = await createPublicationWebhookEndpoint(publication.id, ctx.user.id, { label: input.label, url, subscribedEvents: input.subscribedEvents });
      const secret = derivePublicationWebhookSecret(result.endpoint.id, result.secretSalt);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "webhook_endpoint.create", entityType: "webhook_endpoint", entityId: result.endpoint.id, summary: `Endpoint de webhook criado: ${input.label}.` });
      return { endpoint: result.endpoint, secret };
    }),
    rotateWebhookSecret: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, endpointId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "integrations");
      if (!publicationWebhooksConfigured()) throw new Error("A assinatura de webhooks não está configurada neste ambiente.");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const result = await rotatePublicationWebhookSecret(publication.id, input.endpointId);
      const secret = derivePublicationWebhookSecret(result.endpointId, result.secretSalt);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "webhook_endpoint.rotate", entityType: "webhook_endpoint", entityId: input.endpointId, summary: "Segredo do endpoint de webhook rotacionado." });
      return { endpointId: input.endpointId, secret };
    }),
    disableWebhookEndpoint: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, endpointId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "integrations");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const result = await disablePublicationWebhookEndpoint(publication.id, input.endpointId);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "webhook_endpoint.disable", entityType: "webhook_endpoint", entityId: input.endpointId, summary: "Endpoint de webhook desativado." });
      return result;
    }),
    auditTrail: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, limit: z.number().int().min(1).max(200).optional() })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "advancedOperations");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationAdminAuditEvents(publication.id, input.limit) : [];
    }),
    createAudienceSegment: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, segment: audienceSegmentSchema })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "newsletter");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return createPublicationAudienceSegment(publication.id, input.segment);
    }),
    replaceAudienceSegmentMembers: protectedProcedure.input(z.object({
      publicationSlug: publicationSlugSchema,
      segmentId: z.number().int().positive(),
      subscriberIds: z.array(z.number().int().positive()).max(500).superRefine((subscriberIds, ctx) => {
        if (new Set(subscriberIds).size !== subscriberIds.length) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Assinantes duplicados não são permitidos." });
      }),
    })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "newsletter");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return replacePublicationAudienceSegmentMembers(publication.id, input.segmentId, input.subscriberIds);
    }),
    replaceNewsletterSubscriberPreferences: protectedProcedure.input(z.object({
      publicationSlug: publicationSlugSchema,
      subscriberId: z.number().int().positive(),
      preferences: z.array(newsletterPreferenceSchema).max(30).superRefine((preferences, ctx) => {
        const topics = preferences.map((preference) => preference.topic.toLocaleLowerCase("pt-BR"));
        if (new Set(topics).size !== topics.length) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Tópicos duplicados não são permitidos." });
      }),
    })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "newsletter");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return replacePublicationNewsletterSubscriberPreferences(publication.id, input.subscriberId, input.preferences);
    }),
    newsletterCampaigns: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "newsletter");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationNewsletterCampaigns(publication.id) : [];
    }),
    createNewsletterCampaign: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, campaign: newsletterCampaignSchema })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "newsletter");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const campaign = await createPublicationNewsletterCampaign(publication.id, ctx.user.id, input.campaign);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "newsletter_campaign.create", entityType: "newsletter_campaign", entityId: campaign.id, summary: `Rascunho de campanha “${campaign.title}” criado.` });
      return campaign;
    }),
    updateNewsletterCampaign: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, campaignId: z.number().int().positive(), campaign: newsletterCampaignSchema })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "newsletter");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const result = await updatePublicationNewsletterCampaign(publication.id, input.campaignId, input.campaign);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "newsletter_campaign.update", entityType: "newsletter_campaign", entityId: input.campaignId, summary: `Rascunho de campanha atualizado: ${input.campaign.title}.` });
      return result;
    }),
    archiveNewsletterCampaign: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, campaignId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "newsletter");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const result = await archivePublicationNewsletterCampaign(publication.id, input.campaignId);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "newsletter_campaign.archive", entityType: "newsletter_campaign", entityId: input.campaignId, summary: "Rascunho de campanha arquivado." });
      return result;
    }),
    prepareNewsletterCampaignRecipients: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, campaignId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "newsletter");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return preparePublicationNewsletterCampaignRecipients(publication.id, input.campaignId);
    }),
    queueNewsletterCampaign: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, campaignId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "newsletter");
      assertVerifiedForExternalDelivery(ctx.user);
      if (!(await isNewsletterDeliveryConfigured())) throw new Error("Configure a entrega de newsletters antes de confirmar a campanha.");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const result = await queuePublicationNewsletterCampaign(publication.id, input.campaignId);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "newsletter_campaign.queue", entityType: "newsletter_campaign", entityId: input.campaignId, summary: "Campanha confirmada e liberada para envio pelo worker." });
      await emitPublicationWebhook(publication.id, "newsletter.campaign.queued", { campaignId: input.campaignId, queuedAt: result.queuedAt.toISOString() });
      return result;
    }),
    resetNewsletterCampaignPreparation: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, campaignId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "newsletter");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const result = await resetPublicationNewsletterCampaignPreparation(publication.id, input.campaignId);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "newsletter_campaign.reset_preparation", entityType: "newsletter_campaign", entityId: input.campaignId, summary: "A audiência preparada foi descartada e a campanha voltou a rascunho." });
      return result;
    }),
    retryNewsletterCampaignFailures: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, campaignId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "newsletter");
      assertVerifiedForExternalDelivery(ctx.user);
      if (!(await isNewsletterDeliveryConfigured())) throw new Error("Configure a entrega de newsletters antes de reenfileirar falhas.");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const result = await retryPublicationNewsletterCampaignFailures(publication.id, input.campaignId);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "newsletter_campaign.retry", entityType: "newsletter_campaign", entityId: input.campaignId, summary: `${result.retryCount} entrega(s) com falha foram reenfileiradas.` });
      return result;
    }),
    newsletterCampaignRecipients: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, campaignId: z.number().int().positive() })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner"]);
      await requirePublicationCapability(input.publicationSlug, "newsletter");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return listPublicationNewsletterCampaignRecipients(publication.id, input.campaignId);
    }),
    createContent: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, content: contentInputSchema })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      await requireEditorialCapabilities(ctx.user, input.publicationSlug, input.content);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const content = await createPublicationContentItem(publication.id, ctx.user.id, await preparePublicationEditorialInput(publication.id, input.content));
      if (input.content.status === "scheduled" && input.content.scheduledFor && content.id) await createPublicationSchedule(content.id, new Date(input.content.scheduledFor), ctx.req.headers.cookie);
      const snapshot = await getPublicationContentForAdmin(publication.id, content.id);
      if (snapshot) await createContentRevision({ publicationId: publication.id, contentItemId: content.id, snapshot: JSON.stringify(snapshot), authorUserId: ctx.user.id, changeNote: "Criação editorial" });
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "content.create", entityType: "content", entityId: content.id, summary: `Conteúdo “${input.content.title}” criado como ${input.content.status}.` });
      await emitPublicationWebhook(publication.id, "content.created", { id: content.id, slug: input.content.slug, title: input.content.title, type: input.content.type, status: input.content.status });
      return content;
    }),
    duplicateContent: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, contentId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const source = await getPublicationContentForAdmin(publication.id, input.contentId);
      if (!source) throw new Error("Conteúdo não encontrado nesta publicação.");
      if (source.accessLevel !== "public") await requirePublicationCapability(input.publicationSlug, "proAccess");
      const title = `${source.title} (cópia)`;
      const content = await createPublicationContentItem(publication.id, ctx.user.id, {
        type: source.type,
        status: "draft",
        accessLevel: source.accessLevel,
        title,
        slug: `${source.slug}-copia-${Date.now().toString(36)}`.slice(0, 255),
        summary: source.summary,
        body: source.body,
        richContent: source.richContent ?? "",
        category: source.category,
        tools: source.tools,
        level: source.level,
        duration: source.duration,
        artifact: source.artifact,
        promptContent: source.promptContent ?? "",
        skillContent: source.skillContent ?? "",
        toolOptions: source.toolOptions ?? "",
        tags: source.tags,
        qaChecklist: source.qaChecklist ?? "",
        featured: false,
        scheduledFor: null,
      });
      const snapshot = await getPublicationContentForAdmin(publication.id, content.id);
      if (snapshot) await createContentRevision({ publicationId: publication.id, contentItemId: content.id, snapshot: JSON.stringify(snapshot), authorUserId: ctx.user.id, changeNote: "Duplicação editorial" });
      await emitPublicationWebhook(publication.id, "content.created", { id: content.id, slug: snapshot?.slug, title, type: source.type, status: "draft" });
      return content;
    }),
    contentForAdmin: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, contentId: z.number().int().positive() })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? getPublicationContentForAdmin(publication.id, input.contentId) : undefined;
    }),
    updateContent: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, contentId: z.number().int().positive(), content: contentInputSchema })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requireEditorialCapabilities(ctx.user, input.publicationSlug, input.content);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const existing = await getPublicationContentForAdmin(publication.id, input.contentId);
      if (!existing) throw new Error("Conteúdo não encontrado nesta publicação.");
      const schedule = await getContentSchedule(input.contentId);
      if (schedule?.scheduleCronTaskUid) await cancelPublicationSchedule(input.contentId, schedule.scheduleCronTaskUid, ctx.req.headers.cookie);
      const updated = await updatePublicationContentItem(publication.id, input.contentId, await preparePublicationEditorialInput(publication.id, input.content));
      if (input.content.status === "scheduled" && input.content.scheduledFor) await createPublicationSchedule(input.contentId, new Date(input.content.scheduledFor), ctx.req.headers.cookie);
      const snapshot = await getPublicationContentForAdmin(publication.id, input.contentId);
      if (snapshot) await createContentRevision({ publicationId: publication.id, contentItemId: input.contentId, snapshot: JSON.stringify(snapshot), authorUserId: ctx.user.id, changeNote: "Atualização editorial" });
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "content.update", entityType: "content", entityId: input.contentId, summary: `Conteúdo “${input.content.title}” atualizado como ${input.content.status}.` });
      await emitPublicationWebhook(publication.id, "content.updated", { id: input.contentId, slug: input.content.slug, title: input.content.title, type: input.content.type, status: input.content.status });
      return updated;
    }),
    archiveContent: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, contentId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const existing = await getPublicationContentForAdmin(publication.id, input.contentId);
      if (!existing) throw new Error("Conteúdo não encontrado nesta publicação.");
      const schedule = await getContentSchedule(input.contentId);
      if (schedule?.scheduleCronTaskUid) await cancelPublicationSchedule(input.contentId, schedule.scheduleCronTaskUid, ctx.req.headers.cookie);
      const result = await archivePublicationContentItem(publication.id, input.contentId);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "content.archive", entityType: "content", entityId: input.contentId, summary: `Conteúdo “${existing.title}” arquivado.` });
      await emitPublicationWebhook(publication.id, "content.archived", { id: input.contentId, slug: existing.slug, title: existing.title, type: existing.type, status: "archived" });
      return result;
    }),
    revisions: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, contentId: z.number().int().positive() })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      await requirePublicationCapability(input.publicationSlug, "editorialGovernance");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listContentRevisions(publication.id, input.contentId) : [];
    }),
    restoreRevision: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, contentId: z.number().int().positive(), revisionId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "editorialGovernance");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return restoreContentRevision(publication.id, input.contentId, input.revisionId);
    }),
    createNote: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, contentId: z.number().int().positive(), message: z.string().trim().min(2).max(5000) })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      await requirePublicationCapability(input.publicationSlug, "editorialGovernance");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return createEditorialNote({ publicationId: publication.id, contentItemId: input.contentId, authorUserId: ctx.user.id, message: input.message });
    }),
    notes: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, contentId: z.number().int().positive() })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      await requirePublicationCapability(input.publicationSlug, "editorialGovernance");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listEditorialNotes(publication.id, input.contentId) : [];
    }),
    reviewStatus: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, contentId: z.number().int().positive() })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      await requirePublicationCapability(input.publicationSlug, "editorialGovernance");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? getEditorialReview(publication.id, input.contentId) : undefined;
    }),
    review: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, contentId: z.number().int().positive(), status: z.enum(["needs_review", "changes_requested", "approved"]), feedback: z.string().trim().max(5000).optional() })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "editorialGovernance");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return updateEditorialReview({ publicationId: publication.id, contentItemId: input.contentId, status: input.status, requestedByUserId: ctx.user.id, reviewerUserId: ctx.user.id, feedback: input.feedback ?? null, reviewedAt: input.status === "needs_review" ? null : new Date() });
    }),
    templates: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      await requirePublicationCapability(input.publicationSlug, "templates");
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationTemplates(publication.id) : [];
    }),
    createTemplate: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, title: z.string().trim().min(2).max(160), description: z.string().trim().min(2).max(2000), contentType: z.enum(["news", "guide", "workflow"]), snapshot: z.string().min(2).max(250000) })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      await requirePublicationCapability(input.publicationSlug, "templates");
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return createPublicationTemplate({ publicationId: publication.id, title: input.title, description: input.description, contentType: input.contentType, snapshot: input.snapshot, createdByUserId: ctx.user.id });
    }),
    uploadMedia: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, fileName: z.string().trim().min(1).max(255), mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]), dataBase64: z.string().min(1) })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor", "author"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const bytes = Buffer.from(input.dataBase64, "base64");
      if (!bytes.length || bytes.length > 10 * 1024 * 1024) throw new Error("A imagem deve ter no máximo 10 MB.");
      const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-").slice(-160) || "imagem";
      return storagePut(`publications/${publication.id}/editor/${ctx.user.id}/${safeName}`, bytes, input.mimeType);
    }),
    tags: publicProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationContentTags(publication.id) : [];
    }),
    createTag: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, name: z.string().trim().min(2).max(100), group: z.string().trim().min(2).max(80) })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      return createPublicationContentTag(publication.id, input);
    }),
    navigation: publicProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ input }) => {
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationNavigationItems(publication.id) : [];
    }),
    adminNavigation: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema })).query(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      return publication ? listPublicationNavigationItems(publication.id, true) : [];
    }),
    updateNavigation: protectedProcedure.input(z.object({ publicationSlug: publicationSlugSchema, items: navigationUpdateSchema })).mutation(async ({ ctx, input }) => {
      await requirePublicationRole(ctx.user, input.publicationSlug, ["owner", "editor"]);
      const publication = await getPublicationBySlug(input.publicationSlug);
      if (!publication) throw new Error("Publicação não encontrada.");
      const navigation = await updatePublicationNavigationItems(publication.id, input.items);
      await createPublicationAdminAuditEvent({ publicationId: publication.id, actorUserId: ctx.user.id, action: "navigation.update", entityType: "navigation", entityId: null, summary: `${input.items.length} item(ns) de navegação atualizados.` });
      return navigation;
    }),
  }),
});

export type AppRouter = typeof appRouter;
