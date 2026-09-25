import type { Request, Response } from "express";
import Stripe from "stripe";
import { ENV } from "./_core/env";
import {
  applyStripeSubscriptionState,
  beginPaymentWebhookEvent,
  completePaymentWebhookEvent,
  failPaymentWebhookEvent,
  getPublicationAccessOffer,
  getPublicationBySlug,
  getPublicationPaymentSubscription,
  getUserById,
} from "./db";

const SUPPORTED_STATUSES = ["incomplete", "incomplete_expired", "trialing", "active", "past_due", "canceled", "unpaid", "paused"] as const;
type SupportedStatus = (typeof SUPPORTED_STATUSES)[number];
function isSupportedStatus(status: string): status is SupportedStatus {
  return (SUPPORTED_STATUSES as readonly string[]).includes(status);
}

function stripeClient() {
  if (!ENV.stripeSecretKey) throw new Error("A cobrança Stripe não está configurada.");
  return new Stripe(ENV.stripeSecretKey);
}

export function stripeBillingStatus() {
  return {
    checkoutConfigured: Boolean(ENV.stripeSecretKey),
    webhookConfigured: Boolean(ENV.stripeSecretKey && ENV.stripeWebhookSecret),
    mode: ENV.stripeSecretKey.startsWith("sk_live_") ? "live" as const : ENV.stripeSecretKey.startsWith("sk_test_") ? "test" as const : "unknown" as const,
  };
}

export async function cancelStripeSubscriptions(providerSubscriptionIds: string[]) {
  const uniqueIds = Array.from(new Set(providerSubscriptionIds.filter(Boolean)));
  if (!uniqueIds.length) return { inspected: 0, canceled: 0, missing: 0 };
  const stripe = stripeClient();
  let canceled = 0;
  let missing = 0;
  for (const subscriptionId of uniqueIds) {
    try {
      await stripe.subscriptions.cancel(subscriptionId, { prorate: false });
      canceled += 1;
    } catch (error) {
      if (error instanceof Stripe.errors.StripeInvalidRequestError && error.code === "resource_missing") {
        missing += 1;
        continue;
      }
      throw error;
    }
  }
  return { inspected: uniqueIds.length, canceled, missing };
}

function safeReturnPath(path: string) {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\") || path.length > 500) return "/";
  try {
    const url = new URL(path, "https://trama.local");
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

function appUrl() {
  const value = ENV.appUrl.trim().replace(/\/$/, "");
  if (!value) throw new Error("APP_URL é obrigatória para iniciar a cobrança.");
  return value;
}

function idOf(value: string | { id: string } | null | undefined) {
  return typeof value === "string" ? value : value?.id ?? "";
}

function subscriptionPeriodEnd(subscription: Stripe.Subscription) {
  const ends = subscription.items.data.map(item => item.current_period_end).filter(value => Number.isFinite(value));
  return ends.length ? new Date(Math.max(...ends) * 1000) : null;
}

async function synchronizeSubscription(subscription: Stripe.Subscription, providerEventAt: Date) {
  const publicationId = Number(subscription.metadata.publicationId);
  const userId = Number(subscription.metadata.userId);
  const accessOfferId = Number(subscription.metadata.accessOfferId);
  const level = subscription.metadata.level;
  if (!Number.isInteger(publicationId) || !Number.isInteger(userId) || !Number.isInteger(accessOfferId) || (level !== "member" && level !== "pro")) return { ignored: true };
  if (!isSupportedStatus(subscription.status)) throw new Error(`Estado Stripe não suportado: ${subscription.status}`);
  const providerCustomerId = idOf(subscription.customer);
  if (!providerCustomerId) throw new Error("Assinatura Stripe sem customer associado.");
  const offer = await getPublicationAccessOffer(publicationId, accessOfferId);
  if (!offer || offer.level !== level || !offer.stripePriceId) throw new Error("A assinatura Stripe não corresponde a uma oferta válida do Trama.");
  const subscriptionPriceIds = subscription.items.data.map((item) => item.price?.id).filter(Boolean);
  if (!subscriptionPriceIds.includes(offer.stripePriceId)) throw new Error("O preço cobrado pela Stripe diverge da oferta vinculada no Trama.");
  return applyStripeSubscriptionState({
    publicationId,
    userId,
    accessOfferId,
    providerCustomerId,
    providerSubscriptionId: subscription.id,
    level,
    status: subscription.status,
    currentPeriodEnd: subscriptionPeriodEnd(subscription),
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
    providerEventAt,
  });
}

export async function createStripeCheckoutSession(input: { publicationSlug: string; offerId: number; userId: number; returnPath: string }) {
  const publication = await getPublicationBySlug(input.publicationSlug);
  if (!publication) throw new Error("Publicação não encontrada.");
  const offer = await getPublicationAccessOffer(publication.id, input.offerId);
  if (!offer || offer.status !== "published" || !offer.stripePriceId) throw new Error("Esta oferta não está disponível para assinatura.");
  const user = await getUserById(input.userId);
  if (!user?.email || !user.emailVerifiedAt) throw new Error("Confirme seu e-mail antes de assinar.");
  const existing = await getPublicationPaymentSubscription(publication.id, input.userId);
  if (existing && ["active", "trialing", "past_due"].includes(existing.status)) throw new Error("Você já possui uma assinatura desta publicação.");
  const returnPath = safeReturnPath(input.returnPath);
  const metadata = { publicationId: String(publication.id), publicationSlug: publication.slug, userId: String(input.userId), accessOfferId: String(offer.id), level: offer.level };
  const session = await stripeClient().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: offer.stripePriceId, quantity: 1 }],
    customer: existing?.providerCustomerId || undefined,
    customer_email: existing?.providerCustomerId ? undefined : user.email,
    client_reference_id: `${publication.id}:${input.userId}`,
    metadata,
    subscription_data: { metadata },
    success_url: `${appUrl()}/billing/success?returnTo=${encodeURIComponent(returnPath)}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl()}/billing/cancelled?returnTo=${encodeURIComponent(returnPath)}`,
    allow_promotion_codes: true,
  }, { idempotencyKey: `trama-checkout-${publication.id}-${input.userId}-${offer.id}-${Math.floor(Date.now() / 3_600_000)}` });
  if (!session.url) throw new Error("A Stripe não retornou a página de pagamento.");
  return { url: session.url, mode: stripeBillingStatus().mode };
}

