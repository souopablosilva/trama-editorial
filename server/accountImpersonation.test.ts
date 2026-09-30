import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  getAccountBySlug: vi.fn(),
  getAccountMembership: vi.fn(),
  getActiveAccountImpersonation: vi.fn(),
  getActiveAccountImpersonationForAccountSlug: vi.fn(),
  getActiveAccountImpersonationForPublicationSlug: vi.fn(),
  getActiveImpersonationForUser: vi.fn(),
  startAccountImpersonation: vi.fn(),
  stopAccountImpersonation: vi.fn(),
  getAccountLicense: vi.fn(),
  listAccountPublications: vi.fn(),
  listAccountMembers: vi.fn(),
  listAccountAuditEvents: vi.fn(),
  getPublicationMembership: vi.fn(),
  getPublicationBySlug: vi.fn(),
  listPublicationContentForAdmin: vi.fn(),
  getPublicationContentBySlug: vi.fn(),
  requestAccountDeletion: vi.fn(),
}));

vi.mock("./db", () => dbMocks);

import { appRouter } from "./routers";

const adminUser = { id: 1, openId: "platform-admin", email: "admin@trama.test", emailVerifiedAt: new Date(), name: "Admin", role: "admin", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() };
const regularUser = { ...adminUser, id: 2, openId: "regular-user", role: "user" };
const adminContext = { user: adminUser, req: { protocol: "https", headers: {} }, res: { cookie: vi.fn(), clearCookie: vi.fn() } } as any;
const regularContext = { ...adminContext, user: regularUser } as any;

const activeImpersonationRow = { id: 9, accountId: 4, actorUserId: 1, startedAt: new Date(), endedAt: null };

