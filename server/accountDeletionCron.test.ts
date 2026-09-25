import { describe, expect, it, vi } from "vitest";
import { runAccountDeletionCron } from "./accountDeletionCron";

describe("account deletion cron", () => {
  it("cancela assinaturas Stripe antes de apagar a conta", async () => {
    const order: string[] = [];
    const result = await runAccountDeletionCron(new Date("2030-02-01T00:00:00.000Z"), {
      listDue: vi.fn().mockResolvedValue([{ id: 41, slug: "cliente", deletionScheduledFor: new Date("2030-01-31T00:00:00.000Z") }]),
      listSubscriptions: vi.fn().mockResolvedValue([{ providerSubscriptionId: "sub_a" }, { providerSubscriptionId: "sub_b" }]),
      cancelSubscriptions: vi.fn(async ids => { order.push(`cancel:${ids.join(",")}`); return { inspected: 2, canceled: 2, missing: 0 }; }),
      purge: vi.fn(async () => { order.push("purge"); return { purged: true as const, accountId: 41, publicationCount: 2 }; }),
    });

    expect(order).toEqual(["cancel:sub_a,sub_b", "purge"]);
    expect(result).toEqual({ inspected: 1, purged: 1, canceledSubscriptions: 2, missingSubscriptions: 0, failed: 0 });
  });

  it("preserva dados para retry quando o provedor financeiro falha", async () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const purge = vi.fn();
    const result = await runAccountDeletionCron(new Date("2030-02-01T00:00:00.000Z"), {
      listDue: vi.fn().mockResolvedValue([{ id: 42, slug: "cliente-dois", deletionScheduledFor: new Date("2030-01-31T00:00:00.000Z") }]),
      listSubscriptions: vi.fn().mockResolvedValue([{ providerSubscriptionId: "sub_failed" }]),
      cancelSubscriptions: vi.fn().mockRejectedValue(new Error("Stripe indisponível")),
      purge,
    });

    expect(purge).not.toHaveBeenCalled();
    expect(result.failed).toBe(1);
    expect(result.purged).toBe(0);
    errorLog.mockRestore();
  });
});
