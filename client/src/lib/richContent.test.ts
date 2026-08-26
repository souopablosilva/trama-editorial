import { describe, expect, it } from "vitest";
import { createRichDocumentFromText, isSafeImageUrl, isSafeLinkUrl, isSafeYouTubeUrl, moveTopLevelBlock, parseRichContent, richContentToPlainText, richDocumentForEditor } from "./richContent";

describe("richContent", () => {
  it("converte conteúdo legado em documento estruturado e preserva a leitura", () => {
    const document = createRichDocumentFromText("Primeiro parágrafo.\n\nSegundo parágrafo.");
    expect(document.type).toBe("doc");
    expect(document.content).toHaveLength(2);
    expect(richContentToPlainText(document)).toBe("Primeiro parágrafo.\n\nSegundo parágrafo.");
  });

  it("converte tabelas Markdown de workflows em linhas e células estruturadas", () => {
    const markdown = "Antes da matriz.\n\n| Etapa | Responsável |\n| --- | --- |\n| Preparar pauta | Produto |\n| Revisar saída | Operações |\n\nDepois da matriz.";
    const document = createRichDocumentFromText(markdown);
    const table = document.content.find(node => node.type === "table");
    expect(document.content.map(node => node.type)).toEqual(["paragraph", "table", "paragraph"]);
    expect(table?.content).toHaveLength(3);
    expect(table?.content?.[0]?.content?.[0]?.type).toBe("tableHeader");
    expect(table?.content?.[1]?.content?.[0]?.content?.[0]?.content?.[0]?.text).toBe("Preparar pauta");
    expect(richDocumentForEditor(null, markdown).content[1]?.type).toBe("table");
  });

  it("converte os blocos Markdown mais usados em workflows sem deixar marcadores literais", () => {
    const markdown = "## Resultado\n\n- Organizar os sinais\n- Priorizar a decisão\n\n1. Preparar contexto\n2. Revisar saída\n\n- [x] Dados verificados\n- [ ] Pessoa responsável definida\n\n> Revise com uma pessoa responsável antes de distribuir.\n\n```json\n{\n  \"status\": \"pronto\"\n}\n```";
    const document = createRichDocumentFromText(markdown);

    expect(document.content.map(node => node.type)).toEqual(["heading", "bulletList", "orderedList", "taskList", "blockquote", "codeBlock"]);
    expect(document.content[0]?.content?.[0]?.text).toBe("Resultado");
    expect(document.content[1]?.content?.[0]?.content?.[0]?.content?.[0]?.text).toBe("Organizar os sinais");
    expect(document.content[3]?.content?.[0]?.attrs?.checked).toBe(true);
    expect(document.content[4]?.content?.[0]?.content?.[0]?.text).toContain("Revise com uma pessoa responsável");
    expect(document.content[5]?.attrs?.language).toBe("json");
  });

  it("converte ênfase, links e código inline em marcas ricas", () => {
    const document = createRichDocumentFromText("Use **decisão crítica**, *revisão humana*, `status=ok` e [o checklist](https://example.com/checklist).");
    const marks = document.content[0]?.content?.filter(node => node.type === "text").map(node => ({ text: node.text, marks: node.marks?.map(mark => mark.type) })) ?? [];

    expect(marks).toEqual(expect.arrayContaining([
      { text: "decisão crítica", marks: ["bold"] },
      { text: "revisão humana", marks: ["italic"] },
      { text: "status=ok", marks: ["code"] },
      { text: "o checklist", marks: ["link"] },
    ]));
  });

  it("aceita somente documentos JSON válidos e usa o fallback para conteúdo legado", () => {
    const serialized = JSON.stringify({ type: "doc", content: [{ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Contexto" }] }] });
    expect(parseRichContent(serialized)?.content[0]?.type).toBe("heading");
    expect(parseRichContent("não é json")).toBeNull();
    expect(richDocumentForEditor("", "Texto anterior").content[0]?.type).toBe("paragraph");
  });

  it("restringe links, imagens e embeds aos protocolos e provedores esperados", () => {
    expect(isSafeLinkUrl("https://exemplo.com/recurso")).toBe(true);
    expect(isSafeLinkUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeImageUrl("/manus-storage/editor/imagem.png")).toBe(true);
    expect(isSafeImageUrl("data:image/png;base64,abc")).toBe(false);
    expect(isSafeYouTubeUrl("https://youtu.be/dQw4w9WgXcQ")).toBe(true);
    expect(isSafeYouTubeUrl("https://exemplo.com/video")).toBe(false);
  });

  it("reordena blocos de primeiro nível sem mutar o documento de origem", () => {
    const document = createRichDocumentFromText("Primeiro bloco.\n\nSegundo bloco.\n\nTerceiro bloco.");
    const moved = moveTopLevelBlock(document, 1, -1);
    expect(richContentToPlainText(moved)).toBe("Segundo bloco.\n\nPrimeiro bloco.\n\nTerceiro bloco.");
    expect(richContentToPlainText(document)).toBe("Primeiro bloco.\n\nSegundo bloco.\n\nTerceiro bloco.");
    expect(moveTopLevelBlock(document, 0, -1)).toBeNull();
  });
});
