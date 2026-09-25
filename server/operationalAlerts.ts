import { createHash } from "node:crypto";
import { ENV } from "./_core/env";
import { claimOperationalAlertDelivery, recordOperationalAlertFailure, recordOperationalAlertSuccess } from "./db";

export type OperationalAlert = {
  alertType: string;
  firing: boolean;
  severity: "warning" | "critical";
  summary: string;
  description: string;
  context?: Record<string, unknown>;
};

export function operationalAlertsConfigured() {
  return Boolean(ENV.operationalAlertWebhookUrl && ENV.operationalAlertWebhookSecret.length >= 32);
}

function endpoint() {
  let url: URL;
  try { url = new URL(ENV.operationalAlertWebhookUrl); } catch { throw new Error("OPERATIONAL_ALERT_WEBHOOK_URL inválida."); }
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443") || url.hostname === "localhost" || url.hostname.endsWith(".local")) throw new Error("Alertas operacionais exigem uma URL HTTPS pública.");
  return url;
}

function fingerprint(alertType: string) {
  return createHash("sha256").update(`trama:${alertType}`).digest("hex");
}

export async function notifyOperationalAlert(alert: OperationalAlert) {
  if (!operationalAlertsConfigured()) return { configured: false, sent: false };
  const id = fingerprint(alert.alertType);
  const now = new Date();
  const state = alert.firing ? "firing" as const : "resolved" as const;
  const claimed = await claimOperationalAlertDelivery({ fingerprint: id, alertType: alert.alertType, state, severity: alert.severity, context: alert.context ?? {}, now });
  if (!claimed) return { configured: true, sent: false, deduplicated: true };
  const incidentStartedAt = claimed.incidentStartedAt.toISOString();
  const payload = {
    version: "4",
    groupKey: id,
    truncatedAlerts: 0,
    status: state,
    receiver: "trama-operational-webhook",
    groupLabels: { service: "trama-editorial", alertname: alert.alertType },
    commonLabels: { service: "trama-editorial", alertname: alert.alertType, severity: alert.severity },
    commonAnnotations: { summary: alert.summary, description: alert.description },
    externalURL: ENV.appUrl,
    notification_reason: state === "firing" ? "new_alert" : "resolved",
    alerts: [{ status: state, labels: { service: "trama-editorial", alertname: alert.alertType, severity: alert.severity }, annotations: { summary: alert.summary, description: alert.description }, startsAt: incidentStartedAt, endsAt: alert.firing ? "0001-01-01T00:00:00Z" : now.toISOString(), generatorURL: ENV.appUrl, fingerprint: id }],
  };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(endpoint(), { method: "POST", redirect: "manual", signal: controller.signal, headers: { "content-type": "application/json", authorization: `Bearer ${ENV.operationalAlertWebhookSecret}` }, body: JSON.stringify(payload) });
    if (response.status < 200 || response.status >= 300) throw new Error(`Endpoint respondeu HTTP ${response.status}.`);
    await recordOperationalAlertSuccess(id, claimed.claimToken);
    return { configured: true, sent: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha ao enviar alerta operacional.";
    await recordOperationalAlertFailure(id, claimed.claimToken, message);
    return { configured: true, sent: false, error: message };
  } finally {
    clearTimeout(timeout);
  }
}
