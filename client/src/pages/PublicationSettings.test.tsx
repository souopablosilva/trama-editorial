import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  invalidate: vi.fn(),
  update: vi.fn(),
  publication: { id: 1, slug: "tutoriais-de-ia", name: "Tutoriais de IA", description: "IA que vira trabalho feito.", logoUrl: null, coverImageUrl: null, customDomain: "tutoriaisdeia.com.br", theme: null },
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    useUtils: () => ({ publications: { getBySlug: { invalidate: mocks.invalidate } } }),
    publications: {
      getBySlug: { useQuery: () => ({ data: mocks.publication, isLoading: false }) },
      update: { useMutation: () => ({ mutate: mocks.update, isPending: false }) },
    },
  },
}));

import PublicationSettings from "./PublicationSettings";

describe("PublicationSettings", () => {
  beforeEach(() => { vi.clearAllMocks(); window.history.pushState({}, "", "/p/tutoriais-de-ia/admin/configuracoes"); });

  it("exibe o domínio personalizado persistido somente na configuração da publicação", () => {
    render(<PublicationSettings />);

    expect(screen.getByDisplayValue("tutoriaisdeia.com.br")).toBeInTheDocument();
    expect(screen.getByText(/caminho/i)).toHaveTextContent("/admin");
  });
});
