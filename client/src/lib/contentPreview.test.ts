import { describe, expect, it } from "vitest";
import { getContentPreviewStorageKey, parseContentPreview, serializeContentPreview, type ContentPreview } from "./contentPreview";

const preview: ContentPreview = {
  type: "workflow",
  status: "draft",
  title: "Transforme reuniões em plano de ação",
  slug: "transforme-reunioes-em-plano-de-acao",
  summary: "Um roteiro prático para organizar decisões e próximos passos.",
  body: "Cole a transcrição e peça uma lista objetiva de decisões, responsáveis e próximos passos.",
  richContent: "",
  category: "Operações",
  tools: "ChatGPT",
  level: "Começando",
  duration: "10 min",
  artifact: "Plano de ação",
  promptContent: "Organize esta reunião em decisões, responsáveis e próximos passos.",
  skillContent: "# Skill\n\nRevise os responsáveis antes de compartilhar.",
  toolOptions: "Caminho mínimo: ChatGPT.",
  tags: "reuniões, operações",
  qaChecklist: "- [ ] Revisar responsáveis",
  featured: false,
};

describe("content preview", () => {
  it("serializa e recupera o conteúdo completo do rascunho", () => {
    const serialized = serializeContentPreview(preview);

    expect(parseContentPreview(serialized)).toEqual(preview);
  });

  it("rejeita um payload inválido sem interromper a página de prévia", () => {
    expect(parseContentPreview("{inválido")).toBeNull();
    expect(parseContentPreview(JSON.stringify({ ...preview, type: "article" }))).toBeNull();
    expect(parseContentPreview(JSON.stringify({ ...preview, featured: "false" }))).toBeNull();
  });

  it("isola cada prévia em uma chave própria de armazenamento", () => {
    expect(getContentPreviewStorageKey("abc-123")).toBe("tutoriais-de-ia:content-preview:abc-123");
  });
});
