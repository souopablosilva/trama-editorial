import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: { user: { role: "admin" }, loading: false, isAuthenticated: true },
  publication: { data: { id: 30001, name: "O café que te dei", slug: "o-cafe-que-te-dei" }, isLoading: false },
  exportQuery: { data: undefined as any, isFetching: false, error: null, refetch: vi.fn() },
  exportInput: vi.fn(),
  preview: { mutate: vi.fn(), isPending: false, data: undefined as any, reset: vi.fn() },
  apply: { mutate: vi.fn(), isPending: false },
}));
vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/trpc", () => ({ trpc: { publications: { getBySlug: { useQuery: () => mocks.publication }, exportEditorialData: { useQuery: (input: unknown) => { mocks.exportInput(input); return mocks.exportQuery; } }, previewEditorialImport: { useMutation: () => mocks.preview }, applyEditorialImport: { useMutation: () => mocks.apply } } } }));

import PublicationExport from "./PublicationExport";

describe("PublicationExport", () => {
  beforeEach(() => { mocks.auth = { user: { role: "admin" }, loading: false, isAuthenticated: true }; mocks.exportInput.mockReset(); mocks.exportQuery.refetch.mockReset(); mocks.preview.mutate.mockReset(); mocks.preview.data = undefined; mocks.apply.mutate.mockReset(); window.history.pushState({}, "", "/account/o-cafe-que-te-dei/admin/export"); });

  it("prepara exportação somente com o slug da publicação selecionada e explica os limites de privacidade", () => {
    render(<PublicationExport />);
    expect(screen.getByText("Portabilidade editorial")).toBeInTheDocument();
    expect(screen.getByText("O café que te dei")).toBeInTheDocument();
    expect(screen.getByText(/Exclui leitores, assinantes, entitlements, auditoria/)).toBeInTheDocument();
    expect(mocks.exportInput).toHaveBeenCalledWith({ publicationSlug: "o-cafe-que-te-dei" });
    fireEvent.click(screen.getByRole("button", { name: "Preparar exportação" }));
    expect(mocks.exportQuery.refetch).toHaveBeenCalled();
  });

  it("explica que templates inéditos entram sem sobrescrever os existentes e bloqueia conflitos", () => {
    mocks.preview.data = { incomingCount: 1, newCount: 1, conflicts: [], incomingTemplates: 2, newTemplates: 1, templateConflicts: [{ title: "Guia de abertura" }], incomingTags: 2, newTags: 1, tagConflicts: [{ name: "IA aplicada" }], incomingPaths: 1, newPaths: 1, pathConflicts: [], pathMissingContent: ["conteudo-ausente"], incomingNavigation: 2, newNavigation: 1, navigationConflicts: [{ key: "guides", label: "Guias" }], incomingRelations: 2, newRelations: 1, relationConflicts: [{ sourceContentSlug: "guia-a", targetContentSlug: "guia-b", relationType: "deepens" }], relationMissingContent: [] };
    render(<PublicationExport />);
    expect(screen.getByText("1 modelo(s)")).toBeInTheDocument();
    expect(screen.getByText("1 item(ns) de menu")).toBeInTheDocument();
    expect(screen.getByText("1 relação(ões)")).toBeInTheDocument();
    expect(screen.getByText(/somente os inéditos serão importados/)).toBeInTheDocument();
    expect(screen.getByText(/Guia de abertura/)).toBeInTheDocument();
    expect(screen.getByText(/IA aplicada/)).toBeInTheDocument();
    expect(screen.getByText(/conteudo-ausente/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Importar pacote" })).not.toBeInTheDocument();
  });
});
