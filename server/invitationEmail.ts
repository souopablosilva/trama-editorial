import { Resend } from "resend";
import { ENV } from "./_core/env";
import { isEmailSuppressed } from "./db";

type EmailLanguage = "pt-BR" | "en-US";

const normalizeEmail = (email: string) => email.trim().toLowerCase();

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] ?? character);
}

export type InvitationDelivery =
  | { status: "sent"; id: string }
  | { status: "not_configured" }
  | { status: "test_recipient_required" }
  | { status: "suppressed" }
  | { status: "failed"; message: string };

async function prepareDelivery(recipientEmail: string): Promise<{ status: "ready"; from: string } | Exclude<InvitationDelivery, { status: "sent" } | { status: "failed" }>> {
  const from = ENV.resendTestMode ? "onboarding@resend.dev" : ENV.resendFromEmail;
  if (!ENV.resendApiKey || !from || !ENV.appUrl) return { status: "not_configured" };
  if (ENV.resendTestMode && normalizeEmail(recipientEmail) !== ENV.resendTestRecipientEmail) return { status: "test_recipient_required" };
  if (await isEmailSuppressed(recipientEmail)) return { status: "suppressed" };
  return { status: "ready", from };
}

export async function sendAccountInvitationEmail(input: {
  invitationId: number;
  token: string;
  recipientEmail: string;
  accountName: string;
  expiresAt: Date;
}): Promise<InvitationDelivery> {
  const delivery = await prepareDelivery(input.recipientEmail);
  if (delivery.status !== "ready") return delivery;

  const acceptUrl = new URL("/accept-invitation", ENV.appUrl);
  acceptUrl.searchParams.set("token", input.token);
  const accountName = escapeHtml(input.accountName);
  const expiresAt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(input.expiresAt);
  const result = await new Resend(ENV.resendApiKey).emails.send({
    from: delivery.from,
    to: input.recipientEmail,
    subject: `Convite para ${input.accountName} no Trama Editorial`,
    html: `<main style="font-family:Arial,sans-serif;color:#152133;max-width:560px;margin:0 auto"><p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#277E76">Trama Editorial</p><h1>Você foi convidada para ${accountName}.</h1><p>Defina sua senha para acessar a operação editorial da conta. Este convite é pessoal, de uso único e expira em ${escapeHtml(expiresAt)} UTC.</p><p><a href="${escapeHtml(acceptUrl.toString())}" style="display:inline-block;background:#277E76;color:#fff;padding:14px 20px;border-radius:8px;text-decoration:none;font-weight:700">Aceitar convite</a></p><p>Se você não reconhece este convite, pode ignorar esta mensagem.</p></main>`,
    text: `Você foi convidada para ${input.accountName} no Trama Editorial. Defina sua senha em ${acceptUrl}. Este convite expira em ${expiresAt} UTC.`,
    headers: { "Idempotency-Key": `account-invite/${input.invitationId}` },
    tags: [{ name: "category", value: "account-invite" }, { name: "invitation_id", value: String(input.invitationId) }],
  });
  if (result.error) return { status: "failed", message: result.error.message };
  if (!result.data?.id) return { status: "failed", message: "A Resend não retornou o identificador de entrega." };
  return { status: "sent", id: result.data.id };
}

