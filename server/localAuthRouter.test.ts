import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  getUserByEmail: vi.fn(),
  getOrCreateLocalUser: vi.fn(),
  createAccount: vi.fn(),
  createAccountInvitation: vi.fn(),
  getAccountInvitationByToken: vi.fn(),
  acceptAccountInvitation: vi.fn(),
  markAccountInvitationDelivered: vi.fn(),
  createPasswordResetToken: vi.fn(),
  getPasswordResetByToken: vi.fn(),
  markPasswordResetDelivered: vi.fn(),
  resetLocalUserPassword: vi.fn(),
}));
const authMocks = vi.hoisted(() => ({ createLocalSessionToken: vi.fn(), hashPassword: vi.fn(), verifyPassword: vi.fn() }));
const emailMocks = vi.hoisted(() => ({ sendAccountInvitationEmail: vi.fn(), sendPasswordResetEmail: vi.fn() }));

vi.mock("./db", () => dbMocks);
vi.mock("./localAuth", () => authMocks);
vi.mock("./invitationEmail", () => emailMocks);

import { appRouter } from "./routers";

const activeUser = { id: 7, openId: "local-admin", email: "admin@trama.test", name: "Admin", role: "admin", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() };
function context(user: any = null) {
  const cookies: any[] = [];
  return { ctx: { user, req: { protocol: "https", headers: {} }, res: { cookie: (...args: any[]) => cookies.push(args), clearCookie: vi.fn() } } as any, cookies };
}

describe("contratos de acesso local", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMocks.verifyPassword.mockResolvedValue(true);
    authMocks.createLocalSessionToken.mockResolvedValue("local-session");
    authMocks.hashPassword.mockResolvedValue("password-hash");
  });

  it("cria uma sessão local para credenciais válidas", async () => {
    dbMocks.getUserByEmail.mockResolvedValue(activeUser);
    const { ctx, cookies } = context();

    const result = await appRouter.createCaller(ctx).auth.login({ email: "admin@trama.test", password: "uma-senha-local-segura" });

    expect(result.user).toEqual(activeUser);
    expect(authMocks.verifyPassword).toHaveBeenCalledWith("uma-senha-local-segura", activeUser.passwordHash);
    expect(cookies[0][0]).toBe("app_session_id");
    expect(cookies[0][1]).toBe("local-session");
  });

  it("responde de forma genérica e entrega instruções para uma conta existente", async () => {
    const expiresAt = new Date("2030-01-01T12:00:00Z");
    dbMocks.createPasswordResetToken.mockResolvedValue({ reset: { id: 17, expiresAt }, token: "r".repeat(43), user: { ...activeUser, email: "pessoa@trama.test" } });
    emailMocks.sendPasswordResetEmail.mockResolvedValue({ status: "sent", id: "email-reset-17" });
    const { ctx } = context();

    const result = await appRouter.createCaller(ctx).auth.requestPasswordReset({ email: "pessoa@trama.test", language: "pt-BR" });

    expect(result).toEqual({ accepted: true });
    expect(emailMocks.sendPasswordResetEmail).toHaveBeenCalledWith(expect.objectContaining({ resetId: 17, recipientEmail: "pessoa@trama.test", language: "pt-BR" }));
    expect(dbMocks.markPasswordResetDelivered).toHaveBeenCalledWith(17, "email-reset-17");
  });

  it("não revela se o e-mail informado não possui uma conta", async () => {
    dbMocks.createPasswordResetToken.mockResolvedValue(undefined);
    const { ctx } = context();

    await expect(appRouter.createCaller(ctx).auth.requestPasswordReset({ email: "nao-existe@trama.test", language: "en-US" })).resolves.toEqual({ accepted: true });
    expect(emailMocks.sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it("troca a senha pelo token e inicia uma nova sessão", async () => {
    dbMocks.resetLocalUserPassword.mockResolvedValue(activeUser);
    const { ctx, cookies } = context();

    const result = await appRouter.createCaller(ctx).auth.resetPassword({ token: "r".repeat(43), password: "uma-senha-nova-segura" });

    expect(result.user).toEqual(activeUser);
    expect(authMocks.hashPassword).toHaveBeenCalledWith("uma-senha-nova-segura");
    expect(dbMocks.resetLocalUserPassword).toHaveBeenCalledWith("r".repeat(43), "password-hash");
    expect(cookies[0][1]).toBe("local-session");
  });

  it("aceita um convite uma única vez e inicia a sessão local", async () => {
    dbMocks.acceptAccountInvitation.mockResolvedValue({ user: activeUser, account: { slug: "cliente" } });
    const { ctx, cookies } = context();

    const result = await appRouter.createCaller(ctx).auth.acceptInvitation({ token: "t".repeat(43), name: "Pessoa convidada", password: "uma-senha-local-segura" });

    expect(result.accountSlug).toBe("cliente");
    expect(dbMocks.acceptAccountInvitation).toHaveBeenCalledWith("t".repeat(43), "password-hash", "Pessoa convidada");
    expect(cookies[0][1]).toBe("local-session");
  });

  it("provisiona uma proprietária sem senha e tenta entregar o convite de conta", async () => {
    const pendingOwner = { id: 19, email: "owner@cliente.test", passwordHash: null };
    dbMocks.getUserByEmail.mockResolvedValue(undefined);
    dbMocks.getOrCreateLocalUser.mockResolvedValue(pendingOwner);
    dbMocks.createAccount.mockResolvedValue({ id: 41, name: "Cliente", slug: "cliente" });
    dbMocks.createAccountInvitation.mockResolvedValue({ invitation: { id: 81, email: pendingOwner.email }, token: "invite-token" });
    emailMocks.sendAccountInvitationEmail.mockResolvedValue({ status: "not_configured" });
    const { ctx } = context(activeUser);

    const result = await appRouter.createCaller(ctx).accounts.create({ name: "Cliente", slug: "cliente", ownerEmail: pendingOwner.email });

    expect(dbMocks.createAccount).toHaveBeenCalledWith(expect.objectContaining({ name: "Cliente", slug: "cliente" }), pendingOwner.id, activeUser.id);
    expect(dbMocks.createAccountInvitation).toHaveBeenCalledWith(expect.objectContaining({ accountId: 41, email: pendingOwner.email, role: "owner", invitedByUserId: activeUser.id }));
    expect(result.invitationDelivery).toEqual({ status: "not_configured" });
  });
});
