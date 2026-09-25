import { ENV } from "./_core/env";
import {
  claimNewsletterDelivery,
  completeNewsletterDelivery,
  listDispatchableNewsletterDeliveries,
  reconcileNewsletterCampaignStatus,
  type NewsletterDeliveryCandidate,
} from "./db";
import { isNewsletterDeliveryConfigured, sendNewsletterCampaignEmail } from "./newsletterDelivery";

const wait = (milliseconds: number) => new Promise(resolve => setTimeout(resolve, milliseconds));
const RESEND_IDEMPOTENCY_SAFETY_WINDOW_MS = 23 * 60 * 60 * 1000;

type NewsletterDeliveryDependencies = {
  configured: () => Promise<boolean>;
  list: typeof listDispatchableNewsletterDeliveries;
  claim: typeof claimNewsletterDelivery;
  complete: typeof completeNewsletterDelivery;
  reconcile: typeof reconcileNewsletterCampaignStatus;
  send: typeof sendNewsletterCampaignEmail;
  sleep: (milliseconds: number) => Promise<unknown>;
};

const defaultDependencies: NewsletterDeliveryDependencies = {
  configured: isNewsletterDeliveryConfigured,
  list: listDispatchableNewsletterDeliveries,
  claim: claimNewsletterDelivery,
  complete: completeNewsletterDelivery,
  reconcile: reconcileNewsletterCampaignStatus,
  send: sendNewsletterCampaignEmail,
  sleep: wait,
};

export async function runNewsletterDeliveryCron(
  now = new Date(),
  options: {
    limit?: number;
    maxAttempts?: number;
    leaseMs?: number;
    sendIntervalMs?: number;
  } = {},
  dependencies: NewsletterDeliveryDependencies = defaultDependencies,
) {
  const limit = options.limit ?? ENV.newsletterDeliveryBatchSize;
  const maxAttempts = options.maxAttempts ?? ENV.newsletterDeliveryMaxAttempts;
  const leaseMs = options.leaseMs ?? ENV.newsletterDeliveryLeaseMs;
  const sendIntervalMs = options.sendIntervalMs ?? ENV.newsletterSendIntervalMs;
  if (!(await dependencies.configured())) return { configured: false as const, inspected: 0, claimed: 0, sent: 0, retried: 0, failed: 0, skipped: 0 };

  const candidates = await dependencies.list(now, limit, maxAttempts, leaseMs);
  const totals = { configured: true as const, inspected: candidates.length, claimed: 0, sent: 0, retried: 0, failed: 0, skipped: 0 };
  for (const candidate of candidates as NewsletterDeliveryCandidate[]) {
    const delivery = await dependencies.claim(candidate, now, maxAttempts, leaseMs);
    if (!delivery) continue;
    totals.claimed += 1;
    if (delivery.lastAttemptAt && now.getTime() - delivery.lastAttemptAt.getTime() >= RESEND_IDEMPOTENCY_SAFETY_WINDOW_MS) {
      await dependencies.complete({ deliveryId: delivery.id, status: "failed", failureReason: "Resultado incerto após expirar a janela idempotente da Resend; revise e reenfileire manualmente.", now });
      await dependencies.reconcile(delivery.campaignId, now);
      totals.failed += 1;
      continue;
    }
    let contactedProvider = false;
    try {
      const result = await dependencies.send({
        deliveryId: delivery.id,
        retryGeneration: delivery.retryGeneration,
        publicationId: delivery.publicationId,
        subscriberId: delivery.subscriberId,
        recipientEmail: delivery.email,
        publicationName: delivery.publicationName,
        accountSlug: delivery.accountSlug,
        publicationSlug: delivery.publicationSlug,
        subject: delivery.subject,
        previewText: delivery.previewText,
        body: delivery.body,
      });
      contactedProvider = result.status === "sent" || result.status === "failed";
      if (result.status === "sent") {
        await dependencies.complete({ deliveryId: delivery.id, status: "sent", providerEmailId: result.id, now });
        totals.sent += 1;
      } else if (result.status === "suppressed" || result.status === "inactive" || result.status === "test_recipient_required") {
        await dependencies.complete({ deliveryId: delivery.id, status: "skipped", failureReason: result.message, now });
        totals.skipped += 1;
      } else if (result.status === "not_configured") {
        await dependencies.complete({ deliveryId: delivery.id, status: "pending", failureReason: result.message, now });
        totals.retried += 1;
      } else if (delivery.attemptCount < maxAttempts) {
        await dependencies.complete({ deliveryId: delivery.id, status: "pending", failureReason: result.message, now });
        totals.retried += 1;
      } else {
        await dependencies.complete({ deliveryId: delivery.id, status: "failed", failureReason: result.message, now });
        totals.failed += 1;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Falha desconhecida ao entregar a newsletter.";
      if (delivery.attemptCount < maxAttempts) {
        await dependencies.complete({ deliveryId: delivery.id, status: "pending", failureReason: message, now });
        totals.retried += 1;
      } else {
        await dependencies.complete({ deliveryId: delivery.id, status: "failed", failureReason: message, now });
        totals.failed += 1;
      }
    }
    await dependencies.reconcile(delivery.campaignId, now);
    if (contactedProvider && sendIntervalMs > 0) await dependencies.sleep(sendIntervalMs);
  }
  return totals;
}
