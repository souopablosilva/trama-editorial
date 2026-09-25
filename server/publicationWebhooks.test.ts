import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ENV } from "./_core/env";
import {
  assertSafePublicationWebhookUrl,
  deliverPublicationWebhook,
  derivePublicationWebhookSecret,
  signPublicationWebhook,
  verifyPublicationWebhookSignature,
  webhookRetryDelayMs,
} from "./publicationWebhooks";

const publicLookup = vi.fn(async () => [{ address: "1.1.1.1", family: 4 }]) as any;

describe("publication webhooks", () => {
  const originalSecret = ENV.publicationWebhookSecret;

  beforeEach(() => {
    ENV.publicationWebhookSecret = "segredo-de-webhook-com-mais-de-32-caracteres";
    publicLookup.mockClear();
  });

  afterEach(() => {
    ENV.publicationWebhookSecret = originalSecret;
  });

  it("deriva um segredo por endpoint e verifica assinaturas sem persistir o segredo", () => {
    const secret = derivePublicationWebhookSecret(12, "salt-seguro");
    const signature = signPublicationWebhook(secret, "evt_1", 123, "{\"ok\":true}");
    expect(secret).toMatch(/^trama_whsec_/);
    expect(verifyPublicationWebhookSignature({ secret, eventUid: "evt_1", timestamp: 123, body: "{\"ok\":true}", signature: `v1=${signature}` })).toBe(true);
    expect(verifyPublicationWebhookSignature({ secret, eventUid: "evt_1", timestamp: 123, body: "{}", signature: `v1=${signature}` })).toBe(false);
  });

  it("recusa localhost, portas alternativas e endereços privados resolvidos por DNS", async () => {
    await expect(assertSafePublicationWebhookUrl("http://example.com/hook", publicLookup)).rejects.toThrow(/HTTPS/);
    await expect(assertSafePublicationWebhookUrl("https://localhost/hook", publicLookup)).rejects.toThrow(/público/);
    await expect(assertSafePublicationWebhookUrl("https://example.com:8443/hook", publicLookup)).rejects.toThrow(/porta padrão/);
    const privateLookup = vi.fn(async () => [{ address: "10.0.0.2", family: 4 }]) as any;
    await expect(assertSafePublicationWebhookUrl("https://hooks.example.com/trama", privateLookup)).rejects.toThrow(/rede não pública/);
  });

  it("entrega um envelope assinado sem seguir redirecionamentos", async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 204 })) as any;
    const result = await deliverPublicationWebhook({
      eventUid: "evt_1",
      eventType: "content.created",
      publicationId: 30,
      payload: JSON.stringify({ id: 9, slug: "guia" }),
      occurredAt: new Date("2026-09-25T08:00:00Z"),
      endpointId: 12,
      endpointUrl: "https://hooks.example.com/trama",
      secretSalt: "salt-seguro",
    }, { fetcher, lookup: publicLookup });

    expect(result).toEqual({ status: "delivered", responseStatus: 204, retry: false });
    const [, request] = fetcher.mock.calls[0];
    expect(request.redirect).toBe("manual");
    expect(request.headers["trama-signature"]).toMatch(/^v1=[a-f0-9]{64}$/);
    expect(JSON.parse(request.body)).toMatchObject({ id: "evt_1", type: "content.created", publicationId: 30, data: { slug: "guia" } });
  });

  it("repete apenas falhas transitórias com backoff limitado", async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 429 })) as any;
    const result = await deliverPublicationWebhook({ eventUid: "evt_2", eventType: "content.updated", publicationId: 30, payload: "{}", occurredAt: new Date(), endpointId: 12, endpointUrl: "https://hooks.example.com/trama", secretSalt: "salt" }, { fetcher, lookup: publicLookup });
    expect(result).toEqual({ status: "failed", responseStatus: 429, retry: true });
    expect(webhookRetryDelayMs(1)).toBe(60_000);
    expect(webhookRetryDelayMs(20)).toBe(3_600_000);
  });
});
