import { runScheduledPublicationCron } from "./scheduledCron";

async function main() {
  const result = await runScheduledPublicationCron();
  console.info("[scheduled-cron] Publicações vencidas processadas", result);
  process.exit(result.failed ? 1 : 0);
}

main().catch(error => {
  console.error(
    "[scheduled-cron] Falha ao processar publicações agendadas",
    error
  );
  process.exit(1);
});
