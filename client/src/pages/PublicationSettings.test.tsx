import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  invalidate: vi.fn(),
  update: vi.fn(),
  capabilities: { customDomain: true, customTheme: true },
  publication: { id: 1, slug: "tutoriais-de-ia", name: "Tutoriais de IA", description: "IA que vira trabalho feito.", logoUrl: null, coverImageUrl: null, customDomain: "tutoriaisdeia.com.br", theme: null as string | null },
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    auth: { me: { useQuery: () => ({ data: { name: "Pablo Silva", email: "pablo@trama.test" }, isLoading: false }) }, logout: { useMutation: () => ({ mutate: vi.fn(), isPending: false }) } },
    useUtils: () => ({ publications: { getBySlug: { invalidate: mocks.invalidate } }, auth: { me: { setData: vi.fn(), invalidate: vi.fn() } } }),
    publications: {
      getBySlug: { useQuery: () => ({ data: mocks.publication, isLoading: false }) },
      planAccess: { useQuery: () => ({ data: { capabilities: mocks.capabilities } }) },
      update: { useMutation: () => ({ mutate: mocks.update, isPending: false }) },
    },
  },
}));

import PublicationSettings from "./PublicationSettings";

describe("PublicationSettings", () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.capabilities = { customDomain: true, customTheme: true }; mocks.publication = { ...mocks.publication, theme: null }; window.history.pushState({}, "", "/account/tutoriais-de-ia/admin/settings"); });

  it("exibe o domínio personalizado persistido somente na configuração da publicação", () => {
    render(<PublicationSettings />);

    expect(screen.getByDisplayValue("tutoriaisdeia.com.br")).toBeInTheDocument();
    expect(screen.getByText(/caminho/i)).toHaveTextContent("/admin");
  });

  it("não oferece mais seleção de tema nem inputs de cor, mas linka a página de Temas", () => {
    render(<PublicationSettings />);

    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/cor de fundo/i)).not.toBeInTheDocument();
    const manage = screen.getByRole("button", { name: /gerenciar temas/i });
    fireEvent.click(manage);
    expect(window.location.pathname).toBe("/account/tutoriais-de-ia/admin/themes");
  });

  it("mantém o tema inalterado ao salvar a identidade", () => {
    mocks.publication.theme = JSON.stringify({ themeId: "trama-noir", version: "1.0.0" });
    render(<PublicationSettings />);

    fireEvent.click(screen.getByRole("button", { name: /salvar identidade/i }));

    const payload = mocks.update.mock.calls[0][0];
    expect(payload.publicationSlug).toBe("tutoriais-de-ia");
    expect(payload.publication.theme).toBe(JSON.stringify({ themeId: "trama-noir", version: "1.0.0" }));
  });

  it("mantém domínio visível, porém bloqueado no Grátis", () => {
    mocks.capabilities = { customDomain: false, customTheme: false };
    render(<PublicationSettings />);

    expect(screen.getByDisplayValue("tutoriaisdeia.com.br")).toBeDisabled();
    expect(screen.getAllByText("Bloqueado no Grátis").length).toBeGreaterThanOrEqual(1);
  });
});
