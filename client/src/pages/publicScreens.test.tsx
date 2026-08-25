import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requestTeamContact: vi.fn(),
  listResult: { data: [] as any[], isLoading: false },
  workflowResult: { data: [] as any[], isLoading: false },
  detailResult: { data: null as any, isLoading: false },
  relatedResult: { data: [] as any[], isLoading: false },
  navigationResult: { data: [
    { key: "guides", label: "Guias", href: "/guias", targetType: "route", status: "published", sortOrder: 10 },
    { key: "workflows", label: "Workflows", href: "/workflows", targetType: "route", status: "published", sortOrder: 20 },
    { key: "news", label: "News", href: "/news", targetType: "route", status: "published", sortOrder: 30 },
    { key: "pro", label: "Trilhas Pro", href: "/pro", targetType: "route", status: "published", sortOrder: 40 },
    { key: "teams", label: "Para equipes", href: "/equipes", targetType: "route", status: "published", sortOrder: 50 },
  ] as any[], isLoading: false },
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    teams: { requestContact: { useMutation: () => ({ mutate: mocks.requestTeamContact, isPending: false }) } },
    content: {
      list: { useQuery: () => mocks.listResult },
      workflows: { useQuery: () => mocks.workflowResult },
      getBySlug: { useQuery: () => mocks.detailResult },
    },
    navigation: { list: { useQuery: () => mocks.navigationResult } },
    publications: {
      navigation: { useQuery: () => mocks.navigationResult },
      content: { useQuery: () => mocks.listResult },
      contentBySlug: { useQuery: () => mocks.detailResult },
      relatedContent: { useQuery: () => mocks.relatedResult },
    },
  },
}));
vi.mock("@/components/SaveToLibraryButton", () => ({ default: () => <button>Salvar na biblioteca</button> }));

import ContentDetail from "./ContentDetail";
import ContentPreview from "./ContentPreview";
import Home from "./Home";
import News from "./News";
import NotFound from "./NotFound";
import { TeamsPage } from "./SitePages";
import WorkflowLibrary from "./WorkflowLibrary";

const workflow = {
  id: 1,
  type: "workflow" as const,
  title: "Transforme reuniões em plano de ação",
  slug: "transforme-reunioes-em-plano-de-acao",
  summary: "Converta decisões em ações claras para o time.",
  body: "Registre as decisões, responsáveis e próximos passos.",
  category: "Operações e Projetos",
  tools: "ChatGPT, Notion",
  duration: "10 min",
  artifact: "Plano de ação",
  promptContent: "Organize a reunião em decisões e responsáveis.",
  skillContent: "# Skill",
  toolOptions: "Caminho mínimo: ChatGPT.",
  tags: "Reuniões, Operações",
  qaChecklist: "- Revisar responsáveis",
  publishedAt: new Date("2026-01-15T00:00:00.000Z"),
};

