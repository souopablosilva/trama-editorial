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
  createFreeAccountSignup: vi.fn(),
  createEmailVerificationToken: vi.fn(),
  getEmailVerificationByToken: vi.fn(),
  verifyUserEmail: vi.fn(),
  markEmailVerificationDelivered: vi.fn(),
  listAccountsForUser: vi.fn(),
  createPlatformUser: vi.fn(),
}));
const authMocks = vi.hoisted(() => ({ createLocalSessionToken: vi.fn(), hashPassword: vi.fn(), verifyPassword: vi.fn() }));
const emailMocks = vi.hoisted(() => ({ sendAccountInvitationEmail: vi.fn(), sendAccountAccessGrantedEmail: vi.fn(), sendPasswordResetEmail: vi.fn(), sendEmailVerificationEmail: vi.fn() }));
const abuseMocks = vi.hoisted(() => ({ consumeTransactionalEmailQuota: vi.fn(), getRequestIp: vi.fn() }));
const turnstileMocks = vi.hoisted(() => ({ verifyTurnstileRequest: vi.fn() }));

vi.mock("./db", () => dbMocks);
vi.mock("./localAuth", () => authMocks);
vi.mock("./invitationEmail", () => emailMocks);
vi.mock("./emailAbuseProtection", () => abuseMocks);
vi.mock("./turnstile", () => turnstileMocks);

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
    abuseMocks.getRequestIp.mockReturnValue("203.0.113.10");
    abuseMocks.consumeTransactionalEmailQuota.mockResolvedValue(true);
    turnstileMocks.verifyTurnstileRequest.mockResolvedValue({ configured: true, success: true });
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

  it("permite o escopo da plataforma somente para superadministradores", async () => {
    dbMocks.getUserByEmail.mockResolvedValue(activeUser);
    const { ctx, cookies } = context();

    const result = await appRouter.createCaller(ctx).auth.login({ email: "admin@trama.test", password: "uma-senha-local-segura", scope: "platform" });

    expect(result.user.role).toBe("admin");
    expect(cookies[0][1]).toBe("local-session");
  });

  it("recusa o escopo da plataforma para uma conta comum sem criar sessão", async () => {
    dbMocks.getUserByEmail.mockResolvedValue({ ...activeUser, role: "user" });
    const { ctx, cookies } = context();

    await expect(appRouter.createCaller(ctx).auth.login({ email: "pessoa@trama.test", password: "uma-senha-local-segura", scope: "platform" })).rejects.toThrow("administração da plataforma");
    expect(cookies).toHaveLength(0);
    expect(authMocks.createLocalSessionToken).not.toHaveBeenCalled();
  });

  it("cria uma conta free, envia a verificação e inicia a sessão", async () => {
    const verification = { id: 31, expiresAt: new Date("2030-01-01T12:00:00Z") };
    const account = { id: 41, name: "Meu estúdio", slug: "meu-estudio" };
    dbMocks.createFreeAccountSignup.mockResolvedValue({ user: activeUser, account, verification, token: "v".repeat(43) });
    emailMocks.sendEmailVerificationEmail.mockResolvedValue({ status: "sent", id: "email-verification-31" });
    const { ctx, cookies } = context();

    const result = await appRouter.createCaller(ctx).auth.signup({ name: "Pessoa", email: "pessoa@trama.test", password: "uma-senha-local-segura", accountName: "Meu estúdio", accountSlug: "meu-estudio", language: "pt-BR", challengeToken: "signup-challenge" });

    expect(dbMocks.createFreeAccountSignup).toHaveBeenCalledWith(expect.objectContaining({ accountSlug: "meu-estudio", passwordHash: "password-hash" }));
    expect(turnstileMocks.verifyTurnstileRequest).toHaveBeenCalledWith(ctx.req, "signup-challenge", "signup");
    expect(emailMocks.sendEmailVerificationEmail).toHaveBeenCalledWith(expect.objectContaining({ verificationId: 31, recipientEmail: activeUser.email, language: "pt-BR" }));
    expect(dbMocks.markEmailVerificationDelivered).toHaveBeenCalledWith(31, "email-verification-31");
    expect(result.account).toEqual(account);
    expect(cookies[0][1]).toBe("local-session");
  });

  it("confirma o e-mail e retorna o portfólio da pessoa", async () => {
    dbMocks.verifyUserEmail.mockResolvedValue({ ...activeUser, emailVerifiedAt: new Date() });
    dbMocks.listAccountsForUser.mockResolvedValue([{ account: { slug: "meu-estudio" } }]);
    const { ctx, cookies } = context();

    const result = await appRouter.createCaller(ctx).auth.verifyEmail({ token: "v".repeat(43) });

    expect(dbMocks.verifyUserEmail).toHaveBeenCalledWith("v".repeat(43));
    expect(result.accountSlug).toBe("meu-estudio");
    expect(cookies[0][1]).toBe("local-session");
  });

  it("responde de forma genérica e entrega instruções para uma conta existente", async () => {
    const expiresAt = new Date("2030-01-01T12:00:00Z");
    dbMocks.createPasswordResetToken.mockResolvedValue({ reset: { id: 17, expiresAt }, token: "r".repeat(43), user: { ...activeUser, email: "pessoa@trama.test" } });
    emailMocks.sendPasswordResetEmail.mockResolvedValue({ status: "sent", id: "email-reset-17" });
    const { ctx } = context();

    const result = await appRouter.createCaller(ctx).auth.requestPasswordReset({ email: "pessoa@trama.test", language: "pt-BR", challengeToken: "reset-challenge" });

    expect(result).toEqual({ accepted: true });
    expect(turnstileMocks.verifyTurnstileRequest).toHaveBeenCalledWith(ctx.req, "reset-challenge", "password-reset");
    expect(emailMocks.sendPasswordResetEmail).toHaveBeenCalledWith(expect.objectContaining({ resetId: 17, recipientEmail: "pessoa@trama.test", language: "pt-BR" }));
    expect(dbMocks.markPasswordResetDelivered).toHaveBeenCalledWith(17, "email-reset-17");
  });

  it("não revela se o e-mail informado não possui uma conta", async () => {
    dbMocks.createPasswordResetToken.mockResolvedValue(undefined);
    const { ctx } = context();

    await expect(appRouter.createCaller(ctx).auth.requestPasswordReset({ email: "nao-existe@trama.test", language: "en-US" })).resolves.toEqual({ accepted: true });
    expect(emailMocks.sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it("silencia pedidos de recuperação acima da quota sem revelar a conta", async () => {
    abuseMocks.consumeTransactionalEmailQuota.mockResolvedValue(false);
    const { ctx } = context();

    await expect(appRouter.createCaller(ctx).auth.requestPasswordReset({ email: "pessoa@trama.test", language: "pt-BR" })).resolves.toEqual({ accepted: true });

    expect(dbMocks.createPasswordResetToken).not.toHaveBeenCalled();
    expect(emailMocks.sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it("recusa cadastro acima da quota antes de criar a conta ou enviar e-mail", async () => {
    abuseMocks.consumeTransactionalEmailQuota.mockResolvedValue(false);
    const { ctx } = context();

    await expect(appRouter.createCaller(ctx).auth.signup({ name: "Pessoa", email: "pessoa@trama.test", password: "uma-senha-local-segura", accountName: "Meu estúdio", accountSlug: "meu-estudio", language: "pt-BR" })).rejects.toMatchObject({ code: "TOO_MANY_REQUESTS" });

    expect(dbMocks.createFreeAccountSignup).not.toHaveBeenCalled();
    expect(emailMocks.sendEmailVerificationEmail).not.toHaveBeenCalled();
  });

  it("não gera um novo token ao limitar o reenvio de verificação", async () => {
    abuseMocks.consumeTransactionalEmailQuota.mockResolvedValue(false);
    const { ctx } = context(activeUser);

    await expect(appRouter.createCaller(ctx).auth.resendEmailVerification({ language: "pt-BR" })).resolves.toEqual({ accepted: true, status: "rate_limited" });

    expect(dbMocks.createEmailVerificationToken).not.toHaveBeenCalled();
    expect(emailMocks.sendEmailVerificationEmail).not.toHaveBeenCalled();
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
    expect(result.invitationDelivery).toEqual({ kind: "invitation", status: "not_configured" });
  });

  it("notifica proprietária existente com senha sem criar convite", async () => {
    const existingOwner = { id: 20, email: "owner@cliente.test", passwordHash: "hash-existente" };
    dbMocks.getUserByEmail.mockResolvedValue(existingOwner);
    dbMocks.createAccount.mockResolvedValue({ id: 42, name: "Cliente", slug: "cliente" });
    emailMocks.sendAccountAccessGrantedEmail.mockResolvedValue({ status: "sent", id: "email-access-1" });
    const { ctx } = context(activeUser);

    const result = await appRouter.createCaller(ctx).accounts.create({ name: "Cliente", slug: "cliente", ownerEmail: existingOwner.email });

    expect(dbMocks.createAccount).toHaveBeenCalledWith(expect.objectContaining({ name: "Cliente", slug: "cliente" }), existingOwner.id, activeUser.id);
    expect(dbMocks.createAccountInvitation).not.toHaveBeenCalled();
    expect(emailMocks.sendAccountAccessGrantedEmail).toHaveBeenCalledWith(expect.objectContaining({ accountId: 42, recipientEmail: existingOwner.email, accountName: "Cliente", role: "owner" }));
    expect(result.invitationDelivery).toEqual({ kind: "access_granted", status: "sent" });
  });

  it("cria usuário da plataforma e envia ativação sem definir senha", async () => {
    dbMocks.createPlatformUser.mockResolvedValue({ id: 77, name: "Ana Souza", email: "ana@trama.test", role: "support", activationPending: true });
    dbMocks.createPasswordResetToken.mockResolvedValue({ reset: { id: 55, expiresAt: new Date("2030-01-08T12:00:00.000Z") }, token: "activation-token", user: { id: 77, email: "ana@trama.test" } });
    emailMocks.sendPasswordResetEmail.mockResolvedValue({ status: "sent", id: "email-activation-1" });
    const { ctx } = context(activeUser);

    const result = await appRouter.createCaller(ctx).platform.createUser({ name: "Ana Souza", email: "ana@trama.test", role: "support" });

    expect(dbMocks.createPlatformUser).toHaveBeenCalledWith({ name: "Ana Souza", email: "ana@trama.test", role: "support" });
    expect(dbMocks.createPasswordResetToken).toHaveBeenCalledWith("ana@trama.test", "pt-BR", { allowPasswordless: true, durationMs: 7 * 24 * 60 * 60 * 1000 });
    expect(emailMocks.sendPasswordResetEmail).toHaveBeenCalledWith(expect.objectContaining({ resetId: 55, token: "activation-token", recipientEmail: "ana@trama.test", language: "pt-BR" }));
    expect(dbMocks.markPasswordResetDelivered).toHaveBeenCalledWith(55, "email-activation-1");
    expect(result.activationDelivery).toEqual({ status: "sent" });
  });
});
