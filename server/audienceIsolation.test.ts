import { afterEach, describe, expect, it, vi } from "vitest";
import { replacePublicationAudienceSegmentMembers, replacePublicationNewsletterSubscriberPreferences, setDbForTesting } from "./db";

function selectResult(rows: unknown[]) {
  const terminal = Promise.resolve(rows) as Promise<unknown[]> & { limit: () => Promise<unknown[]> };
  terminal.limit = async () => rows;
  return { from: () => ({ where: () => terminal }) };
}

describe("isolamento de audiência por publicationId", () => {
  afterEach(() => setDbForTesting(null));

  it("recusa um segmentId pertencente a outra publicação antes de remover membros", async () => {
    const removeMembers = vi.fn();
    const tx = { select: vi.fn(() => selectResult([])), delete: vi.fn(() => ({ where: removeMembers })), insert: vi.fn() };
    setDbForTesting({ transaction: async (callback: (transaction: typeof tx) => unknown) => callback(tx) });

    await expect(replacePublicationAudienceSegmentMembers(1, 30001, [7])).rejects.toThrow(/segmento não encontrado nesta publicação/i);
    expect(tx.delete).not.toHaveBeenCalled();
    expect(removeMembers).not.toHaveBeenCalled();
  });

  it("recusa membros de outra publicação antes de substituir o segmento", async () => {
    const removeMembers = vi.fn();
    const tx = {
      select: vi.fn().mockReturnValueOnce(selectResult([{ id: 11 }])).mockReturnValueOnce(selectResult([{ id: 7 }])),
      delete: vi.fn(() => ({ where: removeMembers })),
      insert: vi.fn(),
    };
    setDbForTesting({ transaction: async (callback: (transaction: typeof tx) => unknown) => callback(tx) });

    await expect(replacePublicationAudienceSegmentMembers(1, 11, [7, 30001])).rejects.toThrow(/assinantes não pertencem a esta publicação/i);
    expect(tx.delete).not.toHaveBeenCalled();
    expect(removeMembers).not.toHaveBeenCalled();
  });

  it("recusa preferências para um assinante de outra publicação antes de apagar registros", async () => {
    const removePreferences = vi.fn();
    const tx = { select: vi.fn(() => selectResult([])), delete: vi.fn(() => ({ where: removePreferences })), insert: vi.fn() };
    setDbForTesting({ transaction: async (callback: (transaction: typeof tx) => unknown) => callback(tx) });

    await expect(replacePublicationNewsletterSubscriberPreferences(1, 30001, [{ topic: "workflows", frequency: "weekly" }])).rejects.toThrow(/assinante não encontrado nesta publicação/i);
    expect(tx.delete).not.toHaveBeenCalled();
    expect(removePreferences).not.toHaveBeenCalled();
  });
});
