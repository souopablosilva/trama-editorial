import { runScheduledPublicationCron } from "./scheduledCron";
import { deleteExpiredEmailDeliveryEvents, deleteExpiredEmailRateLimitBuckets, deleteExpiredPublicationWebhookEvents } from "./db";
import { runNewsletterDeliveryCron } from "./newsletterDeliveryCron";
import { runPublicationWebhookCron } from "./publicationWebhookCron";

async function main() {
  let expiredEmailRateLimitBuckets = 0;
  let expiredEmailDeliveryEvents = 0;
  let expiredPublicationWebhookEvents = 0;
  try {
    expiredEmailRateLimitBuckets = await deleteExpiredEmailRateLimitBuckets();
  } catch (error) {
    console.warn("[scheduled-cron] Não foi possível limpar quotas de e-mail expiradas", error);
  }
  try {
    expiredEmailDeliveryEvents = await deleteExpiredEmailDeliveryEvents();
  } catch (error) {
    console.warn("[scheduled-cron] Não foi possível limpar eventos antigos de e-mail", error);
  }
  try {
    expiredPublicationWebhookEvents = await deleteExpiredPublicationWebhookEvents();
  } catch (error) {
    console.warn("[scheduled-cron] Não foi possível limpar eventos antigos de webhook", error);
  }
  const publications = await runScheduledPublicationCron();
  let newsletters: Awaited<ReturnType<typeof runNewsletterDeliveryCron>>;
  try {
    newsletters = await runNewsletterDeliveryCron();
  } catch (error) {
    console.error("[scheduled-cron] Falha ao processar campanhas de newsletter", error);
    newsletters = { configured: true, inspected: 0, claimed: 0, sent: 0, retried: 0, failed: 1, skipped: 0 };
  }
  let webhooks: Awaited<ReturnType<typeof runPublicationWebhookCron>>;
  try {
    webhooks = await runPublicationWebhookCron();
  } catch (error) {
    console.error("[scheduled-cron] Falha ao processar webhooks de publicação", error);
    webhooks = { configured: true, inspected: 0, claimed: 0, delivered: 0, retried: 0, failed: 1 };
  }
  console.info("[scheduled-cron] Rotinas editoriais processadas", { publications, newsletters, webhooks, expiredEmailRateLimitBuckets, expiredEmailDeliveryEvents, expiredPublicationWebhookEvents });
  process.exit(publications.failed || newsletters.failed || webhooks.failed ? 1 : 0);
}

main().catch(error => {
  console.error("[scheduled-cron] Falha ao processar publicações agendadas", error);
  process.exit(1);
});
