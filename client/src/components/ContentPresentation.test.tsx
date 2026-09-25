import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";
import ContentPresentation from "./ContentPresentation";

describe("ContentPresentation", () => {
  it("exibe somente a autoria fornecida pelo contrato contextual do conteúdo", () => {
    render(<ContentPresentation basePath="/trama-inicial/tutoriais-de-ia" item={{ id: 21, type: "guide", title: "Guia contextual", slug: "guia-contextual", summary: "Resumo", body: "Conteúdo", category: "Prática", tools: "ChatGPT", duration: "5 min", artifact: "Checklist", author: { id: 7, name: "Editora do Trama", role: "owner" } }} />);

    expect(screen.getByLabelText("Autoria")).toHaveTextContent("Por Editora do Trama");
    expect(screen.getByLabelText("Perfil da autora")).toHaveTextContent("Fundadora e editora");
    expect(screen.getByLabelText("Perfil da autora")).toHaveTextContent("Editora do Trama");
  });

  it("renderiza a tabela Markdown de um workflow como estrutura semântica", () => {
    render(<ContentPresentation basePath="/trama-inicial/tutoriais-de-ia" item={{ id: 22, type: "workflow", title: "Workflow com matriz", slug: "workflow-com-matriz", summary: "Resumo", body: "| Etapa | Saída |\n| --- | --- |\n| Planejar | Briefing |\n| Revisar | Decisão |", category: "Operações", tools: "ChatGPT", duration: "10 min", artifact: "Plano" }} />);

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Etapa" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Briefing" })).toBeInTheDocument();
    expect(screen.queryByText("| Etapa | Saída |")).not.toBeInTheDocument();
  });
});
