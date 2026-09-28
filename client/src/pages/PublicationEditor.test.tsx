import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPersistedContentPreview } from "@/lib/contentPreview";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  createTemplate: vi.fn(),
  invalidate: vi.fn(),
  templates: { data: [] as any[] },
  planAccess: { data: { plan: "studio", emailVerified: true, capabilities: { scheduling: true, team: true, templates: true, newsletter: true, customDomain: true, customTheme: true, advancedAnalytics: true, proAccess: true, integrations: true, portability: true, advancedOperations: true, editorialGovernance: true } } as any },
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ publications: { adminContent: { invalidate: mocks.invalidate }, templates: { invalidate: mocks.invalidate } } }),
    publications: {
      getBySlug: { useQuery: () => ({ data: { id: 1, name: "Tutoriais de IA" } }) },
      planAccess: { useQuery: () => mocks.planAccess },
      tags: { useQuery: () => ({ data: [] }) },
      contentForAdmin: { useQuery: () => ({ data: undefined }) },
      templates: { useQuery: () => mocks.templates },
      createContent: { useMutation: () => ({ mutate: mocks.create, isPending: false }) },
      updateContent: { useMutation: () => ({ mutate: mocks.update, isPending: false }) },
      createTemplate: { useMutation: () => ({ mutate: mocks.createTemplate, isPending: false }) },
    },
  },
}));

vi.mock("@/components/RichContentEditor", () => ({ default: ({ onChange }: { onChange: (rich: string, plain: string) => void }) => <textarea aria-label="Conteúdo rico" onChange={event => onChange("{}", event.target.value)} /> }));
vi.mock("@/components/ContentToolPicker", () => ({ default: () => <div /> }));
vi.mock("@/components/ContentTagPicker", () => ({ default: () => <div /> }));
vi.mock("@/components/PublicationEditorialGovernance", () => ({ PublicationEditorialGovernance: () => <div /> }));

import PublicationEditor from "./PublicationEditor";

