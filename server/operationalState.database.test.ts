import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applyStripeSubscriptionState,
  beginPaymentWebhookEvent,
  claimOperationalAlertDelivery,
  deleteExpiredPublicationWebhookEvents,
  setDbForTesting,
} from "./db";

function selectResult(rows: unknown[]) {
  const terminal = Promise.resolve(rows) as Promise<unknown[]> & { limit: () => Promise<unknown[]> };
  terminal.limit = async () => rows;
  return { from: () => ({ where: () => terminal }) };
}

function transactionDb(tx: Record<string, unknown>) {
  return { transaction: async (callback: (value: typeof tx) => unknown) => callback(tx) };
}

describe("estado persistente de billing e alertas", () => {
  afterEach(() => setDbForTesting(null));

  it("cria um claim exclusivo para um novo evento Stripe", async () => {
    let inserted: Record<string, unknown> = {};
    const tx = {
      insert: vi.fn(() => ({
        values: (values: Record<string, unknown>) => {
          inserted = values;
          return { onDuplicateKeyUpdate: vi.fn().mockResolvedValue([{ affectedRows: 1 }]) };
        },
      })),
      select: vi.fn(() => ({ from: () => ({ where: () => ({ limit: async () => [{ claimToken: inserted.claimToken }] }) }) })),
      update: vi.fn(),
    };
    setDbForTesting(transactionDb(tx));

    const result = await beginPaymentWebhookEvent({ providerEventId: "evt_new", eventType: "customer.subscription.updated", now: new Date("2026-09-25T08:00:00.000Z") });

    expect(result?.claimToken).toBe(inserted.claimToken);
    expect(inserted).toMatchObject({ status: "processing", attemptCount: 1 });
    expect(inserted.leaseExpiresAt).toEqual(new Date("2026-09-25T08:05:00.000Z"));
    expect(tx.update).not.toHaveBeenCalled();
  });

  it("não toma um evento Stripe que ainda possui lease ativo", async () => {
    const updateWhere = vi.fn().mockResolvedValue([{ affectedRows: 0 }]);
    const tx = {
      insert: vi.fn(() => ({ values: () => ({ onDuplicateKeyUpdate: vi.fn().mockResolvedValue([{ affectedRows: 0 }]) }) })),
      select: vi.fn(() => ({ from: () => ({ where: () => ({ limit: async () => [{ claimToken: "claim_em_andamento" }] }) }) })),
      update: vi.fn(() => ({ set: () => ({ where: updateWhere }) })),
    };
    setDbForTesting(transactionDb(tx));

    await expect(beginPaymentWebhookEvent({ providerEventId: "evt_busy", eventType: "customer.subscription.updated" })).resolves.toBeNull();
    expect(updateWhere).toHaveBeenCalledOnce();
  });

  it("retoma um evento Stripe preso quando o lease expirou", async () => {
    const updateWhere = vi.fn().mockResolvedValue([{ affectedRows: 1 }]);
    const tx = {
      insert: vi.fn(() => ({ values: () => ({ onDuplicateKeyUpdate: vi.fn().mockResolvedValue([{ affectedRows: 0 }]) }) })),
      select: vi.fn(() => ({ from: () => ({ where: () => ({ limit: async () => [{ claimToken: "claim_antigo" }] }) }) })),
      update: vi.fn(() => ({ set: () => ({ where: updateWhere }) })),
    };
    setDbForTesting(transactionDb(tx));

    const result = await beginPaymentWebhookEvent({ providerEventId: "evt_stale", eventType: "customer.subscription.updated" });
    expect(result?.claimToken).toBeTruthy();
    expect(result?.claimToken).not.toBe("claim_antigo");
  });

  it("recusa reatribuir uma assinatura Stripe já vinculada a outra publicação", async () => {
    const tx = {
      select: vi.fn()
        .mockReturnValueOnce(selectResult([{ id: 7 }]))
        .mockReturnValueOnce(selectResult([{ id: 11 }]))
        .mockReturnValueOnce(selectResult([{ id: 1, publicationId: 99, userId: 11, accessOfferId: 7, providerCustomerId: "cus_1", level: "pro", lastProviderEventAt: null }])),
      insert: vi.fn(),
    };
    setDbForTesting(transactionDb(tx));

    await expect(applyStripeSubscriptionState({ publicationId: 30, userId: 11, accessOfferId: 7, providerCustomerId: "cus_1", providerSubscriptionId: "sub_1", level: "pro", status: "active", providerEventAt: new Date() })).rejects.toThrow(/diverge do vínculo original/i);
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it("não emite resolved antes de existir um incidente firing", async () => {
    let inserted: Record<string, unknown> = {};
    const updateWhere = vi.fn().mockResolvedValue([{ affectedRows: 1 }]);
    const tx = {
      insert: vi.fn(() => ({
        values: (values: Record<string, unknown>) => {
          inserted = values;
          return { onDuplicateKeyUpdate: vi.fn().mockResolvedValue([{ affectedRows: 1 }]) };
        },
      })),
      select: vi.fn(() => ({ from: () => ({ where: () => ({ limit: async () => [{ ...inserted, lastError: null }] }) }) })),
      update: vi.fn(() => ({ set: () => ({ where: updateWhere }) })),
    };
    setDbForTesting(transactionDb(tx));

    await expect(claimOperationalAlertDelivery({ fingerprint: "alert-1", alertType: "worker_failed", state: "resolved", severity: "critical", context: {} })).resolves.toBeNull();
  });

  it("preserva eventos antigos que ainda possuem entregas pendentes", async () => {
    const deleteWhere = vi.fn().mockResolvedValue([{ affectedRows: 1 }]);
    const database = {
      select: vi.fn()
        .mockReturnValueOnce(selectResult([{ id: 1 }, { id: 2 }]))
        .mockReturnValueOnce(selectResult([{ eventId: 2 }])),
      transaction: async (callback: (tx: { delete: ReturnType<typeof vi.fn> }) => unknown) => callback({ delete: vi.fn(() => ({ where: deleteWhere })) }),
    };
    setDbForTesting(database);

    await expect(deleteExpiredPublicationWebhookEvents(new Date("2026-01-01T00:00:00.000Z"))).resolves.toBe(1);
    expect(deleteWhere).toHaveBeenCalledTimes(2);
  });
});
