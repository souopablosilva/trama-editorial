import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: { user: null as any, loading: false, isAuthenticated: false, logout: vi.fn() },
  dashboard: { data: { content: [] as any[], teamLeads: [] as any[], subscribers: [] as any[] }, isLoading: false },
  navigation: { data: [] as any[], isLoading: false },
  create: vi.fn(),
  update: vi.fn(),
  archive: vi.fn(),
  createTag: vi.fn(),
  updateNavigation: vi.fn(),
  uploadImage: vi.fn().mockResolvedValue({ key: "editor/teste.png", url: "/manus-storage/editor/teste.png" }),
  invalidate: vi.fn(),
  refetchTags: vi.fn(),
  catalog: { data: [{ id: 1, name: "Reuniões", group: "Contexto de trabalho" }, { id: 2, name: "Automação", group: "Capacidades" }], isLoading: false, refetch: vi.fn() },
}));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/const", () => ({ startLogin: vi.fn() }));
vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ navigation: { list: { invalidate: mocks.invalidate } }, admin: { dashboard: { invalidate: mocks.invalidate }, navigation: { list: { invalidate: mocks.invalidate } } } }),
    admin: {
      dashboard: { useQuery: () => mocks.dashboard },
      content: {
        create: { useMutation: () => ({ mutate: mocks.create, isPending: false }) },
        update: { useMutation: () => ({ mutate: mocks.update, isPending: false }) },
        archive: { useMutation: () => ({ mutate: mocks.archive, isPending: false }) },
      },
      tags: { create: { useMutation: () => ({ mutate: mocks.createTag, isPending: false }) } },
      navigation: { list: { useQuery: () => mocks.navigation }, update: { useMutation: () => ({ mutate: mocks.updateNavigation, isPending: false }) } },
      media: { upload: { useMutation: () => ({ mutateAsync: mocks.uploadImage, isPending: false }) } },
    },
    content: { tags: { useQuery: () => mocks.catalog } },
  },
}));

import Admin from "./Admin";

