import { describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  createNewsletterSubscriber: vi.fn(),
  createTeamInterestLead: vi.fn(),
  createPublication: vi.fn(),
  createPublicationLearningPath: vi.fn(),
  updatePublication: vi.fn(),
  getPublicationBySlug: vi.fn(),
  getPublicationMembership: vi.fn(),
  listPublicationContent: vi.fn(),
  listPublicationLearningPaths: vi.fn(),
  listPublicationLearningPathsForAdmin: vi.fn(),
  getPublicationContentBySlug: vi.fn(),
  getPublicationLearningPathBySlug: vi.fn(),
  listPublicationsForUser: vi.fn(),
  listPublishedContent: vi.fn(),
  listPublishedContentRelations: vi.fn(),
  listPublishedLearningPaths: vi.fn(),
  getPublishedLearningPathBySlug: vi.fn(),
  listPublishedWorkflows: vi.fn(),
  getPublishedContentBySlug: vi.fn(),
  listContentForAdmin: vi.fn(),
  listContentRelationsForAdmin: vi.fn(),
  listLearningPathsForAdmin: vi.fn(),
  getContentSchedule: vi.fn().mockResolvedValue({ id: 1, scheduleCronTaskUid: null }),
  listNavigationItemsForAdmin: vi.fn(),
  createContentItem: vi.fn(),
  updateContentItem: vi.fn(),
  archiveContentItem: vi.fn(),
  archiveLearningPath: vi.fn(),
  archivePublicationLearningPath: vi.fn(),
  listTeamInterestLeads: vi.fn(),
  listNewsletterSubscribers: vi.fn(),
  listPublicNavigationItems: vi.fn(),
  updateNavigationItems: vi.fn(),
  listContentTags: vi.fn(),
  createContentTag: vi.fn(),
  serializeCatalogTags: vi.fn((value: string) => value),
  setContentScheduleTask: vi.fn(),
  createLearningPath: vi.fn(),
  updateLearningPath: vi.fn(),
  replaceContentRelations: vi.fn(),
}));
const storageMocks = vi.hoisted(() => ({ storagePut: vi.fn() }));
const heartbeatMocks = vi.hoisted(() => ({ createHeartbeatJob: vi.fn(), deleteHeartbeatJob: vi.fn() }));

vi.mock("./db", () => dbMocks);
vi.mock("./storage", () => storageMocks);
vi.mock("./_core/heartbeat", () => heartbeatMocks);

import { appRouter } from "./routers";

const workflowArtifacts = { promptContent: "", skillContent: "", toolOptions: "", tags: "", qaChecklist: "" };

const ctx = {
  user: null,
  req: { protocol: "https", headers: {} },
  res: { clearCookie: vi.fn() },
} as any;