export async function createStripeCustomerPortalSession(input: { publicationSlug: string; userId: number; returnPath: string }) {
  const publication = await getPublicationBySlug(input.publicationSlug);
  if (!publication) throw new Error("Publicação não encontrada.");
  const subscription = await getPublicationPaymentSubscription(publication.id, input.userId);
  if (!subscription?.providerCustomerId) throw new Error("Nenhuma assinatura Stripe foi encontrada nesta publicação.");
  const session = await stripeClient().billingPortal.sessions.create({ customer: subscription.providerCustomerId, return_url: `${appUrl()}${safeReturnPath(input.returnPath)}` });
  return { url: session.url };
}

function eventObjectId(event: Stripe.Event) {
  const object = event.data.object as { id?: string };
  return object.id ?? null;
}

async function processStripeEvent(event: Stripe.Event) {
  const eventAt = new Date(event.created * 1000);
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const subscriptionId = idOf(session.subscription);
    if (subscriptionId) await synchronizeSubscription(await stripeClient().subscriptions.retrieve(subscriptionId), eventAt);
    return;
  }
  if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted" || event.type === "customer.subscription.paused" || event.type === "customer.subscription.resumed") {
    await synchronizeSubscription(event.data.object as Stripe.Subscription, eventAt);
  }
}

export async function stripeWebhookHandler(req: Request, res: Response) {
  if (!ENV.stripeSecretKey || !ENV.stripeWebhookSecret) return res.status(503).json({ error: "Stripe webhook não configurado." });
  const signature = req.header("stripe-signature");
  if (!signature || !Buffer.isBuffer(req.body)) return res.status(400).json({ error: "Requisição Stripe inválida." });
  let event: Stripe.Event;
  try {
    event = stripeClient().webhooks.constructEvent(req.body, signature, ENV.stripeWebhookSecret);
  } catch {
    return res.status(400).json({ error: "Assinatura Stripe inválida." });
  }
  const claim = await beginPaymentWebhookEvent({ providerEventId: event.id, eventType: event.type, objectId: eventObjectId(event), providerCreatedAt: new Date(event.created * 1000) });
  if (!claim) return res.status(200).json({ received: true, duplicate: true });
  try {
    await processStripeEvent(event);
    await completePaymentWebhookEvent(event.id, claim.claimToken);
    return res.status(200).json({ received: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha ao processar evento Stripe.";
    await failPaymentWebhookEvent(event.id, claim.claimToken, message);
    return res.status(500).json({ error: "Falha ao processar evento Stripe." });
  }
}
