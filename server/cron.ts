import { runScheduledPublicationCron } from "./scheduledCron";
import { deleteExpiredEmailRateLimitBuckets } from "./db";

async function main() {
  let expiredEmailRateLimitBuckets = 0;
  try {
    expiredEmailRateLimitBuckets = await deleteExpiredEmailRateLimitBuckets();
  } catch (error) {
    console.warn("[scheduled-cron] Não foi possível limpar quotas de e-mail expiradas", error);
  }
  const result = await runScheduledPublicationCron();
  console.info("[scheduled-cron] Publicações vencidas processadas", { ...result, expiredEmailRateLimitBuckets });
  process.exit(result.failed ? 1 : 0);
}

main().catch(error => {
  console.error(
    "[scheduled-cron] Falha ao processar publicações agendadas",
    error
  );
  process.exit(1);
});
