import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";
import ContentPresentation from "./ContentPresentation";
import { parseContentPreview, serializeContentPreview, type ContentPreview } from "@/lib/contentPreview";
import { richContentToPlainText } from "@/lib/richContent";

const richDocument = JSON.stringify({
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Decisão orientada por contexto" }] },
    { type: "paragraph", content: [{ type: "text", text: "Este parágrafo vem do documento estruturado." }] },
    { type: "blockquote", content: [{ type: "paragraph", content: [{ type: "text", text: "Valide com uma pessoa antes de agir." }] }] },
    { type: "taskList", content: [{ type: "taskItem", attrs: { checked: true }, content: [{ type: "paragraph", content: [{ type: "text", text: "Contexto revisado" }] }] }] },
    { type: "image", attrs: { src: "/manus-storage/editor/evidencia.png", alt: "Fluxo com evidências", title: "Evidência do processo" } },
    { type: "image", attrs: { src: "javascript:alert(1)", alt: "Nunca renderizar" } },
    { type: "gallery", attrs: { images: [{ src: "/manus-storage/editor/galeria-1.png", alt: "Primeira evidência", caption: "Primeiro passo" }, { src: "javascript:alert(2)", alt: "Nunca renderizar" }] } },
    { type: "table", content: [{ type: "tableRow", content: [{ type: "tableHeader", content: [{ type: "paragraph", content: [{ type: "text", text: "Responsável" }] }] }, { type: "tableHeader", content: [{ type: "paragraph", content: [{ type: "text", text: "Prazo" }] }] }] }, { type: "tableRow", content: [{ type: "tableCell", content: [{ type: "paragraph", content: [{ type: "text", text: "Ana" }] }] }, { type: "tableCell", content: [{ type: "paragraph", content: [{ type: "text", text: "Sexta-feira" }] }] }] }] },
    { type: "youtube", attrs: { src: "https://www.youtube.com/embed/dQw4w9WgXcQ" } },
    { type: "youtube", attrs: { src: "https://example.com/embed/unsafe" } },
  ],
});

describe("jornada integrada de conteúdo rico", () => {
  it("preserva o documento do rascunho até a renderização pública e bloqueia nós de mídia inseguros", () => {
    const preview: ContentPreview = {
      type: "guide", status: "draft", title: "Guia de decisão", slug: "guia-de-decisao", summary: "Um guia para validar decisões com contexto e revisão humana.", body: "Fallback legado", richContent: richDocument, category: "Operações", tools: "ChatGPT", level: "Aplicando", duration: "8 min", artifact: "Decisão documentada", promptContent: "", skillContent: "", toolOptions: "", tags: "", qaChecklist: "", featured: false,
    };
    const restored = parseContentPreview(serializeContentPreview(preview));

    expect(restored?.richContent).toBe(richDocument);
    expect(richContentToPlainText(restored?.richContent)).toContain("Contexto revisado");

    const { container } = render(<ContentPresentation item={restored!} preview />);
    expect(screen.getByRole("heading", { name: "Decisão orientada por contexto" })).toBeInTheDocument();
    expect(screen.getByText("Este parágrafo vem do documento estruturado.")).toBeInTheDocument();
    expect(screen.getByText("Contexto revisado")).toBeInTheDocument();
    expect(screen.getByText("Primeiro passo")).toBeInTheDocument();
    expect(screen.getByText("Responsável")).toBeInTheDocument();
    expect(screen.getByText("Sexta-feira")).toBeInTheDocument();
    expect(richContentToPlainText(restored?.richContent)).toContain("Primeira evidência");
    expect(container.querySelectorAll("img")).toHaveLength(2);
    expect(container.querySelector("img")).toHaveAttribute("src", "/manus-storage/editor/evidencia.png");
    expect(container.querySelector("table")).toBeInTheDocument();
    expect(container.querySelectorAll("iframe")).toHaveLength(1);
    expect(container.querySelector("iframe")).toHaveAttribute("src", "https://www.youtube.com/embed/dQw4w9WgXcQ");
  });

  it("mantém o corpo legado quando o documento rico é inválido", () => {
    render(<ContentPresentation item={{ type: "news", title: "Atualização", slug: "atualizacao", summary: "Uma atualização editorial com contexto suficiente para o portal.", body: "O conteúdo legado continua acessível.", richContent: "{inválido", category: "Atualizações", tools: "", duration: "5 min", artifact: "Leitura" }} />);
    expect(screen.getByText("O conteúdo legado continua acessível.")).toBeInTheDocument();
  });
});
