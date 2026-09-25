import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  listDispatchablePublicationWebhookDeliveries: vi.fn(),
  claimPublicationWebhookDelivery: vi.fn(),
  completePublicationWebhookDelivery: vi.fn(),
}));
const deliveryMocks = vi.hoisted(() => ({
  publicationWebhooksConfigured: vi.fn(),
  deliverPublicationWebhook: vi.fn(),
  webhookRetryDelayMs: vi.fn(() => 60_000),
}));
vi.mock("./db", () => dbMocks);
vi.mock("./publicationWebhooks", () => deliveryMocks);

import { runPublicationWebhookCron } from "./publicationWebhookCron";

describe("publication webhook cron", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    deliveryMocks.publicationWebhooksConfigured.mockReturnValue(true);
    dbMocks.listDispatchablePublicationWebhookDeliveries.mockResolvedValue([{ id: 1, publicationId: 30, eventId: 2, endpointId: 3 }]);
    dbMocks.claimPublicationWebhookDelivery.mockResolvedValue({ id: 1, publicationId: 30, endpointId: 3, endpointStatus: "active", attemptCount: 1 });
    dbMocks.completePublicationWebhookDelivery.mockResolvedValue({ status: "delivered" });
  });

  it("não consulta filas quando a assinatura não está configurada", async () => {
    deliveryMocks.publicationWebhooksConfigured.mockReturnValue(false);
    await expect(runPublicationWebhookCron()).resolves.toMatchObject({ configured: false, inspected: 0 });
    expect(dbMocks.listDispatchablePublicationWebhookDeliveries).not.toHaveBeenCalled();
  });

  it("confirma uma entrega aceita", async () => {
    deliveryMocks.deliverPublicationWebhook.mockResolvedValue({ status: "delivered", responseStatus: 204, retry: false });
    await expect(runPublicationWebhookCron(new Date("2026-09-25T08:00:00Z"))).resolves.toMatchObject({ claimed: 1, delivered: 1, retried: 0, failed: 0 });
    expect(dbMocks.completePublicationWebhookDelivery).toHaveBeenCalledWith(expect.objectContaining({ deliveryId: 1, publicationId: 30, endpointId: 3, delivered: true, retry: false, responseStatus: 204 }));
  });

  it("reenfileira falhas transitórias antes do limite de tentativas", async () => {
    deliveryMocks.deliverPublicationWebhook.mockResolvedValue({ status: "failed", responseStatus: 503, retry: true });
    await expect(runPublicationWebhookCron(new Date("2026-09-25T08:00:00Z"))).resolves.toMatchObject({ delivered: 0, retried: 1, failed: 0 });
    expect(dbMocks.completePublicationWebhookDelivery).toHaveBeenCalledWith(expect.objectContaining({ delivered: false, retry: true, nextAttemptAt: new Date("2026-09-25T08:01:00Z") }));
  });
});