describe("backoffice e editor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth = { user: null, loading: false, isAuthenticated: false, logout: vi.fn() };
    mocks.dashboard = { data: { content: [], teamLeads: [], subscribers: [] }, isLoading: false };
    mocks.catalog = { data: [{ id: 1, name: "Reuniões", group: "Contexto de trabalho" }, { id: 2, name: "Automação", group: "Capacidades" }], isLoading: false, refetch: vi.fn() };
    mocks.navigation = { data: [], isLoading: false };
    mocks.catalog = { data: [{ id: 1, name: "Reuniões", group: "Contexto de trabalho" }, { id: 2, name: "Automação", group: "Capacidades" }], isLoading: false, refetch: vi.fn() };
    window.history.pushState({}, "", "/admin");
    window.localStorage.clear();
  });

  it("apresenta os estados de acesso não autenticado e acesso restrito", () => {
    const { rerender } = render(<Admin />);
    expect(screen.getByRole("heading", { name: /seu espaço editorial/i })).toBeInTheDocument();

    mocks.auth = { user: { role: "user", name: "Leitora" }, loading: false, isAuthenticated: true, logout: vi.fn() };
    rerender(<Admin />);
    expect(screen.getByRole("heading", { name: /acesso restrito/i })).toBeInTheDocument();
  });

  it("permite configurar ferramentas, selecionar tags do catálogo e abrir a prévia", async () => {
    const user = userEvent.setup();
    mocks.auth = { user: { role: "admin", name: "Editora" }, loading: false, isAuthenticated: true, logout: vi.fn() };
    const openPreview = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<Admin />);

    await user.click(screen.getAllByRole("button", { name: "Novo conteúdo" })[0]);
    expect(screen.getByPlaceholderText("Título do conteúdo")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /selecione as ferramentas usadas/i }));
    await user.click(screen.getByRole("button", { name: "ChatGPT" }));
    expect(screen.getAllByText("ChatGPT").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: /selecione tags do catálogo/i }));
    await user.click(screen.getByRole("button", { name: "Reuniões" }));
    expect(screen.getAllByText("Reuniões").length).toBeGreaterThan(0);
    expect(screen.queryByLabelText("Criar tag personalizada")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /ver preview/i }));
    expect(openPreview).toHaveBeenCalledWith(expect.stringMatching(/^\/preview\//), "_blank", "noopener,noreferrer");
    expect(Array.from({ length: window.localStorage.length }, (_, index) => window.localStorage.key(index)).some((key) => key?.startsWith("tutoriais-de-ia:content-preview:"))).toBe(true);
  });

  it("controla tipo, status, slug, cancelamento e salvamento no editor", async () => {
    const user = userEvent.setup();
    mocks.auth = { user: { role: "admin", name: "Editora" }, loading: false, isAuthenticated: true, logout: vi.fn() };
    render(<Admin />);

    await user.click(screen.getAllByRole("button", { name: "Novo conteúdo" })[0]);
    await user.selectOptions(screen.getAllByRole("combobox")[0], "workflow");
    await user.selectOptions(screen.getAllByRole("combobox")[1], "published");
    await user.type(screen.getByPlaceholderText("Título do conteúdo"), "Meu novo workflow");
    expect(screen.getByDisplayValue("meu-novo-workflow")).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText(/resumo: por que isso importa/i), "Resumo suficiente para publicar este conteúdo.");
    await user.type(screen.getByRole("textbox", { name: "Corpo do post" }), "Conteúdo principal suficiente para validar o formulário e salvar a publicação.");
    await user.click(screen.getByRole("button", { name: /publicar conteúdo/i }));

    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      type: "workflow",
      status: "published",
      slug: "meu-novo-workflow",
      body: expect.stringMatching(/.{12,}/),
      richContent: expect.stringMatching(/"type":"doc"/),
    }));

    await user.click(screen.getAllByRole("button", { name: "Novo conteúdo" })[0]);
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByRole("heading", { name: /biblioteca editorial/i })).toBeInTheDocument();
  });

  it("integra tabela, galeria, reordenação alternativa e agendamento no editor", async () => {
    const user = userEvent.setup();
    mocks.auth = { user: { role: "admin", name: "Editora" }, loading: false, isAuthenticated: true, logout: vi.fn() };
    render(<Admin />);

    await user.click(screen.getAllByRole("button", { name: "Novo conteúdo" })[0]);
    await user.type(screen.getByPlaceholderText("Título do conteúdo"), "Documento programado com blocos");
    await user.type(screen.getByPlaceholderText(/resumo: por que isso importa/i), "Resumo suficiente para validar blocos avançados e agendamento.");
    await user.type(screen.getByRole("textbox", { name: "Corpo do post" }), "Texto inicial do documento estruturado.");

    await user.click(screen.getByRole("button", { name: "Inserir tabela" }));
    expect(screen.getByRole("button", { name: "Adicionar linha" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Inserir galeria" }));
    await user.type(screen.getByLabelText(/urls das imagens, uma por linha/i), "https://example.com/um.png\nhttps://example.com/dois.png");
    await user.type(screen.getByPlaceholderText("Descreva a imagem"), "Imagens de validação");
    await user.click(screen.getByRole("button", { name: "Inserir" }));
    expect(screen.queryByLabelText(/urls das imagens, uma por linha/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Mover bloco para cima" }));
    const statusSelect = screen.getAllByRole("combobox").find(field => Array.from((field as HTMLSelectElement).options ?? []).some(option => option.value === "scheduled"));
    expect(statusSelect).toBeDefined();
    fireEvent.change(statusSelect!, { target: { value: "scheduled" } });
    expect(statusSelect).toHaveValue("scheduled");
    await waitFor(() => expect(screen.getByText(/o horário é convertido para utc/i)).toBeInTheDocument());
    const scheduledFor = screen.getByText(/o horário é convertido para utc/i).parentElement?.querySelector("input[type='datetime-local']") as HTMLInputElement | null;
    expect(scheduledFor).toBeTruthy();
    fireEvent.change(scheduledFor!, { target: { value: "2030-12-31T12:30" } });
    expect(scheduledFor!).toHaveValue("2030-12-31T12:30");
    await user.click(screen.getByRole("button", { name: "Agendar publicação" }));

    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      status: "scheduled",
      scheduledFor: expect.stringMatching(/^2030-12-31T12:30:00\.000Z$/),
      richContent: expect.stringMatching(/"gallery"/),
    }));
  }, 20_000);

  it("navega entre biblioteca editorial e contatos", async () => {
    const user = userEvent.setup();
    mocks.auth = { user: { role: "admin", name: "Editora" }, loading: false, isAuthenticated: true, logout: vi.fn() };
    render(<Admin />);

    expect(screen.getByRole("heading", { name: /biblioteca editorial/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Contatos" }));
    expect(screen.getByRole("heading", { name: /interesse de equipes/i })).toBeInTheDocument();
  });

  it("permite cadastrar uma tag no catálogo para disponibilizá-la aos autores", async () => {
    const user = userEvent.setup();
    mocks.auth = { user: { role: "admin", name: "Editora" }, loading: false, isAuthenticated: true, logout: vi.fn() };
    render(<Admin />);

    await user.click(screen.getAllByRole("button", { name: "Catálogo de tags" })[0]);
    expect(screen.getAllByRole("heading", { name: /tags para selecionar, não digitar/i }).length).toBeGreaterThan(0);
    await user.type(screen.getAllByPlaceholderText("Ex.: Gestão de projetos")[0], "Gestão de projetos");
    await user.selectOptions(screen.getAllByRole("combobox")[0], "Contexto de trabalho");
    await user.click(screen.getAllByRole("button", { name: "Adicionar ao catálogo" })[0]);

    expect(mocks.createTag).toHaveBeenCalledWith({ name: "Gestão de projetos", group: "Contexto de trabalho" });
  });

  it("permite ocultar, ordenar e salvar os itens da navegação pública", async () => {
    const user = userEvent.setup();
    mocks.auth = { user: { role: "admin", name: "Editora" }, loading: false, isAuthenticated: true, logout: vi.fn() };
    mocks.navigation = { data: [
      { key: "guides", label: "Guias", href: "/guias", targetType: "route", status: "published", sortOrder: 10 },
      { key: "workflows", label: "Workflows", href: "/workflows", targetType: "route", status: "published", sortOrder: 20 },
      { key: "news", label: "News", href: "/news", targetType: "route", status: "published", sortOrder: 30 },
      { key: "pro", label: "Trilhas Pro", href: "/pro", targetType: "route", status: "published", sortOrder: 40 },
      { key: "teams", label: "Para equipes", href: "/equipes", targetType: "route", status: "published", sortOrder: 50 },
    ], isLoading: false };
    render(<Admin />);

    await user.click(screen.getByRole("button", { name: "Navegação" }));
    expect(screen.getByRole("heading", { name: /publique as páginas do portal/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /mover workflows para cima/i }));
    await user.click(screen.getAllByRole("button", { name: "Publicada" })[0]!);
    await user.click(screen.getByRole("button", { name: /salvar páginas/i }));

    expect(mocks.updateNavigation).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ key: "workflows", status: "draft", sortOrder: 10 }),
      expect.objectContaining({ key: "guides", status: "published", sortOrder: 20 }),
    ]));
  });
});