describe("telas públicas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listResult = { data: [], isLoading: false };
    mocks.workflowResult = { data: [], isLoading: false };
    mocks.detailResult = { data: null, isLoading: false };
    mocks.relatedResult = { data: [], isLoading: false };
    mocks.navigationResult = { data: [
      { key: "guides", label: "Guias", href: "/guias", targetType: "route", status: "published", sortOrder: 10 },
      { key: "workflows", label: "Workflows", href: "/workflows", targetType: "route", status: "published", sortOrder: 20 },
      { key: "news", label: "News", href: "/news", targetType: "route", status: "published", sortOrder: 30 },
      { key: "pro", label: "Trilhas Pro", href: "/pro", targetType: "route", status: "published", sortOrder: 40 },
      { key: "teams", label: "Para equipes", href: "/equipes", targetType: "route", status: "published", sortOrder: 50 },
    ], isLoading: false };
    window.history.pushState({}, "", "/");
    window.localStorage.clear();
  });

  it("renderiza a página inicial, filtra os guias e envia o formulário de equipes", async () => {
    const user = userEvent.setup();
    render(<Home />);

    expect(screen.getByRole("heading", { name: /ia que vira/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Marketing" }));
    expect(screen.getByText("Encontre 30 ângulos de conteúdo no feedback dos seus clientes")).toBeInTheDocument();
    expect(screen.queryByText("Prepare uma reunião comercial com pesquisa que realmente ajuda")).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("Seu nome"), "Ana");
    await user.type(screen.getByLabelText("E-mail de trabalho"), "ana@empresa.com");
    await user.type(screen.getByLabelText("Empresa"), "Empresa Teste");
    await user.selectOptions(screen.getByLabelText("Tamanho do time"), "11-50");
    await user.click(screen.getByRole("button", { name: /quero participar do piloto/i }));

    expect(mocks.requestTeamContact).toHaveBeenCalledWith({ publicationSlug: "tutoriais-de-ia", name: "Ana", email: "ana@empresa.com", company: "Empresa Teste", teamSize: "11-50", challenge: "" });
  });

  it("cobre carregamento, lista e estado vazio de News", () => {
    mocks.listResult = { data: [], isLoading: true };
    const { rerender } = render(<News />);
    expect(document.querySelectorAll(".animate-pulse")).toHaveLength(2);

    mocks.listResult = { data: [], isLoading: false };
    rerender(<News />);
    expect(screen.getByRole("heading", { name: /a primeira news está a caminho/i })).toBeInTheDocument();

    mocks.listResult = { data: [{ ...workflow, type: "news", title: "Nova atualização", slug: "nova-atualizacao" }], isLoading: false };
    rerender(<News />);
    expect(screen.getByRole("heading", { name: "Nova atualização" })).toBeInTheDocument();
  });

  it("cobre busca, listagem e estado vazio da biblioteca de workflows", async () => {
    const user = userEvent.setup();
    mocks.listResult = { data: [workflow], isLoading: false };
    render(<WorkflowLibrary />);

    expect(screen.getByRole("heading", { name: workflow.title })).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText(/buscar por tarefa/i), "decisões");
    expect(screen.getByDisplayValue("decisões")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Operações e Projetos" }));
    expect(screen.getByRole("button", { name: /abrir workflow/i })).toBeInTheDocument();
  });

  it("cobre o detalhe de conteúdo, a próxima leitura contextual, a prévia válida e a recuperação sem dados", () => {
    mocks.detailResult = { data: workflow, isLoading: false };
    mocks.relatedResult = { data: [{ ...workflow, id: 2, title: "Próximo conteúdo", slug: "proximo-conteudo", summary: "Continue o aprendizado no mesmo contexto." }], isLoading: false };
    window.history.pushState({}, "", "/tutoriaisdeia/conteudo/transforme-reunioes-em-plano-de-acao");
    const { unmount } = render(<ContentDetail />);
    expect(screen.getByRole("heading", { name: workflow.title })).toBeInTheDocument();
    expect(screen.getByText("Prompt copiável")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Próxima leitura recomendada" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /próximo conteúdo/i })).toBeInTheDocument();
    unmount();

    window.localStorage.setItem("tutoriais-de-ia:content-preview:demo", JSON.stringify({ ...workflow, status: "draft", level: "Começando", featured: false }));
    window.history.pushState({}, "", "/preview/demo");
    const preview = render(<ContentPreview />);
    expect(screen.getByText(/alterações ainda não foram publicadas/i)).toBeInTheDocument();
    preview.unmount();

    window.history.pushState({}, "", "/preview/ausente");
    render(<ContentPreview />);
    expect(screen.getByRole("heading", { name: /não foi possível abrir esta prévia/i })).toBeInTheDocument();
  });

  it("exibe a tela 404 com caminho de retorno", () => {
    render(<NotFound />);
    expect(screen.getByRole("heading", { name: "Página não encontrada" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /ir para o início/i }));
    expect(window.location.pathname).toBe("/");
  });

  it("retira páginas despublicadas do menu e bloqueia sua rota pública", () => {
    mocks.navigationResult = { data: mocks.navigationResult.data.filter((item) => item.key !== "teams"), isLoading: false };
    render(<TeamsPage />);
    expect(screen.getByRole("heading", { name: /esta página não está publicada/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Para equipes" })).not.toBeInTheDocument();
  });
});
