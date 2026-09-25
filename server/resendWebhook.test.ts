import type { WebhookEventPayload } from "resend";
import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({ recordResendWebhookEvent: vi.fn(), recordNewsletterDeliveryProviderEvent: vi.fn() }));
vi.mock("./db", () => dbMocks);

import { normalizeResendWebhookEvent, processResendWebhook } from "./resendWebhook";

const bouncedEvent: WebhookEventPayload = {
  type: "email.bounced",
  created_at: "2030-01-02T12:00:00.000Z",
  data: {
    created_at: "2030-01-02T12:00:00.000Z",
    email_id: "email_123",
    message_id: "message_123",
    from: "Trama <contato@trama.example>",
    to: ["Pessoa@Example.com"],
    subject: "Mensagem",
    tags: { category: "password-reset", reset_id: "17" },
    bounce: { message: "Mailbox unavailable", type: "Permanent", subType: "General" },
  },
};

describe("webhook da Resend", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbMocks.recordResendWebhookEvent.mockResolvedValue({ accepted: true });
    dbMocks.recordNewsletterDeliveryProviderEvent.mockResolvedValue({ matched: true });
  });

  it("normaliza bounce e cria uma supressão global", () => {
    expect(normalizeResendWebhookEvent("evt_123", bouncedEvent)).toEqual(expect.objectContaining({
      webhookEventId: "evt_123",
      eventType: "email.bounced",
      providerEmailId: "email_123",
      recipientEmail: "pessoa@example.com",
      category: "password-reset",
      detail: "Mailbox unavailable",
      suppression: { email: "pessoa@example.com", active: true, reason: "bounce", sourceId: "email_123" },
    }));
  });

  it("registra bounce transitório sem suprimir o destinatário", () => {
    const event = structuredClone(bouncedEvent);
    if (event.type !== "email.bounced") throw new Error("Fixture inválida.");
    event.data.bounce.type = "Transient";
    expect(normalizeResendWebhookEvent("evt_transient", event).suppression).toBeUndefined();
  });

  it("registra a remoção de uma supressão sem reativar envios implicitamente", () => {
    const event: WebhookEventPayload = {
      type: "suppression.removed",
      created_at: "2030-01-03T12:00:00.000Z",
      data: { id: "sup_1", email: "Pessoa@Example.com", origin: "manual", source_id: null, created_at: "2030-01-03T12:00:00.000Z" },
    };
    expect(normalizeResendWebhookEvent("evt_124", event).suppression).toEqual({ email: "pessoa@example.com", active: false, reason: "manual", sourceId: null });
  });

  it("registra o link e o instante do clique sem armazenar IP ou user agent", async () => {
    const event: WebhookEventPayload = {
      type: "email.clicked",
      created_at: "2030-01-04T12:00:01.000Z",
      data: {
        created_at: "2030-01-04T12:00:00.000Z",
        email_id: "email_click_1",
        message_id: "message_click_1",
        from: "Trama <contato@trama.example>",
        to: ["leitora@example.com"],
        subject: "Carta",
        tags: { category: "newsletter" },
        click: { ipAddress: "192.0.2.1", link: "https://trama.example/caderno/carta?token=nao-persistir#trecho", timestamp: "2030-01-04T12:00:00.500Z", userAgent: "Test browser" },
      },
    };
    const normalized = normalizeResendWebhookEvent("evt_click_1", event);
    expect(normalized).toEqual(expect.objectContaining({ eventType: "email.clicked", providerEmailId: "email_click_1", linkUrl: "https://trama.example/caderno/carta", occurredAt: new Date("2030-01-04T12:00:00.500Z") }));
    expect(normalized).not.toHaveProperty("ipAddress");
    expect(normalized).not.toHaveProperty("userAgent");
    await processResendWebhook({ webhookEventId: "evt_click_1", timestamp: "1700000000", signature: "v1,signature", payload: "{}", webhookSecret: "whsec_test", verify: vi.fn().mockReturnValue(event) });
    expect(dbMocks.recordNewsletterDeliveryProviderEvent).toHaveBeenCalledWith({ providerEmailId: "email_click_1", eventType: "email.clicked", occurredAt: new Date("2030-01-04T12:00:00.500Z"), detail: null, linkUrl: "https://trama.example/caderno/carta" });
  });

  it("encaminha a abertura assinada para a entrega correspondente", async () => {
    const event: WebhookEventPayload = {
      type: "email.opened",
      created_at: "2030-01-05T12:00:00.000Z",
      data: { created_at: "2030-01-05T11:59:00.000Z", email_id: "email_open_1", message_id: "message_open_1", from: "Trama <contato@trama.example>", to: ["leitora@example.com"], subject: "Carta", tags: { category: "newsletter" } },
    };
    await processResendWebhook({ webhookEventId: "evt_open_1", timestamp: "1700000000", signature: "v1,signature", payload: "{}", webhookSecret: "whsec_test", verify: vi.fn().mockReturnValue(event) });
    expect(dbMocks.recordNewsletterDeliveryProviderEvent).toHaveBeenCalledWith({ providerEmailId: "email_open_1", eventType: "email.opened", occurredAt: new Date("2030-01-05T12:00:00.000Z"), detail: null, linkUrl: null });
  });

  it("entrega o corpo bruto e os três cabeçalhos ao verificador antes de persistir", async () => {
    const verify = vi.fn().mockReturnValue(bouncedEvent);
    dbMocks.recordNewsletterDeliveryProviderEvent.mockResolvedValue({ matched: true, status: "failed" });

    await expect(processResendWebhook({ webhookEventId: "evt_123", timestamp: "1700000000", signature: "v1,signature", payload: "{\"raw\":true}", webhookSecret: "whsec_test", verify })).resolves.toEqual({ received: true, eventType: "email.bounced" });
    expect(verify).toHaveBeenCalledWith({ payload: "{\"raw\":true}", headers: { id: "evt_123", timestamp: "1700000000", signature: "v1,signature" }, webhookSecret: "whsec_test" });
    expect(dbMocks.recordResendWebhookEvent).toHaveBeenCalledWith(expect.objectContaining({ webhookEventId: "evt_123", eventType: "email.bounced" }));
    expect(dbMocks.recordNewsletterDeliveryProviderEvent).toHaveBeenCalledWith({ providerEmailId: "email_123", eventType: "email.bounced", occurredAt: new Date("2030-01-02T12:00:00.000Z"), detail: "Mailbox unavailable", linkUrl: null });
  });

  it("não aplica novamente um evento já persistido", async () => {
    dbMocks.recordResendWebhookEvent.mockResolvedValue({ accepted: false });
    const verify = vi.fn().mockReturnValue(bouncedEvent);
    await processResendWebhook({ webhookEventId: "evt_123", timestamp: "1700000000", signature: "v1,signature", payload: "{}", webhookSecret: "whsec_test", verify });
    expect(dbMocks.recordNewsletterDeliveryProviderEvent).not.toHaveBeenCalled();
  });
});
