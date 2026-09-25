import { createHmac, timingSafeEqual } from "node:crypto";
import { lookup as dnsLookup } from "node:dns/promises";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { ENV } from "./_core/env";

export type WebhookDeliveryInput = {
  eventUid: string;
  eventType: string;
  publicationId: number;
  payload: string;
  occurredAt: Date;
  endpointId: number;
  endpointUrl: string;
  secretSalt: string;
};

export function publicationWebhooksConfigured() {
  return ENV.publicationWebhookSecret.length >= 32;
}

export function derivePublicationWebhookSecret(endpointId: number, secretSalt: string) {
  if (!publicationWebhooksConfigured()) throw new Error("A assinatura de webhooks não está configurada neste ambiente.");
  const digest = createHmac("sha256", ENV.publicationWebhookSecret).update(`${endpointId}.${secretSalt}`).digest("base64url");
  return `trama_whsec_${digest}`;
}

export function signPublicationWebhook(secret: string, eventUid: string, timestamp: number, body: string) {
  return createHmac("sha256", secret).update(`${eventUid}.${timestamp}.${body}`).digest("hex");
}

export function verifyPublicationWebhookSignature(input: { secret: string; eventUid: string; timestamp: number; body: string; signature: string }) {
  const expected = signPublicationWebhook(input.secret, input.eventUid, input.timestamp, input.body);
  const supplied = input.signature.replace(/^v1=/, "");
  if (!/^[a-f0-9]{64}$/.test(supplied)) return false;
  return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(supplied, "hex"));
}

function isPublicIpv4(address: string) {
  const octets = address.split(".").map(Number);
  if (octets.length !== 4 || octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) return false;
  const [a, b, c] = octets;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  if (a === 198 && (b === 18 || b === 19)) return false;
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return false;
  if (a === 198 && b === 51 && c === 100) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  return true;
}

function isPublicIp(address: string) {
  if (isIP(address) === 4) return isPublicIpv4(address);
  if (isIP(address) !== 6) return false;
  const normalized = address.toLowerCase();
  if (normalized === "::" || normalized === "::1" || normalized.startsWith("fc") || normalized.startsWith("fd") || normalized.startsWith("fe8") || normalized.startsWith("fe9") || normalized.startsWith("fea") || normalized.startsWith("feb") || normalized.startsWith("ff")) return false;
  const mapped = normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)?.[1];
  return mapped ? isPublicIpv4(mapped) : true;
}

async function resolveSafePublicationWebhookUrl(value: string, lookup = dnsLookup) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Informe uma URL HTTPS válida para o webhook.");
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port && url.port !== "443") throw new Error("Webhooks aceitam somente URLs HTTPS públicas na porta padrão.");
  if (url.hostname === "localhost" || url.hostname.endsWith(".local")) throw new Error("O endpoint do webhook precisa ser público.");
  const addresses = await lookup(url.hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some((entry) => !isPublicIp(entry.address))) throw new Error("O endpoint do webhook resolve para uma rede não pública.");
  return { url, addresses };
}

export async function assertSafePublicationWebhookUrl(value: string, lookup = dnsLookup) {
  return (await resolveSafePublicationWebhookUrl(value, lookup)).url.toString();
}

export function webhookRetryDelayMs(attemptCount: number) {
  return Math.min(60 * 60 * 1000, 60 * 1000 * 2 ** Math.max(0, attemptCount - 1));
}

async function postPinnedWebhook(url: URL, address: { address: string; family: number }, body: string, headers: Record<string, string>) {
  return new Promise<number>((resolve, reject) => {
    const request = httpsRequest({
      protocol: "https:",
      hostname: address.address,
      port: 443,
      path: `${url.pathname}${url.search}`,
      method: "POST",
      servername: url.hostname,
      timeout: ENV.publicationWebhookTimeoutMs,
      headers: { ...headers, host: url.host, "content-length": Buffer.byteLength(body).toString() },
      agent: false,
    }, response => {
      response.resume();
      resolve(response.statusCode ?? 500);
    });
    request.on("timeout", () => request.destroy(new Error("O endpoint excedeu o tempo limite.")));
    request.on("error", reject);
    request.end(body);
  });
}

export async function deliverPublicationWebhook(input: WebhookDeliveryInput, options: { fetcher?: typeof fetch; lookup?: typeof dnsLookup } = {}) {
  if (!publicationWebhooksConfigured()) return { status: "not_configured" as const };
  const resolved = await resolveSafePublicationWebhookUrl(input.endpointUrl, options.lookup ?? dnsLookup);
  const endpointUrl = resolved.url.toString();
  const eventData = JSON.parse(input.payload) as Record<string, unknown>;
  const body = JSON.stringify({
    id: input.eventUid,
    type: input.eventType,
    publicationId: input.publicationId,
    createdAt: input.occurredAt.toISOString(),
    data: eventData,
  });
  const timestamp = Math.floor(Date.now() / 1000);
  const secret = derivePublicationWebhookSecret(input.endpointId, input.secretSalt);
  const signature = signPublicationWebhook(secret, input.eventUid, timestamp, body);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ENV.publicationWebhookTimeoutMs);
  try {
    const headers = { "content-type": "application/json", "user-agent": "Trama-Editorial-Webhooks/1.0", "trama-id": input.eventUid, "trama-timestamp": String(timestamp), "trama-signature": `v1=${signature}` };
    const responseStatus = options.fetcher
      ? (await options.fetcher(endpointUrl, { method: "POST", redirect: "manual", signal: controller.signal, headers, body })).status
      : await postPinnedWebhook(resolved.url, resolved.addresses[0], body, headers);
    const delivered = responseStatus >= 200 && responseStatus < 300;
    const retry = responseStatus === 408 || responseStatus === 425 || responseStatus === 429 || responseStatus >= 500;
    return { status: delivered ? "delivered" as const : "failed" as const, responseStatus, retry };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha de rede ao entregar webhook.";
    return { status: "failed" as const, responseStatus: null, retry: true, errorMessage: message };
  } finally {
    clearTimeout(timeout);
  }
}