describe("PublicationEditor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.pushState({}, "", "/account/tutoriais-de-ia/admin/editor");
    window.localStorage.clear();
    mocks.templates = { data: [] };
    mocks.planAccess = { data: { plan: "studio", emailVerified: true, capabilities: { scheduling: true, team: true, templates: true, newsletter: true, customDomain: true, customTheme: true, advancedAnalytics: true, proAccess: true, integrations: true, portability: true, advancedOperations: true, editorialGovernance: true } } };
  });

  it("abre os detalhes do conteúdo em painel deslizante no mobile", async () => {
    const user = userEvent.setup();
    render(<PublicationEditor />);

    await user.click(screen.getByRole("button", { name: "Detalhes" }));
    const dialog = screen.getByRole("dialog", { name: "Detalhes" });
    expect(within(dialog).getByTestId("editorial-quality-checklist")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Acesso do conteúdo")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Fechar detalhes" }));
    expect(screen.queryByRole("dialog", { name: "Detalhes" })).not.toBeInTheDocument();
  });

  it("abre a prévia por ação declarativa e persiste o rascunho contextual", async () => {
    const user = userEvent.setup();
    const openPreview = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<PublicationEditor />);

    await user.type(screen.getByPlaceholderText("Título do conteúdo"), "Guia de preview contextual");
    await user.type(screen.getByPlaceholderText("Resumo"), "Resumo suficiente para validar a prévia contextual.");
    await user.click(screen.getByRole("button", { name: /ver prévia/i }));

    expect(openPreview).toHaveBeenCalledWith(expect.stringMatching(/^\/preview\//), "_blank", "noopener,noreferrer");
    const url = openPreview.mock.calls[0]?.[0] ?? "";
    const preview = getPersistedContentPreview(String(url).split("/").pop());
    expect(preview).toMatchObject({ title: "Guia de preview contextual", summary: "Resumo suficiente para validar a prévia contextual.", type: "guide", status: "draft" });
  });

  it("salva um template usando o snapshot do rascunho atual", async () => {
    const user = userEvent.setup();
    render(<PublicationEditor />);

    await user.type(screen.getByPlaceholderText("Título do conteúdo"), "Modelo de guia");
    await user.click(screen.getByText("Salvar como template deste blog"));
    await user.type(screen.getByPlaceholderText("Nome do template"), "Guia de descoberta");
    await user.type(screen.getByPlaceholderText("Quando usar este template"), "Para novos guias de entrada.");
    await user.click(screen.getByRole("button", { name: "Salvar template" }));

    expect(mocks.createTemplate).toHaveBeenCalledWith(expect.objectContaining({ publicationSlug: "tutoriais-de-ia", title: "Guia de descoberta", contentType: "guide", snapshot: expect.stringContaining("Modelo de guia") }));
  });

  it("envia o nível Pro escolhido no payload do conteúdo contextual", async () => {
    const user = userEvent.setup();
    render(<PublicationEditor />);

    await user.type(screen.getByPlaceholderText("Título do conteúdo"), "Guia reservado Pro");
    await user.type(screen.getByPlaceholderText("Resumo"), "Resumo suficiente para validar o acesso do conteúdo.");
    await user.type(screen.getByLabelText("Conteúdo rico"), "Conteúdo suficiente para a publicação Pro.");
    await user.selectOptions(screen.getByLabelText("Acesso do conteúdo"), "pro");
    await user.click(screen.getByTestId("editor-header-submit"));

    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ publicationSlug: "tutoriais-de-ia", content: expect.objectContaining({ accessLevel: "pro" }) }));
  });

  it("ativa o agendamento por controle acessível e mostra o campo de data futura", async () => {
    const user = userEvent.setup();
    render(<PublicationEditor />);
    const statusControls = within(screen.getByRole("group", { name: "Status editorial" }));
    const scheduleStatus = statusControls.getByRole("button", { name: "Agendar" });

    await user.click(scheduleStatus);

    expect(scheduleStatus).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("editor-header-submit")).toHaveTextContent("Agendar");
    expect(screen.getByLabelText("Publicar em")).toHaveAttribute("type", "datetime-local");
  });

  it("mantém recursos avançados visíveis e bloqueados no plano Grátis", () => {
    mocks.planAccess = { data: { plan: "free", emailVerified: false, capabilities: { scheduling: false, team: false, templates: false, newsletter: false, customDomain: false, customTheme: false, advancedAnalytics: false, proAccess: false, integrations: false, portability: false, advancedOperations: false, editorialGovernance: false } } };
    render(<PublicationEditor />);

    const statusControls = within(screen.getByRole("group", { name: "Status editorial" }));
    expect(statusControls.getByRole("button", { name: /Agendar/ })).toBeDisabled();
    expect(statusControls.getByRole("button", { name: "Publicar" })).toBeDisabled();
    expect(screen.getByRole("option", { name: /Leitores Pro/ })).toBeDisabled();
    expect(screen.getByText("Templates")).toBeInTheDocument();
    expect(screen.getAllByText("Disponível em um plano futuro").length).toBeGreaterThan(0);
  });

  it("exibe uma prévia social a partir dos metadados preenchidos", async () => {
    const user = userEvent.setup();
    render(<PublicationEditor />);

    await user.type(screen.getByPlaceholderText("Título do conteúdo"), "Guia de descoberta");
    await user.type(screen.getByPlaceholderText("Resumo"), "Resumo de referência para o compartilhamento.");
    await user.click(screen.getByText("Descoberta e SEO"));
    await user.type(screen.getByPlaceholderText("Título social"), "Título social do guia");
    await user.type(screen.getByLabelText("Descrição social"), "Descrição social que aparece no cartão de compartilhamento.");

    const preview = screen.getByTestId("social-preview");
    expect(preview).toHaveTextContent("Título social do guia");
    expect(preview).toHaveTextContent("Descrição social que aparece no cartão de compartilhamento.");
  });

  it("mostra o checklist e bloqueia links locais antes de salvar", async () => {
    const user = userEvent.setup();
    render(<PublicationEditor />);
    const checklist = screen.getByTestId("editorial-quality-checklist");
    expect(checklist).toHaveTextContent("Inclua um título.");

    await user.type(screen.getByPlaceholderText("Título do conteúdo"), "Guia com link local");
    await user.type(screen.getByPlaceholderText("Resumo"), "Resumo suficiente para validar o checklist editorial.");
    await user.type(screen.getByLabelText("Conteúdo rico"), "Confira http://localhost:3000 antes de publicar.");

    expect(checklist).toHaveTextContent("não pode ser publicado");
    await user.click(screen.getByTestId("editor-header-submit"));
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("aplica apenas o template listado para a publicação contextual", async () => {
    mocks.templates = { data: [{ id: 14, snapshot: JSON.stringify({ type: "workflow", title: "Modelo operacional", slug: "modelo-operacional", summary: "Resumo de template para um workflow operacional.", body: "Corpo inicial do template.", richContent: "", category: "Operações", tools: "", tags: "", level: "Intermediário", duration: "20 min", artifact: "Checklist", promptContent: "Prompt", skillContent: "# Skill", toolOptions: "", qaChecklist: "", featured: true, noIndex: false }) }] };
    window.history.pushState({}, "", "/account/tutoriais-de-ia/admin/editor?templateId=14");
    render(<PublicationEditor />);

    expect(await screen.findByDisplayValue("Modelo operacional")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Resumo de template para um workflow operacional.")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Intermediário")).toBeInTheDocument();
  });
});
