import { runScheduledPublicationCron } from "./scheduledCron";
import { deleteExpiredEmailDeliveryEvents, deleteExpiredEmailRateLimitBuckets } from "./db";
import { runNewsletterDeliveryCron } from "./newsletterDeliveryCron";

async function main() {
  let expiredEmailRateLimitBuckets = 0;
  let expiredEmailDeliveryEvents = 0;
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
  const publications = await runScheduledPublicationCron();
  let newsletters: Awaited<ReturnType<typeof runNewsletterDeliveryCron>>;
  try {
    newsletters = await runNewsletterDeliveryCron();
  } catch (error) {
    console.error("[scheduled-cron] Falha ao processar campanhas de newsletter", error);
    newsletters = { configured: true, inspected: 0, claimed: 0, sent: 0, retried: 0, failed: 1, skipped: 0 };
  }
  console.info("[scheduled-cron] Rotinas editoriais processadas", { publications, newsletters, expiredEmailRateLimitBuckets, expiredEmailDeliveryEvents });
  process.exit(publications.failed || newsletters.failed ? 1 : 0);
}

main().catch(error => {
  console.error(
    "[scheduled-cron] Falha ao processar publicações agendadas",
    error
  );
  process.exit(1);
});
