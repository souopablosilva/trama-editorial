import { beforeEach, describe, expect, it, vi } from "vitest";
import { runNewsletterDeliveryCron } from "./newsletterDeliveryCron";

const candidate = { id: 41, publicationId: 7, campaignId: 9, subscriberId: 11, email: "leitora@example.com", retryGeneration: 0 };
const claimed = {
  ...candidate,
  attemptCount: 1,
  campaignTitle: "Carta",
  subject: "Carta da semana",
  previewText: "Prévia",
  body: "Conteúdo editorial",
  publicationName: "O café que te dei",
  publicationSlug: "o-cafe",
  accountSlug: "caderno",
};

function dependencies() {
  return {
    configured: vi.fn().mockResolvedValue(true),
    list: vi.fn().mockResolvedValue([candidate]),
    claim: vi.fn().mockResolvedValue(claimed),
    complete: vi.fn().mockResolvedValue(true),
    reconcile: vi.fn().mockResolvedValue({ status: "sent", pending: 0, failed: 0, total: 1 }),
    send: vi.fn().mockResolvedValue({ status: "sent", id: "email_41" }),
    sleep: vi.fn().mockResolvedValue(undefined),
  };
}

describe("runNewsletterDeliveryCron", () => {
  beforeEach(() => vi.clearAllMocks());

  it("não consulta a fila enquanto a entrega não está configurada", async () => {
    const deps = dependencies();
    deps.configured.mockResolvedValue(false);
    await expect(runNewsletterDeliveryCron(new Date(), {}, deps as any)).resolves.toEqual({ configured: false, inspected: 0, claimed: 0, sent: 0, retried: 0, failed: 0, skipped: 0 });
    expect(deps.list).not.toHaveBeenCalled();
  });

  it("faz claim, envia, persiste o id do provedor e respeita o intervalo", async () => {
    const deps = dependencies();
    const now = new Date("2030-01-01T12:00:00.000Z");
    await expect(runNewsletterDeliveryCron(now, { limit: 10, maxAttempts: 3, leaseMs: 60000, sendIntervalMs: 250 }, deps as any)).resolves.toEqual({ configured: true, inspected: 1, claimed: 1, sent: 1, retried: 0, failed: 0, skipped: 0 });
    expect(deps.list).toHaveBeenCalledWith(now, 10, 3, 60000);
    expect(deps.claim).toHaveBeenCalledWith(candidate, now, 3, 60000);
    expect(deps.complete).toHaveBeenCalledWith({ deliveryId: 41, status: "sent", providerEmailId: "email_41", now });
    expect(deps.reconcile).toHaveBeenCalledWith(9, now);
    expect(deps.sleep).toHaveBeenCalledWith(250);
  });

  it("reenfileira falha transitória e encerra após a última tentativa", async () => {
    const transient = dependencies();
    transient.send.mockResolvedValue({ status: "failed", message: "timeout" });
    await expect(runNewsletterDeliveryCron(new Date(), { maxAttempts: 3, sendIntervalMs: 0 }, transient as any)).resolves.toMatchObject({ retried: 1, failed: 0 });
    expect(transient.complete).toHaveBeenCalledWith(expect.objectContaining({ deliveryId: 41, status: "pending", failureReason: "timeout" }));

    const finalAttempt = dependencies();
    finalAttempt.claim.mockResolvedValue({ ...claimed, attemptCount: 3 });
    finalAttempt.send.mockResolvedValue({ status: "failed", message: "provider rejected" });
    await expect(runNewsletterDeliveryCron(new Date(), { maxAttempts: 3, sendIntervalMs: 0 }, finalAttempt as any)).resolves.toMatchObject({ retried: 0, failed: 1 });
    expect(finalAttempt.complete).toHaveBeenCalledWith(expect.objectContaining({ deliveryId: 41, status: "failed", failureReason: "provider rejected" }));
  });

  it("marca supressões como ignoradas sem consumir intervalo do provedor", async () => {
    const deps = dependencies();
    deps.send.mockResolvedValue({ status: "suppressed", message: "suppressed" });
    await expect(runNewsletterDeliveryCron(new Date(), { sendIntervalMs: 600 }, deps as any)).resolves.toMatchObject({ skipped: 1, sent: 0 });
    expect(deps.complete).toHaveBeenCalledWith(expect.objectContaining({ status: "skipped" }));
    expect(deps.sleep).not.toHaveBeenCalled();
  });

  it("não arrisca duplicar uma entrega incerta depois de 24 horas", async () => {
    const deps = dependencies();
    deps.claim.mockResolvedValue({ ...claimed, lastAttemptAt: new Date("2030-01-01T00:00:00.000Z") });
    const now = new Date("2030-01-02T00:00:00.000Z");
    await expect(runNewsletterDeliveryCron(now, {}, deps as any)).resolves.toMatchObject({ failed: 1, sent: 0 });
    expect(deps.send).not.toHaveBeenCalled();
    expect(deps.complete).toHaveBeenCalledWith(expect.objectContaining({ status: "failed", failureReason: expect.stringContaining("janela idempotente") }));
  });
});
