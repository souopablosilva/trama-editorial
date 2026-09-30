import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  createAccount: vi.fn(),
  createPublication: vi.fn(),
  getAccountBySlug: vi.fn(),
  getAccountLicense: vi.fn(),
  listAccountAuditEvents: vi.fn(),
  getAccountMembership: vi.fn(),
  getActiveAccountImpersonation: vi.fn(),
  getActiveAccountImpersonationForAccountSlug: vi.fn(),
  getActiveAccountImpersonationForPublicationSlug: vi.fn(),
  getActiveImpersonationForUser: vi.fn(),
  startAccountImpersonation: vi.fn(),
  stopAccountImpersonation: vi.fn(),
  getUserByEmail: vi.fn(),
  getOrCreateLocalUser: vi.fn(),
  createAccountInvitation: vi.fn(),
  assignAccountMemberRole: vi.fn(),
  updateAccountLicense: vi.fn(),
  updateAccountStatus: vi.fn(),
  requestAccountDeletion: vi.fn(),
  cancelAccountDeletion: vi.fn(),
  prepareImmediateAccountDeletion: vi.fn(),
  listAccountStripeSubscriptionsForCancellation: vi.fn(),
  purgeAccountData: vi.fn(),
  listAccountMembers: vi.fn(),
  listAccountPublications: vi.fn(),
  listAccountsForUser: vi.fn(),
  listPlatformAccounts: vi.fn(),
  getPlatformOperationsSnapshot: vi.fn(),
  resolveRootRoute: vi.fn(),
  getPublicationByAccountAndSlug: vi.fn(),
  getPublicationMembership: vi.fn(),
  getPublicationBySlug: vi.fn(),
  getPublicationByCustomDomain: vi.fn(),
  getPublicationContentBySlug: vi.fn(),
  getPublicationContentAccessPreview: vi.fn(),
  getPublicationAuthor: vi.fn(),
  getPublicationContentForAdmin: vi.fn(),
  listPublicationContentForAdmin: vi.fn(),
  getContentSchedule: vi.fn(),
  setContentScheduleTask: vi.fn(),
  archivePublicationContentItem: vi.fn(),
  replacePublicationContentRelations: vi.fn(),
  createPublicationContentItem: vi.fn(),
  duplicatePublicationLearningPath: vi.fn(),
  createContentRevision: vi.fn(),
  serializePublicationCatalogTags: vi.fn(),
  restoreContentRevision: vi.fn(),
  createNewsletterSubscriber: vi.fn(),
  createTeamInterestLead: vi.fn(),
  createPublicationAudienceSegment: vi.fn(),
  replacePublicationAudienceSegmentMembers: vi.fn(),
  replacePublicationNewsletterSubscriberPreferences: vi.fn(),
  createPublicationNewsletterCampaign: vi.fn(),
  preparePublicationNewsletterCampaignRecipients: vi.fn(),
  queuePublicationNewsletterCampaign: vi.fn(),
  resetPublicationNewsletterCampaignPreparation: vi.fn(),
  retryPublicationNewsletterCampaignFailures: vi.fn(),
  createPublicationContentEvent: vi.fn(),
  getPublicationEditorialAnalytics: vi.fn(),
  getPublicationHealthSummary: vi.fn(),
  getPublicationAudienceReport: vi.fn(),
  exportPublicationEditorialData: vi.fn(),
  listPublicationMembers: vi.fn(),
  assignPublicationMemberRole: vi.fn(),
  previewPublicationEditorialImport: vi.fn(),
  importPublicationEditorialPackage: vi.fn(),
  getPublicationAuthorArchive: vi.fn(),
  listPublicationAuthorProfiles: vi.fn(),
  upsertPublicationAuthorProfile: vi.fn(),
  getPublicationTagArchive: vi.fn(),
  updateReaderLibraryItemStatus: vi.fn(),
  listPublicationApiKeys: vi.fn(),
  createPublicationApiKey: vi.fn(),
  revokePublicationApiKey: vi.fn(),
  createPublicationAdminAuditEvent: vi.fn(),
  enqueuePublicationWebhookEvent: vi.fn(),
  listPublicationAdminAuditEvents: vi.fn(),
  listPublicationReaderEntitlements: vi.fn(),
  listPublicationAccessOffers: vi.fn(),
  getReaderPublicationEntitlement: vi.fn(),
  getReaderLearningPathProgress: vi.fn(),
  setPublicationReaderEntitlement: vi.fn(),
  upsertPublicationAccessOffer: vi.fn(),
  updatePublication: vi.fn(),
  updatePublicationNavigationItems: vi.fn(),
}));
const newsletterMocks = vi.hoisted(() => ({ isNewsletterDeliveryConfigured: vi.fn() }));
vi.mock("./db", () => dbMocks);
vi.mock("./newsletterDelivery", () => newsletterMocks);
vi.mock("./emailAbuseProtection", () => ({
  consumeTransactionalEmailQuota: vi.fn().mockResolvedValue(true),
  getRequestIp: vi.fn().mockReturnValue("203.0.113.10"),
}));

import { appRouter } from "./routers";
import { NAVIGATION_ITEM_KEYS } from "../shared/navigation";

const context = () => ({
  user: { id: 7, role: "admin" } as any,
  req: { headers: { cookie: "app_session_id=session-token" } } as any,
  res: {} as any,
});

