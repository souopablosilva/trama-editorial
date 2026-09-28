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
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ from: "onboarding@resend.dev", to: "dona@resend.test" }), { idempotencyKey: "account-invite/1" });
    expect(send.mock.calls[0]?.[0]).toEqual(expect.objectContaining({ text: expect.stringContaining("https://trama.example/accept-invitation?token=token") }));
  });

  it("envia o link de recuperação em português", async () => {
    send.mockResolvedValue({ data: { id: "email_reset_123" }, error: null });
    const result = await sendPasswordResetEmail({ resetId: 17, token: "reset-token", recipientEmail: "dona@resend.test", expiresAt: new Date("2030-01-01T12:00:00Z"), language: "pt-BR" });

    expect(result).toEqual({ status: "sent", id: "email_reset_123" });
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ subject: "Redefina sua senha · Trama Editorial", text: expect.stringContaining("https://trama.example/reset-password?token=reset-token") }), { idempotencyKey: "password-reset/17" });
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
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ subject: "Confirme seu e-mail · Trama Editorial", text: expect.stringContaining("https://trama.example/verify-email?token=verify-token") }), { idempotencyKey: "email-verification/31" });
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
