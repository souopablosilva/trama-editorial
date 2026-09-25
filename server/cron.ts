import { runScheduledPublicationCron } from "./scheduledCron";
import { deleteExpiredAuthenticationArtifacts, deleteExpiredEmailDeliveryEvents, deleteExpiredEmailRateLimitBuckets, deleteExpiredPublicationWebhookEvents, deleteOldPaymentWebhookEvents } from "./db";
import { runNewsletterDeliveryCron } from "./newsletterDeliveryCron";
import { notifyOperationalAlert } from "./operationalAlerts";
import { runPublicationWebhookCron } from "./publicationWebhookCron";
import { runAccountDeletionCron } from "./accountDeletionCron";

async function main() {
  let expiredEmailRateLimitBuckets = 0;
  let expiredEmailDeliveryEvents = 0;
  let expiredPublicationWebhookEvents = 0;
  let expiredPaymentWebhookEvents = 0;
  let expiredAuthenticationArtifacts = { invitations: 0, passwordResets: 0, emailVerifications: 0 };
  try { expiredEmailRateLimitBuckets = await deleteExpiredEmailRateLimitBuckets(); } catch (error) { console.warn("[scheduled-cron] Não foi possível limpar quotas de e-mail expiradas", error); }
  try { expiredEmailDeliveryEvents = await deleteExpiredEmailDeliveryEvents(); } catch (error) { console.warn("[scheduled-cron] Não foi possível limpar eventos antigos de e-mail", error); }
  try { expiredPublicationWebhookEvents = await deleteExpiredPublicationWebhookEvents(); } catch (error) { console.warn("[scheduled-cron] Não foi possível limpar eventos antigos de webhook", error); }
  try { expiredPaymentWebhookEvents = await deleteOldPaymentWebhookEvents(new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)); } catch (error) { console.warn("[scheduled-cron] Não foi possível limpar eventos antigos de cobrança", error); }
  try { expiredAuthenticationArtifacts = await deleteExpiredAuthenticationArtifacts(); } catch (error) { console.warn("[scheduled-cron] Não foi possível limpar artefatos expirados de autenticação", error); }

  let accountDeletions: Awaited<ReturnType<typeof runAccountDeletionCron>>;
  try { accountDeletions = await runAccountDeletionCron(); } catch (error) {
    console.error("[scheduled-cron] Falha estrutural ao processar exclusões de conta", error);
    accountDeletions = { inspected: 0, purged: 0, canceledSubscriptions: 0, missingSubscriptions: 0, failed: 1 };
  }

  let publications: Awaited<ReturnType<typeof runScheduledPublicationCron>>;
  try { publications = await runScheduledPublicationCron(); } catch (error) {
    console.error("[scheduled-cron] Falha estrutural ao processar publicações agendadas", error);
    publications = { inspected: 0, published: 0, skipped: 0, failed: 1 };
  }
  let newsletters: Awaited<ReturnType<typeof runNewsletterDeliveryCron>>;
  try { newsletters = await runNewsletterDeliveryCron(); } catch (error) {
    console.error("[scheduled-cron] Falha ao processar campanhas de newsletter", error);
    newsletters = { configured: true, inspected: 0, claimed: 0, sent: 0, retried: 0, failed: 1, skipped: 0 };
  }
  let webhooks: Awaited<ReturnType<typeof runPublicationWebhookCron>>;
  try { webhooks = await runPublicationWebhookCron(); } catch (error) {
    console.error("[scheduled-cron] Falha ao processar webhooks de publicação", error);
    webhooks = { configured: true, inspected: 0, claimed: 0, delivered: 0, retried: 0, failed: 1 };
  }

  await Promise.all([
    notifyOperationalAlert({ alertType: "scheduled_publications_failed", firing: publications.failed > 0, severity: "critical", summary: "Falha no agendamento editorial", description: `${publications.failed} publicação(ões) agendada(s) falharam neste ciclo.`, context: { failed: publications.failed, inspected: publications.inspected } }),
    notifyOperationalAlert({ alertType: "newsletter_delivery_failed", firing: newsletters.failed > 0, severity: "critical", summary: "Falha na entrega de newsletter", description: `${newsletters.failed} entrega(s) de newsletter falharam neste ciclo.`, context: { failed: newsletters.failed, retried: newsletters.retried, inspected: newsletters.inspected } }),
    notifyOperationalAlert({ alertType: "publication_webhook_delivery_failed", firing: webhooks.failed > 0, severity: "warning", summary: "Falha em webhook de publicação", description: `${webhooks.failed} entrega(s) de webhook falharam neste ciclo.`, context: { failed: webhooks.failed, retried: webhooks.retried, inspected: webhooks.inspected } }),
    notifyOperationalAlert({ alertType: "account_deletion_failed", firing: accountDeletions.failed > 0, severity: "critical", summary: "Falha na exclusão agendada de conta", description: `${accountDeletions.failed} conta(s) não puderam concluir a exclusão definitiva neste ciclo.`, context: { failed: accountDeletions.failed, inspected: accountDeletions.inspected, purged: accountDeletions.purged } }),
  ]);
  console.info("[scheduled-cron] Rotinas editoriais processadas", { publications, newsletters, webhooks, accountDeletions, expiredEmailRateLimitBuckets, expiredEmailDeliveryEvents, expiredPublicationWebhookEvents, expiredPaymentWebhookEvents, expiredAuthenticationArtifacts });
  process.exit(publications.failed || newsletters.failed || webhooks.failed || accountDeletions.failed ? 1 : 0);
}

main().catch(async error => {
  console.error("[scheduled-cron] Falha ao processar publicações agendadas", error);
  try {
    await notifyOperationalAlert({ alertType: "scheduler_worker_failed", firing: true, severity: "critical", summary: "Falha estrutural do scheduler", description: "O ciclo do scheduler foi interrompido antes de concluir as rotinas operacionais.", context: { phase: "main" } });
  } catch (alertError) {
    console.error("[scheduled-cron] Também não foi possível emitir o alerta de falha estrutural", alertError);
  }
  process.exit(1);
});