const adminCtx = {
  ...ctx,
  user: { id: 1, openId: "admin-user", name: "Admin", email: "admin@example.com", loginMethod: "manus", role: "admin", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
} as any;

const memberCtx = {
  ...ctx,
  user: { id: 2, openId: "member-user", name: "Membro", email: "membro@example.com", loginMethod: "manus", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
} as any;

describe("public lead capture", () => {
  it("normalizes a newsletter email and persists the homepage source", async () => {
    dbMocks.createNewsletterSubscriber.mockResolvedValueOnce({ status: "created" });
    const caller = appRouter.createCaller(ctx);

    await expect(caller.newsletter.subscribe({ email: "  TESTE@EXEMPLO.COM  ", source: "homepage" })).resolves.toEqual({ status: "created" });
    expect(dbMocks.createNewsletterSubscriber).toHaveBeenCalledWith({ email: "teste@exemplo.com", source: "homepage" });
  });

  it("rejects an invalid newsletter email", async () => {
    const caller = appRouter.createCaller(ctx);
    await expect(caller.newsletter.subscribe({ email: "email-invalido", source: "homepage" })).rejects.toThrow();
  });

  it("captures the context needed for a team pilot request", async () => {
    dbMocks.createTeamInterestLead.mockResolvedValueOnce({ success: true });
    const caller = appRouter.createCaller(ctx);
    const payload = { name: "Ana Lima", email: "ana@empresa.com", company: "Empresa Exemplo", teamSize: "11-50", challenge: "Organizar reuniões" };

    await expect(caller.teams.requestContact(payload)).resolves.toEqual({ success: true });
    expect(dbMocks.createTeamInterestLead).toHaveBeenCalledWith(payload);
  });

  it("creates and lists independent publications for the current owner", async () => {
    const publication = { id: 8, name: "Blog de produto", slug: "blog-de-produto", description: "Notas de produto com pesquisa e decisões práticas." };
    dbMocks.createPublication.mockResolvedValueOnce(publication);
    dbMocks.listPublicationsForUser.mockResolvedValueOnce([{ publication, role: "owner" }]);
    const caller = appRouter.createCaller(adminCtx);
    const input = { name: "Blog de produto", slug: "blog-de-produto", description: "Notas de produto com pesquisa e decisões práticas.", logoUrl: null, coverImageUrl: null, customDomain: null, theme: null };

    await expect(caller.publications.create(input)).resolves.toEqual(publication);
    await expect(caller.publications.mine()).resolves.toEqual([{ publication, role: "owner" }]);
    expect(dbMocks.createPublication).toHaveBeenCalledWith(input, adminCtx.user.id);
    expect(dbMocks.listPublicationsForUser).toHaveBeenCalledWith(adminCtx.user.id);
  });

  it("returns only the content belonging to the requested public publication", async () => {
    const publication = { id: 9, slug: "blog-independente" };
    const content = [{ id: 31, title: "Conteúdo isolado", publicationId: 9 }];
    dbMocks.getPublicationBySlug.mockResolvedValueOnce(publication);
    dbMocks.listPublicationContent.mockResolvedValueOnce(content);

    await expect(appRouter.createCaller(ctx).publications.content({ publicationSlug: "blog-independente", type: "guide" })).resolves.toEqual(content);
    expect(dbMocks.listPublicationContent).toHaveBeenCalledWith(9, "guide", undefined);
  });

  it("enforces contextual publication roles before operating a blog", async () => {
    const publication = { id: 9, slug: "blog-independente", name: "Blog independente", description: "Uma publicação com acervo editorial isolado e próprio." };
    const menu = [
      { key: "news", status: "published", sortOrder: 10 }, { key: "guides", status: "published", sortOrder: 20 }, { key: "workflows", status: "published", sortOrder: 30 }, { key: "paths", status: "published", sortOrder: 40 }, { key: "pro", status: "published", sortOrder: 50 }, { key: "teams", status: "published", sortOrder: 60 },
    ];
    dbMocks.getPublicationMembership.mockResolvedValueOnce({ publication, role: "author" });
    await expect(appRouter.createCaller(adminCtx).publications.updateNavigation({ publicationSlug: "blog-independente", items: menu })).rejects.toThrow("permissão");

    dbMocks.getPublicationMembership.mockResolvedValueOnce(undefined);
    await expect(appRouter.createCaller(adminCtx).publications.createContent({ publicationSlug: "blog-independente", content: { type: "guide", status: "draft", title: "Conteúdo isolado", slug: "conteudo-isolado", summary: "Resumo suficiente para o teste de autorização contextual.", body: "Texto para assegurar que a criação não ultrapasse a fronteira desta publicação.", richContent: "", category: "Operações", tools: "", level: "Aplicando", duration: "5 min", artifact: "Teste", ...workflowArtifacts, featured: false } })).rejects.toThrow("permissão");
  });

  it("keeps administrative learning paths inside the selected publication", async () => {
    const publication = { id: 12, slug: "blog-de-produto", name: "Blog de produto", description: "Pesquisa e decisões de produto." };
    dbMocks.getPublicationMembership.mockResolvedValueOnce({ publication, role: "editor" });
    dbMocks.getPublicationBySlug.mockResolvedValueOnce(publication);
    dbMocks.listPublicationLearningPathsForAdmin.mockResolvedValueOnce([{ id: 41, publicationId: 12, title: "Jornada de produto", items: [] }]);
    await expect(appRouter.createCaller(adminCtx).publications.adminLearningPaths({ publicationSlug: "blog-de-produto" })).resolves.toHaveLength(1);
    expect(dbMocks.listPublicationLearningPathsForAdmin).toHaveBeenCalledWith(12);
  });

  it("exposes only public editorial content by selected type", async () => {
    dbMocks.listPublishedContent.mockResolvedValueOnce([{ id: 4, type: "news", title: "Atualização" }]);
    const caller = appRouter.createCaller(ctx);
    await expect(caller.content.list({ type: "news" })).resolves.toEqual([{ id: 4, type: "news", title: "Atualização" }]);
    expect(dbMocks.listPublishedContent).toHaveBeenCalledWith("news", undefined);
  });

  it("retrieves a published editorial item by slug", async () => {
    const workflowDetail = { id: 12, slug: "nota-editorial", status: "published", type: "workflow", promptContent: "Prompt copiável", skillContent: "# Skill", toolOptions: "Caminho mínimo", tags: "operações, reuniões", qaChecklist: "- [ ] Revisar" };
    dbMocks.getPublishedContentBySlug.mockResolvedValueOnce(workflowDetail);
    const caller = appRouter.createCaller(ctx);
    await expect(caller.content.getBySlug({ slug: "nota-editorial" })).resolves.toEqual(workflowDetail);
    expect(dbMocks.getPublishedContentBySlug).toHaveBeenCalledWith("nota-editorial");
  });

  it("lists published workflows with a category and search filter", async () => {
    dbMocks.listPublishedWorkflows.mockResolvedValueOnce([{ id: 23, type: "workflow", title: "Plano de projeto" }]);
    const caller = appRouter.createCaller(ctx);
    await expect(caller.content.workflows({ category: "Operações", query: "projeto" })).resolves.toEqual([{ id: 23, type: "workflow", title: "Plano de projeto" }]);
    expect(dbMocks.listPublishedWorkflows).toHaveBeenCalledWith({ category: "Operações", query: "projeto" });
  });

  it("stores editor images only through the admin media route with accepted image types", async () => {
    storageMocks.storagePut.mockResolvedValueOnce({ key: "editor/1/evidence_123.png", url: "/manus-storage/editor/1/evidence_123.png" });
    const adminCaller = appRouter.createCaller(adminCtx);
    const memberCaller = appRouter.createCaller(memberCtx);
    const payload = { fileName: "evidence.png", mimeType: "image/png" as const, dataBase64: Buffer.from("imagem de teste").toString("base64") };

    await expect(adminCaller.admin.media.upload(payload)).resolves.toEqual({ key: "editor/1/evidence_123.png", url: "/manus-storage/editor/1/evidence_123.png" });
    expect(storageMocks.storagePut).toHaveBeenCalledWith("editor/1/evidence.png", expect.any(Buffer), "image/png");
    await expect(memberCaller.admin.media.upload(payload)).rejects.toThrow();
    await expect(adminCaller.admin.media.upload({ ...payload, mimeType: "image/svg+xml" as any })).rejects.toThrow();
  });

  it("creates a UTC heartbeat and binds its task UID when an editor schedules publication", async () => {
    const scheduledFor = new Date(Date.now() + 10 * 60_000).toISOString();
    dbMocks.createContentItem.mockResolvedValueOnce({ success: true, id: 77 });
    heartbeatMocks.createHeartbeatJob.mockResolvedValueOnce({ taskUid: "task-content-77", nextExecutionAt: scheduledFor });
    const caller = appRouter.createCaller(adminCtx);
    const content = { type: "guide" as const, status: "scheduled" as const, title: "Guia agendado de decisões", slug: "guia-agendado-de-decisoes", summary: "Um conteúdo editorial que será publicado automaticamente no horário definido.", body: "Este corpo será publicado pelo gatilho programado depois da revisão editorial.", richContent: "", category: "Operações", tools: "", level: "Aplicando", duration: "8 min", artifact: "Decisão documentada", promptContent: "", skillContent: "", toolOptions: "", tags: "", qaChecklist: "", featured: false, scheduledFor };

    await expect(caller.admin.content.create(content)).resolves.toEqual({ success: true, id: 77 });
    expect(dbMocks.createContentItem).toHaveBeenCalledWith(expect.objectContaining({ status: "scheduled", scheduledFor: new Date(scheduledFor) }));
    expect(heartbeatMocks.createHeartbeatJob).toHaveBeenCalledWith(expect.objectContaining({ path: "/api/scheduled/publish-content", cron: expect.stringMatching(/^0 \d+ \d+ \d+ \d+ \*$/) }), expect.any(String));
    expect(dbMocks.setContentScheduleTask).toHaveBeenCalledWith(77, "task-content-77");
  });

  it("exposes only visible navigation items publicly and lets admins persist visibility and order", async () => {
    const publicMenu = [{ key: "guides", label: "Guias", href: "/guias", targetType: "route", status: "published", sortOrder: 10 }];
    const nextMenu = [
      { key: "news", status: "published", sortOrder: 10 },
      { key: "guides", status: "draft", sortOrder: 20 },
      { key: "workflows", status: "published", sortOrder: 30 },
      { key: "paths", status: "published", sortOrder: 40 },
      { key: "pro", status: "published", sortOrder: 50 },
      { key: "teams", status: "published", sortOrder: 60 },
    ];
    dbMocks.listPublicNavigationItems.mockResolvedValueOnce(publicMenu);
    dbMocks.updateNavigationItems.mockResolvedValueOnce({ success: true });

    await expect(appRouter.createCaller(ctx).navigation.list()).resolves.toEqual(publicMenu);
    await expect(appRouter.createCaller(adminCtx).admin.navigation.update(nextMenu)).resolves.toEqual({ success: true });
    expect(dbMocks.listPublicNavigationItems).toHaveBeenCalledOnce();
    expect(dbMocks.updateNavigationItems).toHaveBeenCalledWith(nextMenu);
  });

  it("protects navigation edits and rejects duplicated menu positions", async () => {
    const duplicatedOrder = [
      { key: "guides", status: "published", sortOrder: 10 },
      { key: "workflows", status: "published", sortOrder: 10 },
      { key: "news", status: "published", sortOrder: 30 },
      { key: "paths", status: "published", sortOrder: 40 },
      { key: "pro", status: "published", sortOrder: 50 },
      { key: "teams", status: "published", sortOrder: 60 },
    ];
    await expect(appRouter.createCaller(memberCtx).admin.navigation.update(duplicatedOrder)).rejects.toThrow();
    await expect(appRouter.createCaller(adminCtx).admin.navigation.update(duplicatedOrder)).rejects.toThrow();
  });

  it("allows an admin to create an editorial item", async () => {
    dbMocks.createContentItem.mockResolvedValueOnce({ success: true });
    const caller = appRouter.createCaller(adminCtx);
    const content = { type: "guide" as const, status: "draft" as const, title: "Criar uma boa ata", slug: "criar-uma-boa-ata", summary: "Transforme uma conversa em decisões claras e compartilháveis.", body: "Etapa 1: reúna as notas. Etapa 2: organize decisões e próximos passos.", richContent: "", category: "Operações", tools: "ChatGPT", level: "Começando", duration: "12 min", artifact: "Template de ata", featured: false, ...workflowArtifacts };
    await expect(caller.admin.content.create(content)).resolves.toEqual({ success: true });
    expect(dbMocks.createContentItem).toHaveBeenCalledWith({ ...content, seoTitle: null, seoDescription: null, canonicalUrl: null, socialTitle: null, socialDescription: null, socialImageUrl: null, noIndex: false });
  });

  it("allows an admin to persist the complete operational package of a workflow", async () => {
    dbMocks.createContentItem.mockResolvedValueOnce({ success: true });
    const caller = appRouter.createCaller(adminCtx);
    const workflow = {
      type: "workflow" as const,
      status: "published" as const,
      title: "Transformar reunião em plano de projeto",
      slug: "transformar-reuniao-em-plano-de-projeto",
      summary: "Converta uma reunião em marcos, riscos, donos e próximos passos verificáveis.",
      body: "Passo a passo para extrair decisões, validar responsáveis e produzir um plano que a equipe pode revisar.",
      richContent: "",
      category: "Operações e Projetos",
      tools: "ChatGPT, Claude, Assistente interno da empresa",
      level: "Aplicando",
      duration: "30 min",
      artifact: "Plano de projeto",
      promptContent: "Use as notas da reunião abaixo e separe fatos, hipóteses, riscos e pendências antes de criar o plano.",
      skillContent: "# Skill\n\n## Revisão humana\nValide donos, datas e riscos antes de publicar o plano.",
      toolOptions: "Caminho mínimo: IA e documento. Caminho integrado: IA, transcrição, workspace e automação.",
      tags: "reuniões, projetos, operações",
      qaChecklist: "- [ ] Donos confirmados\n- [ ] Riscos revisados",
      featured: true,
    };
    await expect(caller.admin.content.create(workflow)).resolves.toEqual({ success: true });
    expect(dbMocks.createContentItem).toHaveBeenCalledWith({ ...workflow, seoTitle: null, seoDescription: null, canonicalUrl: null, socialTitle: null, socialDescription: null, socialImageUrl: null, noIndex: false });
  });

  it("allows an admin to update and archive editorial content", async () => {
    dbMocks.updateContentItem.mockResolvedValueOnce({ success: true });
    dbMocks.archiveContentItem.mockResolvedValueOnce({ success: true });
    const caller = appRouter.createCaller(adminCtx);
    const content = { type: "news" as const, status: "published" as const, title: "Uma atualização útil", slug: "uma-atualizacao-util", summary: "Uma atualização explicada pelo impacto concreto no trabalho.", body: "Contexto, impacto e uma ação recomendada para colocar em prática.", richContent: "", category: "Atualizações", tools: "", level: "Começando", duration: "5 min", artifact: "Leitura", featured: true, ...workflowArtifacts };

    await expect(caller.admin.content.update({ id: 8, content })).resolves.toEqual({ success: true });
    await expect(caller.admin.content.archive({ id: 8 })).resolves.toEqual({ success: true });
    expect(dbMocks.updateContentItem).toHaveBeenCalledWith(8, { ...content, seoTitle: null, seoDescription: null, canonicalUrl: null, socialTitle: null, socialDescription: null, socialImageUrl: null, noIndex: false });
    expect(dbMocks.archiveContentItem).toHaveBeenCalledWith(8);
  });

  it("allows an admin to update every operational artifact of a workflow", async () => {
    dbMocks.updateContentItem.mockResolvedValueOnce({ success: true });
    const caller = appRouter.createCaller(adminCtx);
    const workflow = {
      type: "workflow" as const,
      status: "draft" as const,
      title: "Revisar qualidade operacional",
      slug: "revisar-qualidade-operacional",
      summary: "Revise um processo com critérios claros, registro de evidências e ação corretiva.",
      body: "Siga as etapas do processo, registre evidências e encaminhe exceções para validação humana.",
      richContent: "",
      category: "Operações e Projetos",
      tools: "ChatGPT, Claude, Gemini",
      level: "Aplicando",
      duration: "20 min",
      artifact: "Checklist revisado",
      promptContent: "Organize as evidências e apresente lacunas antes de recomendar uma ação.",
      skillContent: "# Skill\n\n## Critérios\nRegistre a versão, a evidência e o responsável pela revisão.",
      toolOptions: "Caminho mínimo: IA e checklist. Caminho integrado: IA, base de processos e workspace.",
      tags: "processos, qualidade, operações",
      qaChecklist: "- [ ] Evidência registrada\n- [ ] Responsável confirmado",
      featured: false,
    };
    await expect(caller.admin.content.update({ id: 91, content: workflow })).resolves.toEqual({ success: true });
    expect(dbMocks.updateContentItem).toHaveBeenCalledWith(91, { ...workflow, seoTitle: null, seoDescription: null, canonicalUrl: null, socialTitle: null, socialDescription: null, socialImageUrl: null, noIndex: false });
  });

  it("rejects non-admin and invalid update or archive requests", async () => {
    const adminCaller = appRouter.createCaller(adminCtx);
    const memberCaller = appRouter.createCaller(memberCtx);
    const valid = {
      type: "workflow" as const,
      status: "draft" as const,
      title: "Atualizar documentação operacional",
      slug: "atualizar-documentacao-operacional",
      summary: "Atualize uma documentação com critérios, decisões, evidências e uma revisão humana claramente atribuída.",
      body: "Revise as entradas, registre as mudanças e encaminhe as exceções para o responsável validar antes da publicação.",
      richContent: "",
      category: "Operações e Projetos",
      tools: "ChatGPT",
      level: "Aplicando",
      duration: "15 min",
      artifact: "Documento revisado",
      featured: false,
      ...workflowArtifacts,
    };
    const invalid = { ...valid, title: "curto", slug: "slug invalido", summary: "curto", body: "curto" };

    await expect(memberCaller.admin.content.update({ id: 18, content: valid })).rejects.toThrow();
    await expect(memberCaller.admin.content.archive({ id: 18 })).rejects.toThrow();
    await expect(adminCaller.admin.content.update({ id: 18, content: invalid })).rejects.toThrow();
    await expect(adminCaller.admin.content.archive({ id: 0 })).rejects.toThrow();
  });

  it("returns editorial and contact context in the administrative dashboard", async () => {
    dbMocks.listContentForAdmin.mockResolvedValueOnce([{ id: 1, title: "Nota" }]);
    dbMocks.listTeamInterestLeads.mockResolvedValueOnce([{ id: 2, company: "Equipe exemplo" }]);
    dbMocks.listNewsletterSubscribers.mockResolvedValueOnce([{ id: 3, email: "leitor@exemplo.com" }]);
    const caller = appRouter.createCaller(adminCtx);

    await expect(caller.admin.dashboard()).resolves.toEqual({
      content: [{ id: 1, title: "Nota" }],
      teamLeads: [{ id: 2, company: "Equipe exemplo" }],
      subscribers: [{ id: 3, email: "leitor@exemplo.com" }],
    });
  });

  it("returns each administrative contact list through a protected route", async () => {
    dbMocks.listTeamInterestLeads.mockResolvedValueOnce([{ id: 14, company: "Time A" }]);
    dbMocks.listNewsletterSubscribers.mockResolvedValueOnce([{ id: 15, email: "atualizacoes@exemplo.com" }]);
    const caller = appRouter.createCaller(adminCtx);

    await expect(caller.admin.leads.teams()).resolves.toEqual([{ id: 14, company: "Time A" }]);
    await expect(caller.admin.leads.updates()).resolves.toEqual([{ id: 15, email: "atualizacoes@exemplo.com" }]);
  });

  it("rejects invalid editorial data and non-admin publication attempts", async () => {
    const adminCaller = appRouter.createCaller(adminCtx);
    const memberCaller = appRouter.createCaller(memberCtx);
    const invalid = { type: "news" as const, status: "draft" as const, title: "curto", slug: "slug invalido", summary: "curto", body: "curto", richContent: "", category: "x", tools: "", level: "x", duration: "x", artifact: "x", featured: false, ...workflowArtifacts };
    const valid = { type: "news" as const, status: "draft" as const, title: "Uma News com título válido", slug: "uma-news-com-titulo-valido", summary: "Resumo editorial com contexto suficiente para publicação.", body: "Corpo editorial com conteúdo suficiente para atender a validação definida.", richContent: "", category: "Atualizações", tools: "", level: "Começando", duration: "5 min", artifact: "Leitura", featured: false, ...workflowArtifacts };

    await expect(adminCaller.admin.content.create(invalid)).rejects.toThrow();
    await expect(memberCaller.admin.content.create(valid)).rejects.toThrow();
  });
});
