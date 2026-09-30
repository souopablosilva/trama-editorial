import { createHash } from "crypto";
import { Resend } from "resend";
import { ENV } from "./_core/env";
import { isEmailSuppressed } from "./db";

type EmailLanguage = "pt-BR" | "en-US";

const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Identifica o token na chave de idempotência sem expô-lo: tokens diferentes nunca colidem,
 *  mas reenvios do mesmo token continuam deduplicados na Resend. */
const tokenFingerprint = (token: string) => createHash("sha256").update(token).digest("hex").slice(0, 16);

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] ?? character);
}

function formatUtc(date: Date, language: EmailLanguage) {
  return new Intl.DateTimeFormat(language, { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(date);
}

function tramaMosaicMarkHtml() {
  const cell = (color: string) => `<td width="10" height="10" bgcolor="${color}" style="font-size:0;line-height:0;">&nbsp;</td>`;
  return `<table role="presentation" border="0" cellpadding="0" cellspacing="0"><tr><td style="background-color:#E6F6F1;border-radius:7px;padding:2px;font-size:0;line-height:0;"><table role="presentation" border="0" cellpadding="0" cellspacing="1" style="border-collapse:separate;border-spacing:1px;"><tr>${cell("#F2A93B")}${cell("#F2A93B")}${cell("#277E76")}</tr><tr>${cell("#152133")}${cell("#277E76")}${cell("#277E76")}</tr><tr>${cell("#FFFFFF")}${cell("#FFFFFF")}${cell("#F2A93B")}</tr></table></td></tr></table>`;
}

const emailChrome: Record<
  EmailLanguage,
  {
    headerTagline: string;
    linkExpiresLabel: string;
    fallbackHint: string;
    sentTo: (email: string) => string;
    brandLine: (year: string) => string;
  }
> = {
  "pt-BR": {
    headerTagline: "Operação editorial",
    linkExpiresLabel: "Validade do link",
    fallbackHint: "Se o botão não funcionar, copie e cole este endereço no navegador:",
    sentTo: (email: string) => `Enviado para ${email}.`,
    brandLine: (year: string) => `© ${year} Trama Editorial · Plataforma editorial para publicações independentes`,
  },
  "en-US": {
    headerTagline: "Editorial operations",
    linkExpiresLabel: "Link expires",
    fallbackHint: "If the button does not work, copy and paste this address into your browser:",
    sentTo: (email: string) => `Sent to ${email}.`,
    brandLine: (year: string) => `© ${year} Trama Editorial · Editorial platform for independent publications`,
  },
};

type TramaEmailShellInput = {
  language: EmailLanguage;
  headTitle: string;
  previewText: string;
  eyebrow: string;
  title: string;
  introHtml: string;
  metaRows: Array<[string, string]>;
  actionUrl: string;
  actionLabel: string;
  securityNote: string;
  recipientEmail: string;
  footerWhy: string;
  year: string;
};

function renderTramaEmailShell(input: TramaEmailShellInput) {
  const chrome = emailChrome[input.language];
  const metaRows = input.metaRows
    .map(
      ([label, value]) =>
        `<tr><td style="font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:#617084;padding:3px 0;white-space:nowrap;vertical-align:top;">${escapeHtml(label)}</td><td style="padding:3px 0 3px 18px;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;color:#152133;">${value}</td></tr>`,
    )
    .join("");
  const actionUrlHtml = escapeHtml(input.actionUrl);
  const recipientEmail = escapeHtml(normalizeEmail(input.recipientEmail));
  return `<!doctype html>
<html lang="${input.language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(input.headTitle)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F3F5F7;">
<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(input.previewText)}${"&zwnj;&nbsp;".repeat(20)}</div>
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
<div style="font-family:Arial,Helvetica,sans-serif;font-size:9px;letter-spacing:2px;text-transform:uppercase;line-height:14px;color:#8CA0B0;">${chrome.headerTagline}</div>
</td>
</tr>
</table>
</td>
</tr>
<tr>
<td style="background-color:#FFFFFF;padding:38px 36px 10px;">
<div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#277E76;">${escapeHtml(input.eyebrow)}</div>
<h1 style="margin:14px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:26px;line-height:32px;color:#152133;">${escapeHtml(input.title)}</h1>
<p style="margin:14px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:24px;color:#3D4C5C;">${input.introHtml}</p>
</td>
</tr>
<tr>
<td style="background-color:#FFFFFF;padding:22px 36px 4px;">
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color:#F3F5F7;border-radius:12px;">
<tr>
<td style="padding:18px 22px;">
<table role="presentation" border="0" cellpadding="0" cellspacing="0">
${metaRows}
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
<td align="center" bgcolor="#277E76" style="border-radius:10px;"><a href="${actionUrlHtml}" target="_blank" style="display:inline-block;padding:15px 34px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:bold;color:#FFFFFF;text-decoration:none;">${escapeHtml(input.actionLabel)}</a></td>
</tr>
</table>
<p style="margin:18px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#617084;">${chrome.fallbackHint}</p>
<p style="margin:6px 0 0;font-family:'Courier New',Courier,monospace;font-size:12px;line-height:18px;color:#277E76;word-break:break-all;">${actionUrlHtml}</p>
</td>
</tr>
<tr>
<td style="background-color:#FFFFFF;border-radius:0 0 18px 18px;padding:18px 36px 36px;">
<p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#617084;">${input.securityNote}</p>
</td>
</tr>
<tr>
<td align="center" style="padding:26px 24px 6px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#617084;">${chrome.sentTo(recipientEmail)} ${input.footerWhy}</td>
</tr>
<tr>
<td align="center" style="padding:0 24px 32px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#8CA0B0;">${chrome.brandLine(input.year)}</td>
</tr>
</table>
</td>
</tr>
</table>
</body>
</html>`;
}

export function buildAccountInvitationEmail(input: { token: string; recipientEmail: string; accountName: string; expiresAt: Date; appUrl: string }) {
  const acceptUrl = new URL("/accept-invitation", input.appUrl);
  acceptUrl.searchParams.set("token", input.token);
  const accountName = escapeHtml(input.accountName);
  const year = String(input.expiresAt.getUTCFullYear());
  const expiresAt = formatUtc(input.expiresAt, "pt-BR");
  const html = renderTramaEmailShell({
    language: "pt-BR",
    headTitle: "Ative seu acesso · Trama Editorial",
    previewText: `Ative seu acesso à conta ${input.accountName} criando uma senha segura.`,
    eyebrow: "Ativação de acesso",
    title: "Sua conta está quase pronta.",
    introHtml: `A conta <strong>${accountName}</strong> foi criada na plataforma Trama Editorial e este endereço foi cadastrado como responsável pela operação editorial. Para ativar o acesso, crie uma senha segura — o processo leva menos de um minuto.`,
    metaRows: [["Conta", accountName], ["Validade do link", `${escapeHtml(expiresAt)} UTC`]],
    actionUrl: acceptUrl.toString(),
    actionLabel: "Ativar conta e criar senha",
    securityNote: "Este link é pessoal e de uso único. Se você não esperava receber este e-mail, pode ignorá-lo — nenhuma ação será realizada.",
    recipientEmail: input.recipientEmail,
    footerWhy: `Você recebeu este e-mail porque este endereço foi cadastrado como acesso da conta ${accountName}.`,
    year,
  });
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
    `Validade do link: ${expiresAt} UTC`,
    "",
    "Este link é pessoal e de uso único. Se você não esperava receber este e-mail, pode ignorá-lo — nenhuma ação será realizada.",
    "",
    `Enviado para ${normalizeEmail(input.recipientEmail)}. Você recebeu este e-mail porque este endereço foi cadastrado como acesso da conta ${input.accountName}.`,
    `© ${year} Trama Editorial · Plataforma editorial para publicações independentes`,
  ].join("\n");
  return { subject: `Ative seu acesso à conta ${input.accountName} · Trama Editorial`, html, text, acceptUrl: acceptUrl.toString() };
}

export function buildPasswordResetEmail(input: { token: string; recipientEmail: string; expiresAt: Date; language: EmailLanguage; appUrl: string; firstPassword?: boolean }) {
  const resetUrl = new URL("/reset-password", input.appUrl);
  resetUrl.searchParams.set("token", input.token);
  const year = String(input.expiresAt.getUTCFullYear());
  const expiresAt = formatUtc(input.expiresAt, input.language);
  const isPortuguese = input.language === "pt-BR";
  const content = isPortuguese
    ? input.firstPassword
      ? {
          subject: "Crie sua senha · Trama Editorial",
          previewText: "Defina uma senha para começar a usar o Trama Editorial.",
          eyebrow: "Acesso à conta",
          title: "Crie sua senha.",
          introHtml: "Sua conta no Trama Editorial foi criada e está quase pronta. Para acessar pela primeira vez, defina uma senha segura pelo link abaixo.",
          actionLabel: "Criar senha",
          securityNote: "Este link é pessoal e de uso único. Se você não esperava este e-mail, pode ignorá-lo.",
          footerWhy: "Você recebeu este e-mail porque este endereço foi cadastrado em uma conta do Trama Editorial.",
          text: [
            "Trama Editorial · Acesso à conta",
            "",
            "Crie sua senha.",
            "",
            "Sua conta no Trama Editorial foi criada e está quase pronta. Para acessar pela primeira vez, defina uma senha segura pelo link abaixo.",
            "",
            `Crie em: ${resetUrl}`,
            "",
            `Validade do link: ${expiresAt} UTC`,
            "",
            "Este link é pessoal e de uso único. Se você não esperava este e-mail, pode ignorá-lo.",
            "",
            `Enviado para ${normalizeEmail(input.recipientEmail)}. Você recebeu este e-mail porque este endereço foi cadastrado em uma conta do Trama Editorial.`,
            `© ${year} Trama Editorial · Plataforma editorial para publicações independentes`,
          ].join("\n"),
        }
      : {
        subject: "Redefina sua senha · Trama Editorial",
        previewText: "Crie uma nova senha para voltar a acessar o Trama Editorial.",
        eyebrow: "Segurança da conta",
        title: "Redefina sua senha.",
        introHtml: "Recebemos um pedido para criar uma nova senha para sua conta no Trama Editorial. Para continuar, escolha uma nova senha segura pelo link abaixo.",
        actionLabel: "Criar nova senha",
        securityNote: "Este link é pessoal e de uso único. Se você não fez este pedido, pode ignorar este e-mail — sua senha atual continuará valendo.",
        footerWhy: "Você recebeu este e-mail porque foi feito um pedido de redefinição de senha para o seu endereço.",
        text: [
          "Trama Editorial · Segurança da conta",
          "",
          "Redefina sua senha.",
          "",
          "Recebemos um pedido para criar uma nova senha para sua conta no Trama Editorial. Para continuar, escolha uma nova senha segura pelo link abaixo.",
          "",
          `Redefina em: ${resetUrl}`,
          "",
          `Validade do link: ${expiresAt} UTC`,
          "",
          "Este link é pessoal e de uso único. Se você não fez este pedido, pode ignorar este e-mail — sua senha atual continuará valendo.",
          "",
          `Enviado para ${normalizeEmail(input.recipientEmail)}. Você recebeu este e-mail porque foi feito um pedido de redefinição de senha para o seu endereço.`,
          `© ${year} Trama Editorial · Plataforma editorial para publicações independentes`,
        ].join("\n"),
      }
    : input.firstPassword
      ? {
          subject: "Create your password · Trama Editorial",
          previewText: "Set a password to start using Trama Editorial.",
          eyebrow: "Account access",
          title: "Create your password.",
          introHtml: "Your Trama Editorial account has been created and is almost ready. To sign in for the first time, set a secure password using the link below.",
          actionLabel: "Create password",
          securityNote: "This link is personal and can be used once. If you were not expecting this email, you can ignore it.",
          footerWhy: "You received this email because this address was registered on a Trama Editorial account.",
          text: [
            "Trama Editorial · Account access",
            "",
            "Create your password.",
            "",
            "Your Trama Editorial account has been created and is almost ready. To sign in for the first time, set a secure password using the link below.",
            "",
            `Create at: ${resetUrl}`,
            "",
            `Link expires: ${expiresAt} UTC`,
            "",
            "This link is personal and can be used once. If you were not expecting this email, you can ignore it.",
            "",
            `Sent to ${normalizeEmail(input.recipientEmail)}. You received this email because this address was registered on a Trama Editorial account.`,
            `© ${year} Trama Editorial · Editorial platform for independent publications`,
          ].join("\n"),
        }
      : {
        subject: "Reset your password · Trama Editorial",
        previewText: "Create a new password to get back into Trama Editorial.",
        eyebrow: "Account security",
        title: "Reset your password.",
        introHtml: "We received a request to create a new password for your Trama Editorial account. To continue, choose a new secure password using the link below.",
        actionLabel: "Create new password",
        securityNote: "This link is personal and can be used once. If you did not request this, you can ignore this email — your current password will keep working.",
        footerWhy: "You received this email because a password reset was requested for your address.",
        text: [
          "Trama Editorial · Account security",
          "",
          "Reset your password.",
          "",
          "We received a request to create a new password for your Trama Editorial account. To continue, choose a new secure password using the link below.",
          "",
          `Reset at: ${resetUrl}`,
          "",
          `Link expires: ${expiresAt} UTC`,
          "",
          "This link is personal and can be used once. If you did not request this, you can ignore this email — your current password will keep working.",
          "",
          `Sent to ${normalizeEmail(input.recipientEmail)}. You received this email because a password reset was requested for your address.`,
          `© ${year} Trama Editorial · Editorial platform for independent publications`,
        ].join("\n"),
      };
  const html = renderTramaEmailShell({
    language: input.language,
    headTitle: content.subject,
    previewText: content.previewText,
    eyebrow: content.eyebrow,
    title: content.title,
    introHtml: content.introHtml,
    metaRows: [[emailChrome[input.language].linkExpiresLabel, `${escapeHtml(expiresAt)} UTC`]],
    actionUrl: resetUrl.toString(),
    actionLabel: content.actionLabel,
    securityNote: content.securityNote,
    recipientEmail: input.recipientEmail,
    footerWhy: content.footerWhy,
    year,
  });
  return { subject: content.subject, html, text: content.text };
}

export function buildAccountAccessGrantedEmail(input: { recipientEmail: string; accountName: string; role: "owner" | "admin" | "member"; appUrl: string }) {
  const accountName = escapeHtml(input.accountName);
  const year = String(new Date().getUTCFullYear());
  const roleLabel = { owner: "Proprietária", admin: "Admin", member: "Membro" }[input.role];
  const loginUrl = new URL("/login", input.appUrl).toString();
  const html = renderTramaEmailShell({
    language: "pt-BR",
    headTitle: `Você tem acesso à conta ${input.accountName} · Trama Editorial`,
    previewText: `A conta ${input.accountName} adicionou seu endereço à equipe no Trama Editorial.`,
    eyebrow: "Acesso liberado",
    title: "Você tem acesso a uma nova conta.",
    introHtml: `A conta <strong>${accountName}</strong> adicionou seu endereço à equipe no Trama Editorial. O acesso já está ativo — entre com seu e-mail e senha atuais para começar a operar.`,
    metaRows: [["Conta", accountName], ["Papel", escapeHtml(roleLabel)]],
    actionUrl: loginUrl,
    actionLabel: "Entrar no Trama Editorial",
    securityNote: `Se você não reconhece este acesso, peça para a pessoa que administra a conta ${accountName} remover seu endereço da equipe.`,
    recipientEmail: input.recipientEmail,
    footerWhy: `Você recebeu este e-mail porque seu endereço foi adicionado à equipe da conta ${accountName}.`,
    year,
  });
  const text = [
    "Trama Editorial · Acesso liberado",
    "",
    "Você tem acesso a uma nova conta.",
    "",
    `A conta ${input.accountName} adicionou seu endereço à equipe no Trama Editorial. O acesso já está ativo — entre com seu e-mail e senha atuais para começar a operar.`,
    "",
    `Entre em: ${loginUrl}`,
    "",
    `Conta: ${input.accountName}`,
    `Papel: ${roleLabel}`,
    "",
    `Se você não reconhece este acesso, peça para a pessoa que administra a conta ${input.accountName} remover seu endereço da equipe.`,
    "",
    `Enviado para ${normalizeEmail(input.recipientEmail)}. Você recebeu este e-mail porque seu endereço foi adicionado à equipe da conta ${input.accountName}.`,
    `© ${year} Trama Editorial · Plataforma editorial para publicações independentes`,
  ].join("\n");
  return { subject: `Você tem acesso à conta ${input.accountName} · Trama Editorial`, html, text };
}

export function buildEmailVerificationEmail(input: { token: string; recipientEmail: string; expiresAt: Date; language: EmailLanguage; appUrl: string }) {
  const verifyUrl = new URL("/verify-email", input.appUrl);
  verifyUrl.searchParams.set("token", input.token);
  const year = String(input.expiresAt.getUTCFullYear());
  const expiresAt = formatUtc(input.expiresAt, input.language);
  const isPortuguese = input.language === "pt-BR";
  const content = isPortuguese
    ? {
        subject: "Confirme seu e-mail · Trama Editorial",
        previewText: "Confirme seu endereço para publicar conteúdo no Trama Editorial.",
        eyebrow: "Confirmação de e-mail",
        title: "Confirme seu e-mail.",
        introHtml: "Seu portfólio gratuito já foi criado no Trama Editorial. Confirme este endereço para habilitar a publicação externa do seu conteúdo — leva menos de um minuto.",
        actionLabel: "Confirmar e-mail",
        securityNote: "Este link é pessoal e de uso único. Se você não criou esta conta, pode ignorar este e-mail.",
        footerWhy: "Você recebeu este e-mail porque este endereço foi usado no cadastro gratuito do Trama Editorial.",
        text: [
          "Trama Editorial · Confirmação de e-mail",
          "",
          "Confirme seu e-mail.",
          "",
          "Seu portfólio gratuito já foi criado no Trama Editorial. Confirme este endereço para habilitar a publicação externa do seu conteúdo — leva menos de um minuto.",
          "",
          `Confirme em: ${verifyUrl}`,
          "",
          `Validade do link: ${expiresAt} UTC`,
          "",
          "Este link é pessoal e de uso único. Se você não criou esta conta, pode ignorar este e-mail.",
          "",
          `Enviado para ${normalizeEmail(input.recipientEmail)}. Você recebeu este e-mail porque este endereço foi usado no cadastro gratuito do Trama Editorial.`,
          `© ${year} Trama Editorial · Plataforma editorial para publicações independentes`,
        ].join("\n"),
      }
    : {
        subject: "Verify your email · Trama Editorial",
        previewText: "Verify your address to publish content with Trama Editorial.",
        eyebrow: "Email confirmation",
        title: "Verify your email.",
        introHtml: "Your free portfolio has been created on Trama Editorial. Verify this address to enable publishing your content externally — it takes less than a minute.",
        actionLabel: "Verify email",
        securityNote: "This link is personal and can be used once. If you did not create this account, you can ignore this email.",
        footerWhy: "You received this email because this address was used to sign up for Trama Editorial.",
        text: [
          "Trama Editorial · Email confirmation",
          "",
          "Verify your email.",
          "",
          "Your free portfolio has been created on Trama Editorial. Verify this address to enable publishing your content externally — it takes less than a minute.",
          "",
          `Verify at: ${verifyUrl}`,
          "",
          `Link expires: ${expiresAt} UTC`,
          "",
          "This link is personal and can be used once. If you did not create this account, you can ignore this email.",
          "",
          `Sent to ${normalizeEmail(input.recipientEmail)}. You received this email because this address was used to sign up for Trama Editorial.`,
          `© ${year} Trama Editorial · Editorial platform for independent publications`,
        ].join("\n"),
      };
  const html = renderTramaEmailShell({
    language: input.language,
    headTitle: content.subject,
    previewText: content.previewText,
    eyebrow: content.eyebrow,
    title: content.title,
    introHtml: content.introHtml,
    metaRows: [[emailChrome[input.language].linkExpiresLabel, `${escapeHtml(expiresAt)} UTC`]],
    actionUrl: verifyUrl.toString(),
    actionLabel: content.actionLabel,
    securityNote: content.securityNote,
    recipientEmail: input.recipientEmail,
    footerWhy: content.footerWhy,
    year,
  });
  return { subject: content.subject, html, text: content.text };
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
  }, { idempotencyKey: `account-invite/${input.invitationId}/${tokenFingerprint(input.token)}` });
  if (result.error) return { status: "failed", message: result.error.message };
  if (!result.data?.id) return { status: "failed", message: "A Resend não retornou o identificador de entrega." };
  return { status: "sent", id: result.data.id };
}