describe("acesso de suporte auditado às contas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbMocks.getAccountBySlug.mockResolvedValue({ id: 4, name: "Estúdio", slug: "estudio", status: "active" });
    dbMocks.getAccountMembership.mockResolvedValue(undefined);
    dbMocks.getActiveAccountImpersonation.mockResolvedValue(undefined);
    dbMocks.getActiveAccountImpersonationForAccountSlug.mockResolvedValue(undefined);
    dbMocks.getActiveAccountImpersonationForPublicationSlug.mockResolvedValue(undefined);
    dbMocks.getActiveImpersonationForUser.mockResolvedValue(undefined);
    dbMocks.getAccountLicense.mockResolvedValue({ accountId: 4, plan: "studio", status: "active", publicationLimit: 3, seatLimit: 5 });
    dbMocks.listAccountPublications.mockResolvedValue([{ id: 12, slug: "revista" }]);
    dbMocks.listAccountMembers.mockResolvedValue([{ member: { role: "owner" }, user: { id: 7, name: "Owner", email: "owner@trama.test" } }]);
    dbMocks.listAccountAuditEvents.mockResolvedValue([]);
    dbMocks.getPublicationMembership.mockResolvedValue(undefined);
    dbMocks.getPublicationBySlug.mockResolvedValue({ id: 12, accountId: 4, slug: "revista", name: "Revista" });
  });

  it("nega a superadmin sem impersonação ativa no painel da conta", async () => {
    await expect(appRouter.createCaller(adminContext).accounts.getBySlug({ accountSlug: "estudio" })).rejects.toThrow("Você não tem acesso a esta conta.");
    expect(dbMocks.listAccountMembers).not.toHaveBeenCalled();
  });

  it("permite a superadmin com impersonação ativa e expõe o papel efetivo", async () => {
    dbMocks.getActiveAccountImpersonation.mockResolvedValue(activeImpersonationRow);

    const bundle = await appRouter.createCaller(adminContext).accounts.getBySlug({ accountSlug: "estudio" });

    expect(bundle).toMatchObject({ impersonating: true, role: "admin", isOperational: true });
    expect(bundle?.publications).toHaveLength(1);
    expect(bundle?.members).toHaveLength(1);
    expect(dbMocks.listAccountAuditEvents).toHaveBeenCalledWith(4, 40);
  });

  it("mantém o acesso de suporte enxergando conta suspensa", async () => {
    dbMocks.getAccountBySlug.mockResolvedValue({ id: 4, name: "Estúdio", slug: "estudio", status: "suspended" });
    dbMocks.getActiveAccountImpersonation.mockResolvedValue(activeImpersonationRow);

    const bundle = await appRouter.createCaller(adminContext).accounts.getBySlug({ accountSlug: "estudio" });

    expect(bundle).toMatchObject({ impersonating: true, isOperational: false, operationalBlock: "account_status" });
    expect(bundle?.publications).toHaveLength(1);
  });

  it("mantém o acesso normal de membro da conta", async () => {
    dbMocks.getAccountMembership.mockResolvedValue({ account: { id: 4 }, role: "owner" });

    const bundle = await appRouter.createCaller(regularContext).accounts.getBySlug({ accountSlug: "estudio" });

    expect(bundle).toMatchObject({ impersonating: false, role: "owner" });
    expect(dbMocks.getActiveAccountImpersonation).not.toHaveBeenCalled();
  });

  it("inicia a impersonação pela superadmin e grava auditoria", async () => {
    dbMocks.startAccountImpersonation.mockResolvedValue(undefined);

    await expect(appRouter.createCaller(adminContext).accounts.impersonate({ accountSlug: "estudio" })).resolves.toEqual({ accountSlug: "estudio" });
    expect(dbMocks.startAccountImpersonation).toHaveBeenCalledWith({ accountId: 4, actorUserId: 1 });
  });

  it("recusa iniciar impersonação para não-admin", async () => {
    await expect(appRouter.createCaller(regularContext).accounts.impersonate({ accountSlug: "estudio" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(dbMocks.startAccountImpersonation).not.toHaveBeenCalled();
  });

  it("encerra a impersonação e devolve os endereços afetados", async () => {
    dbMocks.stopAccountImpersonation.mockResolvedValue(["estudio"]);

    await expect(appRouter.createCaller(adminContext).accounts.stopImpersonation()).resolves.toEqual({ accountSlugs: ["estudio"] });
    expect(dbMocks.stopAccountImpersonation).toHaveBeenCalledWith(1);
  });

  it("expõe a impersonação ativa no auth.me somente para superadmin", async () => {
    dbMocks.getActiveImpersonationForUser.mockResolvedValue({ impersonation: activeImpersonationRow, account: { id: 4, name: "Estúdio", slug: "estudio" } });

    const me = await appRouter.createCaller(adminContext).auth.me();
    expect(me).toMatchObject({ activeImpersonation: { accountSlug: "estudio", accountName: "Estúdio", startedAt: activeImpersonationRow.startedAt } });

    dbMocks.getActiveImpersonationForUser.mockResolvedValue(undefined);
    await expect(appRouter.createCaller(adminContext).auth.me()).resolves.toMatchObject({ activeImpersonation: null });
    await expect(appRouter.createCaller(regularContext).auth.me()).resolves.toMatchObject({ activeImpersonation: null });
    expect(dbMocks.getActiveImpersonationForUser).toHaveBeenCalledTimes(2);
    expect(dbMocks.getActiveImpersonationForUser).toHaveBeenCalledWith(1);
  });

  it("libera o workspace da publicação com impersonação ativa na conta", async () => {
    dbMocks.getActiveAccountImpersonationForPublicationSlug.mockResolvedValue(activeImpersonationRow);
    dbMocks.listPublicationContentForAdmin.mockResolvedValue([{ id: 30, title: "Rascunho" }]);

    const content = await appRouter.createCaller(adminContext).publications.adminContent({ publicationSlug: "revista" });
    expect(content).toHaveLength(1);
  });

  it("libera o conteúdo de membros com impersonação ativa na conta", async () => {
    dbMocks.getActiveAccountImpersonationForPublicationSlug.mockResolvedValue(activeImpersonationRow);
    dbMocks.getPublicationContentBySlug.mockResolvedValue({ id: 31, title: "Conteúdo Pro" });

    const content = await appRouter.createCaller(adminContext).publications.contentBySlug({ publicationSlug: "revista", slug: "conteudo-pro" });
    expect(content).toMatchObject({ id: 31 });
    expect(dbMocks.getPublicationContentBySlug).toHaveBeenCalledWith(12, "conteudo-pro", 1, true);
  });

  it("mantém ações exclusivas de proprietária bloqueadas sob impersonação", async () => {
    dbMocks.getActiveAccountImpersonationForAccountSlug.mockResolvedValue(activeImpersonationRow);

    await expect(appRouter.createCaller(adminContext).accounts.requestDeletion({ accountSlug: "estudio", confirmation: "estudio" })).rejects.toThrow("Você não tem permissão para operar esta conta.");
    expect(dbMocks.requestAccountDeletion).not.toHaveBeenCalled();
  });

  it("nega workspace da publicação quando a impersonação expirou", async () => {
    await expect(appRouter.createCaller(adminContext).publications.adminContent({ publicationSlug: "revista" })).rejects.toThrow("Você não tem permissão para operar esta publicação.");
    expect(dbMocks.listPublicationContentForAdmin).not.toHaveBeenCalled();
  });
});
