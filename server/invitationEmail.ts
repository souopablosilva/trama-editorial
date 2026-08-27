import { Resend } from "resend";
import { ENV } from "./_core/env";

const normalizeEmail = (email: string) => email.trim().toLowerCase();

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] ?? character);
}

export type InvitationDelivery =
  | { status: "sent"; id: string }
  | { status: "not_configured" }
  | { status: "test_recipient_required" }
  | { status: "failed"; message: string };

export async function sendAccountInvitationEmail(input: {
  invitationId: number;
  token: string;
  recipientEmail: string;
  accountName: string;
  expiresAt: Date;
}): Promise<InvitationDelivery> {
  const from = ENV.resendTestMode ? "onboarding@resend.dev" : ENV.resendFromEmail;
  if (!ENV.resendApiKey || !from || !ENV.appUrl) return { status: "not_configured" };
  if (ENV.resendTestMode && normalizeEmail(input.recipientEmail) !== ENV.resendTestRecipientEmail) return { status: "test_recipient_required" };

  const acceptUrl = new URL("/acessar/convite", ENV.appUrl);
  acceptUrl.searchParams.set("token", input.token);
  const accountName = escapeHtml(input.accountName);
  const expiresAt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(input.expiresAt);
  const result = await new Resend(ENV.resendApiKey).emails.send({
    from,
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
