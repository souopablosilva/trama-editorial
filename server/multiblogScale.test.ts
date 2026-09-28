import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  createAccount: vi.fn(),
  getAccountBySlug: vi.fn(),
  getAccountLicense: vi.fn(),
  getAccountMembership: vi.fn(),
  listAccountPublications: vi.fn(),
  listAccountsForUser: vi.fn(),
  listPlatformAccounts: vi.fn(),
  resolveRootRoute: vi.fn(),
  getPublicationBySlug: vi.fn(),
  getPublicationMembership: vi.fn(),
  createPublicationContentItem: vi.fn(),
  getPublicationContentForAdmin: vi.fn(),
  createContentRevision: vi.fn(),
  createPublicationAdminAuditEvent: vi.fn(),
  enqueuePublicationWebhookEvent: vi.fn(),
  serializePublicationCatalogTags: vi.fn(),
  listPublicationContent: vi.fn(),
  listPublicationContentForAdmin: vi.fn(),
  listPublicationContentTags: vi.fn(),
  listPublicationNavigationItems: vi.fn(),
  listPublicationLearningPathsForAdmin: vi.fn(),
  listPublicationTeamInterestLeads: vi.fn(),
  listPublicationNewsletterSubscribers: vi.fn(),
  listPublicationAudienceSegments: vi.fn(),
  listPublicationNewsletterSubscriberPreferences: vi.fn(),
  listPublicationNewsletterCampaigns: vi.fn(),
  getPublicationEditorialAnalytics: vi.fn(),
  listPublicationReaderEntitlements: vi.fn(),
  listPublicationAdminAuditEvents: vi.fn(),
  getPublicationHealthSummary: vi.fn(),
  exportPublicationEditorialData: vi.fn(),
  getPublicationAudienceReport: vi.fn(),
  listPublicationMembers: vi.fn(),
  previewPublicationEditorialImport: vi.fn(),
  importPublicationEditorialPackage: vi.fn(),
  getPublicationAuthorArchive: vi.fn(),
  getPublicationTagArchive: vi.fn(),
  searchPublicationContent: vi.fn(),
  listPublicationRelatedContent: vi.fn(),
  updateReaderLibraryItemStatus: vi.fn(),
  listPublicationApiKeys: vi.fn(),
  createPublicationApiKey: vi.fn(),
  revokePublicationApiKey: vi.fn(),
  listPublicationTemplates: vi.fn(),
  createPublicationTemplate: vi.fn(),
  getContentSchedule: vi.fn(),
}));
const heartbeatMocks = vi.hoisted(() => ({ listHeartbeatJobs: vi.fn() }));

vi.mock("./db", () => dbMocks);
vi.mock("./_core/heartbeat", () => heartbeatMocks);

import { appRouter } from "./routers";

