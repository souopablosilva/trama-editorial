import { afterEach, describe, expect, it, vi } from "vitest";
import { getActiveAccountImpersonation, setDbForTesting, startAccountImpersonation, stopAccountImpersonation, IMPERSONATION_TTL_MS } from "./db";

function collectChunks(condition: unknown, found: unknown[] = []): unknown[] {
  if (!condition || typeof condition !== "object") return found;
  if (Array.isArray((condition as { queryChunks?: unknown[] }).queryChunks)) {
    for (const chunk of (condition as { queryChunks: unknown[] }).queryChunks) collectChunks(chunk, found);
    return found;
  }
  found.push(condition);
  return found;
}

function impersonationSelect(row: unknown[]) {
  return {
    select: () => ({
      from: () => ({
        where: (condition: unknown) => {
          impersonationSelect.capturedCondition = condition;
          return { orderBy: () => ({ limit: async () => row }) };
        },
      }),
    }),
  };
}
impersonationSelect.capturedCondition = undefined as unknown;

describe("impersonação de conta na camada de persistência", () => {
  afterEach(() => setDbForTesting(null));

  it("só considera ativa a linha sem encerramento iniciada dentro do TTL de 8h", async () => {
    const db = impersonationSelect([{ id: 9, accountId: 4, actorUserId: 1, startedAt: new Date(), endedAt: null }]);
    setDbForTesting(db);

    await expect(getActiveAccountImpersonation(4, 1)).resolves.toMatchObject({ id: 9 });

    const chunks = collectChunks(impersonationSelect.capturedCondition);
    const ttlParam = chunks.find(chunk => (chunk as { value?: unknown })?.value instanceof Date) as { value: Date } | undefined;
    expect(ttlParam?.value).toBeInstanceOf(Date);
    expect(Math.abs(ttlParam!.value.getTime() - (Date.now() - IMPERSONATION_TTL_MS))).toBeLessThan(5000);
    const referencedColumns = chunks.map(chunk => (chunk as { name?: string }).name).filter(Boolean);
    expect(referencedColumns).toEqual(expect.arrayContaining(["accountId", "actorUserId", "startedAt", "endedAt"]));
  });

  it("encerra impersonações anteriores do ator, abre a nova linha e grava a auditoria de início", async () => {
    const ended: Array<Record<string, unknown>> = [];
    const inserted: Array<{ table: unknown; values: Record<string, unknown> }> = [];
    const tx = {
      update: vi.fn(() => ({ set: (values: Record<string, unknown>) => { ended.push(values); return { where: vi.fn().mockResolvedValue([{ affectedRows: 1 }]) }; } })),
      insert: vi.fn((table: unknown) => ({ values: (values: Record<string, unknown>) => { inserted.push({ table, values }); return Promise.resolve([{ affectedRows: 1 }]); } })),
    };
    setDbForTesting({ transaction: async (callback: (value: typeof tx) => unknown) => callback(tx) });

    await startAccountImpersonation({ accountId: 4, actorUserId: 1 });

    expect(ended[0]).toMatchObject({ endedAt: expect.any(Date) });
    expect(inserted).toHaveLength(2);
    expect(inserted[0].values).toMatchObject({ accountId: 4, actorUserId: 1 });
    expect(inserted[1].values).toMatchObject({ accountId: 4, actorUserId: 1, action: "account.impersonation.start", entityType: "account", entityId: 4, summary: "Acessou a conta em modo de suporte." });
  });

  it("encerra as linhas ativas, audita cada conta afetada e devolve os slugs", async () => {
    const ended: Array<Record<string, unknown>> = [];
    const inserted: Array<{ values: Record<string, unknown> }> = [];
    const tx = {
      select: vi.fn(() => ({
        from: () => ({
          innerJoin: () => ({
            where: async () => [
              { impersonation: { id: 9, accountId: 4, actorUserId: 1 }, accountSlug: "estudio" },
              { impersonation: { id: 10, accountId: 6, actorUserId: 1 }, accountSlug: "legado" },
            ],
          }),
        }),
      })),
      update: vi.fn(() => ({ set: (values: Record<string, unknown>) => { ended.push(values); return { where: vi.fn().mockResolvedValue([{ affectedRows: 2 }]) }; } })),
      insert: vi.fn(() => ({ values: (values: Record<string, unknown>) => { inserted.push({ values }); return Promise.resolve([{ affectedRows: 1 }]); } })),
    };
    setDbForTesting({ transaction: async (callback: (value: typeof tx) => unknown) => callback(tx) });

    await expect(stopAccountImpersonation(1)).resolves.toEqual(["estudio", "legado"]);

    expect(ended[0]).toMatchObject({ endedAt: expect.any(Date) });
    expect(inserted).toHaveLength(2);
    expect(inserted[0].values).toMatchObject({ accountId: 4, actorUserId: 1, action: "account.impersonation.stop", summary: "Encerrou o acesso de suporte à conta." });
    expect(inserted[1].values).toMatchObject({ accountId: 6, actorUserId: 1, action: "account.impersonation.stop" });
  });

  it("não grava auditoria quando não há impersonação ativa", async () => {
    const tx = {
      select: vi.fn(() => ({ from: () => ({ innerJoin: () => ({ where: async () => [] }) }) })),
      update: vi.fn(() => ({ set: () => ({ where: vi.fn() }) })),
      insert: vi.fn(() => ({ values: vi.fn() })),
    };
    setDbForTesting({ transaction: async (callback: (value: typeof tx) => unknown) => callback(tx) });

    await expect(stopAccountImpersonation(1)).resolves.toEqual([]);
    expect(tx.insert).not.toHaveBeenCalled();
  });
});
