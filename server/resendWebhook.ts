import type { Request, Response } from "express";
import { Resend, type WebhookEventPayload } from "resend";
import { ENV } from "./_core/env";
import { recordNewsletterDeliveryProviderEvent, recordResendWebhookEvent, type EmailSuppressionReason } from "./db";

type ResendWebhookHeaders = { id: string; timestamp: string; signature: string };

type WebhookVerifier = (input: {
  payload: string;
  headers: ResendWebhookHeaders;
  webhookSecret: string;
}) => WebhookEventPayload;

const normalizeEmail = (email: string) => email.trim().toLowerCase();

function suppressionReason(origin: string | undefined): EmailSuppressionReason {
  if (origin === "bounce") return "bounce";
  if (origin === "complaint") return "complaint";
  if (origin === "manual") return "manual";
  return "suppressed";
}

function eventDetail(event: WebhookEventPayload) {
  if (event.type === "email.bounced") return event.data.bounce.message;
  if (event.type === "email.failed") return event.data.failed.reason;
  if (event.type === "email.suppressed") return event.data.suppressed.message;
  if (event.type === "email.complained") return "Complaint reported by recipient";
  if (event.type === "suppression.added") return `Suppression added by ${event.data.origin}`;
  if (event.type === "suppression.removed") return `Suppression removed from ${event.data.origin}`;
  return null;
}

function sanitizeTrackedLink(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

export function normalizeResendWebhookEvent(webhookEventId: string, event: WebhookEventPayload) {
  const emailData = "email_id" in event.data && "to" in event.data ? event.data : null;
  const suppressionData = event.type === "suppression.added" || event.type === "suppression.removed" ? event.data : null;
  const recipientEmail = emailData?.to[0] ? normalizeEmail(emailData.to[0]) : suppressionData?.email ? normalizeEmail(suppressionData.email) : null;
  let suppression: Parameters<typeof recordResendWebhookEvent>[0]["suppression"];

  if (recipientEmail && event.type === "email.bounced" && ["permanent", "hard"].includes(event.data.bounce.type.toLowerCase())) suppression = { email: recipientEmail, active: true, reason: "bounce", sourceId: event.data.email_id };
  if (recipientEmail && event.type === "email.complained") suppression = { email: recipientEmail, active: true, reason: "complaint", sourceId: event.data.email_id };
  if (recipientEmail && event.type === "email.suppressed") suppression = { email: recipientEmail, active: true, reason: "suppressed", sourceId: event.data.email_id };
  if (suppressionData) suppression = {
    email: recipientEmail!,
    active: event.type === "suppression.added",
    reason: suppressionReason(suppressionData.origin),
    sourceId: suppressionData.source_id,
  };

  return {
    webhookEventId,
    eventType: event.type,
    providerEmailId: emailData?.email_id ?? suppressionData?.source_id ?? null,
    recipientEmail,
    category: emailData && "tags" in emailData ? emailData.tags?.category ?? null : null,
    detail: eventDetail(event),
    linkUrl: event.type === "email.clicked" ? sanitizeTrackedLink(event.data.click.link) : null,
    occurredAt: new Date(event.type === "email.clicked" ? event.data.click.timestamp : event.created_at),
    suppression,
  };
}

function defaultVerifier(input: Parameters<WebhookVerifier>[0]) {
  return new Resend(ENV.resendApiKey).webhooks.verify(input);
}

async function persistResendEvent(webhookEventId: string, event: WebhookEventPayload) {
  const normalized = normalizeResendWebhookEvent(webhookEventId, event);
  const persisted = await recordResendWebhookEvent(normalized);
  if (persisted.accepted && normalized.providerEmailId) await recordNewsletterDeliveryProviderEvent({
    providerEmailId: normalized.providerEmailId,
    eventType: normalized.eventType,
    occurredAt: normalized.occurredAt,
    detail: normalized.detail,
    linkUrl: normalized.linkUrl,
  });
}

export async function processResendWebhook(input: {
  webhookEventId: string;
  timestamp: string;
  signature: string;
  payload: string;
  webhookSecret?: string;
  verify?: WebhookVerifier;
}) {
  const webhookSecret = input.webhookSecret ?? ENV.resendWebhookSecret;
  if (!webhookSecret) throw new Error("RESEND_WEBHOOK_SECRET não está configurado.");
  const event = (input.verify ?? defaultVerifier)({
    payload: input.payload,
    headers: { id: input.webhookEventId, timestamp: input.timestamp, signature: input.signature },
    webhookSecret,
  });
  await persistResendEvent(input.webhookEventId, event);
  return { received: true as const, eventType: event.type };
}

export async function resendWebhookHandler(req: Request, res: Response) {
  if (!ENV.resendWebhookSecret) return res.status(503).json({ error: "Webhook não configurado." });
  const webhookEventId = req.get("svix-id") ?? "";
  const timestamp = req.get("svix-timestamp") ?? "";
  const signature = req.get("svix-signature") ?? "";
  if (!webhookEventId || !timestamp || !signature || !Buffer.isBuffer(req.body)) return res.status(400).json({ error: "Requisição de webhook inválida." });

  let event: WebhookEventPayload;
  try {
    event = defaultVerifier({ payload: req.body.toString("utf8"), headers: { id: webhookEventId, timestamp, signature }, webhookSecret: ENV.resendWebhookSecret });
  } catch (error) {
    console.warn("[Resend webhook] Invalid signature or payload", error);
    return res.status(400).json({ error: "Assinatura inválida." });
  }

  try {
    await persistResendEvent(webhookEventId, event);
    return res.status(200).json({ received: true });
  } catch (error) {
    console.error("[Resend webhook] Event persistence failed", error);
    return res.status(500).json({ error: "Não foi possível registrar o evento." });
  }
}
