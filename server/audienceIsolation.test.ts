import { afterEach, describe, expect, it, vi } from "vitest";
import { archivePublicationNewsletterCampaign, createPublicationContentEvent, createPublicationNewsletterCampaign, getPublicationContentBySlug, getReaderNewsletterPreferences, listPublicationNewsletterCampaignRecipients, preparePublicationNewsletterCampaignRecipients, replacePublicationAudienceSegmentMembers, replacePublicationNewsletterSubscriberPreferences, replaceReaderNewsletterPreferences, setDbForTesting, updatePublicationNewsletterCampaign } from "./db";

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

  it("não encontra preferências quando o e-mail do leitor não está inscrito nesta publicação", async () => {
    setDbForTesting({ select: vi.fn(() => selectResult([])) });

    await expect(getReaderNewsletterPreferences(1, "leitora@outro-blog.example")).resolves.toEqual({ subscriber: null, preferences: [] });
  });

  it("recusa alterar preferências do leitor antes de apagar dados quando o e-mail não pertence à publicação", async () => {
    const removePreferences = vi.fn();
    const tx = { select: vi.fn(() => selectResult([])), delete: vi.fn(() => ({ where: removePreferences })), insert: vi.fn() };
    setDbForTesting({ transaction: async (callback: (transaction: typeof tx) => unknown) => callback(tx) });

    await expect(replaceReaderNewsletterPreferences(1, "leitora@outro-blog.example", [{ topic: "ensaios", frequency: "weekly" }])).rejects.toThrow(/ainda não está inscrito na newsletter desta publicação/i);
    expect(tx.delete).not.toHaveBeenCalled();
    expect(removePreferences).not.toHaveBeenCalled();
  });

  it("recusa a criação de campanha para um segmento de outra publicação antes de gravar", async () => {
    const insertCampaign = vi.fn();
    setDbForTesting({ select: vi.fn(() => selectResult([])), insert: insertCampaign });

    await expect(createPublicationNewsletterCampaign(1, 7, { title: "Boletim", subject: "Novidades", body: "Conteúdo editorial suficiente para o rascunho.", audienceType: "segment", segmentId: 30001 })).rejects.toThrow(/segmento não encontrado nesta publicação/i);
    expect(insertCampaign).not.toHaveBeenCalled();
  });

  it("recusa preparar a fila de uma campanha pertencente a outra publicação", async () => {
    const tx = { select: vi.fn(() => selectResult([])), insert: vi.fn(), update: vi.fn() };
    setDbForTesting({ transaction: async (callback: (transaction: typeof tx) => unknown) => callback(tx) });

    await expect(preparePublicationNewsletterCampaignRecipients(1, 30001)).rejects.toThrow(/campanha não encontrada nesta publicação/i);
    expect(tx.insert).not.toHaveBeenCalled();
    expect(tx.update).not.toHaveBeenCalled();
  });

  it("recusa exportar destinatários de uma campanha pertencente a outra publicação", async () => {
    setDbForTesting({ select: vi.fn(() => selectResult([])) });

    await expect(listPublicationNewsletterCampaignRecipients(1, 30001)).rejects.toThrow(/campanha não encontrada nesta publicação/i);
  });

  it("recusa editar uma campanha de outra publicação", async () => {
    const where = vi.fn(() => [{ affectedRows: 0 }]);
    setDbForTesting({ update: vi.fn(() => ({ set: () => ({ where }) })) });

    await expect(updatePublicationNewsletterCampaign(1, 30001, { title: "Boletim", subject: "Novidades", body: "Conteúdo editorial suficiente para o rascunho.", audienceType: "all_active" })).rejects.toThrow(/não existe nesta publicação/i);
    expect(where).toHaveBeenCalledTimes(1);
  });

  it("recusa arquivar uma campanha de outra publicação", async () => {
    const where = vi.fn(() => [{ affectedRows: 0 }]);
    setDbForTesting({ update: vi.fn(() => ({ set: () => ({ where }) })) });

    await expect(archivePublicationNewsletterCampaign(1, 30001)).rejects.toThrow(/somente rascunhos desta publicação/i);
    expect(where).toHaveBeenCalledTimes(1);
  });

  it("recusa registrar evento para conteúdo de outra publicação antes de gravar", async () => {
    const insertEvent = vi.fn();
    setDbForTesting({ select: vi.fn(() => selectResult([])), insert: insertEvent });

    await expect(createPublicationContentEvent(1, 30001, "view", "sessao-editorial")).rejects.toThrow(/conteúdo não encontrado nesta publicação/i);
    expect(insertEvent).not.toHaveBeenCalled();
  });

  it("não entrega conteúdo Pro sem um entitlement ativo da publicação", async () => {
    setDbForTesting({ select: vi.fn(() => selectResult([{ id: 12, publicationId: 1, slug: "guia-pro", accessLevel: "pro" }])) });

    await expect(getPublicationContentBySlug(1, "guia-pro")).resolves.toBeUndefined();
  });

  it("entrega conteúdo Pro somente após encontrar entitlement ativo no mesmo escopo consultado", async () => {
    const content = { id: 12, publicationId: 1, slug: "guia-pro", accessLevel: "pro" };
    const db = { select: vi.fn().mockReturnValueOnce(selectResult([content])).mockReturnValueOnce(selectResult([{ id: 3 }])) };
    setDbForTesting(db);

    await expect(getPublicationContentBySlug(1, "guia-pro", 7)).resolves.toEqual(content);
    expect(db.select).toHaveBeenCalledTimes(2);
  });
});
