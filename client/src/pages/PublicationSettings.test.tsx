import { render, screen } from "@testing-library/react";
import React from "react";
import { fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  invalidate: vi.fn(),
  update: vi.fn(),
  capabilities: { customDomain: true, customTheme: true },
  publication: { id: 1, slug: "tutoriais-de-ia", name: "Tutoriais de IA", description: "IA que vira trabalho feito.", logoUrl: null, coverImageUrl: null, customDomain: "tutoriaisdeia.com.br", theme: null },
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
  beforeEach(() => { vi.clearAllMocks(); mocks.capabilities = { customDomain: true, customTheme: true }; window.history.pushState({}, "", "/account/tutoriais-de-ia/admin/settings"); });

  it("exibe o domínio personalizado persistido somente na configuração da publicação", () => {
    render(<PublicationSettings />);

    expect(screen.getByDisplayValue("tutoriaisdeia.com.br")).toBeInTheDocument();
    expect(screen.getByText(/caminho/i)).toHaveTextContent("/admin");
  });

  it("persiste um tema customizado dentro da publicação selecionada", () => {
    render(<PublicationSettings />);

    fireEvent.change(screen.getByRole("combobox", { name: "Tema público" }), { target: { value: "custom" } });
    fireEvent.change(screen.getByLabelText("Cor de fundo"), { target: { value: "#123456" } });
    fireEvent.click(screen.getByRole("button", { name: /salvar identidade e tema/i }));

    const payload = mocks.update.mock.calls[0][0];
    expect(payload.publicationSlug).toBe("tutoriais-de-ia");
    expect(JSON.parse(payload.publication.theme)).toMatchObject({
      preset: "custom",
      colors: { background: "#123456", foreground: "#172126", accent: "#006D77" },
    });
  });

  it("mantém domínio e tema customizado visíveis, porém bloqueados no Grátis", () => {
    mocks.capabilities = { customDomain: false, customTheme: false };
    render(<PublicationSettings />);

    expect(screen.getByDisplayValue("tutoriaisdeia.com.br")).toBeDisabled();
    expect(screen.getByRole("option", { name: /customizado/i })).toBeDisabled();
    expect(screen.getAllByText("Bloqueado no Grátis").length).toBeGreaterThanOrEqual(1);
  });
});
