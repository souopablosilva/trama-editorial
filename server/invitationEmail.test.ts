import { beforeEach, describe, expect, it, vi } from "vitest";
import { ENV } from "./_core/env";

const send = vi.fn();
const dbMocks = vi.hoisted(() => ({ isEmailSuppressed: vi.fn() }));
vi.mock("resend", () => ({ Resend: vi.fn(() => ({ emails: { send } })) }));
vi.mock("./db", () => dbMocks);

import { buildAccountAccessGrantedEmail, buildAccountInvitationEmail, buildEmailVerificationEmail, buildPasswordResetEmail, sendAccountInvitationEmail, sendEmailVerificationEmail, sendPasswordResetEmail } from "./invitationEmail";

describe("entrega de convite pela Resend", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ENV.resendApiKey = "re_test_key";
    ENV.appUrl = "https://trama.example";
    ENV.resendTestMode = true;
    ENV.resendTestRecipientEmail = "dona@resend.test";
    ENV.resendFromEmail = "Trama <convites@trama.example>";
    dbMocks.isEmailSuppressed.mockResolvedValue(false);
  });

  it("recusa entrega de teste para endereço diferente da conta Resend", async () => {
    await expect(sendAccountInvitationEmail({ invitationId: 1, token: "token", recipientEmail: "cliente@example.com", accountName: "Cliente", expiresAt: new Date("2030-01-01T12:00:00Z") })).resolves.toEqual({ status: "test_recipient_required" });
    expect(send).not.toHaveBeenCalled();
  });

  it("usa o remetente oficial de teste para o e-mail autorizado", async () => {
    send.mockResolvedValue({ data: { id: "email_123" }, error: null });
    const result = await sendAccountInvitationEmail({ invitationId: 1, token: "token", recipientEmail: "dona@resend.test", accountName: "Cliente", expiresAt: new Date("2030-01-01T12:00:00Z") });

    expect(result).toEqual({ status: "sent", id: "email_123" });
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ from: "onboarding@resend.dev", to: "dona@resend.test" }), { idempotencyKey: expect.stringMatching(/^account-invite\/1\/[a-f0-9]{16}$/) });
    expect(send.mock.calls[0]?.[0]).toEqual(expect.objectContaining({ text: expect.stringContaining("https://trama.example/accept-invitation?token=token") }));
  });

  it("envia o link de recuperação em português", async () => {
    send.mockResolvedValue({ data: { id: "email_reset_123" }, error: null });
    const result = await sendPasswordResetEmail({ resetId: 17, token: "reset-token", recipientEmail: "dona@resend.test", expiresAt: new Date("2030-01-01T12:00:00Z"), language: "pt-BR" });

    expect(result).toEqual({ status: "sent", id: "email_reset_123" });
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ subject: "Redefina sua senha · Trama Editorial", text: expect.stringContaining("https://trama.example/reset-password?token=reset-token") }), { idempotencyKey: expect.stringMatching(/^password-reset\/17\/[a-f0-9]{16}$/) });
  });

  it("gera chaves de idempotência distintas para tokens diferentes", async () => {
    send.mockResolvedValue({ data: { id: "email_a" }, error: null });
    await sendPasswordResetEmail({ resetId: 17, token: "reset-token-a", recipientEmail: "dona@resend.test", expiresAt: new Date("2030-01-01T12:00:00Z"), language: "pt-BR" });
    await sendPasswordResetEmail({ resetId: 17, token: "reset-token-b", recipientEmail: "dona@resend.test", expiresAt: new Date("2030-01-01T12:00:00Z"), language: "pt-BR" });

    const [first, second] = send.mock.calls.map(call => call[1].idempotencyKey);
    expect(first).not.toBe(second);
    expect(first).toMatch(/^password-reset\/17\//);
  });

  it("envia a variante de primeira senha quando a conta ainda não tem senha", async () => {
    send.mockResolvedValue({ data: { id: "email_first" }, error: null });
    const result = await sendPasswordResetEmail({ resetId: 20, token: "first-token", recipientEmail: "dona@resend.test", expiresAt: new Date("2030-01-01T12:00:00Z"), language: "pt-BR", firstPassword: true });

    expect(result).toEqual({ status: "sent", id: "email_first" });
    expect(send.mock.calls[0]?.[0]).toEqual(expect.objectContaining({ subject: "Crie sua senha · Trama Editorial" }));
    expect(send.mock.calls[0]?.[0].html).toContain("Crie sua senha.");
    expect(send.mock.calls[0]?.[0].html).not.toContain("sua senha atual continuará valendo");
  });

  it("envia o link de recuperação em inglês", async () => {
    send.mockResolvedValue({ data: { id: "email_reset_124" }, error: null });
    await sendPasswordResetEmail({ resetId: 18, token: "reset-token", recipientEmail: "dona@resend.test", expiresAt: new Date("2030-01-01T12:00:00Z"), language: "en-US" });

    expect(send.mock.calls[0]?.[0]).toEqual(expect.objectContaining({ subject: "Reset your password · Trama Editorial", html: expect.stringContaining("Create new password") }));
  });

  it("envia a confirmação do cadastro gratuito no idioma escolhido", async () => {
    send.mockResolvedValue({ data: { id: "email_verify_31" }, error: null });
    const result = await sendEmailVerificationEmail({ verificationId: 31, token: "verify-token", recipientEmail: "dona@resend.test", expiresAt: new Date("2030-01-01T12:00:00Z"), language: "pt-BR" });

    expect(result).toEqual({ status: "sent", id: "email_verify_31" });
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ subject: "Confirme seu e-mail · Trama Editorial", text: expect.stringContaining("https://trama.example/verify-email?token=verify-token") }), { idempotencyKey: expect.stringMatching(/^email-verification\/31\/[a-f0-9]{16}$/) });
  });

  it("monta o email de acesso liberado com CTA de login e sem link de token", async () => {
    const email = buildAccountAccessGrantedEmail({ recipientEmail: "Editora@Exemplo.com", accountName: "Ai & Co", role: "admin", appUrl: "https://trama.example" });

    expect(email.subject).toBe("Você tem acesso à conta Ai & Co · Trama Editorial");
    expect(email.text).toContain("https://trama.example/login");
    expect(email.text).not.toContain("token=");
    expect(email.html).toContain("Entrar no Trama Editorial");
    expect(email.html).toContain("editora@exemplo.com");
  });

  it("não chama a Resend quando o destinatário está suprimido", async () => {
    dbMocks.isEmailSuppressed.mockResolvedValue(true);
    await expect(sendPasswordResetEmail({ resetId: 19, token: "reset-token", recipientEmail: "dona@resend.test", expiresAt: new Date("2030-01-01T12:00:00Z"), language: "pt-BR" })).resolves.toEqual({ status: "suppressed" });
    expect(send).not.toHaveBeenCalled();
  });
});
