import { Resend } from "resend";
import { ENV } from "./_core/env";
import { isEmailSuppressed } from "./db";

type EmailLanguage = "pt-BR" | "en-US";

const normalizeEmail = (email: string) => email.trim().toLowerCase();

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] ?? character);
}

function tramaMosaicMarkHtml() {
  const cell = (color: string) => `<td width="10" height="10" bgcolor="${color}" style="font-size:0;line-height:0;">&nbsp;</td>`;
  return `<table role="presentation" border="0" cellpadding="0" cellspacing="0"><tr><td style="background-color:#E6F6F1;border-radius:7px;padding:2px;font-size:0;line-height:0;"><table role="presentation" border="0" cellpadding="0" cellspacing="1" style="border-collapse:separate;border-spacing:1px;"><tr>${cell("#F2A93B")}${cell("#F2A93B")}${cell("#277E76")}</tr><tr>${cell("#152133")}${cell("#277E76")}${cell("#277E76")}</tr><tr>${cell("#FFFFFF")}${cell("#FFFFFF")}${cell("#F2A93B")}</tr></table></td></tr></table>`;
}

export function buildAccountInvitationEmail(input: { token: string; recipientEmail: string; accountName: string; expiresAt: Date; appUrl: string }) {
  const acceptUrl = new URL("/accept-invitation", input.appUrl);
  acceptUrl.searchParams.set("token", input.token);
  const accountName = escapeHtml(input.accountName);
  const recipientEmail = escapeHtml(normalizeEmail(input.recipientEmail));
  const expiresAt = escapeHtml(new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(input.expiresAt));
  const year = String(input.expiresAt.getUTCFullYear());
  const acceptUrlHtml = escapeHtml(acceptUrl.toString());
  const previewText = escapeHtml(`Ative seu acesso à conta ${input.accountName} criando uma senha segura.`);
  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ative seu acesso · Trama Editorial</title>
</head>
<body style="margin:0;padding:0;background-color:#F3F5F7;">
<div style="display:none;max-height:0;overflow:hidden;">${previewText}${"&zwnj;&nbsp;".repeat(20)}</div>
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#F3F5F7;">
<tr>
<td align="center" style="padding:40px 16px 24px;">
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="600" style="width:100%;max-width:600px;">
<tr>
<td style="background-color:#152133;border-radius:18px 18px 0 0;padding:26px 36px;">
<table role="presentation" border="0" cellpadding="0" cellspacing="0">
<tr>
<td style="background-color:#FFFFFF;border-radius:10px;padding:6px;font-size:0;line-height:0;">${tramaMosaicMarkHtml()}</td>
<td style="padding-left:14px;">
<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;line-height:20px;color:#FFFFFF;">Trama Editorial</div>
<div style="font-family:Arial,Helvetica,sans-serif;font-size:9px;letter-spacing:2px;text-transform:uppercase;line-height:14px;color:#8CA0B0;">Operação editorial</div>
</td>
</tr>
</table>
</td>
</tr>
<tr>
<td style="background-color:#FFFFFF;padding:38px 36px 10px;">
<div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#277E76;">Ativação de acesso</div>
<h1 style="margin:14px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:26px;line-height:32px;color:#152133;">Sua conta está quase pronta.</h1>
<p style="margin:14px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:24px;color:#3D4C5C;">A conta <strong>${accountName}</strong> foi criada na plataforma Trama Editorial e este endereço foi cadastrado como responsável pela operação editorial. Para ativar o acesso, crie uma senha segura — o processo leva menos de um minuto.</p>
</td>
</tr>
<tr>
<td style="background-color:#FFFFFF;padding:22px 36px 4px;">
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#F3F5F7;border-radius:12px;">
<tr>
<td style="padding:18px 22px;">
<table role="presentation" border="0" cellpadding="0" cellspacing="0">
<tr><td style="font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:#617084;padding:3px 0;white-space:nowrap;vertical-align:top;">Conta</td><td style="padding:3px 0 3px 18px;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;color:#152133;">${accountName}</td></tr>
<tr><td style="font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:#617084;padding:3px 0;white-space:nowrap;vertical-align:top;">Validade do link</td><td style="padding:3px 0 3px 18px;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;color:#152133;">${expiresAt} UTC</td></tr>
</table>
</td>
</tr>
</table>
</td>
</tr>
<tr>
<td style="background-color:#FFFFFF;padding:26px 36px 6px;">
<table role="presentation" border="0" cellpadding="0" cellspacing="0">
<tr>
<td align="center" bgcolor="#277E76" style="border-radius:10px;"><a href="${acceptUrlHtml}" target="_blank" style="display:inline-block;padding:15px 34px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:bold;color:#FFFFFF;text-decoration:none;">Ativar conta e criar senha</a></td>
</tr>
</table>
<p style="margin:18px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#617084;">Se o botão não funcionar, copie e cole este endereço no navegador:</p>
<p style="margin:6px 0 0;font-family:'Courier New',Courier,monospace;font-size:12px;line-height:18px;color:#277E76;word-break:break-all;">${acceptUrlHtml}</p>
</td>
</tr>
<tr>
<td style="background-color:#FFFFFF;border-radius:0 0 18px 18px;padding:18px 36px 36px;">
<p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#617084;">Este link é pessoal e de uso único. Se você não esperava receber este e-mail, pode ignorá-lo — nenhuma ação será realizada.</p>
</td>
</tr>
<tr>
<td align="center" style="padding:26px 24px 6px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#617084;">Enviado para ${recipientEmail}. Você recebeu este e-mail porque este endereço foi cadastrado como acesso da conta ${accountName}.</td>
</tr>
<tr>
<td align="center" style="padding:0 24px 32px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#8CA0B0;">© ${year} Trama Editorial · Plataforma editorial para publicações independentes</td>
</tr>
</table>
</td>
</tr>
</table>
</body>
</html>`;
  const text = [
    "Trama Editorial · Ativação de acesso",
    "",
    "Sua conta está quase pronta.",
    "",
    `A conta ${input.accountName} foi criada na plataforma Trama Editorial e este endereço foi cadastrado como responsável pela operação editorial. Para ativar o acesso, crie uma senha segura — o processo leva menos de um minuto.`,
    "",
    `Ative em: ${acceptUrl}`,
    "",
    `Conta: ${input.accountName}`,
    `Validade do link: ${new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(input.expiresAt)} UTC`,
    "",
    "Este link é pessoal e de uso único. Se você não esperava receber este e-mail, pode ignorá-lo — nenhuma ação será realizada.",
    "",
    `Enviado para ${normalizeEmail(input.recipientEmail)}. Você recebeu este e-mail porque este endereço foi cadastrado como acesso da conta ${input.accountName}.`,
    `© ${year} Trama Editorial · Plataforma editorial para publicações independentes`,
  ].join("\n");
  return { subject: `Ative seu acesso à conta ${input.accountName} · Trama Editorial`, html, text, acceptUrl: acceptUrl.toString() };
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

  const email = buildAccountInvitationEmail({ token: input.token, recipientEmail: input.recipientEmail, accountName: input.accountName, expiresAt: input.expiresAt, appUrl: ENV.appUrl });
  const result = await new Resend(ENV.resendApiKey).emails.send({
    from: delivery.from,
    to: input.recipientEmail,
    subject: email.subject,
    html: email.html,
    text: email.text,
    tags: [{ name: "category", value: "account-invite" }, { name: "invitation_id", value: String(input.invitationId) }],
  }, { idempotencyKey: `account-invite/${input.invitationId}` });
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
    tags: [{ name: "category", value: "password-reset" }, { name: "reset_id", value: String(input.resetId) }],
  }, { idempotencyKey: `password-reset/${input.resetId}` });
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
    tags: [{ name: "category", value: "email-verification" }, { name: "verification_id", value: String(input.verificationId) }],
  }, { idempotencyKey: `email-verification/${input.verificationId}` });
  if (result.error) return { status: "failed", message: result.error.message };
  if (!result.data?.id) return { status: "failed", message: "A Resend não retornou o identificador de entrega." };
  return { status: "sent", id: result.data.id };
}
