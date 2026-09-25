import { afterEach, describe, expect, it, vi } from "vitest";
import { accounts, publicationPaymentSubscriptions, publications } from "../drizzle/schema";
import { cancelAccountDeletion, purgeAccountData, requestAccountDeletion, setDbForTesting } from "./db";

function membershipSelect(rows: unknown[]) {
  return { from: () => ({ innerJoin: () => ({ where: () => ({ limit: () => ({ for: async () => rows }) }) }) }) };
}

function simpleSelect(rows: unknown[]) {
  const terminal = Promise.resolve(rows) as Promise<unknown[]> & { limit: () => Promise<unknown[]> };
  terminal.limit = async () => rows;
  return { from: () => ({ where: () => terminal }) };
}

function dueSelect(rows: unknown[]) {
  return { from: () => ({ where: () => ({ limit: () => ({ for: async () => rows }) }) }) };
}

describe("persistência do encerramento de conta", () => {
  afterEach(() => setDbForTesting(null));

  it("agenda 30 dias e permite recuperação pela proprietária", async () => {
    const now = new Date("2030-01-01T12:00:00.000Z");
    const scheduled = new Date("2030-01-31T12:00:00.000Z");
    const setValues: Array<Record<string, unknown>> = [];
    const tx = {
      select: vi.fn()
        .mockReturnValueOnce(membershipSelect([{ account: { id: 14, slug: "cliente", status: "active", deletionScheduledFor: null }, role: "owner" }]))
        .mockReturnValueOnce(simpleSelect([{ id: 14, slug: "cliente", status: "archived", deletionScheduledFor: scheduled }]))
        .mockReturnValueOnce(membershipSelect([{ account: { id: 14, slug: "cliente", status: "archived", deletionScheduledFor: scheduled }, role: "owner" }]))
        .mockReturnValueOnce(simpleSelect([{ id: 14, slug: "cliente", status: "active", deletionScheduledFor: null }])),
      update: vi.fn(() => ({ set: (values: Record<string, unknown>) => { setValues.push(values); return { where: vi.fn().mockResolvedValue([{ affectedRows: 1 }]) }; } })),
      insert: vi.fn(() => ({ values: vi.fn().mockResolvedValue([{ affectedRows: 1 }]) })),
    };
    setDbForTesting({ transaction: async (callback: (value: typeof tx) => unknown) => callback(tx) });

    await expect(requestAccountDeletion("cliente", 7, "cliente", now)).resolves.toMatchObject({ status: "archived", deletionScheduledFor: scheduled });
    expect(setValues[0]).toMatchObject({ status: "archived", deletionRequestedAt: now, deletionScheduledFor: scheduled, deletionRequestedByUserId: 7 });
    await expect(cancelAccountDeletion("cliente", 7)).resolves.toMatchObject({ status: "active", deletionScheduledFor: null });
    expect(setValues[1]).toMatchObject({ status: "active", deletionRequestedAt: null, deletionScheduledFor: null, deletionRequestedByUserId: null });
  });

  it("remove todas as tabelas contextuais somente depois do vencimento", async () => {
    const dueAt = new Date("2030-01-01T00:00:00.000Z");
    const tx = {
      select: vi.fn()
        .mockReturnValueOnce(dueSelect([{ id: 14, slug: "cliente", deletionScheduledFor: dueAt }]))
        .mockReturnValueOnce(simpleSelect([{ id: 30 }]))
        .mockReturnValueOnce(simpleSelect([]))
        .mockReturnValueOnce(simpleSelect([])),
      delete: vi.fn(() => ({ where: vi.fn().mockResolvedValue([{ affectedRows: 1 }]) })),
    };
    setDbForTesting({ transaction: async (callback: (value: typeof tx) => unknown) => callback(tx) });

    await expect(purgeAccountData(14, new Date("2030-02-01T00:00:00.000Z"))).resolves.toEqual({ purged: true, accountId: 14, publicationCount: 1 });
    expect(tx.delete).toHaveBeenCalledWith(publicationPaymentSubscriptions);
    expect(tx.delete).toHaveBeenCalledWith(publications);
    expect(tx.delete).toHaveBeenLastCalledWith(accounts);
  });
});
