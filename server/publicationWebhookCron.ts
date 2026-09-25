import { ENV } from "./_core/env";
import {
  claimPublicationWebhookDelivery,
  completePublicationWebhookDelivery,
  listDispatchablePublicationWebhookDeliveries,
} from "./db";
import { deliverPublicationWebhook, publicationWebhooksConfigured, webhookRetryDelayMs } from "./publicationWebhooks";

export async function runPublicationWebhookCron(now = new Date()) {
  const summary = { configured: publicationWebhooksConfigured(), inspected: 0, claimed: 0, delivered: 0, retried: 0, failed: 0 };
  if (!summary.configured) return summary;
  const candidates = await listDispatchablePublicationWebhookDeliveries(now, ENV.publicationWebhookBatchSize, ENV.publicationWebhookMaxAttempts);
  summary.inspected = candidates.length;
  for (const candidate of candidates) {
    const delivery = await claimPublicationWebhookDelivery(candidate, now, ENV.publicationWebhookMaxAttempts, ENV.publicationWebhookLeaseMs);
    if (!delivery || delivery.endpointStatus !== "active") continue;
    summary.claimed += 1;
    const result = await deliverPublicationWebhook(delivery);
    const mayRetry = result.status === "failed" && result.retry && delivery.attemptCount < ENV.publicationWebhookMaxAttempts;
    await completePublicationWebhookDelivery({
      deliveryId: delivery.id,
      publicationId: delivery.publicationId,
      endpointId: delivery.endpointId,
      delivered: result.status === "delivered",
      retry: mayRetry,
      responseStatus: "responseStatus" in result ? result.responseStatus : null,
      errorMessage: "errorMessage" in result ? result.errorMessage : result.status === "not_configured" ? "Entrega de webhooks não configurada." : null,
      nextAttemptAt: mayRetry ? new Date(now.getTime() + webhookRetryDelayMs(delivery.attemptCount)) : null,
      now,
    });
    if (result.status === "delivered") summary.delivered += 1;
    else if (mayRetry) summary.retried += 1;
    else summary.failed += 1;
  }
  return summary;
}
