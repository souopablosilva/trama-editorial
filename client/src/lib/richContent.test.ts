import { describe, expect, it } from "vitest";
import { createRichDocumentFromText, isSafeImageUrl, isSafeLinkUrl, isSafeYouTubeUrl, parseRichContent, richContentToPlainText, richDocumentForEditor } from "./richContent";

describe("richContent", () => {
  it("converte conteúdo legado em documento estruturado e preserva a leitura", () => {
    const document = createRichDocumentFromText("Primeiro parágrafo.\n\nSegundo parágrafo.");
    expect(document.type).toBe("doc");
    expect(document.content).toHaveLength(2);
    expect(richContentToPlainText(document)).toBe("Primeiro parágrafo.\n\nSegundo parágrafo.");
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
});
