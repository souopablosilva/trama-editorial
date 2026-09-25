import { afterEach, describe, expect, it, vi } from "vitest";
import { importPublicationEditorialPackage, previewPublicationEditorialImport, setDbForTesting } from "./db";

function selectResult(rows: unknown[]) {
  return { from: () => ({ where: () => Promise.resolve(rows) }) };
}

const content = {
  type: "guide" as const,
  status: "draft" as const,
  accessLevel: "public" as const,
  title: "Guia importado de IA",
  slug: "guia-importado-de-ia",
  summary: "Resumo editorial detalhado para validar importação.",
  body: "Corpo editorial suficientemente detalhado para validar importação segura.",
  richContent: "",
  category: "IA",
  tools: "ChatGPT",
  level: "Inicial",
  duration: "10 min",
  artifact: "Checklist",
  promptContent: "",
  skillContent: "",
  toolOptions: "",
  tags: "",
  qaChecklist: "",
  seoTitle: null,
  seoDescription: null,
  canonicalUrl: null,
  socialTitle: null,
  socialDescription: null,
  socialImageUrl: null,
  noIndex: false,
  featured: false,
  scheduledFor: null,
};

describe("importação editorial de templates por publicationId", () => {
  afterEach(() => setDbForTesting(null));

  it("apresenta somente o conflito de título encontrado no catálogo da publicação selecionada", async () => {
    const db = { select: vi.fn().mockReturnValueOnce(selectResult([{ title: "Modelo de guia" }])).mockReturnValueOnce(selectResult([])).mockReturnValueOnce(selectResult([])) };
    setDbForTesting(db);

    await expect(previewPublicationEditorialImport(1, { content: [], templates: [{ title: "Modelo de guia", description: "Estrutura de artigo.", contentType: "guide", snapshot: "{\"type\":\"guide\"}" }], tags: [] })).resolves.toMatchObject({ incomingTemplates: 1, newTemplates: 0, templateConflicts: [{ title: "Modelo de guia" }] });
    expect(db.select).toHaveBeenCalledTimes(3);
  });

  it("recusa conflito de template antes de inserir conteúdo ou templates, preservando a atomicidade", async () => {
    const insert = vi.fn();
    const tx = { select: vi.fn().mockReturnValueOnce(selectResult([])).mockReturnValueOnce(selectResult([{ title: "Modelo de guia" }])).mockReturnValueOnce(selectResult([])).mockReturnValueOnce(selectResult([])), insert };
    setDbForTesting({ transaction: async (callback: (transaction: typeof tx) => unknown) => callback(tx) });

    await expect(importPublicationEditorialPackage(1, 7, { content: [content], templates: [{ title: "Modelo de guia", description: "Estrutura de artigo.", contentType: "guide", snapshot: "{\"type\":\"guide\"}" }], tags: [] })).rejects.toThrow(/template\(s\) que já pertencem a esta publicação/i);
    expect(insert).not.toHaveBeenCalled();
  });

  it("recusa títulos duplicados no pacote antes de consultar ou gravar outra publicação", async () => {
    const tx = { select: vi.fn(), insert: vi.fn() };
    const transaction = vi.fn(async (callback: (transaction: typeof tx) => unknown) => callback(tx));
    setDbForTesting({ transaction });

    await expect(importPublicationEditorialPackage(30001, 7, { content: [], templates: [
      { title: "Modelo de guia", description: "Estrutura de artigo.", contentType: "guide", snapshot: "{\"type\":\"guide\"}" },
      { title: " modelo  de guia ", description: "Outra estrutura.", contentType: "guide", snapshot: "{\"type\":\"guide\"}" },
    ], tags: [] })).rejects.toThrow(/títulos de template duplicados/i);
    expect(tx.select).not.toHaveBeenCalled();
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it("recusa conflito de tag antes de inserir qualquer item do pacote", async () => {
    const insert = vi.fn();
    const tx = { select: vi.fn().mockReturnValueOnce(selectResult([])).mockReturnValueOnce(selectResult([{ name: "IA aplicada", slug: "ia-aplicada" }])).mockReturnValueOnce(selectResult([])), insert };
    setDbForTesting({ transaction: async (callback: (transaction: typeof tx) => unknown) => callback(tx) });

    await expect(importPublicationEditorialPackage(1, 7, { content: [], templates: [], tags: [{ name: "IA aplicada", group: "Tema" }] })).rejects.toThrow(/tag\(s\) que já pertencem a esta publicação/i);
    expect(insert).not.toHaveBeenCalled();
  });

  it("recusa o pacote inteiro quando uma trilha referencia conteúdo ausente na publicação atual", async () => {
    const insert = vi.fn();
    const tx = { select: vi.fn().mockReturnValue(selectResult([])), insert };
    setDbForTesting({ transaction: async (callback: (transaction: typeof tx) => unknown) => callback(tx) });

    await expect(importPublicationEditorialPackage(1, 7, {
      content: [], templates: [], tags: [],
      paths: [{ title: "Trilha importada", slug: "trilha-importada", summary: "Resumo suficientemente detalhado da trilha importada.", category: "IA", level: "Inicial", estimatedDuration: "30 min", coverImageUrl: null, items: [{ contentSlug: "conteudo-ausente", note: null }] }],
    })).rejects.toThrow(/conteúdo\(s\) de trilha ausente/i);
    expect(insert).not.toHaveBeenCalled();
  });

  it("preserva itens de menu e relações existentes e identifica apenas os itens inéditos", async () => {
    const db = {
      select: vi.fn()
        .mockReturnValueOnce(selectResult([]))
        .mockReturnValueOnce(selectResult([]))
        .mockReturnValueOnce(selectResult([{ key: "guides" }]))
        .mockReturnValueOnce(selectResult([{ id: 10, slug: "origem" }, { id: 20, slug: "destino" }]))
        .mockReturnValueOnce(selectResult([{ sourceContentId: 10, targetContentId: 20, relationType: "deepens" }])),
    };
    setDbForTesting(db);

    await expect(previewPublicationEditorialImport(1, {
      content: [],
      templates: [],
      tags: [],
      navigation: [
        { key: "guides", label: "Guias", href: "/guides", targetType: "route", status: "published", sortOrder: 10 },
        { key: "about", label: "Sobre", href: "/sobre", targetType: "route", status: "published", sortOrder: 20 },
      ],
      relations: [{ sourceContentSlug: "origem", targets: [{ relationType: "deepens", targetContentSlug: "destino" }] }],
    })).resolves.toMatchObject({
      incomingNavigation: 2,
      newNavigation: 1,
      navigationConflicts: [{ key: "guides", label: "Guias" }],
      incomingRelations: 1,
      newRelations: 0,
      relationMissingContent: [],
    });
  });
});