export async function sendAccountAccessGrantedEmail(input: {
  accountId: number;
  recipientEmail: string;
  accountName: string;
  role: "owner" | "admin" | "member";
}): Promise<InvitationDelivery> {
  const delivery = await prepareDelivery(input.recipientEmail);
  if (delivery.status !== "ready") return delivery;

  const email = buildAccountAccessGrantedEmail({ recipientEmail: input.recipientEmail, accountName: input.accountName, role: input.role, appUrl: ENV.appUrl });
  const result = await new Resend(ENV.resendApiKey).emails.send({
    from: delivery.from,
    to: input.recipientEmail,
    subject: email.subject,
    html: email.html,
    text: email.text,
    tags: [{ name: "category", value: "account-access" }, { name: "account_id", value: String(input.accountId) }],
  }, { idempotencyKey: `account-access/${input.accountId}/${normalizeEmail(input.recipientEmail)}` });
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
  firstPassword?: boolean;
}): Promise<InvitationDelivery> {
  const delivery = await prepareDelivery(input.recipientEmail);
  if (delivery.status !== "ready") return delivery;

  const email = buildPasswordResetEmail({ token: input.token, recipientEmail: input.recipientEmail, expiresAt: input.expiresAt, language: input.language, appUrl: ENV.appUrl, firstPassword: input.firstPassword });
  const result = await new Resend(ENV.resendApiKey).emails.send({
    from: delivery.from,
    to: input.recipientEmail,
    subject: email.subject,
    html: email.html,
    text: email.text,
    tags: [{ name: "category", value: "password-reset" }, { name: "reset_id", value: String(input.resetId) }],
  }, { idempotencyKey: `password-reset/${input.resetId}/${tokenFingerprint(input.token)}` });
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

  const email = buildEmailVerificationEmail({ token: input.token, recipientEmail: input.recipientEmail, expiresAt: input.expiresAt, language: input.language, appUrl: ENV.appUrl });
  const result = await new Resend(ENV.resendApiKey).emails.send({
    from: delivery.from,
    to: input.recipientEmail,
    subject: email.subject,
    html: email.html,
    text: email.text,
    tags: [{ name: "category", value: "email-verification" }, { name: "verification_id", value: String(input.verificationId) }],
  }, { idempotencyKey: `email-verification/${input.verificationId}/${tokenFingerprint(input.token)}` });
  if (result.error) return { status: "failed", message: result.error.message };
  if (!result.data?.id) return { status: "failed", message: "A Resend não retornou o identificador de entrega." };
  return { status: "sent", id: result.data.id };
}