export async function sendPasswordResetEmail(input: {
  resetId: number;
  token: string;
  recipientEmail: string;
  expiresAt: Date;
  language: EmailLanguage;
}): Promise<InvitationDelivery> {
  const delivery = await prepareDelivery(input.recipientEmail);
  if (delivery.status !== "ready") return delivery;

  const isPortuguese = input.language === "pt-BR";
  const resetUrl = new URL("/reset-password", ENV.appUrl);
  resetUrl.searchParams.set("token", input.token);
  const expiresAt = new Intl.DateTimeFormat(isPortuguese ? "pt-BR" : "en-US", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(input.expiresAt);
  const content = isPortuguese
    ? {
        subject: "Redefina sua senha · Trama Editorial",
        heading: "Redefina sua senha.",
        body: `Recebemos um pedido para criar uma nova senha para sua conta. Este link é de uso único e expira em ${expiresAt} UTC.`,
        action: "Criar nova senha",
        ignore: "Se você não fez este pedido, pode ignorar esta mensagem.",
        text: `Redefina sua senha do Trama Editorial em ${resetUrl}. Este link expira em ${expiresAt} UTC.`,
      }
    : {
        subject: "Reset your password · Trama Editorial",
        heading: "Reset your password.",
        body: `We received a request to create a new password for your account. This link can be used once and expires on ${expiresAt} UTC.`,
        action: "Create new password",
        ignore: "If you did not request this, you can ignore this message.",
        text: `Reset your Trama Editorial password at ${resetUrl}. This link expires on ${expiresAt} UTC.`,
      };
  const result = await new Resend(ENV.resendApiKey).emails.send({
    from: delivery.from,
    to: input.recipientEmail,
    subject: content.subject,
    html: `<main style="font-family:Arial,sans-serif;color:#152133;max-width:560px;margin:0 auto"><p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#277E76">Trama Editorial</p><h1>${content.heading}</h1><p>${content.body}</p><p><a href="${escapeHtml(resetUrl.toString())}" style="display:inline-block;background:#277E76;color:#fff;padding:14px 20px;border-radius:8px;text-decoration:none;font-weight:700">${content.action}</a></p><p>${content.ignore}</p></main>`,
    text: content.text,
    headers: { "Idempotency-Key": `password-reset/${input.resetId}` },
    tags: [{ name: "category", value: "password-reset" }, { name: "reset_id", value: String(input.resetId) }],
  });
  if (result.error) return { status: "failed", message: result.error.message };
  if (!result.data?.id) return { status: "failed", message: "A Resend não retornou o identificador de entrega." };
  return { status: "sent", id: result.data.id };
}

export async function sendEmailVerificationEmail(input: {
  verificationId: number;
  token: string;
  recipientEmail: string;
  expiresAt: Date;
  language: EmailLanguage;
}): Promise<InvitationDelivery> {
  const delivery = await prepareDelivery(input.recipientEmail);
  if (delivery.status !== "ready") return delivery;

  const isPortuguese = input.language === "pt-BR";
  const verifyUrl = new URL("/verify-email", ENV.appUrl);
  verifyUrl.searchParams.set("token", input.token);
  const expiresAt = new Intl.DateTimeFormat(isPortuguese ? "pt-BR" : "en-US", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(input.expiresAt);
  const content = isPortuguese
    ? {
        subject: "Confirme seu e-mail · Trama Editorial",
        heading: "Confirme seu e-mail.",
        body: `Seu portfólio gratuito já foi criado. Confirme este endereço para publicar conteúdo externamente. Este link é de uso único e expira em ${expiresAt} UTC.`,
        action: "Confirmar e-mail",
        ignore: "Se você não criou esta conta, pode ignorar esta mensagem.",
        text: `Confirme seu e-mail do Trama Editorial em ${verifyUrl}. Este link expira em ${expiresAt} UTC.`,
      }
    : {
        subject: "Verify your email · Trama Editorial",
        heading: "Verify your email.",
        body: `Your free portfolio is ready. Verify this address before publishing content externally. This one-time link expires on ${expiresAt} UTC.`,
        action: "Verify email",
        ignore: "If you did not create this account, you can ignore this message.",
        text: `Verify your Trama Editorial email at ${verifyUrl}. This link expires on ${expiresAt} UTC.`,
      };
  const result = await new Resend(ENV.resendApiKey).emails.send({
    from: delivery.from,
    to: input.recipientEmail,
    subject: content.subject,
    html: `<main style="font-family:Arial,sans-serif;color:#152133;max-width:560px;margin:0 auto"><p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#277E76">Trama Editorial</p><h1>${content.heading}</h1><p>${content.body}</p><p><a href="${escapeHtml(verifyUrl.toString())}" style="display:inline-block;background:#277E76;color:#fff;padding:14px 20px;border-radius:8px;text-decoration:none;font-weight:700">${content.action}</a></p><p>${content.ignore}</p></main>`,
    text: content.text,
    headers: { "Idempotency-Key": `email-verification/${input.verificationId}` },
    tags: [{ name: "category", value: "email-verification" }, { name: "verification_id", value: String(input.verificationId) }],
  });
  if (result.error) return { status: "failed", message: result.error.message };
  if (!result.data?.id) return { status: "failed", message: "A Resend não retornou o identificador de entrega." };
  return { status: "sent", id: result.data.id };
}