describe("paridade administrativa contextual", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    newsletterMocks.isNewsletterDeliveryConfigured.mockResolvedValue(true);
    dbMocks.getPublicationMembership.mockResolvedValue({ role: "owner" });
    dbMocks.getActiveAccountImpersonation.mockResolvedValue(undefined);
    dbMocks.getActiveAccountImpersonationForAccountSlug.mockResolvedValue(undefined);
    dbMocks.getActiveAccountImpersonationForPublicationSlug.mockResolvedValue(undefined);
    dbMocks.getActiveImpersonationForUser.mockResolvedValue(undefined);
    dbMocks.getPublicationBySlug.mockResolvedValue({ id: 1, slug: "tutoriais-de-ia" });
    dbMocks.createAccountInvitation.mockResolvedValue({ invitation: { id: 901, email: "proprietaria@cliente.test" }, token: "invite-token" });
    dbMocks.getOrCreateLocalUser.mockResolvedValue({ id: 901, email: "convidada@cliente.test", passwordHash: null });
    dbMocks.getPublicationByAccountAndSlug.mockResolvedValue({ account: { id: 10, slug: "pablo-silva" }, publication: { id: 1, accountId: 10, slug: "tutoriais-de-ia" } });
    dbMocks.getPublicationByCustomDomain.mockResolvedValue({ id: 30001, slug: "o-cafe-que-te-dei", customDomain: "cafe.exemplo.com.br" });
    dbMocks.getPlatformOperationsSnapshot.mockResolvedValue({ health: [{ account: { id: 10, slug: "pablo-silva" }, signals: [] }], trends: [], schedule: [], scheduleSummary: { upcoming: 0, overdue: 0, failed: 0 } });
    dbMocks.getPublicationContentBySlug.mockResolvedValue({ id: 21, publicationId: 1, slug: "novo-guia", authorUserId: 7 });
    dbMocks.getPublicationContentAccessPreview.mockResolvedValue({ title: "Guia Pro", slug: "guia-pro", summary: "Acesso contextual.", accessLevel: "pro" });
    dbMocks.getPublicationAuthor.mockResolvedValue({ id: 7, name: "Editora do Trama", role: "owner" });
    dbMocks.getPublicationContentForAdmin.mockResolvedValue({ id: 21, publicationId: 1 });
    dbMocks.getContentSchedule.mockResolvedValue({ id: 21, scheduleCronTaskUid: "task-21" });
    dbMocks.listPublicationContentForAdmin.mockResolvedValue([{ id: 21, publicationId: 1, status: "scheduled", title: "Conteúdo programado", scheduledFor: new Date("2030-01-02T12:00:00.000Z") }]);
    dbMocks.archivePublicationContentItem.mockResolvedValue({ success: true });
    dbMocks.replacePublicationContentRelations.mockResolvedValue({ success: true });
    dbMocks.createPublicationContentItem.mockResolvedValue({ id: 31, publicationId: 1, title: "Novo guia" });
    dbMocks.duplicatePublicationLearningPath.mockResolvedValue({ success: true, id: 88 });
    dbMocks.createContentRevision.mockResolvedValue({ success: true, version: 1 });
    dbMocks.serializePublicationCatalogTags.mockResolvedValue("");
    dbMocks.restoreContentRevision.mockResolvedValue({ success: true });
    dbMocks.createNewsletterSubscriber.mockResolvedValue({ status: "created", subscriberId: 41 });
    dbMocks.createTeamInterestLead.mockResolvedValue({ success: true });
    dbMocks.createPublicationAudienceSegment.mockResolvedValue({ id: 11, publicationId: 1, name: "Leitores recorrentes", memberCount: 0, subscriberIds: [] });
    dbMocks.replacePublicationAudienceSegmentMembers.mockResolvedValue([]);
    dbMocks.replacePublicationNewsletterSubscriberPreferences.mockResolvedValue([]);
    dbMocks.createPublicationNewsletterCampaign.mockResolvedValue({ id: 15, publicationId: 1, title: "Boletim", recipientCount: 0, pendingCount: 0 });
    dbMocks.preparePublicationNewsletterCampaignRecipients.mockResolvedValue({ campaignId: 15, preparedCount: 2 });
    dbMocks.queuePublicationNewsletterCampaign.mockResolvedValue({ campaignId: 15, queuedAt: new Date("2030-01-02T12:00:00.000Z") });
    dbMocks.resetPublicationNewsletterCampaignPreparation.mockResolvedValue({ campaignId: 15, status: "draft" });
    dbMocks.retryPublicationNewsletterCampaignFailures.mockResolvedValue({ campaignId: 15, retryCount: 1 });
    dbMocks.createPublicationContentEvent.mockResolvedValue({ success: true });
    dbMocks.getPublicationEditorialAnalytics.mockResolvedValue({ totals: { views: 3, relatedOpens: 1, librarySaves: 1 }, topContent: [], pathMetrics: [{ path: { id: 6, title: "Trilha contextual", slug: "trilha-contextual", status: "published" }, contentCount: 2, views: 3, relatedOpens: 1, librarySaves: 1, actionCount: 2, actionRate: 0.6667 }] });
    dbMocks.getPublicationHealthSummary.mockResolvedValue({ status: "healthy", content: { total: 3, published: 2, drafts: 1, scheduled: 0 }, audience: { activeSubscribers: 12, campaignDrafts: 1, pendingDeliveries: 0 }, lastAuditAt: null, alerts: [] });
    dbMocks.getPublicationAudienceReport.mockResolvedValue({ periodStart: "2030-01-01T00:00:00.000Z", totals: { subscribers: 12, activeSubscribers: 10, newSubscribersLast30Days: 3, consentedSubscribers: 9, unsubscribedSubscribers: 2 }, interests: [{ topic: "IA aplicada", count: 6 }], segments: [{ id: 4, name: "Leitores Pro", memberCount: 5 }], campaigns: { total: 1, byStatus: [{ status: "draft", count: 1 }], recipientsPrepared: 5, pendingDeliveries: 5 } });
    dbMocks.exportPublicationEditorialData.mockResolvedValue({ format: "trama-editorial-export/v1", publication: { slug: "tutoriais-de-ia" }, content: [], templates: [], tags: [], navigation: [], paths: [], relations: [] });
    dbMocks.listPublicationMembers.mockResolvedValue([{ member: { id: 3, publicationId: 1, userId: 9, role: "editor" }, user: { id: 9, name: "Editora", email: "editora@trama.example" } }]);
    dbMocks.assignPublicationMemberRole.mockResolvedValue({ user: { id: 9, name: "Editora", email: "editora@trama.example" }, role: "editor" });
    dbMocks.previewPublicationEditorialImport.mockResolvedValue({ incomingCount: 1, newCount: 1, conflicts: [], incomingTemplates: 1, newTemplates: 1, templateConflicts: [], incomingTags: 1, newTags: 1, tagConflicts: [] });
    dbMocks.importPublicationEditorialPackage.mockResolvedValue({ importedCount: 1, importedTemplateCount: 1, importedTagCount: 1, status: "draft" });
    dbMocks.getPublicationAuthorArchive.mockResolvedValue({ author: { id: 7, name: "Autora contextual", role: "author" }, content: [{ id: 9, publicationId: 1, title: "Texto contextual", slug: "texto-contextual", status: "published" }] });
    dbMocks.listPublicationAuthorProfiles.mockResolvedValue([{ userId: 7, name: "Autora contextual", role: "author", headline: "Perfil no blog", bio: null, avatarUrl: null, websiteUrl: null, socialUrl: null }]);
    dbMocks.upsertPublicationAuthorProfile.mockResolvedValue({ id: 7, name: "Autora contextual", role: "author", headline: "Perfil no blog" });
    dbMocks.getPublicationTagArchive.mockResolvedValue({ tag: { id: 4, publicationId: 1, name: "IA aplicada", slug: "ia-aplicada", group: "Tema" }, content: [{ id: 9, publicationId: 1, title: "Texto contextual", slug: "texto-contextual", status: "published" }] });
    dbMocks.updateReaderLibraryItemStatus.mockResolvedValue({ success: true, status: "reading" });
    dbMocks.listPublicationApiKeys.mockResolvedValue([{ id: 5, label: "Integração", keyPrefix: "trama_pk_test", status: "active" }]);
    dbMocks.createPublicationApiKey.mockResolvedValue({ apiKey: { id: 5, label: "Integração", keyPrefix: "trama_pk_test", status: "active" }, secret: "trama_pk_once_only" });
    dbMocks.revokePublicationApiKey.mockResolvedValue({ success: true });
    dbMocks.createPublicationAdminAuditEvent.mockResolvedValue({ id: 1 });
    dbMocks.listPublicationAdminAuditEvents.mockResolvedValue([{ event: { id: 1, publicationId: 1, action: "content.create", summary: "Conteúdo criado.", createdAt: new Date("2030-01-02T12:00:00.000Z") }, actor: { id: 7, name: "Editora do Trama", email: "editora@trama.example" } }]);
    dbMocks.listPublicationReaderEntitlements.mockResolvedValue([{ entitlement: { id: 1, publicationId: 1, userId: 41, level: "pro", status: "active", source: "beta" }, user: { id: 41, name: "Leitora", email: "leitora@exemplo.com" } }]);
    dbMocks.listPublicationAccessOffers.mockResolvedValue([{ id: 4, publicationId: 1, level: "pro", name: "Pro", summary: "Benefícios contextuais suficientes.", benefits: ["Leituras"], status: "published" }]);
    dbMocks.getReaderPublicationEntitlement.mockResolvedValue({ level: "pro", status: "active", source: "beta", expiresAt: null });
    dbMocks.getReaderLearningPathProgress.mockResolvedValue({ totalItems: 2, saved: 0, reading: 1, completed: 1, completionRate: 0.5, statusByContentId: { 21: "completed" } });
    dbMocks.setPublicationReaderEntitlement.mockResolvedValue({ id: 1, publicationId: 1, userId: 41, level: "pro", status: "active" });
    dbMocks.upsertPublicationAccessOffer.mockResolvedValue({ id: 4, publicationId: 1, level: "pro", name: "Pro", summary: "Benefícios contextuais suficientes.", benefits: ["Leituras"], status: "published" });
    dbMocks.updatePublication.mockResolvedValue({ id: 1, name: "Tutoriais de IA atualizado", slug: "tutoriais-de-ia" });
    dbMocks.updatePublicationNavigationItems.mockResolvedValue([]);
    dbMocks.getAccountMembership.mockResolvedValue({ account: { id: 14, slug: "pablo-silva" }, role: "owner" });
    dbMocks.requestAccountDeletion.mockResolvedValue({ id: 14, slug: "pablo-silva", status: "archived", deletionScheduledFor: new Date("2030-02-01T00:00:00.000Z") });
    dbMocks.cancelAccountDeletion.mockResolvedValue({ id: 14, slug: "pablo-silva", status: "active", deletionScheduledFor: null });
    dbMocks.prepareImmediateAccountDeletion.mockResolvedValue({ id: 14, slug: "pablo-silva", status: "archived", deletionScheduledFor: new Date("2030-01-02T12:00:00.000Z") });
    dbMocks.listAccountStripeSubscriptionsForCancellation.mockResolvedValue([]);
    dbMocks.purgeAccountData.mockResolvedValue({ purged: true, accountId: 14, publicationCount: 1 });
  });

  it("permite somente à proprietária agendar e cancelar a exclusão da conta", async () => {
    const caller = appRouter.createCaller({ ...context(), user: { id: 7, role: "user" } as any });
    await expect(caller.accounts.requestDeletion({ accountSlug: "pablo-silva", confirmation: "pablo-silva" })).resolves.toMatchObject({ status: "archived" });
    expect(dbMocks.requestAccountDeletion).toHaveBeenCalledWith("pablo-silva", 7, "pablo-silva");
    await expect(caller.accounts.cancelDeletion({ accountSlug: "pablo-silva" })).resolves.toMatchObject({ status: "active" });
    expect(dbMocks.cancelAccountDeletion).toHaveBeenCalledWith("pablo-silva", 7);
  });

  it("permite a exclusão total somente ao administrador geral", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.accounts.deletePermanently({ accountSlug: "pablo-silva", confirmation: "pablo-silva" })).resolves.toMatchObject({ purged: true });
    expect(dbMocks.prepareImmediateAccountDeletion).toHaveBeenCalledWith("pablo-silva", 7, "pablo-silva");
    expect(dbMocks.purgeAccountData).toHaveBeenCalledWith(14, expect.any(Date), { force: true });
  });

  it("cancela a tarefa antes de arquivar conteúdo pertencente à publicação", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.archiveContent({ publicationSlug: "tutoriais-de-ia", contentId: 21 })).resolves.toEqual({ success: true });

    expect(dbMocks.setContentScheduleTask).toHaveBeenCalledWith(21, null);
    expect(dbMocks.archivePublicationContentItem).toHaveBeenCalledWith(1, 21);
  });

  it("resolve a prévia de acesso somente no blog informado", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.contentAccessPreview({ publicationSlug: "tutoriais-de-ia", slug: "guia-pro" })).resolves.toMatchObject({ accessLevel: "pro" });
    expect(dbMocks.getPublicationContentAccessPreview).toHaveBeenCalledWith(1, "guia-pro");
  });

  it("resolve o arquivo de tag somente no blog informado", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.tagArchive({ publicationSlug: "tutoriais-de-ia", tagSlug: "ia-aplicada" })).resolves.toMatchObject({ tag: { publicationId: 1, slug: "ia-aplicada" } });
    expect(dbMocks.getPublicationTagArchive).toHaveBeenCalledWith(1, "ia-aplicada");
  });

  it("registra configuração e navegação somente no histórico da publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());
    await caller.publications.update({ publicationSlug: "tutoriais-de-ia", publication: { name: "Tutoriais de IA atualizado", description: "Descrição editorial atualizada para a publicação.", logoUrl: null, coverImageUrl: null, customDomain: null, theme: null } });
    expect(dbMocks.createPublicationAdminAuditEvent).toHaveBeenCalledWith(expect.objectContaining({ publicationId: 1, actorUserId: 7, action: "publication.update", entityType: "publication", entityId: 1 }));

    const items = NAVIGATION_ITEM_KEYS.map((key, sortOrder) => ({ key, sortOrder, status: "published" as const }));
    await caller.publications.updateNavigation({ publicationSlug: "tutoriais-de-ia", items });
    expect(dbMocks.createPublicationAdminAuditEvent).toHaveBeenLastCalledWith(expect.objectContaining({ publicationId: 1, actorUserId: 7, action: "navigation.update", entityType: "navigation", entityId: null }));
  });

  it("recusa arquivamento de conteúdo que não pertence ao blog selecionado", async () => {
    dbMocks.getPublicationContentForAdmin.mockResolvedValue(undefined);
    const caller = appRouter.createCaller(context());

    await expect(caller.publications.archiveContent({ publicationSlug: "tutoriais-de-ia", contentId: 30001 })).rejects.toThrow(/não encontrado nesta publicação/i);
    expect(dbMocks.setContentScheduleTask).not.toHaveBeenCalled();
    expect(dbMocks.archivePublicationContentItem).not.toHaveBeenCalled();
  });

  it("cria a primeira revisão automaticamente ao criar conteúdo contextual", async () => {
    dbMocks.getPublicationContentForAdmin.mockResolvedValue({ id: 31, publicationId: 1, title: "Novo guia", status: "draft" });
    const caller = appRouter.createCaller(context());
    await caller.publications.createContent({ publicationSlug: "tutoriais-de-ia", content: { type: "guide", status: "draft", title: "Novo guia", slug: "novo-guia", summary: "Resumo de criação com snapshot contextual.", body: "Conteúdo inicial para registrar a primeira revisão.", richContent: "", category: "Geral", tools: "", tags: "", level: "Iniciante", duration: "5 min", artifact: "Leitura", promptContent: "", skillContent: "", toolOptions: "", qaChecklist: "", featured: false, scheduledFor: null, seoTitle: null, seoDescription: null, canonicalUrl: null, socialTitle: null, socialDescription: null, socialImageUrl: null, noIndex: false } });

    expect(dbMocks.createPublicationContentItem).toHaveBeenCalledWith(1, 7, expect.objectContaining({ title: "Novo guia", slug: "novo-guia" }));
    expect(dbMocks.createContentRevision).toHaveBeenCalledWith(expect.objectContaining({ publicationId: 1, contentItemId: 31, authorUserId: 7, changeNote: "Criação editorial", snapshot: expect.stringContaining("Novo guia") }));
  });

  it("duplica conteúdo como rascunho com autoria contextual no mesmo blog", async () => {
    const source = { id: 21, publicationId: 1, type: "guide", status: "published", title: "Guia original", slug: "guia-original", summary: "Resumo", body: "Corpo", richContent: "", category: "Prática", tools: "ChatGPT", level: "Iniciante", duration: "5 min", artifact: "Checklist", promptContent: "", skillContent: "", toolOptions: "", tags: "", qaChecklist: "", featured: true };
    dbMocks.getPublicationContentForAdmin.mockResolvedValueOnce(source).mockResolvedValueOnce({ ...source, id: 32, title: "Guia original (cópia)", status: "draft" });
    dbMocks.createPublicationContentItem.mockResolvedValue({ id: 32, publicationId: 1 });
    const caller = appRouter.createCaller(context());

    await expect(caller.publications.duplicateContent({ publicationSlug: "tutoriais-de-ia", contentId: 21 })).resolves.toMatchObject({ id: 32 });

    expect(dbMocks.createPublicationContentItem).toHaveBeenCalledWith(1, 7, expect.objectContaining({ status: "draft", title: "Guia original (cópia)", slug: expect.stringMatching(/^guia-original-copia-/), featured: false }));
    expect(dbMocks.createContentRevision).toHaveBeenCalledWith(expect.objectContaining({ publicationId: 1, contentItemId: 32, authorUserId: 7, changeNote: "Duplicação editorial" }));
  });

  it("duplica uma página como rascunho com novo slug no blog selecionado", async () => {
    const source = { id: 41, publicationId: 1, type: "page", status: "published", title: "Sobre o Trama", slug: "sobre-o-trama", summary: "Página institucional", body: "Conteúdo institucional da publicação.", richContent: "", category: "Institucional", tools: "", level: "Todos", duration: "3 min", artifact: "Leitura", promptContent: "", skillContent: "", toolOptions: "", tags: "", qaChecklist: "", featured: true };
    dbMocks.getPublicationContentForAdmin.mockResolvedValueOnce(source).mockResolvedValueOnce({ ...source, id: 42, title: "Sobre o Trama (cópia)", status: "draft" });
    dbMocks.createPublicationContentItem.mockResolvedValue({ id: 42, publicationId: 1 });
    const caller = appRouter.createCaller(context());

    await expect(caller.publications.duplicateContent({ publicationSlug: "tutoriais-de-ia", contentId: 41 })).resolves.toMatchObject({ id: 42, publicationId: 1 });

    expect(dbMocks.createPublicationContentItem).toHaveBeenCalledWith(1, 7, expect.objectContaining({ type: "page", status: "draft", title: "Sobre o Trama (cópia)", slug: expect.stringMatching(/^sobre-o-trama-copia-/), featured: false }));
    expect(dbMocks.createContentRevision).toHaveBeenCalledWith(expect.objectContaining({ publicationId: 1, contentItemId: 42, authorUserId: 7, changeNote: "Duplicação editorial" }));
  });

  it("restaura uma revisão somente dentro da publicação e do conteúdo selecionados", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.restoreRevision({ publicationSlug: "tutoriais-de-ia", contentId: 21, revisionId: 9 })).resolves.toEqual({ success: true });

    expect(dbMocks.restoreContentRevision).toHaveBeenCalledWith(1, 21, 9);
  });

  it("envia substituição de relações ao contrato contextual da publicação", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.replaceRelations({ publicationSlug: "tutoriais-de-ia", relations: { sourceContentId: 21, targets: [{ targetContentId: 22, relationType: "next" }] } })).resolves.toEqual({ success: true });

    expect(dbMocks.replacePublicationContentRelations).toHaveBeenCalledWith(1, { sourceContentId: 21, targets: [{ targetContentId: 22, relationType: "next" }] });
  });

  it("duplica uma trilha apenas no escopo da publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.duplicateLearningPath({ publicationSlug: "tutoriais-de-ia", id: 91 })).resolves.toEqual({ success: true, id: 88 });

    expect(dbMocks.duplicatePublicationLearningPath).toHaveBeenCalledWith(1, 91);
  });

  it("inspeciona tarefas apenas dos conteúdos agendados da publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());

    await expect(caller.publications.scheduleTasks({ publicationSlug: "tutoriais-de-ia" })).resolves.toEqual([expect.objectContaining({ contentId: 21, taskUid: "task-21", taskState: "active" })]);
    expect(dbMocks.listPublicationContentForAdmin).toHaveBeenCalledWith(1);
  });

  it("resolve uma publicação pública pelo domínio personalizado normalizado", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.getByDomain({ domain: "cafe.exemplo.com.br" })).resolves.toMatchObject({ id: 30001, slug: "o-cafe-que-te-dei" });

    expect(dbMocks.getPublicationByCustomDomain).toHaveBeenCalledWith("cafe.exemplo.com.br");
  });

  it("resolve blogs com o mesmo slug pelo par conta-publicação, sem cruzar seus acervos", async () => {
    dbMocks.getPublicationByAccountAndSlug.mockImplementation(async (accountSlug: string, publicationSlug: string) => ({
      account: { id: accountSlug === "estudio-um" ? 11 : 12, slug: accountSlug },
      publication: { id: accountSlug === "estudio-um" ? 101 : 202, accountId: accountSlug === "estudio-um" ? 11 : 12, slug: publicationSlug },
    }));
    const caller = appRouter.createCaller(context());

    await expect(caller.routes.resolvePublication({ accountSlug: "estudio-um", publicationSlug: "revista" })).resolves.toMatchObject({ account: { id: 11, slug: "estudio-um" }, publication: { id: 101, slug: "revista" } });
    await expect(caller.routes.resolvePublication({ accountSlug: "estudio-dois", publicationSlug: "revista" })).resolves.toMatchObject({ account: { id: 12, slug: "estudio-dois" }, publication: { id: 202, slug: "revista" } });

    expect(dbMocks.getPublicationByAccountAndSlug).toHaveBeenNthCalledWith(1, "estudio-um", "revista");
    expect(dbMocks.getPublicationByAccountAndSlug).toHaveBeenNthCalledWith(2, "estudio-dois", "revista");
  });

  it("vincula newsletter e interesse de equipe à publicação informada", async () => {
    const caller = appRouter.createCaller(context());

    await expect(caller.newsletter.subscribe({ publicationSlug: "tutoriais-de-ia", email: "leitor@exemplo.com", source: "homepage", consent: true, interests: ["workflows"], frequency: "weekly" })).resolves.toEqual({ status: "created" });
    await expect(caller.teams.requestContact({ publicationSlug: "tutoriais-de-ia", name: "Equipe Exemplo", email: "equipe@exemplo.com", company: "Trama", teamSize: "10", challenge: "Escalar workflows" })).resolves.toEqual({ success: true });

    expect(dbMocks.createNewsletterSubscriber).toHaveBeenCalledWith(1, { email: "leitor@exemplo.com", source: "homepage", consentSource: "homepage" });
    expect(dbMocks.replacePublicationNewsletterSubscriberPreferences).toHaveBeenCalledWith(1, 41, [{ topic: "workflows", frequency: "weekly" }]);
    expect(dbMocks.createTeamInterestLead).toHaveBeenCalledWith(1, expect.objectContaining({ email: "equipe@exemplo.com", company: "Trama" }));
  });

  it("encaminha segmentos, membros e preferências somente para a publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());

    await caller.publications.createAudienceSegment({ publicationSlug: "tutoriais-de-ia", segment: { name: "Leitores recorrentes", description: "Preferem a edição semanal" } });
    await caller.publications.replaceAudienceSegmentMembers({ publicationSlug: "tutoriais-de-ia", segmentId: 11, subscriberIds: [101, 102] });
    await caller.publications.replaceNewsletterSubscriberPreferences({ publicationSlug: "tutoriais-de-ia", subscriberId: 101, preferences: [{ topic: "workflows", frequency: "weekly" }] });

    expect(dbMocks.createPublicationAudienceSegment).toHaveBeenCalledWith(1, { name: "Leitores recorrentes", description: "Preferem a edição semanal" });
    expect(dbMocks.replacePublicationAudienceSegmentMembers).toHaveBeenCalledWith(1, 11, [101, 102]);
    expect(dbMocks.replacePublicationNewsletterSubscriberPreferences).toHaveBeenCalledWith(1, 101, [{ topic: "workflows", frequency: "weekly" }]);
  });

  it("rejeita ids duplicados antes de atingir a escrita contextual de audiência", async () => {
    const caller = appRouter.createCaller(context());

    await expect(caller.publications.replaceAudienceSegmentMembers({ publicationSlug: "tutoriais-de-ia", segmentId: 11, subscriberIds: [101, 101] })).rejects.toThrow(/duplicados/i);
    await expect(caller.publications.replaceNewsletterSubscriberPreferences({ publicationSlug: "tutoriais-de-ia", subscriberId: 101, preferences: [{ topic: "workflows", frequency: "weekly" }, { topic: "WORKFLOWS", frequency: "all" }] })).rejects.toThrow(/duplicados/i);
    expect(dbMocks.replacePublicationAudienceSegmentMembers).not.toHaveBeenCalled();
    expect(dbMocks.replacePublicationNewsletterSubscriberPreferences).not.toHaveBeenCalled();
  });

  it("encaminha a campanha e sua fila somente para a publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());
    const campaign = { title: "Boletim", subject: "Novidades", body: "Conteúdo editorial suficiente para criar o rascunho.", audienceType: "segment" as const, segmentId: 11 };

    await caller.publications.createNewsletterCampaign({ publicationSlug: "tutoriais-de-ia", campaign });
    await caller.publications.prepareNewsletterCampaignRecipients({ publicationSlug: "tutoriais-de-ia", campaignId: 15 });
    await caller.publications.resetNewsletterCampaignPreparation({ publicationSlug: "tutoriais-de-ia", campaignId: 15 });
    await caller.publications.queueNewsletterCampaign({ publicationSlug: "tutoriais-de-ia", campaignId: 15 });
    await caller.publications.retryNewsletterCampaignFailures({ publicationSlug: "tutoriais-de-ia", campaignId: 15 });

    expect(dbMocks.createPublicationNewsletterCampaign).toHaveBeenCalledWith(1, 7, campaign);
    expect(dbMocks.preparePublicationNewsletterCampaignRecipients).toHaveBeenCalledWith(1, 15);
    expect(dbMocks.resetPublicationNewsletterCampaignPreparation).toHaveBeenCalledWith(1, 15);
    expect(dbMocks.queuePublicationNewsletterCampaign).toHaveBeenCalledWith(1, 15);
    expect(dbMocks.retryPublicationNewsletterCampaignFailures).toHaveBeenCalledWith(1, 15);
    expect(dbMocks.createPublicationAdminAuditEvent).toHaveBeenCalledWith(expect.objectContaining({ publicationId: 1, actorUserId: 7, action: "newsletter_campaign.queue" }));
    expect(dbMocks.createPublicationAdminAuditEvent).toHaveBeenCalledWith(expect.objectContaining({ publicationId: 1, actorUserId: 7, action: "newsletter_campaign.reset_preparation" }));
  });

  it("não libera a campanha quando o worker de newsletters está desabilitado", async () => {
    newsletterMocks.isNewsletterDeliveryConfigured.mockResolvedValue(false);
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.queueNewsletterCampaign({ publicationSlug: "tutoriais-de-ia", campaignId: 15 })).rejects.toThrow(/configure a entrega/i);
    expect(dbMocks.queuePublicationNewsletterCampaign).not.toHaveBeenCalled();
  });

  it("registra eventos e expõe analytics somente no escopo da publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());

    await expect(caller.publications.trackContentEvent({ publicationSlug: "tutoriais-de-ia", contentId: 21, eventType: "view", sessionKey: "sessao-editorial" })).resolves.toEqual({ success: true });
    await expect(caller.publications.editorialAnalytics({ publicationSlug: "tutoriais-de-ia" })).resolves.toMatchObject({ totals: { views: 3 }, pathMetrics: [{ path: { id: 6, title: "Trilha contextual" } }] });

    expect(dbMocks.createPublicationContentEvent).toHaveBeenCalledWith(1, 21, "view", "sessao-editorial");
    expect(dbMocks.getPublicationEditorialAnalytics).toHaveBeenCalledWith(1);
  });

  it("lista e concede entitlement apenas no escopo da publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());

    await expect(caller.publications.readerEntitlements({ publicationSlug: "tutoriais-de-ia" })).resolves.toHaveLength(1);
    await caller.publications.setReaderEntitlement({ publicationSlug: "tutoriais-de-ia", entitlement: { userId: 41, level: "pro", status: "active", source: "beta", expiresAt: null } });

    expect(dbMocks.listPublicationReaderEntitlements).toHaveBeenCalledWith(1);
    expect(dbMocks.setPublicationReaderEntitlement).toHaveBeenCalledWith(1, 41, { level: "pro", status: "active", source: "beta", expiresAt: null });
  });

  it("lista e salva ofertas Pro apenas no escopo da publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.accessOffers({ publicationSlug: "tutoriais-de-ia" })).resolves.toHaveLength(1);
    await expect(caller.publications.adminAccessOffers({ publicationSlug: "tutoriais-de-ia" })).resolves.toHaveLength(1);
    await caller.publications.upsertAccessOffer({ publicationSlug: "tutoriais-de-ia", offer: { level: "pro", name: "Pro", summary: "Benefícios contextuais suficientes.", benefits: ["Leituras"], status: "published" } });

    expect(dbMocks.listPublicationAccessOffers).toHaveBeenNthCalledWith(1, 1, true);
    expect(dbMocks.listPublicationAccessOffers).toHaveBeenNthCalledWith(2, 1);
    expect(dbMocks.upsertPublicationAccessOffer).toHaveBeenCalledWith(1, 7, { level: "pro", name: "Pro", summary: "Benefícios contextuais suficientes.", currency: "brl", benefits: ["Leituras"], status: "published" });
    expect(dbMocks.createPublicationAdminAuditEvent).toHaveBeenCalledWith(expect.objectContaining({ publicationId: 1, actorUserId: 7, action: "access_offer.upsert", entityType: "access_offer", entityId: 4 }));
  });

  it("expõe acesso somente para a própria conta leitora no blog selecionado", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.readerAccess({ publicationSlug: "tutoriais-de-ia" })).resolves.toMatchObject({ level: "pro", status: "active" });
    expect(dbMocks.getReaderPublicationEntitlement).toHaveBeenCalledWith(1, 7);
  });

  it("calcula progresso de trilha somente para o leitor e a publicação selecionados", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.readerLearningPathProgress({ publicationSlug: "tutoriais-de-ia", slug: "trilha-contextual" })).resolves.toMatchObject({ totalItems: 2, completed: 1 });
    expect(dbMocks.getReaderLearningPathProgress).toHaveBeenCalledWith(1, 7, "trilha-contextual");
  });

  it("expõe a trilha de auditoria somente no escopo da publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());

    await expect(caller.publications.auditTrail({ publicationSlug: "tutoriais-de-ia", limit: 20 })).resolves.toHaveLength(1);
    expect(dbMocks.listPublicationAdminAuditEvents).toHaveBeenCalledWith(1, 20);
  });

  it("expõe o resumo de saúde somente no escopo da publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());

    await expect(caller.publications.healthSummary({ publicationSlug: "tutoriais-de-ia" })).resolves.toMatchObject({ content: { published: 2 } });
    expect(dbMocks.getPublicationHealthSummary).toHaveBeenCalledWith(1);
  });

  it("exporta somente o acervo editorial da publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());

    await expect(caller.publications.exportEditorialData({ publicationSlug: "tutoriais-de-ia" })).resolves.toMatchObject({ publication: { slug: "tutoriais-de-ia" } });
    expect(dbMocks.exportPublicationEditorialData).toHaveBeenCalledWith(expect.objectContaining({ id: 1, slug: "tutoriais-de-ia" }));
  });

  it("expõe métricas de audiência somente no escopo da publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());

    await expect(caller.publications.audienceReport({ publicationSlug: "tutoriais-de-ia" })).resolves.toMatchObject({ totals: { activeSubscribers: 10 } });
    expect(dbMocks.getPublicationAudienceReport).toHaveBeenCalledWith(1);
  });

  it("lista e atribui papéis exclusivamente no escopo da publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());

    await expect(caller.publications.teamMembers({ publicationSlug: "tutoriais-de-ia" })).resolves.toHaveLength(1);
    await caller.publications.assignTeamRole({ publicationSlug: "tutoriais-de-ia", email: "editora@trama.example", role: "editor" });
    expect(dbMocks.listPublicationMembers).toHaveBeenCalledWith(1);
    expect(dbMocks.assignPublicationMemberRole).toHaveBeenCalledWith(1, "editora@trama.example", "editor");
  });

  it("lista e atualiza perfis editoriais somente no escopo da publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());

    await expect(caller.publications.authorProfiles({ publicationSlug: "tutoriais-de-ia" })).resolves.toHaveLength(1);
    await caller.publications.upsertAuthorProfile({ publicationSlug: "tutoriais-de-ia", profile: { userId: 7, headline: "Perfil no blog", bio: "Bio editorial", avatarUrl: null, websiteUrl: null, socialUrl: null } });

    expect(dbMocks.listPublicationAuthorProfiles).toHaveBeenCalledWith(1);
    expect(dbMocks.upsertPublicationAuthorProfile).toHaveBeenCalledWith(1, 7, expect.objectContaining({ headline: "Perfil no blog", bio: "Bio editorial" }));
    expect(dbMocks.createPublicationAdminAuditEvent).toHaveBeenCalledWith(expect.objectContaining({ publicationId: 1, actorUserId: 7, action: "author_profile.update" }));
  });

  it("pré-visualiza e importa conteúdo e templates somente no blog selecionado", async () => {
    const caller = appRouter.createCaller(context());
    const packageJson = JSON.stringify({ format: "trama-editorial-export/v1", content: [{ type: "guide", title: "Guia importado de IA", slug: "guia-importado-de-ia", summary: "Resumo editorial detalhado para validar a importação.", body: "Corpo editorial suficientemente detalhado para validar a importação segura.", category: "IA", tools: "ChatGPT", level: "Inicial", duration: "10 min", artifact: "Checklist", featured: false }], templates: [{ title: "Modelo de guia", description: "Estrutura inicial de guia.", contentType: "guide", snapshot: "{\"title\":\"Estrutura\"}" }], tags: [{ name: "IA aplicada", group: "Tema" }] });

    await expect(caller.publications.previewEditorialImport({ publicationSlug: "tutoriais-de-ia", packageJson })).resolves.toMatchObject({ newCount: 1, newTemplates: 1, newTags: 1 });
    await expect(caller.publications.applyEditorialImport({ publicationSlug: "tutoriais-de-ia", packageJson })).resolves.toMatchObject({ status: "draft", importedTemplateCount: 1, importedTagCount: 1 });
    expect(dbMocks.previewPublicationEditorialImport).toHaveBeenCalledWith(1, expect.objectContaining({ content: [expect.objectContaining({ slug: "guia-importado-de-ia", status: "draft" })], templates: [expect.objectContaining({ title: "Modelo de guia" })], tags: [expect.objectContaining({ name: "IA aplicada", group: "Tema" })] }));
    expect(dbMocks.importPublicationEditorialPackage).toHaveBeenCalledWith(1, expect.any(Number), expect.objectContaining({ content: [expect.objectContaining({ slug: "guia-importado-de-ia", status: "draft" })], templates: [expect.objectContaining({ title: "Modelo de guia" })], tags: [expect.objectContaining({ name: "IA aplicada", group: "Tema" })] }));
  });

  it("retorna o arquivo de autora somente quando ela pertence à publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.authorArchive({ publicationSlug: "tutoriais-de-ia", authorUserId: 7 })).resolves.toMatchObject({ author: { name: "Autora contextual" }, content: [expect.objectContaining({ publicationId: 1 })] });
    expect(dbMocks.getPublicationAuthorArchive).toHaveBeenCalledWith(1, 7);
  });

  it("atualiza o estado da biblioteca apenas no escopo da publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.updateLibraryStatus({ publicationSlug: "tutoriais-de-ia", contentId: 21, status: "reading" })).resolves.toMatchObject({ status: "reading" });
    expect(dbMocks.updateReaderLibraryItemStatus).toHaveBeenCalledWith(1, expect.any(Number), 21, "reading");
  });

  it("gerencia chaves de integração somente no contexto da publicação selecionada", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.apiKeys({ publicationSlug: "tutoriais-de-ia" })).resolves.toEqual([expect.objectContaining({ keyPrefix: "trama_pk_test" })]);
    await expect(caller.publications.createApiKey({ publicationSlug: "tutoriais-de-ia", label: "Integração" })).resolves.toMatchObject({ secret: "trama_pk_once_only" });
    await expect(caller.publications.revokeApiKey({ publicationSlug: "tutoriais-de-ia", keyId: 5 })).resolves.toEqual({ success: true });
    expect(dbMocks.listPublicationApiKeys).toHaveBeenCalledWith(1);
    expect(dbMocks.createPublicationApiKey).toHaveBeenCalledWith(1, expect.any(Number), expect.objectContaining({ label: "Integração" }));
    expect(dbMocks.revokePublicationApiKey).toHaveBeenCalledWith(1, 5);
  });

  it("expõe autoria apenas quando o autor pertence à publicação do detalhe público", async () => {
    const caller = appRouter.createCaller(context());
    await expect(caller.publications.contentBySlug({ publicationSlug: "tutoriais-de-ia", slug: "novo-guia" })).resolves.toMatchObject({ id: 21, author: { id: 7, name: "Editora do Trama", role: "owner" } });

    expect(dbMocks.getPublicationContentBySlug).toHaveBeenCalledWith(1, "novo-guia", 7, true);
    expect(dbMocks.getPublicationAuthor).toHaveBeenCalledWith(1, 7);
  });

  it("separa a operação global do Trama do portfólio autorizado de uma conta", async () => {
    dbMocks.listPlatformAccounts.mockResolvedValue([{ account: { id: 14, slug: "pablo-silva", name: "Pablo Silva", status: "active" }, license: { plan: "studio", status: "trial", publicationLimit: 10 }, publicationCount: 2, memberCount: 1 }]);
    dbMocks.getAccountBySlug.mockResolvedValue({ id: 14, slug: "pablo-silva", name: "Pablo Silva", status: "active" });
    dbMocks.getAccountMembership.mockResolvedValue({ role: "owner" });
    dbMocks.listAccountPublications.mockResolvedValue([{ id: 1, accountId: 14, slug: "tutoriais-de-ia" }]);
    dbMocks.getAccountLicense.mockResolvedValue({ accountId: 14, plan: "studio", status: "trial", publicationLimit: 10, seatLimit: 3 });
    dbMocks.listAccountMembers.mockResolvedValue([{ member: { accountId: 14, role: "owner" }, user: { id: 42, email: "pablo@example.com" } }]);
    dbMocks.listAccountAuditEvents.mockResolvedValue([{ event: { id: 1, accountId: 14, action: "account.create", summary: "Conta criada.", createdAt: new Date("2030-01-02T12:00:00.000Z") }, actor: { id: 7, name: "Operação do Trama", email: "operacao@trama.example" } }]);

    const platform = appRouter.createCaller(context());
    const account = appRouter.createCaller({ ...context(), user: { id: 42, role: "user" } } as any);

    await expect(platform.platform.accounts()).resolves.toHaveLength(1);
    await expect(account.accounts.getBySlug({ accountSlug: "pablo-silva" })).resolves.toMatchObject({ account: { id: 14 }, role: "owner", license: { plan: "studio" }, members: [{ member: { accountId: 14 } }], publications: [{ accountId: 14 }] });
    expect(dbMocks.listPlatformAccounts).toHaveBeenCalledOnce();
    expect(dbMocks.listAccountPublications).toHaveBeenCalledWith(14);
  });

  it("expõe tendências, saúde e agenda somente à operação global", async () => {
    const snapshot = {
      trends: [{ date: "2030-01-01", accounts: 1, publications: 1, members: 1 }],
      health: [{ account: { id: 14, slug: "pablo-silva" }, signals: [] }],
      schedule: [{ content: { id: 21 }, account: { id: 14, slug: "pablo-silva" }, publication: { id: 1, slug: "tutoriais-de-ia" }, state: "upcoming" }],
      scheduleSummary: { upcoming: 1, overdue: 0, failed: 0 },
    };
    dbMocks.getPlatformOperationsSnapshot.mockResolvedValue(snapshot);
    const platform = appRouter.createCaller(context());
    const account = appRouter.createCaller({ ...context(), user: { id: 42, role: "user" } } as any);

    await expect(platform.platform.operationsSnapshot({ days: 30 })).resolves.toEqual(snapshot);
    await expect(account.platform.operationsSnapshot({ days: 30 })).rejects.toThrow();
    expect(dbMocks.getPlatformOperationsSnapshot).toHaveBeenCalledWith(30);
  });

  it("cria uma publicação somente na conta cuja administradora foi autorizada", async () => {
    dbMocks.getAccountBySlug.mockResolvedValue({ id: 14, slug: "pablo-silva", name: "Pablo Silva", status: "active" });
    dbMocks.getAccountMembership.mockResolvedValue({ role: "admin" });
    dbMocks.createPublication.mockResolvedValue({ id: 44, accountId: 14, slug: "nova-publicacao" });
    const caller = appRouter.createCaller({ ...context(), user: { id: 42, role: "user" } } as any);

    await expect(caller.publications.create({ accountSlug: "pablo-silva", publication: { name: "Nova publicação", slug: "nova-publicacao", description: "Uma publicação independente dentro da conta." } })).resolves.toMatchObject({ accountId: 14, slug: "nova-publicacao" });
    expect(dbMocks.createPublication).toHaveBeenCalledWith(expect.objectContaining({ slug: "nova-publicacao" }), 14, 42);
  });

  it("limita licença à operação global e equipe à própria conta autorizada", async () => {
    dbMocks.getAccountBySlug.mockResolvedValue({ id: 14, slug: "pablo-silva", name: "Pablo Silva", status: "active" });
    dbMocks.getAccountMembership.mockResolvedValue({ role: "owner" });
    dbMocks.updateAccountLicense.mockResolvedValue({ accountId: 14, plan: "enterprise", status: "active", publicationLimit: 20, seatLimit: 10 });
    dbMocks.assignAccountMemberRole.mockResolvedValue({ user: { id: 88, email: "editor@example.com" }, role: "admin" });
    const platform = appRouter.createCaller(context());
    const account = appRouter.createCaller({ ...context(), user: { id: 42, role: "user" } } as any);

    await expect(platform.accounts.updateLicense({ accountSlug: "pablo-silva", license: { plan: "enterprise", status: "active", publicationLimit: 20, seatLimit: 10 } })).resolves.toMatchObject({ accountId: 14, plan: "enterprise" });
    await expect(account.accounts.assignMemberRole({ accountSlug: "pablo-silva", email: "editor@example.com", role: "admin" })).resolves.toMatchObject({ role: "admin" });
    expect(dbMocks.updateAccountLicense).toHaveBeenCalledWith(14, expect.objectContaining({ plan: "enterprise", publicationLimit: 20 }), 7);
    expect(dbMocks.assignAccountMemberRole).toHaveBeenCalledWith(14, "editor@example.com", "admin", 42);
  });

  it("provisiona a nova conta para a proprietária existente indicada pela operação", async () => {
    dbMocks.getUserByEmail.mockResolvedValue({ id: 88, email: "cliente@example.com" });
    dbMocks.createAccount.mockResolvedValue({ id: 15, slug: "cliente-novo", ownerUserId: 88 });
    const platform = appRouter.createCaller(context());

    await expect(platform.accounts.create({ name: "Cliente novo", slug: "cliente-novo", ownerEmail: "cliente@example.com", plan: "starter", publicationLimit: 2, seatLimit: 4 })).resolves.toMatchObject({ ownerUserId: 88, slug: "cliente-novo" });
    expect(dbMocks.getUserByEmail).toHaveBeenCalledWith("cliente@example.com");
    expect(dbMocks.createAccount).toHaveBeenCalledWith(expect.objectContaining({ name: "Cliente novo", plan: "starter", publicationLimit: 2, seatLimit: 4 }), 88, 7);
  });

  it("atualiza o status somente pela operação global da plataforma", async () => {
    dbMocks.getAccountBySlug.mockResolvedValue({ id: 14, slug: "pablo-silva", name: "Pablo Silva", status: "active" });
    dbMocks.updateAccountStatus.mockResolvedValue({ id: 14, slug: "pablo-silva", status: "suspended" });
    const platform = appRouter.createCaller(context());
    const account = appRouter.createCaller({ ...context(), user: { id: 42, role: "user" } } as any);

    await expect(platform.accounts.updateStatus({ accountSlug: "pablo-silva", status: "suspended" })).resolves.toMatchObject({ id: 14, status: "suspended" });
    await expect(account.accounts.updateStatus({ accountSlug: "pablo-silva", status: "active" })).rejects.toThrow();
    expect(dbMocks.updateAccountStatus).toHaveBeenCalledWith(14, "suspended", 7);
  });

  it("bloqueia a operação de conta suspensa, mas preserva a inspeção da plataforma", async () => {
    dbMocks.getAccountBySlug.mockResolvedValue({ id: 14, slug: "pablo-silva", name: "Pablo Silva", status: "suspended" });
    dbMocks.getAccountMembership.mockImplementation((_slug: string, userId: number) => Promise.resolve(userId === 42 ? { role: "owner" } : undefined));
    dbMocks.getAccountLicense.mockResolvedValue({ accountId: 14, plan: "studio", status: "suspended", publicationLimit: 10, seatLimit: 3 });
    dbMocks.listAccountPublications.mockResolvedValue([{ id: 1, accountId: 14, slug: "tutoriais-de-ia" }]);
    const account = appRouter.createCaller({ ...context(), user: { id: 42, role: "user" } } as any);
    const platform = appRouter.createCaller(context());

    await expect(account.accounts.getBySlug({ accountSlug: "pablo-silva" })).resolves.toMatchObject({ isOperational: false, publications: [] });
    await expect(platform.accounts.getBySlug({ accountSlug: "pablo-silva" })).rejects.toThrow("Você não tem acesso a esta conta.");
    dbMocks.getActiveAccountImpersonation.mockResolvedValue({ id: 9, accountId: 14, actorUserId: 7, startedAt: new Date(), endedAt: null });
    await expect(platform.accounts.getBySlug({ accountSlug: "pablo-silva" })).resolves.toMatchObject({ impersonating: true, isOperational: false, publications: [{ accountId: 14 }] });
    await expect(account.publications.create({ accountSlug: "pablo-silva", publication: { name: "Bloqueada", slug: "bloqueada", description: "Não deve ser criada numa conta suspensa." } })).rejects.toThrow(/suspensa|arquivada/i);
  });

  it("bloqueia a operação por licença restrita, mas preserva a inspeção da plataforma", async () => {
    dbMocks.getAccountBySlug.mockResolvedValue({ id: 14, slug: "pablo-silva", name: "Pablo Silva", status: "active" });
    dbMocks.getAccountMembership.mockImplementation((_slug: string, userId: number) => Promise.resolve(userId === 42 ? { role: "owner" } : undefined));
    dbMocks.getAccountLicense.mockResolvedValue({ accountId: 14, plan: "studio", status: "suspended", publicationLimit: 10, seatLimit: 3 });
    dbMocks.listAccountPublications.mockResolvedValue([{ id: 1, accountId: 14, slug: "tutoriais-de-ia" }]);
    const account = appRouter.createCaller({ ...context(), user: { id: 42, role: "user" } } as any);
    const platform = appRouter.createCaller(context());

    await expect(account.accounts.getBySlug({ accountSlug: "pablo-silva" })).resolves.toMatchObject({ isOperational: false, operationalBlock: "license_status", publications: [] });
    await expect(platform.accounts.getBySlug({ accountSlug: "pablo-silva" })).rejects.toThrow("Você não tem acesso a esta conta.");
    dbMocks.getActiveAccountImpersonation.mockResolvedValue({ id: 9, accountId: 14, actorUserId: 7, startedAt: new Date(), endedAt: null });
    await expect(platform.accounts.getBySlug({ accountSlug: "pablo-silva" })).resolves.toMatchObject({ impersonating: true, isOperational: false, publications: [{ accountId: 14 }] });
    await expect(account.publications.create({ accountSlug: "pablo-silva", publication: { name: "Bloqueada", slug: "bloqueada", description: "Não deve ser criada com licença suspensa." } })).rejects.toThrow(/licença/i);
    await expect(account.accounts.assignMemberRole({ accountSlug: "pablo-silva", email: "editor@example.com", role: "admin" })).rejects.toThrow(/licença/i);
  });

  it("recusa a criação de publicação ao alcançar o limite comercial da licença", async () => {
    dbMocks.getAccountBySlug.mockResolvedValue({ id: 14, slug: "pablo-silva", name: "Pablo Silva", status: "active" });
    dbMocks.getAccountMembership.mockResolvedValue({ role: "owner" });
    dbMocks.getAccountLicense.mockResolvedValue({ accountId: 14, plan: "starter", status: "active", publicationLimit: 1, seatLimit: 3 });
    dbMocks.listAccountPublications.mockResolvedValue([{ id: 1, accountId: 14, slug: "tutoriais-de-ia" }]);
    const caller = appRouter.createCaller({ ...context(), user: { id: 42, role: "user" } } as any);

    await expect(caller.publications.create({ accountSlug: "pablo-silva", publication: { name: "Excedente", slug: "excedente", description: "Não deve ultrapassar o limite comercial." } })).rejects.toThrow(/limite/i);
    expect(dbMocks.createPublication).not.toHaveBeenCalled();
  });

  it("recusa a inclusão de nova integrante ao alcançar o limite comercial de assentos", async () => {
    dbMocks.getAccountBySlug.mockResolvedValue({ id: 14, slug: "pablo-silva", name: "Pablo Silva", status: "active" });
    dbMocks.getAccountMembership.mockResolvedValue({ role: "owner" });
    dbMocks.getAccountLicense.mockResolvedValue({ accountId: 14, plan: "starter", status: "active", publicationLimit: 10, seatLimit: 1 });
    dbMocks.listAccountMembers.mockResolvedValue([{ member: { id: 1, role: "owner" }, user: { id: 7, email: "pablo@example.com" } }]);
    dbMocks.getUserByEmail.mockResolvedValue({ id: 88, email: "editor@example.com" });
    const caller = appRouter.createCaller({ ...context(), user: { id: 42, role: "user" } } as any);

    await expect(caller.accounts.assignMemberRole({ accountSlug: "pablo-silva", email: "editor@example.com", role: "member" })).rejects.toThrow(/assento/i);
    expect(dbMocks.assignAccountMemberRole).not.toHaveBeenCalled();
  });
});
