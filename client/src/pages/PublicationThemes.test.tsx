import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  invalidate: vi.fn(),
  activate: vi.fn(),
  saveSettings: vi.fn(),
  upload: vi.fn(),
  remove: vi.fn(),
  listData: {
    activeThemeId: "trama-default",
    active: {
      themeId: "trama-default",
      version: "1.0.0",
      source: "builtin",
      colors: { background: "#FFF9ED", foreground: "#172126", accent: "#006D77" },
      settings: { accent_color: "#006D77", show_content_section: "true" },
      settingDefs: [
        { key: "accent_color", type: "color", label: "Cor de destaque", group: "Cores", default: "#006D77" },
        { key: "show_content_section", type: "boolean", label: "Mostrar seção de conteúdo recente", group: "Home", default: true },
      ],
    },
    canUpload: true,
    canActivate: true,
    themes: [
      { themeId: "trama-default", name: "Trama padrão", version: "1.0.0", description: "Tema editorial limpo.", source: "builtin", active: true, warnings: [], installedAt: null, colors: { background: "#FFF9ED", foreground: "#172126", accent: "#006D77" }, settingDefs: [{ key: "accent_color", type: "color", label: "Cor de destaque", group: "Cores", default: "#006D77" }] },
      { themeId: "meu-tema", name: "Meu Tema", version: "2.0.0", description: "Tema próprio.", source: "upload", active: false, warnings: ["sem author"], installedAt: new Date("2026-09-01"), colors: null, settingDefs: [] },
    ],
  },
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    auth: { me: { useQuery: () => ({ data: { name: "Pablo Silva", email: "pablo@trama.test" }, isLoading: false }) }, logout: { useMutation: () => ({ mutate: vi.fn(), isPending: false }) } },
    publications: { getBySlug: { useQuery: () => ({ data: { id: 1, slug: "revista", name: "Revista" }, isLoading: false }) } },
    useUtils: () => ({ themes: { list: { invalidate: mocks.invalidate } }, publications: { getBySlug: { invalidate: mocks.invalidate } } }),
    themes: {
      list: { useQuery: () => ({ data: mocks.listData, isLoading: false }) },
      activate: { useMutation: () => ({ mutate: mocks.activate, isPending: false }) },
      saveSettings: { useMutation: () => ({ mutate: mocks.saveSettings, isPending: false }) },
      upload: { useMutation: () => ({ mutate: mocks.upload, isPending: false }) },
      remove: { useMutation: () => ({ mutate: mocks.remove, isPending: false }) },
    },
  },
}));

import PublicationThemes from "./PublicationThemes";

describe("PublicationThemes", () => {
  beforeEach(() => { vi.clearAllMocks(); window.history.pushState({}, "", "/estudio/revista/admin/themes"); });

  it("renderiza a biblioteca com o builtin ativo e o tema enviado", () => {
    render(<PublicationThemes />);

    expect(screen.getByText("Trama padrão")).toBeInTheDocument();
    expect(screen.getByText("Meu Tema")).toBeInTheDocument();
    expect(screen.getByText("Ativo")).toBeInTheDocument();
    expect(screen.getAllByText(/Padrão Trama/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("sem author")).toBeInTheDocument();
  });

  it("gera o formulário de configurações a partir do manifest do tema ativo", () => {
    render(<PublicationThemes />);

    expect(screen.getByLabelText("Cor de destaque")).toHaveValue("#006d77");
    expect(screen.getByLabelText("Mostrar seção de conteúdo recente")).toBeChecked();
    expect(screen.getByRole("button", { name: /salvar configurações do tema/i })).toBeInTheDocument();
  });

  it("chama a mutation de ativação ao clicar em Ativar", () => {
    render(<PublicationThemes />);

    fireEvent.click(screen.getByRole("button", { name: "Ativar" }));
    expect(mocks.activate).toHaveBeenCalledWith({ publicationSlug: "revista", themeId: "meu-tema" });
  });
});
