import { runScheduledPublicationCron } from "./scheduledCron";
import { deleteExpiredEmailDeliveryEvents, deleteExpiredEmailRateLimitBuckets } from "./db";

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
  const result = await runScheduledPublicationCron();
  console.info("[scheduled-cron] Publicações vencidas processadas", { ...result, expiredEmailRateLimitBuckets, expiredEmailDeliveryEvents });
  process.exit(result.failed ? 1 : 0);
}

main().catch(error => {
  console.error(
    "[scheduled-cron] Falha ao processar publicações agendadas",
    error
  );
  process.exit(1);
});
