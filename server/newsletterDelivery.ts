import { createHmac, timingSafeEqual } from "node:crypto";
import { Resend } from "resend";
import { ENV } from "./_core/env";
import { isEmailSuppressed, isNewsletterSubscriberActive } from "./db";

const normalizeEmail = (email: string) => email.trim().toLowerCase();
const escapeHtml = (value: string) => value.replace(/[&<>'"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] ?? character);

export type NewsletterUnsubscribePayload = {
  publicationId: number;
  subscriberId: number;
  email: string;
};

export type NewsletterDeliveryResult =
  | { status: "sent"; id: string }
  | { status: "not_configured"; message: string }
  | { status: "test_recipient_required"; message: string }
  | { status: "inactive"; message: string }
  | { status: "suppressed"; message: string }
  | { status: "failed"; message: string };

function unsubscribeSignature(encodedPayload: string, secret = ENV.newsletterUnsubscribeSecret) {
  if (!secret || secret.length < 32) throw new Error("NEWSLETTER_UNSUBSCRIBE_SECRET deve ter pelo menos 32 caracteres.");
  return createHmac("sha256", secret).update(encodedPayload).digest("base64url");
}

export function createNewsletterUnsubscribeToken(payload: NewsletterUnsubscribePayload, secret = ENV.newsletterUnsubscribeSecret) {
  const normalized = { ...payload, email: normalizeEmail(payload.email) };
  const encodedPayload = Buffer.from(JSON.stringify(normalized), "utf8").toString("base64url");
  return `${encodedPayload}.${unsubscribeSignature(encodedPayload, secret)}`;
}

export function verifyNewsletterUnsubscribeToken(token: string, secret = ENV.newsletterUnsubscribeSecret): NewsletterUnsubscribePayload {
  const [encodedPayload, signature, extra] = token.split(".");
  if (!encodedPayload || !signature || extra) throw new Error("Link de descadastro inválido.");
  const expected = unsubscribeSignature(encodedPayload, secret);
  const providedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (providedBuffer.length !== expectedBuffer.length || !timingSafeEqual(providedBuffer, expectedBuffer)) throw new Error("Link de descadastro inválido.");
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
  } catch {
    throw new Error("Link de descadastro inválido.");
  }
  if (!parsed || typeof parsed !== "object") throw new Error("Link de descadastro inválido.");
  const payload = parsed as Partial<NewsletterUnsubscribePayload>;
  if (!Number.isInteger(payload.publicationId) || Number(payload.publicationId) < 1 || !Number.isInteger(payload.subscriberId) || Number(payload.subscriberId) < 1 || typeof payload.email !== "string" || !payload.email.includes("@")) throw new Error("Link de descadastro inválido.");
  return { publicationId: Number(payload.publicationId), subscriberId: Number(payload.subscriberId), email: normalizeEmail(payload.email) };
}

function bodyHtml(body: string) {
  return body.trim().split(/\n{2,}/).map(paragraph => `<p style="font-size:16px;line-height:1.7;margin:0 0 18px">${escapeHtml(paragraph).replaceAll("\n", "<br>")}</p>`).join("");
}

function deliveryConfiguration(recipientEmail: string) {
  const from = ENV.resendTestMode ? "onboarding@resend.dev" : ENV.resendFromEmail;
  if (!ENV.resendApiKey || !from || !ENV.appUrl || ENV.newsletterUnsubscribeSecret.length < 32) return { status: "not_configured" as const, message: "Resend, APP_URL ou o segredo de descadastro não estão configurados." };
  if (ENV.resendTestMode && normalizeEmail(recipientEmail) !== ENV.resendTestRecipientEmail) return { status: "test_recipient_required" as const, message: "O modo de teste permite somente o destinatário autorizado da Resend." };
  return { status: "ready" as const, from };
}

export async function isNewsletterDeliveryConfigured() {
  return Boolean(ENV.resendApiKey && (ENV.resendTestMode || ENV.resendFromEmail) && ENV.appUrl && ENV.newsletterUnsubscribeSecret.length >= 32 && (!ENV.resendTestMode || ENV.resendTestRecipientEmail));
}

export async function sendNewsletterCampaignEmail(input: {
  deliveryId: number;
  retryGeneration: number;
  publicationId: number;
  subscriberId: number;
  recipientEmail: string;
  publicationName: string;
  accountSlug: string;
  publicationSlug: string;
  subject: string;
  previewText: string;
  body: string;
}): Promise<NewsletterDeliveryResult> {
  const configuration = deliveryConfiguration(input.recipientEmail);
  if (configuration.status !== "ready") return configuration;
  if (!(await isNewsletterSubscriberActive(input.publicationId, input.subscriberId, input.recipientEmail))) return { status: "inactive", message: "O assinante cancelou a inscrição ou não está mais ativo nesta publicação." };
  if (await isEmailSuppressed(input.recipientEmail)) return { status: "suppressed", message: "O destinatário está na lista global de supressão." };

  const token = createNewsletterUnsubscribeToken({ publicationId: input.publicationId, subscriberId: input.subscriberId, email: input.recipientEmail });
  const unsubscribeUrl = new URL("/unsubscribe", ENV.appUrl);
  unsubscribeUrl.searchParams.set("token", token);
  const preferencesUrl = new URL(`/${encodeURIComponent(input.accountSlug)}/${encodeURIComponent(input.publicationSlug)}/preferences`, ENV.appUrl);
  const publicationUrl = new URL(`/${encodeURIComponent(input.accountSlug)}/${encodeURIComponent(input.publicationSlug)}`, ENV.appUrl);
  const preview = input.previewText ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(input.previewText)}</div>` : "";
  const result = await new Resend(ENV.resendApiKey).emails.send({
    from: configuration.from,
    to: input.recipientEmail,
    subject: input.subject,
    html: `${preview}<main style="font-family:Arial,sans-serif;color:#152133;max-width:620px;margin:0 auto;padding:24px"><p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#277E76">${escapeHtml(input.publicationName)}</p>${bodyHtml(input.body)}<hr style="border:0;border-top:1px solid #d7e1df;margin:32px 0 20px"><p style="font-size:12px;line-height:1.6;color:#536168">Você recebeu este e-mail porque assinou <a href="${escapeHtml(publicationUrl.toString())}" style="color:#277E76">${escapeHtml(input.publicationName)}</a>. You received this email because you subscribed to this publication.</p><p style="font-size:12px"><a href="${escapeHtml(preferencesUrl.toString())}" style="color:#277E76">Preferências / Preferences</a> · <a href="${escapeHtml(unsubscribeUrl.toString())}" style="color:#C64C31">Cancelar inscrição / Unsubscribe</a></p></main>`,
    text: `${input.body.trim()}\n\nVocê recebeu este e-mail porque assinou ${input.publicationName}.\nPreferências: ${preferencesUrl}\nCancelar inscrição: ${unsubscribeUrl}`,
    headers: {
      "List-Unsubscribe": `<${unsubscribeUrl.toString()}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
    tags: [
      { name: "category", value: "newsletter" },
      { name: "delivery_id", value: String(input.deliveryId) },
      { name: "publication_id", value: String(input.publicationId) },
    ],
  }, { idempotencyKey: `newsletter/${input.deliveryId}/generation/${input.retryGeneration}` });
  if (result.error) return { status: "failed", message: result.error.message };
  if (!result.data?.id) return { status: "failed", message: "A Resend não retornou o identificador de entrega." };
  return { status: "sent", id: result.data.id };
}