describe("invariantes de escala multiblog", () => {
  it("mantém 500 leituras públicas concorrentes estritamente isoladas por publicationId", async () => {
    const publications = Array.from({ length: 500 }, (_, index) => ({ id: index + 1, slug: `publicacao-${index + 1}` }));
    dbMocks.getPublicationBySlug.mockImplementation(async (slug: string) => publications.find((publication) => publication.slug === slug));
    dbMocks.listPublicationContent.mockImplementation(async (publicationId: number) => [{ id: publicationId * 1000, publicationId, title: `Conteúdo ${publicationId}` }]);
    const caller = appRouter.createCaller({ user: null, req: { headers: {} }, res: {} } as any);

    const responses = await Promise.all(publications.map((publication) => caller.publications.content({ publicationSlug: publication.slug })));

    expect(responses).toHaveLength(500);
    responses.forEach((items, index) => {
      expect(items).toEqual([expect.objectContaining({ publicationId: index + 1, id: (index + 1) * 1000 })]);
    });
    expect(dbMocks.listPublicationContent).toHaveBeenCalledTimes(500);
  });

  it("declara escopos obrigatórios e índices compostos para as leituras críticas", () => {
    const schema = fs.readFileSync(path.resolve(process.cwd(), "drizzle/schema.ts"), "utf8");
    const migration = fs.readFileSync(path.resolve(process.cwd(), "drizzle/0000_initial_trama_schema.sql"), "utf8");
    const publicationTagMigration = fs.readFileSync(path.resolve(process.cwd(), "drizzle/0000_initial_trama_schema.sql"), "utf8");

    expect(schema).toMatch(/publicationId:\s*int\("publicationId"\)\.notNull\(\)/);
    expect(schema).toMatch(/export const contentTags[\s\S]{0,260}publicationId:\s*int\("publicationId"\)\.notNull\(\)/);
    expect(migration).toContain("content_items_publication_status_published_idx");
    expect(migration).toContain("content_items_publication_status_scheduled_idx");
    expect(publicationTagMigration).toContain("content_tags_publication_group_name_idx");
    expect(migration).toContain("learning_paths_publication_status_updated_idx");
  });

  it("mantém a forma das consultas críticas alinhada à coluna líder dos índices contextuais", () => {
    const dbSource = fs.readFileSync(path.resolve(process.cwd(), "server/db.ts"), "utf8");

    expect(dbSource).toMatch(/listPublicationContent[\s\S]{0,1800}eq\(contentItems\.publicationId, publicationId\)[\s\S]{0,500}eq\(contentItems\.status, "published"\)/);
    expect(dbSource).toMatch(/listPublicationContentForAdmin[\s\S]{0,1600}eq\(contentItems\.publicationId, publicationId\)/);
    expect(dbSource).toMatch(/listPublicationContentTags[\s\S]{0,1200}eq\(contentTags\.publicationId, publicationId\)/);
    expect(dbSource).toMatch(/getPublicationTagArchive[\s\S]{0,900}eq\(contentTags\.publicationId, publicationId\)/);
    expect(dbSource).toMatch(/listPublicationLearningPaths[\s\S]{0,1400}eq\(learningPaths\.publicationId, publicationId\)/);
  });

  it("isola em escala os módulos administrativos e públicos de 120 publicações", async () => {
    const publications = Array.from({ length: 120 }, (_, index) => ({ id: index + 1, slug: `tenant-${index + 1}` }));
    dbMocks.getPublicationBySlug.mockImplementation(async (slug: string) => publications.find((publication) => publication.slug === slug));
    dbMocks.getPublicationMembership.mockResolvedValue({ role: "owner" });
    dbMocks.getAccountLicense.mockResolvedValue({ plan: "studio", status: "active", publicationLimit: 10, seatLimit: 10 });
    dbMocks.createPublicationContentItem.mockImplementation(async (publicationId: number, userId: number, input: Record<string, unknown>) => ({ id: publicationId * 10000, publicationId, authorUserId: userId, ...input }));
    dbMocks.getPublicationContentForAdmin.mockImplementation(async (publicationId: number, contentId: number) => ({ id: contentId, publicationId, type: "guide", status: "draft", title: `Conteúdo ${publicationId}`, slug: `conteudo-${publicationId}`, summary: "Resumo editorial contextual.", body: "Corpo editorial contextual.", richContent: "", category: "Geral", tools: "", tags: "", level: "Iniciante", duration: "5 min", artifact: "Leitura", promptContent: "", skillContent: "", toolOptions: "", qaChecklist: "", featured: false, accessLevel: "public" }));
    dbMocks.createContentRevision.mockResolvedValue(undefined);
    dbMocks.createPublicationAdminAuditEvent.mockResolvedValue(undefined);
    dbMocks.serializePublicationCatalogTags.mockImplementation(async (_publicationId: number, tags: string) => tags);
    dbMocks.listPublicationContentForAdmin.mockImplementation(async (publicationId: number) => [{ id: publicationId * 100, publicationId, title: `Conteúdo admin ${publicationId}`, status: "scheduled", scheduledFor: new Date("2030-01-01T12:00:00.000Z") }]);
    dbMocks.listPublicationContentTags.mockImplementation(async (publicationId: number) => [{ id: publicationId, publicationId, name: `Tag ${publicationId}` }]);
    dbMocks.listPublicationNavigationItems.mockImplementation(async (publicationId: number) => [{ key: `home-${publicationId}`, publicationId, label: `Home ${publicationId}` }]);
    dbMocks.listPublicationLearningPathsForAdmin.mockImplementation(async (publicationId: number) => [{ id: publicationId, publicationId, title: `Trilha ${publicationId}` }]);
    dbMocks.listPublicationTeamInterestLeads.mockImplementation(async (publicationId: number) => [{ id: publicationId, publicationId, email: `time-${publicationId}@exemplo.com` }]);
    dbMocks.listPublicationNewsletterSubscribers.mockImplementation(async (publicationId: number) => [{ id: publicationId, publicationId, email: `leitor-${publicationId}@exemplo.com` }]);
    dbMocks.listPublicationAudienceSegments.mockImplementation(async (publicationId: number) => [{ id: publicationId, publicationId, name: `Segmento ${publicationId}`, memberCount: 1, subscriberIds: [publicationId] }]);
    dbMocks.listPublicationNewsletterSubscriberPreferences.mockImplementation(async (publicationId: number) => [{ id: publicationId, publicationId, subscriberId: publicationId, topic: `tema-${publicationId}`, frequency: "weekly" }]);
    dbMocks.listPublicationNewsletterCampaigns.mockImplementation(async (publicationId: number) => [{ id: publicationId, publicationId, title: `Campanha ${publicationId}`, status: "draft", recipientCount: 0, pendingCount: 0 }]);
    dbMocks.getPublicationEditorialAnalytics.mockImplementation(async (publicationId: number) => ({ totals: { views: publicationId, relatedOpens: 0, librarySaves: 0 }, funnel: { viewEvents: publicationId, relatedOpenEvents: 0, librarySaveEvents: 0, actionEvents: 0, actionRate: 0, librarySaveRate: 0 }, topContent: [{ content: { id: publicationId * 100, title: `Conteúdo admin ${publicationId}`, type: "news", slug: `conteudo-${publicationId}` }, views: publicationId, relatedOpens: 0, librarySaves: 0, actionCount: 0, actionRate: 0, librarySaveRate: 0 }], pathMetrics: [{ path: { id: publicationId, title: `Trilha ${publicationId}`, slug: `trilha-${publicationId}`, status: "published" }, contentCount: 1, views: publicationId, relatedOpens: 0, librarySaves: 0, actionCount: 0, actionRate: 0 }] }));
    dbMocks.listPublicationReaderEntitlements.mockImplementation(async (publicationId: number) => [{ entitlement: { id: publicationId, publicationId, userId: publicationId, level: "pro", status: "active", source: "beta" }, user: { id: publicationId, email: `pro-${publicationId}@exemplo.com` } }]);
    dbMocks.listPublicationAdminAuditEvents.mockImplementation(async (publicationId: number) => [{ event: { id: publicationId, publicationId, action: "content.create", summary: `Conteúdo ${publicationId} criado` }, actor: { id: publicationId, email: `editora-${publicationId}@exemplo.com` } }]);
    dbMocks.getPublicationHealthSummary.mockImplementation(async (publicationId: number) => ({ status: "healthy", content: { total: publicationId, published: publicationId, drafts: 0, scheduled: 0 }, audience: { activeSubscribers: publicationId, campaignDrafts: 0, pendingDeliveries: 0 }, lastAuditAt: null, alerts: [] }));
    dbMocks.exportPublicationEditorialData.mockImplementation(async (publication: { id: number; slug: string }) => ({ format: "trama-editorial-export/v1", publication: { slug: publication.slug }, content: [{ title: `Conteúdo ${publication.id}` }], templates: [], tags: [], navigation: [], paths: [], relations: [] }));
    dbMocks.getPublicationAudienceReport.mockImplementation(async (publicationId: number) => ({ periodStart: "2030-01-01T00:00:00.000Z", totals: { subscribers: publicationId, activeSubscribers: publicationId, newSubscribersLast30Days: 0, consentedSubscribers: publicationId, unsubscribedSubscribers: 0 }, interests: [{ topic: `Tema ${publicationId}`, count: 1 }], segments: [{ id: publicationId, name: `Segmento ${publicationId}`, memberCount: 1 }], campaigns: { total: 0, byStatus: [], recipientsPrepared: 0, pendingDeliveries: 0 } }));
    dbMocks.listPublicationMembers.mockImplementation(async (publicationId: number) => [{ member: { id: publicationId, publicationId, userId: publicationId, role: "owner" }, user: { id: publicationId, email: `owner-${publicationId}@exemplo.com` } }]);
    dbMocks.previewPublicationEditorialImport.mockImplementation(async (publicationId: number, packageData: { content: Array<{ slug: string }>; templates: Array<{ title: string }>; tags: Array<{ name: string }> }) => ({ incomingCount: packageData.content.length, newCount: packageData.content.length, conflicts: [], incomingTemplates: packageData.templates.length, newTemplates: packageData.templates.length, templateConflicts: [], incomingTags: packageData.tags.length, newTags: packageData.tags.length, tagConflicts: [], publicationId }));
    dbMocks.importPublicationEditorialPackage.mockImplementation(async (publicationId: number, _userId: number, packageData: { content: Array<{ slug: string }>; templates: Array<{ title: string }>; tags: Array<{ name: string }> }) => ({ importedCount: packageData.content.length, importedTemplateCount: packageData.templates.length, importedTagCount: packageData.tags.length, status: "draft", publicationId }));
    dbMocks.getPublicationAuthorArchive.mockImplementation(async (publicationId: number, userId: number) => ({ author: { id: userId, name: `Autora ${publicationId}`, role: "author" }, content: [{ id: publicationId, publicationId, authorUserId: userId, title: `Texto ${publicationId}`, slug: `texto-${publicationId}` }] }));
    dbMocks.getPublicationTagArchive.mockImplementation(async (publicationId: number, tagSlug: string) => ({ tag: { id: publicationId, publicationId, name: `Tag ${publicationId}`, slug: tagSlug, group: "Tema" }, content: [{ id: publicationId, publicationId, title: `Conteúdo ${publicationId}`, slug: `conteudo-${publicationId}` }] }));
    dbMocks.searchPublicationContent.mockImplementation(async (publicationId: number) => [{ id: publicationId * 100, publicationId, title: `Busca ${publicationId}`, slug: `busca-${publicationId}` }]);
    dbMocks.listPublicationRelatedContent.mockImplementation(async (publicationId: number, contentId: number) => [{ id: contentId + 1, publicationId, title: `Relacionado ${publicationId}`, slug: `relacionado-${publicationId}` }]);
    dbMocks.updateReaderLibraryItemStatus.mockImplementation(async (publicationId: number, _userId: number, contentId: number, status: string) => ({ success: true, publicationId, contentId, status }));
    dbMocks.listPublicationApiKeys.mockImplementation(async (publicationId: number) => [{ id: publicationId, publicationId, label: `Integração ${publicationId}`, keyPrefix: `trama_pk_${publicationId}`, status: "active" }]);
    dbMocks.listPublicationTemplates.mockImplementation(async (publicationId: number) => [{ id: publicationId, publicationId, title: `Template ${publicationId}`, contentType: "guide" }]);
    dbMocks.createPublicationTemplate.mockImplementation(async (input: { publicationId: number; title: string; description: string; contentType: string; snapshot: string; createdByUserId: number }) => ({ id: input.publicationId * 100, ...input }));
    dbMocks.getContentSchedule.mockResolvedValue({ scheduleCronTaskUid: null });
    heartbeatMocks.listHeartbeatJobs.mockResolvedValue({ jobs: [] });
    const caller = appRouter.createCaller({ user: { id: 1, role: "admin" }, req: { headers: { cookie: "app_session_id=scale" } }, res: {} } as any);

    const responses = await Promise.all(publications.map(async (publication) => ({
      id: publication.id,
      content: await caller.publications.adminContent({ publicationSlug: publication.slug }),
      tags: await caller.publications.tags({ publicationSlug: publication.slug }),
      navigation: await caller.publications.navigation({ publicationSlug: publication.slug }),
      paths: await caller.publications.adminLearningPaths({ publicationSlug: publication.slug }),
      audience: await caller.publications.adminAudience({ publicationSlug: publication.slug }),
      campaigns: await caller.publications.newsletterCampaigns({ publicationSlug: publication.slug }),
      analytics: await caller.publications.editorialAnalytics({ publicationSlug: publication.slug }),
      entitlements: await caller.publications.readerEntitlements({ publicationSlug: publication.slug }),
      auditTrail: await caller.publications.auditTrail({ publicationSlug: publication.slug }),
      health: await caller.publications.healthSummary({ publicationSlug: publication.slug }),
      exportData: await caller.publications.exportEditorialData({ publicationSlug: publication.slug }),
      audienceReport: await caller.publications.audienceReport({ publicationSlug: publication.slug }),
      team: await caller.publications.teamMembers({ publicationSlug: publication.slug }),
      importPreview: await caller.publications.previewEditorialImport({ publicationSlug: publication.slug, packageJson: JSON.stringify({ format: "trama-editorial-export/v1", content: [{ type: "guide", title: `Conteúdo importado ${publication.id}`, slug: `conteudo-importado-${publication.id}`, summary: "Resumo editorial importado para validar o isolamento em escala.", body: "Corpo editorial importado suficientemente detalhado para validar o isolamento em escala.", category: "IA", tools: "ChatGPT", level: "Inicial", duration: "10 min", artifact: "Checklist", featured: false }], templates: [{ title: `Template importado ${publication.id}`, description: "Template importado para validar o isolamento em escala.", contentType: "guide", snapshot: JSON.stringify({ title: `Template ${publication.id}` }) }], tags: [{ name: `Tag importada ${publication.id}`, group: "Tema" }] }) }),
      authorArchive: await caller.publications.authorArchive({ publicationSlug: publication.slug, authorUserId: publication.id }),
      tagArchive: await caller.publications.tagArchive({ publicationSlug: publication.slug, tagSlug: `tag-${publication.id}` }),
      search: await caller.publications.search({ publicationSlug: publication.slug, query: `busca ${publication.id}` }),
      related: await caller.publications.relatedContent({ publicationSlug: publication.slug, contentId: publication.id * 100 }),
      libraryStatus: await caller.publications.updateLibraryStatus({ publicationSlug: publication.slug, contentId: publication.id * 100, status: "reading" }),
      apiKeys: await caller.publications.apiKeys({ publicationSlug: publication.slug }),
      templates: await caller.publications.templates({ publicationSlug: publication.slug }),
      createdTemplate: await caller.publications.createTemplate({ publicationSlug: publication.slug, title: `Template novo ${publication.id}`, description: "Template contextual criado no cenário de escala.", contentType: "guide", snapshot: JSON.stringify({ title: `Template novo ${publication.id}` }) }),
      createdContent: await caller.publications.createContent({ publicationSlug: publication.slug, content: { type: "guide", status: "draft", title: `Conteúdo novo ${publication.id}`, slug: `conteudo-novo-${publication.id}`, summary: "Resumo de criação contextual em escala.", body: "Corpo de criação contextual em escala.", richContent: "", category: "Geral", tools: "", tags: "", level: "Iniciante", duration: "5 min", artifact: "Leitura", promptContent: "", skillContent: "", toolOptions: "", qaChecklist: "", featured: false, scheduledFor: null, seoTitle: null, seoDescription: null, canonicalUrl: null, socialTitle: null, socialDescription: null, socialImageUrl: null, noIndex: false } }),
      duplicatedContent: await caller.publications.duplicateContent({ publicationSlug: publication.slug, contentId: publication.id * 100 }),
      schedule: await caller.publications.scheduleTasks({ publicationSlug: publication.slug }),
    })));

    responses.forEach((response) => {
      expect(response.content[0]).toMatchObject({ publicationId: response.id });
      expect(response.tags[0]).toMatchObject({ publicationId: response.id });
      expect(response.navigation[0]).toMatchObject({ publicationId: response.id });
      expect(response.paths[0]).toMatchObject({ publicationId: response.id });
      expect(response.audience.teamLeads[0]).toMatchObject({ publicationId: response.id });
      expect(response.audience.subscribers[0]).toMatchObject({ publicationId: response.id });
      expect(response.audience.segments[0]).toMatchObject({ publicationId: response.id, subscriberIds: [response.id] });
      expect(response.audience.preferences[0]).toMatchObject({ publicationId: response.id, subscriberId: response.id });
      expect(response.campaigns[0]).toMatchObject({ publicationId: response.id, title: `Campanha ${response.id}` });
      expect(response.analytics).toMatchObject({ totals: { views: response.id }, funnel: { viewEvents: response.id, actionEvents: 0 }, topContent: [expect.objectContaining({ views: response.id, actionRate: 0 })], pathMetrics: [expect.objectContaining({ path: expect.objectContaining({ id: response.id, title: `Trilha ${response.id}` }), views: response.id })] });
      expect(response.entitlements[0]).toMatchObject({ entitlement: { publicationId: response.id, userId: response.id } });
      expect(response.auditTrail[0]).toMatchObject({ event: { publicationId: response.id } });
      expect(response.health).toMatchObject({ content: { published: response.id }, audience: { activeSubscribers: response.id } });
      expect(response.exportData).toMatchObject({ publication: { slug: `tenant-${response.id}` }, content: [{ title: `Conteúdo ${response.id}` }] });
      expect(response.audienceReport).toMatchObject({ totals: { activeSubscribers: response.id }, interests: [{ topic: `Tema ${response.id}` }] });
      expect(response.team[0]).toMatchObject({ member: { publicationId: response.id, userId: response.id } });
      expect(response.importPreview).toMatchObject({ publicationId: response.id, newCount: 1, newTemplates: 1, newTags: 1 });
      expect(response.authorArchive).toMatchObject({ author: { name: `Autora ${response.id}` }, content: [expect.objectContaining({ publicationId: response.id })] });
      expect(response.tagArchive).toMatchObject({ tag: { publicationId: response.id, slug: `tag-${response.id}` }, content: [expect.objectContaining({ publicationId: response.id })] });
      expect(response.search[0]).toMatchObject({ publicationId: response.id, slug: `busca-${response.id}` });
      expect(response.related[0]).toMatchObject({ publicationId: response.id, slug: `relacionado-${response.id}` });
      expect(response.libraryStatus).toMatchObject({ publicationId: response.id, contentId: response.id * 100, status: "reading" });
      expect(response.apiKeys[0]).toMatchObject({ publicationId: response.id, keyPrefix: `trama_pk_${response.id}` });
      expect(response.templates[0]).toMatchObject({ publicationId: response.id, title: `Template ${response.id}` });
      expect(response.createdTemplate).toMatchObject({ publicationId: response.id, title: `Template novo ${response.id}`, createdByUserId: 1 });
      expect(response.createdContent).toMatchObject({ publicationId: response.id, authorUserId: 1, title: `Conteúdo novo ${response.id}`, slug: `conteudo-novo-${response.id}` });
      expect(response.duplicatedContent).toMatchObject({ publicationId: response.id, authorUserId: 1, title: `Conteúdo ${response.id} (cópia)`, status: "draft" });
      expect(response.duplicatedContent.slug).toMatch(new RegExp(`^conteudo-${response.id}-copia-`));
      expect(response.schedule[0]).toMatchObject({ contentId: response.id * 100, taskState: "missing" });
    });
    expect(dbMocks.listPublicationContentForAdmin).toHaveBeenCalledTimes(240);
    expect(dbMocks.listPublicationContentTags).toHaveBeenCalledTimes(120);
    expect(dbMocks.listPublicationNavigationItems).toHaveBeenCalledTimes(120);
    expect(dbMocks.listPublicationLearningPathsForAdmin).toHaveBeenCalledTimes(120);
  });
});
